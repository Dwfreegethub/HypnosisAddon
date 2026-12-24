// Setting a trigger up: from "your trigger word is X" to "remember trigger", with everything said in
// between. The recording itself, later steps, reactions, whether a word is free, and saving it. Split
// from triggers.ts (v1.63.1), whose top comment has the flow and its gates.
import { log } from "./log";
import { askOption, storeOptions, type Asked, type TriggerOption } from "./trigger-options";
import { compulsionAct } from "./compulsion-acts";
import { type ChainStep, stepRefusal, describeWait } from "./chain";
import { isHardLimited, HARD_LIMIT_WORDS } from "./hard-limits";
import { getFeatures, listTriggers, saveTriggers, forgetTrigger, getDropMode, ownChainLimits, SETTINGS_SAFE_SIZE, type Trigger } from "./storage";
import { depthRefusal, currentDepth, tierOf, tierLabel } from "./depth";
import { lastingRefusal } from "./lasting";
import { onTeardown } from "./teardown";
import { tellHypnotistWithList, tellHypnotist } from "./trigger-notes";
import { TRIGGER_GHOST_THRESHOLD } from "./trigger-strength";
import { doesRefusal, describeConditionFor } from "./trigger-conditions";
import { compulsionKind, type TriggerCondition } from "./compulsion-kinds";
import { describeOptions, herLimits } from "./triggers";
import type { EndRule } from "./end-cue";
import { MAX_CHOICES, choiceWords, allActions } from "./trigger-choices";
import { MAX_COUNT_AT, MAX_COUNT_STEPS, nth, countWords } from "./trigger-builds";
/** Shortest phrase we'll accept. Went 3 → 6 with the uniqueness decision, then 6 → 5
 * (DW, 2026-09-17: six felt too restrictive in play — trying five to see how it wears). A
 * phrase blocks anything it is contained by, so a short one poisons too much ordinary speech:
 * at 3, a trigger "cat" would refuse "catch your breath", "delicate" and "scatter" — all
 * correct (they would all fire it), which is exactly why the floor is a floor rather than the
 * rule bending. Five still clears the shortest existing fixture ("sleepy", 6), so suites and
 * bot scenarios are unaffected. If five turns out to catch too much, the fix is smarter overlap
 * detection (word-boundary rather than raw containment), not a higher floor. Enforced only on
 * the PLANT path, never in normalise: a stored phrase shorter than the floor is grandfathered
 * — it still fires, decays and releases, it just can't be re-planted. */
const MIN_PHRASE_LENGTH = 5;
/** Cap on actions per trigger — LSCG caps at 3; the doc says we aim higher, but not
 * unbounded, since each one runs on every match. */
const MAX_ACTIONS = 8;

interface Recording {
	hypnotistId: number;
	hypnotistName: string;
	phrase: string;
	actions: string[];
	/** Captured when permission was GRANTED, not when the trigger was committed — the depth
	 * that allowed the planting is the depth it was planted at, and the subject may well have
	 * drifted between the two. */
	plantedDepth: number;
	/** Options the installer spoke while recording (trigger-options.ts). */
	asked: Asked;
	/** A delayed compulsion: fires on a condition rather than a phrase (Build 6). */
	condition?: TriggerCondition;
	/** Reactions recorded into a WORD trigger (v1.16.13): each becomes a compulsion switched on only
	 * while the word holds her ("sensitive": whenever anyone gropes you, come for me). */
	reactions?: { condition: TriggerCondition; actions: string[] }[];
	/** Delay chains (v1.43.0): later steps recorded so far. What is recorded goes into the last one. */
	steps?: ChainStep[];
	/** "kneel for 10 minutes" on step 1. */
	holdMs?: number;
	/** "kneel until I snap my fingers" on step 1 (v1.68.1). */
	until?: EndRule;
	/** "even after you wake". */
	keep?: boolean;
	/** Random choices (v1.83.0, trigger-choices.ts): step 1's list so far. */
	choices?: string[][];
	/** The list is open: what is recorded goes into its last choice. Closed by "that is the list". */
	choiceOpen?: boolean;
	/** Where the line being said began in `actions`, and the last line before it that recorded
	 * something: "or" on a line of its own makes that line choice 1. */
	lineFrom?: number;
	prevLineFrom?: number;
	/** Count steps (v1.85.0, trigger-builds.ts): "the third time you will also …". */
	atCount?: { n: number; actions: string[] }[];
	/** The count step what is recorded goes into, while its line is read. */
	countOpen?: number;
}

/** The action ids in words. Handed over by trigger-actions.ts (v1.54.0) rather than imported: that
 * module imports this one, and this one used to import voice.ts for it, a cycle. */
let describeAction: (id: string) => string = (id) => id;
export function registerActionDescriber(fn: (id: string) => string): void {
	describeAction = fn;
}

/** How the recording in progress is named in messages: its phrase, quoted, or its condition. */
function recordingLabel(): string {
	if (!recording) return "";
	return recording.condition
		? `the compulsion (${describeConditionFor({ ...recording.condition, ...(recording.asked.once === false || recording.asked.uses ? {} : { oneShot: true as const }) }, recording.hypnotistId, "they")})`
		: `"${recording.phrase}"`;
}

let recording: Recording | null = null;

export function isRecording(): boolean {
	return recording !== null;
}

/** The phrase being recorded right now, if any — concealed in chat like a planted one. */
export function recordingPhrase(): string | null {
	return recording?.phrase || null;
}

