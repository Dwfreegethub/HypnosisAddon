// The kinds of action a trigger can hold (v1.54.0, the action table).
//
// A trigger stores what it does as short ids: "say:2:I obey", "pet:cat:only", "see:naked",
// "touch:breasts", "act:Caress:thighs", or a suggestion's own id ("kneel"). Before this file, five
// functions in voice.ts (fireTrigger, applyActionById, undoActionById, undoHold, describeAction) each
// took an id apart with their own chain of prefix checks, and every new kind had to be added to all
// of them by hand. Each kind now says here, once, which ids it reads, how it reads in words, how it is
// put back after a reload or a carry, and how it lets go. An id no kind reads is a suggestion's, which
// voice.ts hands over (registerSuggestionActions): this file must not import voice.ts.
//
// Firing (v1.54.1): each kind's `fire` says what fireTrigger needs to know: the permission and
// whether the trigger's strength must reach its depth, whether it holds her or is a one-off, and the
// paced steps it adds. fireTrigger (voice.ts) keeps what is around them: the drop, hard limits, the
// pacing, the auto-release, saving. Speaking for her is voice.ts's, so it comes in the FireContext.
//
// Import rule: this module imports trigger-record.ts, so trigger-record.ts gets describeAction by registration
// (registerActionDescriber) rather than importing it. That also ends the old triggers.ts <-> voice.ts
// import cycle.

import { listTriggers, type Trigger, type FeatureToggles } from "./storage";
import { log } from "./log";
import { tellPlayer } from "./notify";
import { announce } from "./flavor";
import { depthAllows } from "./depth";
import { heldByUs } from "./effects";
import { DROP_ACTION, REACT_PREFIX, parseSayAction, registerActionDescriber } from "./trigger-record";
import { describeConditionFor } from "./trigger-conditions";
import type { TriggerCondition } from "./compulsion-kinds";
import { parsePhantomId, describePhantom, feelPhantom } from "./phantom";
import { parsePetId, describePet, applyPet, releasePet, petLine } from "./pet-speech";
import { parseMustSayAction, describeMustSay, requireSay } from "./must-say";
import { parseMantraId, describeMantra, startMantra, stopMantra, currentMantra, sameMantra } from "./mantra";
import { parseRuleId, describeRule, applyRule, removeRule, ruleLine, currentRules } from "./speech-rules";
import { carrierId, isCarried } from "./carry";
import { REAL_ACTION, makeReal, unmakeReal, bindingsShown, realTook } from "./feel-real";
import { parseSeeId, describeSee, seeLine, SEE_PREFIX } from "./see";
import { showSee, clearIllusion, undoSee, alreadyWorn } from "./illusion";
import { parseActId, BARE_ACTS, activityWord, performActivityAction, failActivityAction } from "./voice-activities";
import { BODY_PARTS, setBodyPartBlocked, setAllSelfTouchBlocked } from "./selftouch";
import { registerCarryHandlers } from "./carry";
import { getFeatures } from "./storage";

/** What a firing trigger hands each kind's steps. */
export interface FireContext {
	trigger: Trigger;
	/** The trigger's strength: the depth it fires at. */
	strength: number;
	/** Say words for her, as "you will say" does (voice.ts). */
	speak: (text: string) => void;
}

/** How a kind fires. fireTrigger checks the gate, counts it, and paces the steps. */
export interface FireSpec {
	/** The permission it needs when it fires. Absent: no gate up front (it checks in its step). */
	gate?: keyof FeatureToggles;
	/** False: the permission alone, not the trigger's strength (self-touch blocks). Default true. */
	strengthGated?: boolean;
	/** True: it grips her, so it arms the auto-release. False: a one-off (a compel). */
	holds: boolean;
	/** A reaction the word switches on (counted for "something in you switches on"). */
	reaction?: boolean;
	/** The name in the log; the id by default. */
	logAs?: string;
	/** False: an id this version cannot read, skipped quietly before the gate (not logged or
	 * counted as too weak). Default: usable. */
	usable?: (id: string) => boolean;
	/** The paced steps, or null to skip it quietly (an id this version cannot use). */
	steps: (id: string, ctx: FireContext) => (() => void)[] | null;
}