export function cancelRecording(): void {
	recording = null;
}

/** She no longer allows triggers, with one being set up: it stops here, and its hypnotist is told. */
export function abandonRecording(): void {
	if (!recording) return;
	tellHypnotist(recording.hypnotistId, `[trigger] They have just turned "Triggers" off, so ${recordingLabel()} was not kept.`);
	log(`triggers turned off mid-recording — abandoning ${recordingLabel()}`);
	recording = null;
}

// --- delay chains (v1.43.0; DW 2026-12-11, job7) ------------------------------------------------
// Steps are said while the trigger is being set up, before "remember trigger": on the planting line
// itself ("…, kneel, 30 minutes later you will stand") or on lines of their own ("30 minutes later,
// stand"). Whatever is recorded after a step phrase goes into that step.

/** Who is recording right now, or null. */
export function recordingBy(): number | null {
	return recording?.hypnotistId ?? null;
}

/** The step what is recorded now goes into: 1 = the trigger's own actions. */
export function currentStepNumber(): number {
	return 1 + (recording?.steps?.length ?? 0);
}

function currentActions(): string[] {
	if (!recording) return [];
	if (recording.countOpen) return recording.atCount?.find((c) => c.n === recording!.countOpen)?.actions ?? [];
	if (recording.steps?.length) return recording.steps[recording.steps.length - 1].actions;
	if (recording.choiceOpen && recording.choices?.length) return recording.choices[recording.choices.length - 1];
	return recording.actions;
}

/** Step 1's actions, its choices included: the 8-action cap counts them all (DW 2026-12-18). */
function stepOneCount(): number {
	return recording ? allActions(recording).length : 0;
}

// --- random choices (v1.83.0; DW 2026-12-18, job17 item 28 A; trigger-choices.ts) --------------------

/** A new line from the planter begins: remembered, so "or" on the next line knows where this one began. */
export function markRecordingLine(): void {
	if (!recording || recording.choiceOpen) return;
	const at = recording.actions.length;
	if (at > (recording.lineFrom ?? 0)) recording.prevLineFrom = recording.lineFrom ?? 0;
	recording.lineFrom = at;
}

/** "either" or "or": start a list, or the next choice in it. Null when what follows goes into a
 * choice; otherwise why not, already told to the hypnotist. */
export function openChoice(lead: "either" | "or"): string | null {
	if (!recording) return "nothing is being set up";
	const r = recording;
	const refuse = (why: string): string => {
		tellHypnotist(r.hypnotistId, `[trigger] ${why}`);
		return why;
	};
	if (r.steps?.length) return refuse('Choices are for the first step only: say them before any "then" or "… minutes later".');
	if (r.choiceOpen && r.choices?.length) {
		const last = r.choices[r.choices.length - 1];
		if (!last.length) return null; // the choice before took nothing: this one goes in its place
		if (r.choices.length >= MAX_CHOICES) return refuse(`Not added: a trigger can have at most ${MAX_CHOICES} choices. Say "that is the list" to close it.`);
		if (stepOneCount() >= MAX_ACTIONS) return refuse(`Not added: already at the ${MAX_ACTIONS} action limit, choices included.`);
		r.choices.push([]);
		return null;
	}
	if (r.choices?.length) return refuse("This trigger already has its list of choices; one list a trigger.");
	if (lead === "either") {
		r.choices = [[]];
		r.choiceOpen = true;
		return null;
	}
	// "or" with no list yet: the line before it is choice 1.
	const first = r.actions.splice(r.prevLineFrom ?? 0);
	if (!first.length) return refuse('"Or" needs a choice before it: say the first choice on the line before, or start with "either".');
	r.choices = [first, []];
	r.choiceOpen = true;
	return null;
}

/** Close the list: empty choices go, and a list of one is not a choice, so it happens every time. */
function endChoices(): string {
	const r = recording;
	if (!r?.choices) return "";
	r.choiceOpen = false;
	r.choices = r.choices.filter((c) => c.length);
	if (r.choices.length >= 2) return `List closed: ${r.choices.length} choices, one picked each time it fires (never the same twice in a row).`;
	const only = r.choices.flat();
	delete r.choices;
	r.actions.push(...only);
	return only.length ? "Only one choice was recorded, so it happens every time." : "No choices were recorded, so there is no list.";
}

// --- counts (v1.85.0; DW 2026-12-18, job17 item 28 B; trigger-builds.ts) -----------------------------

/** "the third time …": what the rest of the line records goes into that count step. Null when open;
 * otherwise why not, already told to the hypnotist. */
export function openCount(n: number): string | null {
	if (!recording) return "nothing is being set up";
	const r = recording;
	const refuse = (why: string): string => {
		tellHypnotist(r.hypnotistId, `[trigger] ${why}`);
		return why;
	};
	if (r.steps?.length) return refuse('"The third time …" is for the first step only: say it before any "then" or "… minutes later".');
	if (r.choiceOpen) return refuse('Say "that is the list" before "the third time …".');
	if (n < 2 || n > MAX_COUNT_AT) return refuse(`Count from the second time to the ${nth(MAX_COUNT_AT)}.`);
	r.atCount ??= [];
	if (!r.atCount.some((c) => c.n === n)) {
		if (r.atCount.length >= MAX_COUNT_STEPS) return refuse(`Not added: at most ${MAX_COUNT_STEPS} different counts on one trigger.`);
		r.atCount.push({ n, actions: [] });
	}
	r.countOpen = n;
	return null;
}

/** The count line has been read. */
export function closeCount(): void {
	if (!recording?.countOpen) return;
	const n = recording.countOpen;
	delete recording.countOpen;
	const step = recording.atCount?.find((c) => c.n === n);
	if (step && !step.actions.length) {
		recording.atCount = recording.atCount!.filter((c) => c !== step);
		tellHypnotist(recording.hypnotistId, `[trigger] Nothing was recorded for the ${nth(n)} time.`);
	}
}

/** "That is the list". */
export function closeChoices(): void {
	if (!recording) return;
	if (!recording.choiceOpen) {
		tellHypnotist(recording.hypnotistId, '[trigger] No list of choices is open: start one with "either", or "or" on the line after the first choice.');
		return;
	}
	tellHypnotist(recording.hypnotistId, `[trigger] ${endChoices()} What you say now happens every time.`);
}

/** Open a later step. Null when opened; otherwise why not, already told to the hypnotist. */
export function openRecordingStep(waitMs: number, big: boolean, afterEnd = false): string | null {
	if (!recording) return "nothing is being set up";
	if (recording.choiceOpen) tellHypnotist(recording.hypnotistId, `[trigger] ${endChoices()}`);
	if (recording.reactions?.length) {
		const why = "a trigger with reactions can't have later steps";
		tellHypnotist(recording.hypnotistId, `[trigger] Step not added: ${why}.`);
		return why;
	}
	// A step opened on a line of its own and left empty (v1.86.1): it goes, and they are told.
	if (dropEmptyStep()) tellHypnotist(recording.hypnotistId, `[trigger] Step ${currentStepNumber() + 1} had nothing in it, so it was left out.`);
	const waits = (recording.steps ?? []).map((st) => st.waitMs);
	const refusal = stepRefusal(waits, waitMs, big, ownChainLimits(), afterEnd);
	if (refusal) {
		tellHypnotist(recording.hypnotistId, `[trigger] Step not added: ${refusal}.`);
		return refusal;
	}
	(recording.steps ??= []).push({ waitMs, actions: [], ...(afterEnd ? { afterEnd: true as const } : {}) });
	return null;
}

/** Take back the last step if nothing went into it. True when one was taken back. */
export function dropEmptyStep(): boolean {
	const steps = recording?.steps;
	if (!steps?.length || steps[steps.length - 1].actions.length) return false;
	steps.pop();
	return true;
}

/** "for 10 minutes" said on the step being recorded. */
export function setRecordingHold(ms: number): void {
	if (!recording || ms <= 0) return;
	if (recording.steps?.length) recording.steps[recording.steps.length - 1].holdMs = ms;
	else recording.holdMs = ms;
	tellHypnotist(recording.hypnotistId, `[trigger] Step ${currentStepNumber()} holds for ${describeWait(ms)}.`);
}

/** "until I snap my fingers" said on the step being recorded (v1.68.1). */
export function setRecordingUntil(rule: EndRule): void {
	if (!recording) return;
	if (recording.steps?.length) recording.steps[recording.steps.length - 1].until = rule;
	else recording.until = rule;
	tellHypnotist(recording.hypnotistId, `[trigger] Step ${currentStepNumber()} holds until ${rule.words}, or until its time is up.`);
}

/** "even after you wake" said while recording. */
export function setRecordingKeep(): void {
	if (!recording) return;
	recording.keep = true;
}

/** When a step starts, in words: "30 minutes later", "when that ends", "5 minutes after that ends". */
export function describeStepStart(st: ChainStep): string {
	if (!st.afterEnd) return `${describeWait(st.waitMs)} later`;
	return st.waitMs ? `${describeWait(st.waitMs)} after that ends` : "when that ends";
}

/** "10 minutes after the one before", "when the one before ends", "5 minutes after the one before ends". */
function stepStartWords(st: ChainStep): string {
	if (!st.afterEnd) return `${describeWait(st.waitMs)} after the one before`;
	return st.waitMs ? `${describeWait(st.waitMs)} after the one before ends` : "when the one before ends";
}

/** A trigger's later steps in words: ["30 minutes later: stand", "when that ends: kneel", …]. */
export function describeChain(t: { then?: ChainStep[]; holdMs?: number }): string[] {
	return (t.then ?? []).map(
		(st) => `${describeStepStart(st)}: ${st.actions.map(describeAction).join("; ") || "nothing"}${st.holdMs ? ` (for ${describeWait(st.holdMs)})` : ""}${st.until ? ` (until ${st.until.words})` : ""}`,
	);
}

// A recording only ever exists mid-trance — beginRecording requires a live session — so any way
// the trance ends must abort it too. A safeword taken while a hypnotist is part-way through
// planting used to leave the recording standing: isRecording() stayed true, and the body-part
// and activity-command paths (which record before the session gate) could still feed it, so
// "everything is cleared" quietly wasn't. Registered at load via the teardown leaf rather than
// having session.ts import this module, which would make the two circular (see teardown.ts).
onTeardown(() => {
	if (recording) {
		log(`trance torn down mid-recording — abandoning ${recordingLabel()}`);
		recording = null;
	}
	// A used-up one-shot is kept only while it holds the subject, and is removed by undoTrigger
	// when it lets go. A wake or a safeword lets go of EVERY hold at once (clearAllTimers, before
	// this runs) without going through undoTrigger, which left the spent record behind — still
	// listed, and its word still hidden in chat — until something next read the list (DW,
	// 2026-09-25, found live on v0.90.1). Nothing is holding by now, so every spent one goes.
	// A spent one with a chain still on its way stays until the chain ends (v1.43.0).
	const spent = listTriggers().filter((t) => t.spent && !t.chainRun);
	for (const t of spent) forgetTrigger(t.key);
	if (spent.length) log(`teardown removed ${spent.length} used-up trigger(s)`);
});