/** One kind of trigger action. */
export interface ActionKind {
	/** For the log and the tests. */
	name: string;
	/** Is this id one of ours? The kinds are tried in table order; the first that says yes has it. */
	match: (id: string) => boolean;
	/** The id in words, for the trigger list and the hypnotist ("you say "I obey" 2 times"). */
	describe: (id: string) => string;
	/** Put a held one back (a carried suggestion after waking, a reload). Absent: nothing to put back. */
	reapply?: (id: string) => void;
	/** Let a held one go. Absent: it held nothing (a one-off, like saying the words). */
	undo?: (id: string) => void;
	/** How it fires. Absent: firing skips it (the drop, which fireTrigger does first). */
	fire?: FireSpec;
}

/** Self-touch "touch:<part>" or "touch:all": the body-part ids carry their parameter in the id,
 * since the pattern library can't hold a per-part entry for all 26 of them. */
function setTouch(id: string, on: boolean): void {
	const word = id.slice("touch:".length);
	if (word === "all") setAllSelfTouchBlocked(on);
	else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], on);
}

/** In this order. The ids do not overlap, but this keeps describeAction's old order exactly. */
export const ACTION_KINDS: ActionKind[] = [
	{
		name: "touch",
		match: (id) => id.startsWith("touch:"),
		describe: (id) => {
			const word = id.slice("touch:".length);
			return word === "all" ? "you cannot touch yourself" : `you cannot touch your ${word}`;
		},
		reapply: (id) => setTouch(id, true),
		undo: (id) => setTouch(id, false),
		fire: {
			gate: "selfTouchControl",
			strengthGated: false,
			holds: true,
			steps: (id) => {
				const word = id.slice("touch:".length);
				if (word !== "all" && !BODY_PARTS[word]) return null;
				return [
					() => {
						setTouch(id, true);
						// A trigger fires with no spoken instruction behind it, so the subject has no idea
						// which part was just closed off. Saying so would hand them what the trigger does.
						announce(word === "all" ? "selftouch-applied" : "restriction-settles");
					},
				];
			},
		},
	},
	{
		name: "drop",
		match: (id) => id === DROP_ACTION,
		describe: () => "you drop straight into trance",
	},
	{
		// The reactions a word switches on (v1.16.13). Letting go of them is undoHold's (voice.ts):
		// it ends the reaction trigger itself, which needs the trigger timers that live there.
		name: "react",
		match: (id) => id.startsWith(REACT_PREFIX),
		describe: (id) => {
			const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
			if (!r) return "a reaction that is gone";
			const what = describeConditionFor({ ...(r as TriggerCondition), gate: undefined }, r.installedBy, "you");
			return `while it holds you, ${what}: ${r.actions.map(describeAction).join("; ")}`;
		},
		// It holds, so the reactions have a time to be on in, and is undone when the word lets go.
		// Nothing to apply now.
		fire: {
			holds: true,
			reaction: true,
			steps: (id) => (listTriggers().some((t) => t.key === id.slice(REACT_PREFIX.length)) ? [] : null),
		},
	},
	{
		name: "say",
		match: (id) => parseSayAction(id) !== null,
		describe: (id) => {
			const say = parseSayAction(id)!;
			return `you say "${say.text}"${say.times > 1 ? ` ${say.times} times` : ""}`;
		},
		// A one-off. Each repetition is its own paced step, so a mantra is said, not pasted.
		fire: {
			gate: "forcedSpeech",
			holds: false,
			logAs: "say",
			steps: (id, ctx) => {
				const say = parseSayAction(id)!;
				return Array.from({ length: say.times }, () => () => ctx.speak(say.text));
			},
		},
	},
	{
		name: "phantom",
		match: (id) => parsePhantomId(id) !== null,
		describe: (id) => describePhantom(parsePhantomId(id)!),
		// A one-off, under Arousal & Orgasm (v1.19.0).
		fire: {
			gate: "arousalControl",
			holds: false,
			steps: (id) => {
				const phantom = parsePhantomId(id)!;
				return [
					() => {
						if (getFeatures().arousalControl) feelPhantom(phantom);
					},
				];
			},
		},
	},
	{
		name: "pet",
		match: (id) => parsePetId(id) !== null,
		describe: (id) => describePet(parsePetId(id)!),
		reapply: (id) => {
			const pet = parsePetId(id)!;
			if (getFeatures().speechRestriction) applyPet(pet.animal, pet.level);
		},
		undo: () => releasePet(),
		// A hold, under Speech Restriction, at its depth (v1.40.0).
		fire: {
			gate: "speechRestriction",
			holds: true,
			steps: (id) => {
				const pet = parsePetId(id)!;
				return [
					() => {
						if (getFeatures().speechRestriction && applyPet(pet.animal, pet.level)) tellPlayer(petLine(pet));
					},
				];
			},
		},
	},
	{
		// Speech rules (v1.75.0): a hold, under Speech Restriction, at its depth. Who set it is whose
		// whispers it covers: the trigger's planter, or whoever carried it past the wake.
		name: "speech-rule",
		match: (id) => parseRuleId(id) !== null,
		describe: (id) => describeRule(parseRuleId(id)!),
		reapply: (id) => {
			const r = parseRuleId(id)!;
			const had = currentRules().find((x) => x.kind === r.kind && x.text.toLowerCase() === r.text.toLowerCase());
			if (getFeatures().speechRestriction) applyRule(r.kind, r.text, had?.from ?? (isCarried(id) ? carrierId() : null));
		},
		undo: (id) => {
			removeRule(parseRuleId(id)!);
		},
		fire: {
			gate: "speechRestriction",
			holds: true,
			steps: (id, ctx) => {
				const r = parseRuleId(id)!;
				return [
					() => {
						if (!getFeatures().speechRestriction) return;
						applyRule(r.kind, r.text, ctx.trigger.installedBy);
						tellPlayer(ruleLine(r));
					},
				];
			},
		},
	},
	{
		name: "must-say",
		match: (id) => parseMustSayAction(id) !== null,
		describe: (id) => describeMustSay(parseMustSayAction(id)!),
		fire: {
			gate: "forcedSpeech",
			holds: false,
			logAs: "must-say",
			steps: (id, ctx) => {
				const must = parseMustSayAction(id)!;
				return [
					() => {
						if (getFeatures().forcedSpeech) requireSay(ctx.trigger.installedBy, must.text, must.times);
					},
				];
			},
		},
	},
	{
		// A mantra (v1.92.0, mantra.ts): said for her on a clock, under Made to Speak. A hold: it lasts as
		// long as the trigger holds, and carries past the wake. One at a time, so a new one replaces it.
		name: "mantra",
		match: (id) => parseMantraId(id) !== null,
		describe: (id) => describeMantra(parseMantraId(id)!),
		reapply: (id) => {
			const m = parseMantraId(id)!;
			const had = currentMantra();
			if (had && sameMantra(had, m)) return;
			if (getFeatures().forcedSpeech) startMantra(m.text, m.minutes, isCarried(id) ? carrierId() : null, false);
		},
		undo: (id) => {
			const had = currentMantra();
			if (had && sameMantra(had, parseMantraId(id)!)) stopMantra();
		},
		fire: {
			gate: "forcedSpeech",
			holds: true,
			logAs: "mantra",
			steps: (id, ctx) => {
				const m = parseMantraId(id)!;
				return [
					() => {
						if (getFeatures().forcedSpeech) startMantra(m.text, m.minutes, ctx.trigger.installedBy);
					},
				];
			},
		},
	},
	{
		name: "real",
		match: (id) => id === REAL_ACTION,
		describe: () => "the bindings feel real",
		reapply: () => {
			// Put back as carried: permission only. Its depth was asked when it was said.
			const f = getFeatures();
			if (bindingsShown()) makeReal((k) => (f[k] ? null : "not enabled"));
		},
		undo: () => unmakeReal(),
		// "The ropes feel real" (v1.22.0): each kind of item under its own permission at the trigger's
		// strength, checked in the step, so no gate up front.
		fire: {
			holds: true,
			steps: (_id, ctx) => [
				() => {
					if (!bindingsShown()) return;
					const now = getFeatures();
					const r = makeReal((k) => (!now[k] ? "not enabled" : depthAllows(k, ctx.strength) ? null : "too weak a trigger"));
					if (realTook(r)) tellPlayer("The bindings stop being a picture. They hold you.");
				},
			],
		},
	},
	{
		// Any "see:" id lets go of the illusion, even one this version cannot read.
		name: "see",
		match: (id) => id.startsWith(SEE_PREFIX),
		describe: (id) => {
			const seen = parseSeeId(id);
			return seen ? describeSee(seen) : id;
		},
		reapply: (id) => {
			const see = parseSeeId(id);
			if (see && getFeatures().illusionControl) showSee(see);
		},
		undo: (id) => {
			const see = parseSeeId(id);
			if (see) undoSee(see);
			else clearIllusion();
		},
		// A hold, under Illusions, at its depth (v1.21.0).
		fire: {
			gate: "illusionControl",
			holds: true,
			usable: (id) => parseSeeId(id) !== null,
			steps: (id) => {
				const see = parseSeeId(id)!;
				return [
					() => {
						if (getFeatures().illusionControl && !alreadyWorn(see) && showSee(see)) tellPlayer(seeLine(see));
					},
				];
			},
		},
	},
	{
		name: "act",
		match: (id) => id.startsWith("act:"),
		describe: (id) => {
			const { base, times } = parseActId(id);
			const suffix = times > 1 ? ` ${times} times` : "";
			if (base === "act:vague") return `you touch yourself somewhere${suffix}`;
			if (base === "act:genital") return `you touch yourself between your legs${suffix}`;
			if (base === "act:sip") return `you take a sip of your drink${suffix}`;
			if (base.startsWith("act:bare:")) {
				const key = base.slice("act:bare:".length);
				return `${BARE_ACTS.find((a) => a.key === key)?.say ?? `you ${key}`}${suffix}`;
			}
			const [, activity, word] = base.split(":");
			return `you ${activityWord(activity)} your ${word ?? "body"}${suffix}`;
		},
		// A real BC activity she is made to do on herself: a one-off. Gated by the trigger's STRENGTH
		// like everything else, not by permission alone: a faded trigger loses its compels with the
		// rest (DW, 2026-09-15). A repeat ("*3") is that many steps, each paced and each re-checked
		// (v0.92.0) on its OWN tick: a restraint, a belt or an untick can land between steps, and
		// ActivityRun validates nothing. No announce: ActivityRun's room message is the feedback.
		fire: {
			gate: "compelActivity",
			holds: false,
			steps: (id, ctx) =>
				Array.from({ length: parseActId(id).times }, () => () => {
					if (!getFeatures().compelActivity) {
						log(`trigger "${ctx.trigger.phrase}": ${id} dropped mid-pace — compelActivity revoked`);
						return;
					}
					if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
						log(`trigger "${ctx.trigger.phrase}": ${id} dropped mid-pace — a real restraint has them frozen`);
						return;
					}
					// As with a pose: a compulsion goes off with nobody asking, so the room sees no try then.
					if (!performActivityAction(id) && !ctx.trigger.fireOn) failActivityAction(id);
				}),
		},
	},
];