export function describeRecording(): string {
	if (!recording) return "not recording a trigger";
	const reactions = recording.reactions?.length ? `; ${recording.reactions.length} reaction(s)` : "";
	const choices = recording.choices?.length ? `; choices: ${recording.choices.map((c) => c.join(" + ") || "(empty)").join(" / ")}${recording.choiceOpen ? " (open)" : ""}` : "";
	return `recording ${recordingLabel()} — ${recording.actions.length} action(s): ${recording.actions.join(", ") || "none yet"}${choices}${reactions}`;
}

// --- reactions (v1.16.13; DW 2026-11-22, "sensitive") ------------------------------------------------
// "Missy, your trigger word is sensitive" · "Missy, whenever anyone gropes you, come for me" ·
// "remember trigger": the condition line, said while a WORD trigger is being recorded, becomes a
// reaction of that word. Each reaction is stored as its own compulsion with `gate` = the word's key;
// it fires only while the word holds her, in or out of trance, every time (with the 15 s rest).

/** The id a word trigger carries for each of its reactions: it makes the word HOLD (so the reactions
 * have a time to be on in) and names the reaction's own key. */
export const REACT_PREFIX = "react:";

/** Is a WORD trigger (not a compulsion) being recorded? Reactions belong only to one. */
export function isRecordingWord(): boolean {
	return !!recording && !recording.condition;
}

/** How many actions are recorded so far, so the caller can take the ones a reaction line added. */
export function recordedActionCount(): number {
	return recording?.actions.length ?? 0;
}

/** Why the word being recorded can't take a reaction, or null. The other half of openRecordingStep's
 * rule, so neither order gets round it (v1.61.2: a reaction said after a step went into that step). */
export function reactionRefusal(): string | null {
	if (recording?.countOpen) return 'a reaction can\'t wait for a count: say it on a line of its own';
	if (recording?.choiceOpen) return 'a reaction can\'t be one of the choices: say "that is the list" first';
	return recording?.steps?.length ? "a trigger with later steps can't have reactions" : null;
}

/** Move the actions recorded since `from` out of the word and into a new reaction. Returns the
 * subject's line, or null when there was nothing to move (the caller tells the hypnotist). */
export function addReaction(condition: TriggerCondition, from: number): string | null {
	if (!recording || recording.condition) return null;
	const actions = recording.actions.splice(from);
	if (!actions.length) return null;
	(recording.reactions ??= []).push({ condition, actions });
	tellHypnotist(
		recording.hypnotistId,
		`[trigger] Added a reaction to "${recording.phrase}": ${describeConditionFor(condition, recording.hypnotistId, "they")}: ${actions.map(describeAction).join("; ")}. It works every time, but only while "${recording.phrase}" holds them.`,
	);
	return "Something in you waits to be switched on.";
}

/** Apply an option the installer spoke while recording. Returns the message for the SUBJECT, or
 * null when nothing is being recorded (the caller then lets the line fall through). The installer
 * is told exactly what was noted — rule 5, and they cannot see her screen. */
export function applyRecordingOption(option: TriggerOption): string | null {
	if (!recording) return null;
	const noted = askOption(option, recording.asked, compulsionAct(recording.condition?.act));
	log(`trigger ${recordingLabel()} option: ${noted}`);
	tellHypnotist(recording.hypnotistId, `[trigger] Noted for ${recordingLabel()}: ${noted}.`);
	return "The shape of it shifts, just slightly.";
}

// --- Phrase uniqueness (design.md: "Trigger Phrase Uniqueness and Override") -----------
//
// A phrase is unique per subject: two people cannot both hold "sleepy time" on her. A phrase
// COLLIDES if it is exactly equal to, contains, or is contained by an existing one — the last
// two because firing matches on `normalisedText.includes(phrase)`, so an overlap would fire
// both. What a collision does:
//   exact + same installer         -> override (maintenance; allowed even shallower)
//   exact + different installer     -> override iff her depth > the stored plantedDepth
//   containment (anyone)            -> always refused; there is nothing he named to take
//   conflicting trigger holding her -> refused (replacing it would strand its effects)
//
// The refusal wording is a disclosure surface (trigger phrases are hidden even from her), so
// the default refusal names NOTHING, and the one chatty branch is when the conflict is his own
// word — no leak, and the useful case. A per-session rate limit blunts the one-bit oracle.

/** After this many characterised collision refusals inside the window, further ones go flat
 * and stop distinguishing themselves — so a prober can't bisect a hidden phrase out of yes/no
 * answers. Conservative dials, kept here to be tuned in play (design.md leaves the numbers open). */
const COLLISION_REFUSAL_CAP = 4;
const COLLISION_WINDOW_MS = 10 * 60_000;
let collisionRefusalCount = 0;
let collisionWindowStart = 0;

const COLLISION_FLAT = "[trigger] Refused — too many trigger attempts just now. Try again in a little while.";
const COLLISION_VAGUE =
	"[trigger] Refused — that phrase is too close to something already set aside in them. Choose a different, more distinctive word.";

/** Count one *characterised* collision refusal (the kind that leaks a single bit) and report
 * whether the cap is now exceeded. Refusals that leak nothing — length, or naming his own
 * phrase — never come through here. */
function collisionRateLimited(): boolean {
	const now = Date.now();
	if (now - collisionWindowStart > COLLISION_WINDOW_MS) {
		collisionWindowStart = now;
		collisionRefusalCount = 0;
	}
	collisionRefusalCount++;
	return collisionRefusalCount > COLLISION_REFUSAL_CAP;
}

/** Decide whether `phrase` may be planted by `sender`. Returns a hypnotist-facing refusal
 * (already framed), or null when the plant may proceed — including when it will OVERRIDE an
 * existing record (saveTrigger de-dupes by phrase, so the old one is dropped at save time).
 * `isHolding` is passed in rather than imported: the "is it in effect" check lives in voice.ts
 * and importing it here would reverse the module dependency. */
function phraseAvailability(sender: number, phrase: string, isHolding: (t: Trigger) => boolean): string | null {
	// Phrase triggers only. v1.2.2: a compulsion's phrase is "", which every word "includes", so one
	// planted compulsion refused every new word ("Your own "" already overlaps this", or the vague
	// "taken" refusal when someone else planted it). A compulsion has no word to collide with.
	const existing = listTriggers().filter((t) => !t.fireOn && !!t.phrase);
	const exact = existing.find((t) => t.phrase === phrase);
	if (exact) {
		if (exact.installedBy === sender) {
			// His own word — re-planting is maintenance, allowed even at a shallower depth. The
			// one bar is that it must not be holding her right now: replacing it live would
			// strand the effects it is applying, with nothing left to release them.
			if (isHolding(exact)) {
				return `[trigger] "${phrase}" is one of yours and is holding them right now — it can't be replaced until it lets go (they can wake or safeword to clear it).`;
			}
			return null; // override own
		}
		// Someone else's word. Taking it costs more than they paid — her depth must exceed
		// the depth it was planted at. NEVER state that depth: it is another hypnotist's.
		if (currentDepth() <= exact.plantedDepth) {
			return collisionRateLimited() ? COLLISION_FLAT : "[trigger] Refused — they are not deep enough for you to take that word.";
		}
		if (isHolding(exact)) {
			return "[trigger] Refused — that word is holding them right now and can't be replaced until it lets go.";
		}
		return null; // override other (entitled)
	}
	// No exact match. Containment either way is still a collision, and never overrides — he
	// named something else, so there is nothing he has a claim to.
	const overlap = existing.filter((t) => phrase.includes(t.phrase) || t.phrase.includes(phrase));
	if (!overlap.length) return null;
	// If one of the overlaps is HIS OWN, say so plainly — his word, no leak, and the genuinely
	// useful case. Otherwise the default names nothing.
	const own = overlap.find((t) => t.installedBy === sender);
	if (own) {
		return `[trigger] Your own "${own.phrase}" already overlaps this — pick a word that doesn't run into it.`;
	}
	return collisionRateLimited() ? COLLISION_FLAT : COLLISION_VAGUE;
}

/** A new "your trigger word is X" arriving mid-recording RENAMES the trigger being built,
 * keeping the actions already recorded. It used to restart from scratch and silently discard
 * them — saying the start phrase twice should never cost the work. The commit-time collision
 * flow leans on this too: a phrase taken out from under you between start and save can be
 * renamed without re-recording. */
export function renameRecording(sender: number, phrase: string, isHolding: (t: Trigger) => boolean = () => false): void {
	if (!recording) return;
	// A delayed compulsion has no word to rename. Refused rather than silently converted, which
	// would turn "5 minutes after you wake" into a phrase trigger without saying so.
	if (recording.condition) {
		tellHypnotist(
			recording.hypnotistId,
			`[trigger] You are setting up ${recordingLabel()} — say "remember trigger" to keep it, or "forget the trigger", before starting another.`,
		);
		return;
	}
	if (phrase.length < MIN_PHRASE_LENGTH) {
		tellHypnotist(
			recording.hypnotistId,
			`[trigger] "${phrase}" is too short; a trigger phrase must be at least ${MIN_PHRASE_LENGTH} characters. Kept ${recordingLabel()}.`,
		);
		return;
	}
	const refusal = phraseAvailability(sender, phrase, isHolding);
	if (refusal) {
		tellHypnotist(recording.hypnotistId, `${refusal} Kept ${recordingLabel()}.`);
		return;
	}
	const old = recording.phrase;
	recording.phrase = phrase;
	log(`trigger recording renamed "${old}" -> "${phrase}"`);
	const kept = recording.actions.length;
	tellHypnotist(recording.hypnotistId, `[trigger] Renamed to "${phrase}"; ${kept === 1 ? "its 1 suggestion is" : `its ${kept} suggestions are`} kept.`);
}

/** Why this hypnotist may plant nothing here at all, or null: her permission, and who she lets use
 * lasting effects. Asked when setting up begins and again when it is saved, since either can be
 * changed in between. Her depth is not: what counts is how deep she was when it began. */
function plantingRefusal(hypnotistId: number): string | null {
	const features = getFeatures();
	if (!features.hypnoEnabled) return "they have not enabled Hypnosis.";
	if (!features.triggerControl) return 'they have not enabled "Triggers" in their Hypnosis Add-on settings.';
	const notTheirs = lastingRefusal("triggerControl", hypnotistId);
	return notTheirs ? `they don't let you plant triggers: ${notTheirs}.` : null;
}