/** The suggestion table's part, handed over by voice.ts (which owns SUGGESTIONS). */
export interface SuggestionActions {
	describe: (id: string) => string | undefined;
	reapply: (id: string) => void;
	undo: (id: string) => void;
}
let suggestions: SuggestionActions | null = null;
export function registerSuggestionActions(actions: SuggestionActions): void {
	suggestions = actions;
}

/** The kind that reads this id, or null for a suggestion's id (or one nothing knows). */
export function kindOf(id: string): ActionKind | null {
	return ACTION_KINDS.find((k) => k.match(id)) ?? null;
}

/** A stored action id in words, for the detail view. A suggestion reads as its first help
 * example ("you cannot move"), which is by construction a phrase that means it. */
export function describeAction(id: string): string {
	const kind = kindOf(id);
	if (kind) return kind.describe(id);
	return suggestions?.describe(id) ?? id;
}

/** Put one held action back: carry's re-apply after waking, and a reload. */
export function reapplyAction(id: string): void {
	const kind = kindOf(id);
	if (kind) kind.reapply?.(id);
	else suggestions?.reapply(id);
}

/** Let one held action go: carry's undo, and a trigger letting go. */
export function undoAction(id: string): void {
	const kind = kindOf(id);
	if (kind) kind.undo?.(id);
	else suggestions?.undo(id);
}

// Registered at module load, so neither carry.ts nor trigger-record.ts imports this file (or voice.ts).
registerCarryHandlers(reapplyAction, undoAction);
registerActionDescriber(describeAction);