/** Begin recording. Returns a message to show the subject, or "" if not allowed. */
export function beginRecording(
	hypnotistId: number,
	hypnotistName: string,
	phrase: string,
	isHolding: (t: Trigger) => boolean = () => false,
	condition?: TriggerCondition,
): string {
	const refuse = (why: string): string => {
		log(`trigger plant refused: ${why}`);
		tellHypnotist(hypnotistId, `[trigger] Refused — ${why}`);
		return "";
	};
	// A delayed compulsion (Build 6) passes every gate below except the two about a WORD: it has
	// none, so neither the length floor nor phrase uniqueness applies. Depth, permission and the
	// ghost floor apply in full — it outlives the session exactly as a phrase trigger does.
	if (condition) phrase = "";
	// Refusals say plainly what's wrong rather than staying in fiction. A blocked trigger
	// is almost always a SETUP problem — an unchecked box, not enough trust — and
	// atmospheric text for that just leaves you guessing, which is exactly what happened
	// the first time this shipped.
	// Who, then depth — see the gate note above. In that order, so a refusal never sends someone off
	// to take her deeper for nothing.
	const notAllowed = plantingRefusal(hypnotistId);
	if (notAllowed) return refuse(notAllowed);
	const tooShallow = depthRefusal("triggerControl");
	if (tooShallow) return refuse(`planting a trigger ${tooShallow}. Take them deeper first.`);
	if (!condition && phrase.length < MIN_PHRASE_LENGTH) {
		return refuse(`"${phrase}" is too short; a trigger phrase must be at least ${MIN_PHRASE_LENGTH} characters.`);
	}
	const plantedDepth = currentDepth();
	// A trigger's firing strength IS its planted depth (see triggerStrength). Planted below the
	// ghost threshold it is born dead — it can never fire more than a vague pull. That only
	// happens when the triggerControl depth gate has been set low enough to plant at Drifting;
	// refuse it here rather than silently save something that will never work. DW hit exactly this
	// (planted at 0, fired nothing but flavour), 2026-09-15.
	if (plantedDepth < TRIGGER_GHOST_THRESHOLD) {
		return refuse("at this depth a trigger is too faint to ever fire (it would be a ghost). Take them deeper first.");
	}
	// Uniqueness last, once we know the plant is otherwise allowed. Refusal wording is
	// disclosure-safe (see phraseAvailability); null means proceed, override included.
	const unavailable = condition ? null : phraseAvailability(hypnotistId, phrase, isHolding);
	if (unavailable) {
		log(`trigger plant refused: phrase "${phrase}" is unavailable`);
		tellHypnotist(hypnotistId, unavailable); // framed already: it is not always "Refused"
		return "";
	}
	recording = {
		hypnotistId,
		hypnotistName,
		phrase,
		actions: [],
		asked: {},
		plantedDepth,
		condition,
		lineFrom: 0,
		prevLineFrom: 0,
	};
	log(`recording ${recordingLabel()} for ${hypnotistName}`);
	tellHypnotist(
		hypnotistId,
		`[trigger] Recording ${recordingLabel()}: say what it does, then "remember trigger" (or "forget the trigger" to cancel).`,
	);
	// The subject gets atmosphere with no phrase in it — see tellHypnotist.
	return "Something is being set aside in you. You let it happen.";
}

/** The action id for an instant drop into trance. Not a suggestion — nothing to apply live, since
 * the subject is already under while it is planted — so it lives here rather than in SUGGESTIONS. */
export const DROP_ACTION = "trance-drop";

/** Words a trigger makes the subject say (v0.90.0, Build 5). Stored as `say:<times>:<text>`. The
 * text is kept as the hypnotist typed it, case and punctuation included, because it is spoken
 * back verbatim; it may itself contain colons, so it is everything after the SECOND colon. */
export const SAY_PREFIX = "say:";
/** A mantra repeats; past five it stops being a mantra and starts being spam. */
export const MAX_SAY_TIMES = 5;
/** BC's own cap is 1000 (ServerChatMessageMaxLength); a spoken trigger line is a sentence. */
export const MAX_SAY_LENGTH = 200;

export function sayActionId(text: string, times: number): string {
	const n = Math.max(1, Math.min(MAX_SAY_TIMES, Math.round(times) || 1));
	return `${SAY_PREFIX}${n}:${text.slice(0, MAX_SAY_LENGTH)}`;
}

export function parseSayAction(id: string): { times: number; text: string } | null {
	if (!id.startsWith(SAY_PREFIX)) return null;
	const rest = id.slice(SAY_PREFIX.length);
	const colon = rest.indexOf(":");
	if (colon < 0) return null;
	const times = Number(rest.slice(0, colon));
	const text = rest.slice(colon + 1);
	if (!text || !Number.isInteger(times) || times < 1) return null;
	return { times: Math.min(times, MAX_SAY_TIMES), text };
}

/** Record a suggestion instead of running it. Returns the message to show, or null if
 * we're not recording and the caller should run it normally. */
export function recordAction(id: string): string | null {
	if (!recording) return null;
	// Her hard limits (v1.50.0): never recorded. The hypnotist hears only that she won't.
	if (isHardLimited(id)) {
		tellHypnotist(recording.hypnotistId, `[trigger] Not recorded — ${HARD_LIMIT_WORDS}`);
		return "That is not something you will do.";
	}
	// Words to say: the permission and its depth, asked at planting exactly as a spoken suggestion
	// is asked before it is recorded, and again at firing (fireTrigger), as every action is.
	if (id.startsWith(SAY_PREFIX)) {
		if (!getFeatures().forcedSpeech) {
			tellHypnotist(recording.hypnotistId, '[trigger] Refused — they have not enabled "Made to Speak" in their settings.');
			return "Words gather in you, and go nowhere.";
		}
		const refusal = depthRefusal("forcedSpeech");
		if (refusal) {
			tellHypnotist(recording.hypnotistId, `[trigger] Refused — making them speak ${refusal}.`);
			return "Words gather in you, and go nowhere.";
		}
	}
	// A drop is the subject's to allow, and refused at planting as well as at firing: planting
	// something she has said no to, only to have it refuse every time, would be a silent failure
	// waiting to happen (rule 5). Refused plainly, with the setting named.
	if (id === DROP_ACTION) {
		if (getDropMode() === "off") {
			tellHypnotist(recording.hypnotistId, '[trigger] Refused — they have not allowed "Drop triggers" on their Triggers tab.');
			return "Something reaches for a door in you that stays shut.";
		}
		if (currentActions().includes(DROP_ACTION)) {
			tellHypnotist(recording.hypnotistId, "[trigger] Already recorded — this trigger drops them once per firing.");
			return "That is already there.";
		}
	}
	const into = currentActions();
	const inStep = !!recording.steps?.length;
	if ((inStep ? into.length : stepOneCount()) >= MAX_ACTIONS) {
		log(`trigger action ignored — already at the ${MAX_ACTIONS} action cap`);
		tellHypnotist(recording.hypnotistId, `[trigger] Ignored — already at the ${MAX_ACTIONS} action limit${inStep ? " for this step" : recording.choices ? ", choices included" : ""}.`);
		return "Nothing more will fit.";
	}
	into.push(id);
	log(`trigger ${recordingLabel()} now has ${into.length} action(s) in step ${currentStepNumber()}`);
	const step = inStep
		? ` (step ${currentStepNumber()}, ${stepStartWords(recording.steps![recording.steps!.length - 1])})`
		: recording.countOpen
			? ` (from the ${nth(recording.countOpen)} time on)`
			: recording.choiceOpen && recording.choices
				? ` (choice ${recording.choices.length})`
				: "";
	tellHypnotist(
		recording.hypnotistId,
		`[trigger] Recorded for ${recordingLabel()}${step}: ${describeAction(id)}.`,
	);
	return "That settles into place, waiting.";
}

/** Keep what a compulsion waits for on its trigger. Absent fields stay absent, so they are not stored. */
function keepCondition(condition: TriggerCondition, to: Trigger): void {
	for (const [field, value] of Object.entries(condition)) if (value !== undefined) Object.assign(to, { [field]: value });
	compulsionKind(condition.fireOn)?.begin?.(to, to.installedAt);
}

/** Commit. Returns a message for the subject. */
export function commitRecording(isHolding: (t: Trigger) => boolean = () => false): string {
	if (!recording) return "";
	// A list still open when it is kept closes here (said in the SAVED line).
	if (recording.choiceOpen) {
		const closed = endChoices();
		if (!recording.choices) tellHypnotist(recording.hypnotistId, `[trigger] ${closed}`);
	}
	const steps = (recording.steps ?? []).filter((st) => st.actions.length);
	// "Missy, then" said and nothing after it (v1.86.1): that step goes, and they are told.
	if (steps.length < (recording.steps?.length ?? 0)) tellHypnotist(recording.hypnotistId, `[trigger] The last step had nothing in it, so it was left out.`);
	if (!recording.actions.length && !recording.choices?.length && !recording.reactions?.length && !steps.length && !recording.atCount?.some((c) => c.actions.length)) {
		tellHypnotist(recording.hypnotistId, `[trigger] Nothing was recorded for ${recordingLabel()}, so nothing was saved.`);
		recording = null;
		return "Whatever it was, it comes to nothing.";
	}
	const notAllowed = plantingRefusal(recording.hypnotistId);
	if (notAllowed) {
		tellHypnotist(recording.hypnotistId, `[trigger] Not saved — ${notAllowed}`);
		log(`trigger not saved: ${notAllowed}`);
		recording = null;
		return "Whatever it was, it comes to nothing.";
	}
	// One always and two sometimes per act of hers (v1.97.0): someone else may have planted one meanwhile.
	const crowded = recording.condition && doesRefusal(recording.condition, recording.hypnotistId);
	if (crowded) {
		tellHypnotist(recording.hypnotistId, `[trigger] Not saved: ${crowded}.`);
		recording = null;
		return "Whatever it was, it comes to nothing.";
	}
	// Re-check uniqueness at commit: the window between starting and saving is real — another
	// hypnotist could have planted a colliding phrase while this one narrated. On a collision
	// now, HOLD the recording open so the recorded actions are not lost; he renames and commits.
	const unavailable = recording.condition ? null : phraseAvailability(recording.hypnotistId, recording.phrase, isHolding);
	if (unavailable) {
		tellHypnotist(
			recording.hypnotistId,
			`${unavailable} Say a different trigger word to rename this one — the ${recording.actions.length} suggestion(s) you recorded are kept.`,
		);
		return ""; // recording stays open
	}
	// A genuine displacement of SOMEONE ELSE'S trigger is a notable event for her — she loses
	// whatever she reinforced into the old one. Her own re-plant is maintenance and gets the
	// ordinary line; either way she is never told the word.
	const displaced =
		!recording.condition && listTriggers().some((t) => t.phrase === recording!.phrase && t.installedBy !== recording!.hypnotistId);
	const trigger: Trigger = {
		phrase: recording.phrase,
		actions: recording.actions.slice(),
		installedBy: recording.hypnotistId,
		installedByName: recording.hypnotistName,
		installedAt: Date.now(),
		plantedDepth: recording.plantedDepth,
		plantedChemical: false,
		reinforcedAt: Date.now(),
		firings: 0,
		key: recording.phrase,
	};
	// A delayed compulsion: no word, so a key of its own (design.md "Trigger Storage": the key is
	// what makes phrase-less triggers possible), and the condition copied across.
	const condition = recording.condition;
	if (condition) {
		trigger.key = `${condition.fireOn}:${recording.hypnotistId}:${trigger.installedAt}`;
		keepCondition(condition, trigger);
	}
	// What was asked for, within her settings; `notes` is whatever they changed about it, told to the
	// hypnotist plainly. The trigger works, just not quite as asked, and they cannot see her settings.
	// Random choices (v1.83.0): copied before the options, so a drop in a choice counts as one.
	if (recording.choices && recording.choices.length >= 2) trigger.choices = recording.choices.map((c) => c.slice());
	// Count steps (v1.85.0), before the options too: "the count starts over when you wake" needs to see them.
	const counted = (recording.atCount ?? []).filter((c) => c.actions.length).sort((a, b) => a.n - b.n);
	if (counted.length) trigger.atCount = counted.map((c) => ({ n: c.n, actions: c.actions.slice() }));
	const notes = storeOptions(trigger, recording.asked, herLimits(), allActions(trigger).includes(DROP_ACTION));
	// Delay chains (v1.43.0).
	if (steps.length) trigger.then = steps.map((st) => ({ ...st, actions: st.actions.slice() }));
	if (recording.holdMs) trigger.holdMs = recording.holdMs;
	if (recording.until) trigger.until = recording.until;
	if (recording.keep && steps.length) trigger.chainKeep = true;
	// Reactions (v1.16.13): each its own compulsion, gated on this word. The word carries one
	// react: id per reaction, which is what makes it hold while they are on.
	const reactions = recording.condition ? [] : (recording.reactions ?? []);
	const children: Trigger[] = reactions.map((r, i) => {
		const child: Trigger = {
			phrase: "",
			actions: r.actions.slice(),
			installedBy: trigger.installedBy,
			installedByName: trigger.installedByName,
			installedAt: trigger.installedAt,
			plantedDepth: trigger.plantedDepth,
			plantedChemical: trigger.plantedChemical,
			reinforcedAt: trigger.reinforcedAt,
			firings: 0,
			key: `react-${trigger.installedBy}-${trigger.installedAt}-${i}`,
		};
		keepCondition({ ...r.condition, gate: trigger.key }, child);
		if (trigger.expiresAt) child.expiresAt = trigger.expiresAt;
		trigger.actions.push(`${REACT_PREFIX}${child.key}`);
		return child;
	});
	// A chain as long as the blob can bear (v1.43.0, job7 8a): one message carries every setting, and
	// BC drops one that is too big. Then nothing changes, a trigger it would have replaced included
	// (v1.61.2: that one used to be lost), and the recording is kept, so it can be made shorter.
	const replacing = !condition && listTriggers().some((t) => t.key === trigger.key);
	if (!saveTriggers([trigger, ...children], trigger.then ? SETTINGS_SAFE_SIZE : undefined)) {
		tellHypnotist(
			trigger.installedBy,
			`[trigger] Not saved: they have so much planted that this chain would make their ECHS settings too big for BC to save.${replacing ? ` The "${trigger.phrase}" they already had stays as it was.` : ""} Take some steps out, or forget older triggers, then say "remember trigger" again.`,
		);
		return "";
	}
	const count = allActions(trigger).length;
	const options = describeOptions(trigger);
	log(`trigger committed: ${recordingLabel()} (${count} actions${options ? `; ${options}` : ""}) by ${trigger.installedByName}`);
	tellHypnotistWithList(
		trigger.installedBy,
		// v1.16.39 (review F9): in words, not ids and a number ("SAVED … 1 action(s): kneel. Planted at 80").
		`[trigger] Saved ${recordingLabel()}: ${[...(trigger.actions.length ? [trigger.actions.map(describeAction).join("; ")] : []), ...(trigger.choices ? [`each time ${choiceWords(trigger, describeAction)} (never the same twice in a row)`] : []), ...countWords(trigger, describeAction)].join("; and ")}. ` +
			`Planted at ${tierLabel(tierOf(trigger.plantedDepth))} depth. ` +
			(options ? `Options: ${options}. ` : "") +
			(trigger.holdMs ? `It holds for ${describeWait(trigger.holdMs)}. ` : "") +
			(trigger.until ? `It lets go when ${trigger.until.words}, or when its time is up. ` : "") +
			(trigger.then ? `Then ${describeChain(trigger).join("; then ")}. ` : "") +
			(trigger.chainKeep ? "The chain keeps going after they wake. " : "") +
			(condition ? `It fires ${describeConditionFor({ ...condition, ...(trigger.oneShot ? { oneShot: true as const } : {}) }, trigger.installedBy, "they")}.` : `Saying it will now fire them, in or out of trance.`) +
			(notes.length ? ` ${notes.join(" ")}` : ""),
	);
	recording = null;
	return displaced
		? "Something already set aside in you comes loose — and something new settles into the space it leaves."
		: "It settles somewhere you won't think to look for it.";
}
