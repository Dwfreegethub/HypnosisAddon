import { log, isTestingMode } from "./log";
import { displayNameOf, nameOrNumber, roomCharacter } from "./names";
import { tellPlayer } from "./notify";
import { compulsionAct, actMatches } from "./compulsion-acts";
import { type ChainStep, stepRefusal, describeWait } from "./chain";
import { describeClock, nextSlot, CLOCK_LATE_MS } from "./clock";
import { isHardLimited, HARD_LIMIT_WORDS } from "./hard-limits";
import {
	getFeatures,
	listTriggers,
	saveTrigger,
	forgetTrigger,
	updateTriggers,
	isReactionOf,
	getTriggerDecayRate,
	getTriggerScope,
	getTriggerLifespan,
	getDropMode,
	ownChainLimits,
	settingsSize,
	SETTINGS_SAFE_SIZE,
	Trigger,
	TriggerScope,
	TRIGGER_SCOPE_KEYS,
} from "./storage";
import { isSessionActiveWith } from "./session";
import { allowedByLadder } from "./ladder";
import { depthRefusal, deeperHint, depthAllows, currentDepth, currentDepthEarned, tierOf, tierLabel } from "./depth";
import { sendHiddenMessage, registerHiddenHandler } from "./messaging";
import { onTeardown, onWake, onTotalStop } from "./teardown";
import { plantedEntriesFor, receivePlanted, receiveFound } from "./planted";

/** Setup feedback goes to the HYPNOTIST, not the subject.
 *
 * It's the hypnotist who needs to know recording started, what was captured and that it
 * saved — they're the one driving. Sending it to the subject was backwards, and worse, it
 * showed them the trigger phrase, which the design doc explicitly wants hidden ("trigger
 * words can be hidden from the subject entirely"). A subject who can read their own
 * trigger word can simply avoid reacting to it. */
export function tellHypnotist(hypnotistId: number, text: string): void {
	if (heldNotes) heldNotes.push({ id: hypnotistId, text });
	else sendHiddenMessage({ type: "trigger-status", text }, hypnotistId);
}

/** The same, when what they planted just changed: their list goes along, for their notes
 * (planted.ts says why it rides on this message). */
export function tellHypnotistWithList(hypnotistId: number, text: string): void {
	if (heldNotes) heldNotes.push({ id: hypnotistId, text, list: true });
	else sendHiddenMessage({ type: "trigger-status", text, planted: plantedEntriesFor(hypnotistId) }, hypnotistId);
}

// Held notices (v1.16.33, UI lab review F2). A compulsion line begins recording before it knows
// whether what follows can be kept, so "RECORDING..." and "Noted..." went out and were then
// contradicted by "Nothing after that could be kept". The condition handler holds the notices while
// it tries and sends them only if it worked. The handler that holds always releases (try/finally).
export type HeldNote = { id: number; text: string; list?: true };
let heldNotes: HeldNote[] | null = null;
/** Start holding hypnotist notices instead of sending them. */
export function holdHypnotistNotes(): void {
	heldNotes = [];
}
/** Stop holding, and hand back what was held (unsent). */
export function takeHeldNotes(): HeldNote[] {
	const held = heldNotes ?? [];
	heldNotes = null;
	return held;
}
/** Send held notices, in order. */
export function sendHeldNotes(notes: HeldNote[]): void {
	for (const n of notes) (n.list ? tellHypnotistWithList : tellHypnotist)(n.id, n.text);
}

/** Something that may take a subject's notice before it is shown (v1.53.0: group.ts gathers its
 * group's replies into one line). Registered rather than imported, so this file needs nothing back. */
let statusFilter: ((sender: number, text: string) => boolean) | null = null;
export function registerStatusFilter(fn: (sender: number, text: string) => boolean): void {
	statusFilter = fn;
}

/** The hypnotist's side: show status their subject sent us. */
export function installTriggers(): void {
	registerHiddenHandler("trigger-status", (sender, message) => {
		const text = typeof message.text === "string" ? message.text : "";
		// v1.16.39 (review F9): the "[trigger] " / "[trance] " tag came out as "[[trigger] …]", since
		// tellPlayer brackets the line itself. Dropped here, so an older subject's notices read the same.
		const shown = text.replace(/^\[(?:trigger|trance)\]\s*/, "");
		if (shown && !statusFilter?.(sender, shown)) tellPlayer(shown);
		if (message.planted !== undefined) receivePlanted(sender, nameOrNumber(roomCharacter(sender), sender), message.planted);
		// What a probe found (v1.30.0). Rides on this message too, so an older ECHS shows the words
		// and ignores the rest (planted.ts says why there are no new message types for this).
		if (message.found !== undefined) receiveFound(sender, nameOrNumber(roomCharacter(sender), sender), message.found);
	});

	// TESTING ONLY. Registered unconditionally — it has to already exist when you enter the
	// testing room — but `ageTriggers` below refuses unless testing mode is live, so outside the
	// room a stray message only gets a refusal back. This one WRITES, which is why its gate is
	// the sharp one: an ungated version would let anyone in the room age somebody's triggers to
	// nothing, which is the opposite of what the decay clock is for.
	//
	// It exists so the bot can drive the decay scenario. Eight steps, of which only the first
	// happens on a timescale a person can sit through: see ageTriggers below.
	registerHiddenHandler("test-age", (sender, message) => {
		const days = Number(message.days ?? 1);
		const index = message.index == null ? undefined : Number(message.index);
		const result = ageTriggers(days, index);
		// BOTH SIDES ARE TOLD, because neither can see the other's screen. A silent
		// success here would be indistinguishable from a message that never arrived,
		// which is the defect this codebase has fixed in three other places already.
		if (result.refusal) {
			tellHypnotist(sender, `[trigger] Aging refused — ${result.refusal}.`);
			return;
		}
		tellHypnotist(
			sender,
			`[trigger] Aged ${result.aged} trigger(s) by ${days} day(s). ${result.lines.join("  |  ")}`,
		);
		// The subject is told too. Nothing may happen to their triggers unseen, and a
		// testing affordance is not an exception to that.
		const who = nameOrNumber(roomCharacter(sender), sender);
		tellPlayer(`TESTING: ${who} aged ${result.aged} trigger(s) by ${days} day(s).`);
		result.lines.forEach(tellPlayer);
	});
}

// Persistent triggers: a word planted during a trance that fires afterwards.
//
// The flow DW described, and why each piece is where it is:
//
//   "Missy, your trigger word is sleepy time"   -> starts recording
//   "Missy, you cannot move"                    -> recorded, NOT executed
//   "Missy, you cannot speak"                   -> recorded
//   "Missy, remember trigger"                   -> committed
//   ...later, out of trance...
//   "sleepy time"                               -> both actions fire
//
// Recording does NOT execute. Setting a "you cannot move" trigger would otherwise freeze
// the subject in the middle of setting it up, which is both confusing and something the
// hypnotist then has to undo before continuing.
//
// THREE GATES, and they're deliberately different from everything else in the add-on:
//
// 1. Planting needs DEPTH — the tier set for `triggerControl`, Deep by default — measured
//    against depthEARNED rather than the full depth. The design doc is explicit that the
//    arousal/drug chemical floor must never reach persistent features no matter how high the
//    Stranger ceiling goes: a trigger outlives the state that created it, so it cannot be
//    bought with arousal. Under the depth model that is the earned/full split rather than a
//    trust-vs-access one, but it is the same rule and it protects the same thing.
// 2. Each action re-checks its OWN permission when the trigger fires, not when it was
//    planted. Revoking movement permission has to disarm the movement half of a trigger
//    planted last week.
// 3. A trigger fires only for the person who installed it. The doc lists wider scopes
//    (per-list, trust-threshold, anyone) as future work; installer-only is the safe start.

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

// --- Reinforcement and decay -------------------------------------------------------------
//
// The doc's rule, in four parts: the clock runs from the last reinforcement; a re-induction
// by the installer resets it; FIRING the trigger only slows it; and a trigger planted deep
// decays more slowly than one planted shallow.
//
// Lazy, on read, exactly like trust decay in storage.ts — nothing to schedule, nothing to
// miss while the game is closed, correct across reloads on its own. The difference is that
// trust charges a counter and writes back; strength here is DERIVED, so reading it is free
// and only pruning writes.

/** Strength lost per day at each setting, in depth points, before the tier discount and before
 * the acceleration below.
 *
 * RETUNED IN v0.62.0, by a factor of about twenty. The first numbers were picked to feel
 * conservative and were simply wrong: "very fast" gave a Blank-planted trigger twenty-one days,
 * which is not a fast anything. DW's reading is the one these are built to now — **very fast
 * should be a few hours, and about a day for something planted at the top**:
 *
 *              very slow    slow   typical    fast   very fast
 *   Drifting        1.8d     15h        6h      3h          1h
 *   Yielding        3.9d    1.5d       14h      7h          2h
 *   Entranced       8.4d    3.5d      1.5d     17h          5h
 *   Deep           14.7d    6.7d      3.1d    1.5d         12h
 *   Blank          23.7d   11.6d      5.7d    2.9d         24h
 *
 * Read that as "planted now, never used, never reinforced — gone by". Each step is roughly
 * half the one before, so the dial has five distinguishable positions rather than three usable
 * ones and a pair nobody would pick. Deep is the reference row: it is the tier planting
 * requires by default, so it is what somebody actually experiences.
 *
 * The old scale is not preserved anywhere. It was never shipped to anyone and nobody has a
 * trigger planted under it. */
const TRIGGER_DECAY_PER_DAY: Record<string, number> = {
	never: 0,
	veryslow: 5,
	slow: 15,
	typical: 40,
	fast: 90,
	veryfast: 300,
};

/** Neglect compounds: the loss is `rate x days x (1 + days/GRACE)`, so a trigger left alone
 * sheds points faster the longer it is left alone.
 *
 * WHY THIS SHAPE, and not the exponential curve it is easy to reach for first. A true
 * exponential DEcelerates — it drops fast, then trails a long thin tail that never quite
 * reaches zero. That is a decent model of human forgetting and the wrong model for this
 * mechanic: it would leave every neglected trigger loitering at strength 4 forever, which is
 * plant-and-forget wearing a different hat. The whole reason decay exists is the doc's
 * "creates an ongoing relationship mechanic", and a deadline is what creates one.
 *
 * WHERE IT ACTUALLY BITES, which is not where you would guess. At the fast settings it changes
 * nothing measurable — a trigger set to "very fast" is gone in hours, long before fourteen days
 * of compounding mean anything. It earns its keep at the slow end, where the straight line runs
 * away: Blank at "very slowly" is 64 days linear against 24 here. Without it, the two slowest
 * settings are indistinguishable from Never for any relationship that has a pause in it.
 *
 * Fourteen days because that is roughly the longest gap the slowest setting should tolerate. */
const DECAY_GRACE_DAYS = 14;

/** Planted deeper, held longer. Multiplies the per-day loss above, so Blank fades at a
 * quarter the rate of Drifting — "harder to plant, harder to lose". */
const TIER_HOLD: Record<string, number> = {
	drifting: 1,
	yielding: 0.8,
	entranced: 0.6,
	deep: 0.4,
	blank: 0.25,
};

/** The fixed rate for a chemically seeded trigger. Not multiplied by the tier and not read
 * from the setting: the doc is explicit that the shortcut's price cannot be configured away,
 * and a rate the subject could turn down would make the tradeoff decorative.
 *
 * Between "fast" and "very fast", and with no tier discount at all — so a trigger bought with
 * arousal at Deep is gone in about nine hours where an earned one at the same tier and the same
 * setting would have days. That is the trade stated in the design doc, priced. */
const CHEMICAL_DECAY_PER_DAY = 150;

/** What one firing buys back, as a fraction of THAT TRIGGER'S OWN lifetime.
 *
 * It was a flat 0.25 days, and a flat number cannot work here any more. Lifetimes now span from
 * forty minutes to a month, so a quarter of a day is a rounding error at one end of the dial and
 * immortality at the other — two firings would have outrun "very fast" completely, which is the
 * setting most likely to be used with a trigger that gets fired a lot.
 *
 * Passive reinforcement "slows decay but does not reset the clock", so this credits elapsed time
 * rather than moving `reinforcedAt`. */
const FIRING_CREDIT_FRACTION = 0.06;
/** Ceiling on that credit. Without it, a trigger fired often enough would never decay at all,
 * which is the plant-and-forget mechanic the decay system exists to remove — just with extra
 * steps. At half a lifetime, steady use buys about 50% more time and no more: use can hold
 * something at the edge; only a re-induction brings it back. */
const MAX_FIRING_CREDIT_FRACTION = 0.5;

/** Below this a trigger is a vague pull and nothing more — it fires flavour, applies no
 * action, and says so to nobody. The doc's "far enough gone, it produces just a vague pull". */
export const TRIGGER_GHOST_THRESHOLD = 10;

/** How strong a trigger is right now, 0-100, on the same scale as trance depth.
 *
 * This IS its effective depth when it fires: a Deep trigger faded to 45 reaches only what
 * Yielding reaches, so its deeper actions stop landing while the shallow ones still do. */
export function triggerStrength(t: Trigger): number {
	// A trigger planted at zero (or negative) depth has no strength to decay — return 0 before
	// the maths, not just for tidiness: lifeDays(0) is Infinity, and on the FIRST fire the firing
	// credit is 0, so `0 * Infinity` below would make the result NaN. `NaN < GHOST_THRESHOLD` is
	// false, so the ghost guard in fireTrigger would be skipped that one time and the trigger's
	// ungated actions would fire once from a husk (exactly the "worked once, then went inert" bug
	// DW hit). Planting now refuses below the ghost threshold, so a saved trigger should never be
	// here — this keeps an older or edge-case zero-depth trigger honestly a ghost.
	if (t.plantedDepth <= 0) return 0;
	// A hard expiry ends it outright, whatever decay says: the two run side by side and the
	// trigger ends at whichever comes first (design.md, "Trigger Overhaul", decision 2). Reading
	// as zero strength means the prune below, and everything else that already understands a
	// faded trigger, handles it with no second path.
	if (isExpired(t)) return 0;
	const perDay = decayPerDayFor(t);
	if (perDay <= 0) return t.plantedDepth;
	const creditFraction = Math.min((t.firings ?? 0) * FIRING_CREDIT_FRACTION, MAX_FIRING_CREDIT_FRACTION);
	const days = Math.max(0, (Date.now() - t.reinforcedAt) / 86_400_000 - creditFraction * lifeDays(t.plantedDepth, perDay));
	return Math.max(0, Math.round(t.plantedDepth - perDay * days * (1 + days / DECAY_GRACE_DAYS)));
}

/** How long a trigger of this strength lasts at this rate, in days, if it is never fired.
 *
 * The decay curve solved for zero: `rate x d x (1 + d/GRACE) = strength`, which is an ordinary
 * quadratic in d. Two callers, and both of them need it because every timescale in this system
 * now spans three orders of magnitude — the firing credit, which has to mean the same thing at
 * both ends of the dial, and the wording that tells the player what a setting actually costs. */
export function lifeDays(strength: number, perDay: number): number {
	if (perDay <= 0 || strength <= 0) return Infinity;
	return (DECAY_GRACE_DAYS / 2) * (Math.sqrt(1 + (4 * strength) / (perDay * DECAY_GRACE_DAYS)) - 1);
}

/** "about 3 days", "about 12 hours" — a duration a player can act on. */
function describeDuration(days: number): string {
	if (!Number.isFinite(days)) return "never";
	const hours = days * 24;
	if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} minutes`;
	if (hours < 36) return `${Math.round(hours)} hours`;
	return `${days < 10 ? days.toFixed(1) : Math.round(days)} days`;
}

/** What a decay setting costs, said in time rather than in points.
 *
 * Measured on a DEEP planting because that is the tier planting requires by default, so it is
 * the row a player will actually meet. The dial was retuned in v0.62.0 precisely because the
 * labels alone ("Very fast") told nobody that they meant three weeks. */
export function describeDecayPace(rate: string = getTriggerDecayRate()): string {
	const perDay = (TRIGGER_DECAY_PER_DAY[rate] ?? 0) * TIER_HOLD.deep;
	if (perDay <= 0) return "never — planted triggers stay until they are forgotten";
	return `a Deep planting fades away in about ${describeDuration(lifeDays(60, perDay))}, unused and unreinforced`;
}

/** The same fact in the few words a canvas caption has room for. */
export function decayLifetimeText(rate: string = getTriggerDecayRate()): string {
	const perDay = (TRIGGER_DECAY_PER_DAY[rate] ?? 0) * TIER_HOLD.deep;
	if (perDay <= 0) return "A planted trigger stays until it is forgotten.";
	return `A Deep planting lasts about ${describeDuration(lifeDays(60, perDay))} if it is never used.`;
}

function decayPerDayFor(t: Trigger): number {
	if (t.plantedChemical) return CHEMICAL_DECAY_PER_DAY;
	const base = TRIGGER_DECAY_PER_DAY[getTriggerDecayRate()] ?? 0;
	return base * (TIER_HOLD[tierOf(t.plantedDepth)] ?? 1);
}

/** Faded to nothing, and gone. Called on every read of the list rather than on a timer, for
 * the same reason the strength is derived: there is no moment we are guaranteed to be running.
 *
 * A trigger currently HOLDING the subject is spared — letting a decay tick silently drop the
 * thing that is gripping someone would leave the grip applied with nothing left to release it,
 * which is the stranded-effect bug this codebase has fixed twice already. It goes on the next
 * read after it lets go. */
/** Is this trigger finished — used up, expired or faded to nothing — and no longer holding the
 * subject? Then it is no longer a trigger at all: it is pruned, and its word is no longer hidden
 * in chat (DW, 2026-09-25: option A — only live trigger words are concealed). */
export function triggerIsGone(t: Trigger, isHolding: (t: Trigger) => boolean): boolean {
	return (!!t.spent || triggerStrength(t) <= 0) && !isHolding(t);
}

export function pruneFadedTriggers(isHolding: (t: Trigger) => boolean): number {
	const all = listTriggers();
	// A spent one-shot goes the same way and under the same rule: only once it has let go.
	const dead = all.filter((t) => triggerIsGone(t, isHolding));
	if (!dead.length) return 0;
	for (const t of dead) {
		const why = t.spent ? "was used up" : isExpired(t) ? "has expired" : "has faded away entirely";
		log(`trigger "${t.phrase}" ${why} (planted ${t.plantedDepth}, by ${t.installedByName})`);
		forgetTrigger(t.key);
	}
	return dead.length;
}

/** Past its hard end. */
export function isExpired(t: Trigger, now: number = Date.now()): boolean {
	return typeof t.expiresAt === "number" && now >= t.expiresAt;
}

/** Can this trigger still go off? A spent one-shot and an expired trigger both linger in storage
 * while they are still holding the subject (so they can still be released), but neither fires. */
export function triggerCanFire(t: Trigger): boolean {
	return !t.spent && !isExpired(t);
}

/** A one-shot has fired: it will not fire again. Deleted at once if it is holding nothing;
 * otherwise it stays, spent, until it lets go — see `forgetIfSpent`. Deleting it while it holds
 * would strand its effects with nothing left to release them. */
export function markSpent(t: Trigger, holding: boolean): void {
	if (!t.oneShot) return;
	t.spent = true;
	if (holding) {
		updateTriggers();
		log(`one-shot trigger "${t.phrase}" is spent; kept until it lets go`);
		return;
	}
	forgetTrigger(t.key);
	log(`one-shot trigger "${t.phrase}" is spent and gone`);
}

/** The other half of markSpent: a spent one-shot that has just let go is removed. */
export function forgetIfSpent(t: Trigger): void {
	if (!t.spent) return;
	forgetTrigger(t.key);
	log(`one-shot trigger "${t.phrase}" let go and is gone`);
}

/** Does this line fire this trigger? Phrase and line are both already normalised (lower case,
 * words separated by single spaces), so a whole-word match is the phrase with a space or the
 * end of the line on either side. */
export function phraseMatches(t: Trigger, normalisedText: string): boolean {
	if (!t.phrase) return false;
	if (!(t.strict || getFeatures().strictTriggerMatch)) return normalisedText.includes(t.phrase);
	return ` ${normalisedText} `.includes(` ${t.phrase} `);
}

/** "45 minutes", "2 hours", "3 days" — for a known, exact span. */
export function describeSpan(ms: number): string {
	const minutes = Math.max(1, Math.round(ms / 60_000));
	if (minutes < 120) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
	const hours = Math.round(minutes / 60);
	if (hours < 48) return `${hours} hours`;
	return `${Math.round(hours / 24)} days`;
}

/** A trigger's options beyond its actions, in words, or "" for a plain trigger. Used by the list
 * and the hypnotist's SAVED line. Never names the phrase. */
export function describeOptions(t: Trigger): string {
	const parts: string[] = [];
	if (t.spent) parts.push("used up, letting go");
	else if (t.oneShot) parts.push("works once");
	if (typeof t.expiresAt === "number") {
		const left = t.expiresAt - Date.now();
		parts.push(left > 0 ? `ends in ${describeSpan(left)}` : "expired");
	}
	if (t.strict) parts.push("whole words only");
	if (t.scope) parts.push(`fired by: ${scopeLabel(effectiveScope(t))}`);
	return parts.join(", ");
}

/** Human wording for how a trigger is holding up. */
export function describeStrength(t: Trigger): string {
	const now = triggerStrength(t);
	const label = tierLabel(tierOf(now));
	if (isExpired(t)) return "expired";
	if (now <= 0) return "faded away";
	if (now < TRIGGER_GHOST_THRESHOLD) return `a vague pull only (${now})`;
	if (now >= t.plantedDepth) return `full strength (${now}, ${label})`;
	return `${now}/${t.plantedDepth} — reaches ${label}`;
}

/** A re-induction by the installer resets the clock completely.
 *
 * Requires a LIVE session with them, because that is what "a brief re-induction" means — the
 * subject went back under for it. Without that gate the phrase would be a magic word any
 * hypnotist could say in passing to keep their work alive forever, which is the opposite of an
 * ongoing relationship mechanic.
 *
 * Reinforces everything that hypnotist planted, not one trigger: they are re-establishing the
 * whole of their work, and singling one out would mean naming it aloud in front of the subject.
 * Returns how many were refreshed. */
export function reinforceTriggersBy(hypnotistId: number): number {
	const mine = listTriggers().filter((t) => t.installedBy === hypnotistId);
	if (!mine.length) return 0;
	for (const t of mine) {
		t.reinforcedAt = Date.now();
		t.firings = 0;
	}
	updateTriggers();
	log(`reinforced ${mine.length} trigger(s) for ${hypnotistId}`);
	return mine.length;
}

/** Passive reinforcement. Firing buys back a little of the clock and no more. */
export function noteTriggerFired(t: Trigger): void {
	t.firings = (t.firings ?? 0) + 1;
	updateTriggers();
}

/** What an aging run did, or why it did nothing. */
export interface AgeResult {
	/** Non-null means nothing was changed, and this says why. */
	refusal: string | null;
	/** One line per trigger touched: its number, who planted it, and the strength either
	 * side of the move — which is the whole of what there is to observe.
	 *
	 * NO PHRASES. The subject's own list hides them unless they have asked to see them, and a
	 * testing affordance must not be the hole in that; triggers are named by their number in
	 * `/echs triggers`, exactly as `/echs forgettrigger` names them. */
	lines: string[];
	aged: number;
}

/** TESTING ONLY: wind a trigger's decay clock backwards so the model above can be watched in
 * a sitting rather than over a fortnight.
 *
 * WHY IT HAS TO EXIST. Strength is derived from `reinforcedAt`, and every interesting property
 * of the curve lives on a scale of days: the compounding, the firing credit, the ghost
 * threshold, the sweep. Even at *very fast* a Deep planting takes twelve hours to die and a
 * Blank one a day — so the decay scenario in the design doc can observe its first step and
 * nothing after it. There is no setting that fixes this, because a rate fast enough to watch is
 * a rate too fast to test the tier discount with. Moving the clock is the only way in.
 *
 * IT MOVES THE CLOCK AND NOTHING ELSE. `firings` is deliberately left alone: the firing credit
 * is one of the things being tested, and zeroing it here would quietly make "firing slows decay
 * but does not reset it" unfalsifiable — the step would pass against an implementation that had
 * the rule backwards.
 *
 * RELATIVE, not absolute. Each call subtracts from whatever the clock already reads, so "age a
 * day, look, age another day" gives the two readings the acceleration check needs without
 * anybody working out a total. A negative number winds it forward again — useful when a run
 * overshoots — capped at now, since a trigger reinforced in the future is not a state the rest
 * of the model has an answer for.
 *
 * It does NOT prune. A trigger aged past zero reads "faded away" here and disappears on the
 * next list read, which is where pruning belongs and is itself the thing step 4 of the scenario
 * is checking. */
export function ageTriggers(days: number, index?: number): AgeResult {
	const refuse = (why: string): AgeResult => ({ refusal: why, lines: [], aged: 0 });
	if (!isTestingMode()) return refuse("not available outside the testing room");
	if (!Number.isFinite(days) || days === 0) {
		return refuse("give a number of days to age by — 1, 0.5, or a negative number to wind it back");
	}
	const all = listTriggers();
	if (!all.length) return refuse("no triggers planted");
	if (index !== undefined && (!Number.isInteger(index) || index < 1 || index > all.length)) {
		return refuse(`no trigger ${index} — you have ${all.length}. See /echs triggers for the numbering`);
	}
	const chosen = index === undefined ? all.slice() : [all[index - 1]];
	const lines: string[] = [];
	for (const t of chosen) {
		const before = describeStrength(t);
		t.reinforcedAt = Math.min(Date.now(), t.reinforcedAt - days * 86_400_000);
		lines.push(`${all.indexOf(t) + 1}. by ${t.installedByName}: ${before} -> ${describeStrength(t)}`);
	}
	updateTriggers();
	log(`TESTING: aged ${chosen.length} trigger(s) by ${days} day(s)`);
	return { refusal: null, lines, aged: chosen.length };
}

interface Recording {
	hypnotistId: number;
	hypnotistName: string;
	phrase: string;
	actions: string[];
	/** Captured when permission was GRANTED, not when the trigger was committed — the depth
	 * that allowed the planting is the depth it was planted at, and the subject may well have
	 * drifted between the two. */
	plantedDepth: number;
	plantedChemical: boolean;
	/** Options the installer spoke while recording. See TriggerOption. */
	oneShot?: boolean;
	lifespanMs?: number;
	scope?: TriggerScope;
	strict?: boolean;
	/** v1.16.20: hold while the item is worn (an item compulsion only). */
	whileWorn?: boolean;
	/** v1.19.4: and she can't take it off herself meanwhile. */
	noRemove?: boolean;
	/** A delayed compulsion: fires on a condition rather than a phrase (Build 6). */
	condition?: TriggerCondition;
	/** Reactions recorded into a WORD trigger (v1.16.13): each becomes a compulsion switched on only
	 * while the word holds her ("sensitive": whenever anyone gropes you, come for me). */
	reactions?: { condition: TriggerCondition; actions: string[] }[];
	/** Delay chains (v1.43.0): later steps recorded so far. What is recorded goes into the last one. */
	steps?: ChainStep[];
	/** "kneel for 10 minutes" on step 1. */
	holdMs?: number;
	/** "even after you wake". */
	keep?: boolean;
}

/** What a delayed compulsion waits for (trigger overhaul Build 6). Parsed in voice.ts. */
/** The action ids in words. Handed over by trigger-actions.ts (v1.54.0) rather than imported: that
 * module imports this one, and this one used to import voice.ts for it, a cycle. */
let describeAction: (id: string) => string = (id) => id;
export function registerActionDescriber(fn: (id: string) => string): void {
	describeAction = fn;
}

export interface TriggerCondition {
	fireOn: "wake" | "arrive" | "speak" | "act" | "clock";
	/** clock (v1.49.0): the time of day on her clock, minutes after midnight. */
	clockMinute?: number;
	/** wake: how long after. 0 = the moment they wake. */
	delayMs?: number;
	/** arrive/speak: who, as a normalised name, or "*" for anyone. */
	watchName?: string;
	/** arrive/speak: their member number, when known. */
	watchMember?: number;
	/** act (v1.16.9): what they do to her, a compulsion-acts.ts key. */
	act?: string;
	/** A reaction (v1.16.13): the key of the word trigger that switches it on. */
	gate?: string;
}

/** The longest "after you wake" an installer may ask for. */
export const MAX_WAKE_DELAY_MS = 86_400_000;

/** A condition in words, from the installer's side ("5 minutes after they wake"). */
export function describeConditionFor(c: TriggerCondition, installerId: number, subject: "they" | "you"): string {
	const verbWake = subject === "they" ? "they wake" : "you wake";
	if (c.fireOn === "wake") return c.delayMs ? `${describeSpan(c.delayMs)} after ${verbWake}` : `the moment ${verbWake}`;
	if (c.fireOn === "clock") return `at ${describeClock(c.clockMinute ?? 0)}${subject === "they" ? " their time" : ""}`;
	const who =
		c.watchName === "*"
			? "anyone"
			: c.watchMember === installerId
				? subject === "they" ? "you" : "the one who set it"
				: c.watchName
					? c.watchName.replace(/(^|\s)([a-z])/g, (_m: string, sp: string, ch: string) => sp + ch.toUpperCase()) // "rei" reads "Rei" (v1.16.9)
					: "someone";
	if (c.fireOn === "act") {
		const act = compulsionAct(c.act);
		// A pose (v1.19.7) by anyone reads as hers: "when you kneel", "when they kneel".
		if (act?.pose && c.watchName === "*") {
			const gatedPose = c.gate ? (subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on") : "";
			const self = subject === "they" ? act.pose.self.replace(/\byou\b/g, "they").replace(/\byour\b/g, "their") : act.pose.self;
			return `when ${self}${gatedPose}`;
		}
		const plural = c.watchName !== "*" && c.watchMember === installerId && subject === "they";
		const words = act ? (plural ? act.base : act.label) : "does something to you";
		const gated = c.gate ? (subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on") : "";
		return `when ${who} ${subject === "they" ? words.replace(/\byou\b/, "them").replace(/\byour\b/, "their") : words}${gated}`;
	}
	const gated = c.gate ? (subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on") : "";
	return (c.fireOn === "arrive" ? `when ${who} comes in` : `when ${who} speaks`) + gated;
}

/** A stored trigger's condition in the SUBJECT's words, or null for a phrase trigger. Includes
 * whether a wake compulsion is armed and how long is left. */
export function describeCondition(t: Trigger): string | null {
	if (!t.fireOn) return null;
	const base = describeConditionFor(t as TriggerCondition, t.installedBy, "you");
	if (t.fireOn === "wake" && t.dueAt) {
		const left = t.dueAt - Date.now();
		return left > 0 ? `${base} — due in ${describeSpan(left)}` : `${base} — due now`;
	}
	if (t.fireOn === "clock" && t.clockMinute !== undefined) {
		const left = nextSlot(t.clockMinute, Math.max(t.clockFrom ?? 0, Date.now() - CLOCK_LATE_MS)) - Date.now();
		return left > 0 ? `${base} — next in ${describeSpan(left)}` : `${base} — due now`;
	}
	return base;
}

/** How the recording in progress is named in messages: its phrase, quoted, or its condition. */
function recordingLabel(): string {
	if (!recording) return "";
	return recording.condition
		? `the compulsion (${describeConditionFor(recording.condition, recording.hypnotistId, "they")})`
		: `"${recording.phrase}"`;
}

/** One thing the installer can say about the trigger being recorded; parsed in voice.ts.
 * `ms: 0` clears a lifespan asked for earlier ("it lasts forever"). */
export type TriggerOption =
	| { kind: "once"; value: boolean }
	| { kind: "lifespan"; ms: number }
	| { kind: "scope"; scope: TriggerScope }
	| { kind: "strict"; value: boolean }
	/** v1.16.20: an item compulsion holds while the item stays on. */
	| { kind: "whileWorn" }
	/** v1.19.4 (DW): and she can't take it off herself. */
	| { kind: "noRemove" };

/** Longest lifespan an installer may ask for. Past a month the ask means nothing next to decay,
 * and an absurd number ("lasts 99999 days") should land somewhere sane rather than overflow. */
const MAX_REQUESTED_LIFESPAN_MS = 30 * 86_400_000;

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
	return recording.steps?.length ? recording.steps[recording.steps.length - 1].actions : recording.actions;
}

/** Open a later step. Null when opened; otherwise why not, already told to the hypnotist. */
export function openRecordingStep(waitMs: number, big: boolean): string | null {
	if (!recording) return "nothing is being set up";
	if (recording.reactions?.length) {
		const why = "a trigger with reactions can't have later steps";
		tellHypnotist(recording.hypnotistId, `[trigger] Step not added: ${why}.`);
		return why;
	}
	const waits = (recording.steps ?? []).map((st) => st.waitMs);
	const refusal = stepRefusal(waits, waitMs, big, ownChainLimits());
	if (refusal) {
		tellHypnotist(recording.hypnotistId, `[trigger] Step not added: ${refusal}.`);
		return refusal;
	}
	(recording.steps ??= []).push({ waitMs, actions: [] });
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

/** "even after you wake" said while recording. */
export function setRecordingKeep(): void {
	if (!recording) return;
	recording.keep = true;
}

/** A trigger's later steps in words: ["30 minutes later: stand", …]. */
export function describeChain(t: { then?: ChainStep[]; holdMs?: number }): string[] {
	return (t.then ?? []).map(
		(st) => `${describeWait(st.waitMs)} later: ${st.actions.map(describeAction).join("; ") || "nothing"}${st.holdMs ? ` (for ${describeWait(st.holdMs)})` : ""}`,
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

// --- delayed compulsions: arming and matching (Build 6) ---------------------------------------
//
// "5 minutes after you wake" arms when ANY trance ends by an ordinary wake or timeout: a due time is
// stored, and voice.ts's poller fires it when it comes round. A stored time, not a timer, because
// timers die with the page and with every clearAllTimers(), and DW's rule is that the clock keeps
// running while logged out (2026-09-25).
//
// ANY TRANCE, NOT ONLY THE INSTALLER'S (v1.13.1; a player's report, DW 2026-11-21). Until then
// only a trance with whoever planted it armed it, so a "when you open your eyes, take something off"
// never went off when someone else had her under, and players read "when you wake" as every time. It matches the arrive/speak compulsions, which never asked who. It still fires as
// its installer's (fireTrigger(t, t.installedBy)), and the safeword still discards it (below).
onWake((hypnotistId) => {
	if (hypnotistId == null) return;
	const now = Date.now();
	let armed = 0;
	for (const t of listTriggers()) {
		if (t.fireOn !== "wake" || t.dueAt || !triggerCanFire(t)) continue;
		t.dueAt = now + (t.delayMs ?? 0);
		armed++;
	}
	if (armed) {
		updateTriggers();
		log(`armed ${armed} wake compulsion(s) from ${hypnotistId}`);
	}
});

// The safeword and the hard floor discard every wake compulsion, armed or waiting. Nothing that
// was waiting for her to wake may go off minutes after she said stop (rule 2). Phrase, arrival and
// speech triggers are left alone, exactly as the safeword has always left planted triggers.
onTotalStop(() => {
	const wake = listTriggers().filter((t) => t.fireOn === "wake");
	for (const t of wake) forgetTrigger(t.key);
	if (wake.length) log(`total stop discarded ${wake.length} wake compulsion(s)`);
});

/** Wake compulsions whose time has come. */
export function dueCompulsions(now: number = Date.now()): Trigger[] {
	return listTriggers().filter((t) => t.fireOn === "wake" && !!t.dueAt && t.dueAt <= now && triggerCanFire(t));
}

function nameKey(s: unknown): string {
	return String(s ?? "")
		.toLowerCase()
		.replace(/[^a-z]+/g, " ")
		.trim();
}

/** Arrival, speech or activity compulsions this member sets off. Never the subject themself, except
 * a clothing compulsion for anyone (v1.18.0, DW: who took it off doesn't matter unless the hypnotist
 * names someone) and, since v1.19.4, an item one (DW: "make the bondage compulsions work if someone
 * self binds themself"). `activity` is the BC activity name, for "act" (v1.16.9). */
export function compulsionsFor(
	event: "arrive" | "speak" | "act",
	member: number,
	activity = "",
	isOn: (t: Trigger) => boolean = () => false,
): Trigger[] {
	const self = member === Player?.MemberNumber;
	if (self && event !== "act") return [];
	const C = roomCharacter(member);
	const names = [nameKey(C?.Name), nameKey(C?.Nickname)].filter(Boolean);
	const all = listTriggers();
	return all.filter((t) => {
		if (t.fireOn !== event || !triggerCanFire(t)) return false;
		if (self && !(t.watchName === "*" && (compulsionAct(t.act)?.clothes || compulsionAct(t.act)?.items || compulsionAct(t.act)?.pose))) return false;
		// A reaction (v1.16.13): only while its word holds her.
		if (t.gate) {
			const word = all.find((p) => isReactionOf(t, p));
			if (!word || !isOn(word)) return false;
		}
		if (event === "act" && !actMatches(t.act, activity)) return false;
		if (t.watchName === "*") return true;
		if (t.watchMember === member) return true;
		return !!t.watchName && names.includes(t.watchName);
	});
}

/** A watched name as said ("rei", "i", "anyone") resolved against the room at planting. */
export function resolveWatch(said: string, installerId: number): { watchName: string; watchMember?: number } | null {
	const word = nameKey(said);
	if (!word) return null;
	if (["anyone", "anybody", "someone", "somebody", "everyone", "everybody"].includes(word)) return { watchName: "*" };
	if (word === "i" || word === "me") {
		return { watchName: nameKey(displayNameOf(roomCharacter(installerId))) || "the hypnotist", watchMember: installerId };
	}
	// Pronouns name nobody we can watch for.
	if (["you", "he", "she", "they", "it", "that", "this", "we", "him", "her", "them", "the", "a"].includes(word)) return null;
	const inRoom = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
		(c: any) => c?.MemberNumber !== Player?.MemberNumber && (nameKey(c?.Name) === word || nameKey(c?.Nickname) === word),
	);
	return inRoom ? { watchName: word, watchMember: inRoom.MemberNumber } : { watchName: word };
}

export function describeRecording(): string {
	if (!recording) return "not recording a trigger";
	const reactions = recording.reactions?.length ? `; ${recording.reactions.length} reaction(s)` : "";
	return `recording ${recordingLabel()} — ${recording.actions.length} action(s): ${recording.actions.join(", ") || "none yet"}${reactions}`;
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

/** Move the actions recorded since `from` out of the word and into a new reaction. Returns the
 * subject's line, or null when there was nothing to move (the caller tells the hypnotist). */
export function addReaction(condition: TriggerCondition, from: number): string | null {
	if (!recording || recording.condition) return null;
	const actions = recording.actions.splice(from);
	if (!actions.length) return null;
	(recording.reactions ??= []).push({ condition, actions });
	tellHypnotist(
		recording.hypnotistId,
		`[trigger] Added a reaction to "${recording.phrase}": ${describeConditionFor(condition, recording.hypnotistId, "they")}, ${actions.join(", ")}. It works every time, but only while "${recording.phrase}" holds them.`,
	);
	return "Something in you waits to be switched on.";
}

/** Apply an option the installer spoke while recording. Returns the message for the SUBJECT, or
 * null when nothing is being recorded (the caller then lets the line fall through). The installer
 * is told exactly what was noted — rule 5, and they cannot see her screen. */
export function applyRecordingOption(option: TriggerOption): string | null {
	if (!recording) return null;
	let noted: string;
	switch (option.kind) {
		case "once":
			// Kept as said, true OR false: a drop trigger defaults to one-time only when the
			// installer said nothing, so "it works every time" has to be remembered as a no.
			recording.oneShot = option.value;
			noted = option.value ? "it will work once, then be gone" : "it will work every time";
			break;
		case "lifespan":
			if (option.ms <= 0) {
				recording.lifespanMs = undefined;
				noted = "no time limit of its own (decay still applies)";
			} else {
				recording.lifespanMs = Math.min(option.ms, MAX_REQUESTED_LIFESPAN_MS);
				noted = `it will last ${describeSpan(recording.lifespanMs)}`;
			}
			break;
		case "scope":
			recording.scope = option.scope;
			noted = `who can fire it: ${scopeLabel(option.scope)}`;
			break;
		case "strict":
			recording.strict = option.value || undefined;
			noted = option.value ? "only the whole words will fire it" : "it fires anywhere in a line";
			break;
		case "whileWorn": {
			// Only an item or clothing compulsion has something to wear (rule 5: say so rather than keep it silently).
			const act = compulsionAct(recording.condition?.act);
			// A pose (v1.19.8) holds while she stays in it; "you move" has no pose to stay in.
			if (act?.pose) {
				if (!act.pose.states.length) {
					noted = "\"whenever you move\" has no pose to stay in, so holding while it lasts is ignored; name the pose (kneel, raise your arms…)";
					break;
				}
				recording.whileWorn = true;
				noted = `it holds while they stay that way (${act.pose.self.replace(/^you /, "").replace(/\byour\b/g, "their")}) and lets go when they move out of it; arousal repeats meanwhile (after 2, 2, 2, 5, then every 10 minutes) and orgasm too (5, 10, then every 20)`;
				break;
			}
			if (!act?.items && !act?.clothes) {
				noted = "holding while worn only works on an item, clothing or pose compulsion (gags you, takes your top off, you kneel…), so it's ignored";
				break;
			}
			recording.whileWorn = true;
			const until = act.clothes?.dir === "off" ? "until that garment goes back on" : act.clothes ? "for as long as they wear that garment and lets go when it comes off" : "for as long as they wear the item and lets go when it comes off";
			noted = `it holds ${until}; arousal repeats meanwhile (after 2, 2, 2, 5, then every 10 minutes) and orgasm too (5, 10, then every 20)`;
			break;
		}
		case "noRemove": {
			// An item only: a garment can't be held on her by her own client (the wardrobe is BC's).
			if (!compulsionAct(recording.condition?.act)?.items) {
				noted = "they can be kept from taking off only an item a compulsion is about (gags you, ties your arms, plugs you…), so it's ignored";
				break;
			}
			recording.whileWorn = true;
			recording.noRemove = true;
			noted = "they can't take the item off themselves while it holds (no removing, struggling out or swapping it); anyone else still can, and that lets it go. It holds while they wear it, as \"holds while you wear it\" does";
			break;
		}
	}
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
//   exact + different installer     -> override iff earned depth > the stored plantedDepth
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
	"[trigger] Refused — that phrase is too close to something already set aside in her. Choose a different, more distinctive word.";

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
				return `[trigger] "${phrase}" is one of yours and is holding her right now — it can't be replaced until it lets go (she can wake or safeword to clear it).`;
			}
			return null; // override own
		}
		// Someone else's word. Taking it costs more than they paid — earned depth must exceed
		// the depth it was planted at. NEVER state that depth: it is another hypnotist's.
		if (currentDepthEarned() <= exact.plantedDepth) {
			return collisionRateLimited() ? COLLISION_FLAT : "[trigger] Refused — you are not deep enough with her to take that word.";
		}
		if (isHolding(exact)) {
			return "[trigger] Refused — that word is holding her right now and can't be replaced until it lets go.";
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

/** Begin recording. Returns a message to show the subject, or "" if not allowed. */
export function beginRecording(
	hypnotistId: number,
	hypnotistName: string,
	phrase: string,
	isHolding: (t: Trigger) => boolean = () => false,
	condition?: TriggerCondition,
): string {
	const refuse = (why: string): string => { tellHypnotist(hypnotistId, why); return ""; };
	// A delayed compulsion (Build 6) passes every gate below except the two about a WORD: it has
	// none, so neither the length floor nor phrase uniqueness applies. Depth, permission and the
	// ghost floor apply in full — it outlives the session exactly as a phrase trigger does.
	if (condition) phrase = "";
	// Refusals say plainly what's wrong rather than staying in fiction. A blocked trigger
	// is almost always a SETUP problem — an unchecked box, not enough trust — and
	// atmospheric text for that just leaves you guessing, which is exactly what happened
	// the first time this shipped.
	const features = getFeatures();
	if (!features.hypnoEnabled) {
		log("trigger plant refused: hypnoEnabled off");
		return refuse("[trigger] Refused — they have not enabled Hypnosis.");
	}
	if (!features.triggerControl) {
		log("trigger plant refused: triggerControl not granted");
		return refuse('[trigger] Refused — they have not enabled "Triggers" in their Hypnosis Add-on settings.');
	}
	// Depth, against the EARNED half — see the gate note above.
	const refusal = depthRefusal("triggerControl");
	if (refusal) {
		log(`trigger plant refused: ${refusal}`);
		return refuse(`[trigger] Refused — planting a trigger ${refusal}.${deeperHint("triggerControl")}`);
	}
	if (!condition && phrase.length < MIN_PHRASE_LENGTH) {
		return refuse(`[trigger] Refused — "${phrase}" is too short; a trigger phrase must be at least ${MIN_PHRASE_LENGTH} characters.`);
	}
	// "Chemically seeded" means exactly: it would NOT have been permitted on earned depth
	// alone. Asked that way rather than by reading the chemical-scope setting, so it stays
	// correct in both regimes — today triggerControl is earned-only and this is always false,
	// and on the day the earned-only default becomes adjustable it starts being true without
	// this line changing.
	const plantedChemical = !depthAllows("triggerControl", currentDepthEarned(), currentDepthEarned());
	const plantedDepth = plantedChemical ? currentDepth() : currentDepthEarned();
	// A trigger's firing strength IS its planted depth (see triggerStrength). Planted below the
	// ghost threshold it is born dead — it can never fire more than a vague pull. That only
	// happens when the triggerControl depth gate has been set low enough to plant at Drifting;
	// refuse it here rather than silently save something that will never work. DW hit exactly this
	// (planted at 0, fired nothing but flavour), 2026-09-15.
	//
	// The advice follows which depth it would be planted at (DW, 2026-11-05). Only a chemical plant
	// reads full depth, which "sink deeper" can raise. Whether the feature is opened to arousal does
	// not settle it: opened, with earned clearing the gate, it still plants at earned.
	if (plantedDepth < TRIGGER_GHOST_THRESHOLD) {
		log(`trigger plant refused: would be born a ghost at depth ${plantedDepth}`);
		return refuse(
			`[trigger] Refused — at this depth a trigger is too faint to ever fire (it would be a ghost). ` +
				(plantedChemical
					? "Take them deeper first."
					: "It would be planted at their earned depth, so going deeper will not help: that takes more trust and a new induction."),
		);
	}
	// Uniqueness last, once we know the plant is otherwise allowed. Refusal wording is
	// disclosure-safe (see phraseAvailability); null means proceed, override included.
	const unavailable = condition ? null : phraseAvailability(hypnotistId, phrase, isHolding);
	if (unavailable) {
		log(`trigger plant refused: phrase "${phrase}" is unavailable`);
		return refuse(unavailable);
	}
	recording = {
		hypnotistId,
		hypnotistName,
		phrase,
		actions: [],
		plantedDepth,
		plantedChemical,
		condition,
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
	if (into.length >= MAX_ACTIONS) {
		log(`trigger action ignored — already at the ${MAX_ACTIONS} action cap`);
		tellHypnotist(recording.hypnotistId, `[trigger] Ignored — already at the ${MAX_ACTIONS} action limit${recording.steps?.length ? " for this step" : ""}.`);
		return "Nothing more will fit.";
	}
	into.push(id);
	log(`trigger ${recordingLabel()} now has ${into.length} action(s) in step ${currentStepNumber()}`);
	const step = recording.steps?.length ? ` (step ${currentStepNumber()}, ${describeWait(recording.steps[recording.steps.length - 1].waitMs)} after the one before)` : "";
	tellHypnotist(
		recording.hypnotistId,
		`[trigger] Recorded for ${recordingLabel()}${step}: ${describeAction(id)}.`,
	);
	return "That settles into place, waiting.";
}

/** Commit. Returns a message for the subject. */
export function commitRecording(isHolding: (t: Trigger) => boolean = () => false): string {
	if (!recording) return "";
	const steps = (recording.steps ?? []).filter((st) => st.actions.length);
	if (!recording.actions.length && !recording.reactions?.length && !steps.length) {
		tellHypnotist(recording.hypnotistId, `[trigger] Nothing was recorded for ${recordingLabel()}, so nothing was saved.`);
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
		plantedChemical: recording.plantedChemical,
		reinforcedAt: Date.now(),
		firings: 0,
		key: recording.phrase,
	};
	// A delayed compulsion: no word, so a key of its own (design.md "Trigger Storage": the key is
	// what makes phrase-less triggers possible), and the condition copied across.
	const condition = recording.condition;
	if (condition) {
		trigger.key = `${condition.fireOn}:${recording.hypnotistId}:${trigger.installedAt}`;
		trigger.fireOn = condition.fireOn;
		if (condition.fireOn === "wake") trigger.delayMs = condition.delayMs ?? 0;
		if (condition.fireOn === "clock") {
			trigger.clockMinute = condition.clockMinute ?? 0;
			trigger.clockFrom = trigger.installedAt;
		}
		if (condition.watchName !== undefined) trigger.watchName = condition.watchName;
		if (condition.watchMember !== undefined) trigger.watchMember = condition.watchMember;
		if (condition.act !== undefined) trigger.act = condition.act;
	}
	// A drop trigger is one-time unless its installer said "every time" AND she allows more than
	// once (decision 10: unspecified means one-time, and her setting is the ceiling).
	const isDrop = trigger.actions.includes(DROP_ACTION);
	// A delayed compulsion is one-time by default too (spec: "defaults to ONE_SHOT"): "5 minutes
	// after you wake, kneel" means the next time, not every time, unless the installer says so.
	if (
		recording.oneShot === true ||
		(!!condition && recording.oneShot !== false) ||
		(isDrop && (recording.oneShot !== false || getDropMode() === "once"))
	) {
		trigger.oneShot = true;
	}
	if (recording.strict) trigger.strict = true;
	const heldAct = compulsionAct(trigger.act);
	if (recording.whileWorn && (heldAct?.items || heldAct?.clothes || heldAct?.pose?.states.length)) trigger.whileWorn = true;
	if (recording.noRemove && compulsionAct(trigger.act)?.items) trigger.noRemove = true;
	if (recording.scope) trigger.scope = recording.scope;
	// Delay chains (v1.43.0).
	if (steps.length) trigger.then = steps.map((st) => ({ ...st, actions: st.actions.slice() }));
	if (recording.holdMs) trigger.holdMs = recording.holdMs;
	if (recording.keep && steps.length) trigger.chainKeep = true;
	// Her lifespan ceiling clamps whatever was asked for, and applies even when nothing was: a
	// subject who caps triggers at an hour gets that on every trigger planted from now on.
	const ceilingMs = getTriggerLifespan() * 60_000;
	const asked = recording.lifespanMs;
	const lifespan = ceilingMs > 0 ? Math.min(asked ?? Infinity, ceilingMs) : asked;
	if (lifespan) trigger.expiresAt = trigger.installedAt + lifespan;
	// Whatever her settings changed about what he asked for, told to him plainly. The trigger
	// works, just not quite as asked, and he cannot see her settings screen to find out why.
	const notes: string[] = [];
	if (ceilingMs > 0 && (asked === undefined || asked > ceilingMs)) {
		notes.push(`Her settings let a trigger live at most ${describeSpan(ceilingMs)}, so it ends then.`);
	}
	if (trigger.scope && scopeIsWider(trigger.scope, getTriggerScope())) {
		notes.push(`Her settings only allow "${scopeLabel(getTriggerScope())}", so that is who can fire it.`);
	}
	if (isDrop && recording.oneShot === false && getDropMode() === "once") {
		notes.push("Her settings let a drop trigger work only once, so it will.");
	}
	if (getFeatures().strictTriggerMatch && !trigger.strict) {
		notes.push("Her settings make every trigger fire on the whole words only.");
	}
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
			fireOn: r.condition.fireOn,
			gate: trigger.key,
		};
		if (r.condition.watchName !== undefined) child.watchName = r.condition.watchName;
		if (r.condition.watchMember !== undefined) child.watchMember = r.condition.watchMember;
		if (r.condition.act !== undefined) child.act = r.condition.act;
		if (trigger.expiresAt) child.expiresAt = trigger.expiresAt;
		trigger.actions.push(`${REACT_PREFIX}${child.key}`);
		return child;
	});
	saveTrigger(trigger);
	for (const child of children) saveTrigger(child);
	// A chain as long as the blob can bear (v1.43.0, job7 8a): one message carries every setting, and
	// BC drops one that is too big. Taken back, and the recording kept, so it can be made shorter.
	if (trigger.then && settingsSize() > SETTINGS_SAFE_SIZE) {
		forgetTrigger(trigger.key);
		tellHypnotist(
			trigger.installedBy,
			`[trigger] Not saved: they have so much planted that this chain would make their ECHS settings too big for BC to save. Take some steps out, or forget older triggers, then say "remember trigger" again.`,
		);
		return "";
	}
	const count = trigger.actions.length;
	const options = describeOptions(trigger);
	log(`trigger committed: ${recordingLabel()} (${count} actions${options ? `; ${options}` : ""}) by ${trigger.installedByName}`);
	tellHypnotistWithList(
		trigger.installedBy,
		// v1.16.39 (review F9): in words, not ids and a number ("SAVED … 1 action(s): kneel. Planted at 80").
		`[trigger] Saved ${recordingLabel()}: ${trigger.actions.map(describeAction).join("; ")}. ` +
			`Planted at ${tierLabel(tierOf(trigger.plantedDepth))} depth. ` +
			(options ? `Options: ${options}. ` : "") +
			(trigger.holdMs ? `It holds for ${describeWait(trigger.holdMs)}. ` : "") +
			(trigger.then ? `Then ${describeChain(trigger).join("; then ")}. ` : "") +
			(trigger.chainKeep ? "The chain keeps going after they wake. " : "") +
			(condition ? `It fires ${describeConditionFor(condition, trigger.installedBy, "they")}.` : `Saying it will now fire them, in or out of trance.`) +
			(notes.length ? ` ${notes.join(" ")}` : ""),
	);
	recording = null;
	return displaced
		? "Something already set aside in you comes loose — and something new settles into the space it leaves."
		: "It settles somewhere you won't think to look for it.";
}

/** Triggers this speaker could fire with this line. Matched on the normalised text so
 * punctuation and case don't matter, same as suggestions.
 *
 * No name gate here, unlike suggestions — "reacts without thinking" means the word itself
 * is the key. The narrowing that keeps this safe is installer-only scope. */
/** The scope options, in the order the dropdown shows them: tightest first.
 *
 * Deliberately mirrors BC's own item-permission ladder (AllowedInteractions in
 * Character.js) so it reads familiar and behaves the way players already expect — the
 * relationship checks below use BC's own helper methods rather than reimplementing what
 * "owner" or "lover" means. The one addition is that the INSTALLER always counts,
 * whatever the level: they're the one who put it there. */
export const TRIGGER_SCOPES: { key: TriggerScope; label: string }[] = [
	{ key: "hypnotist", label: "Hypnotist only" },
	{ key: "owner", label: "Hypnotist and Owner" },
	{ key: "lovers", label: "Hypnotist, Owner and Lovers" },
	{ key: "friends", label: "Hypnotist, Owner, Lovers and friends" },
	{ key: "whitelist", label: "Hypnotist, Owner, Lovers, friends and whitelist" },
	{ key: "dominants", label: "Hypnotist, Owner, Lovers, friends, whitelist & Dominants" },
	{ key: "notblack", label: "Hypnotist and everyone, except blacklist" },
	{ key: "everyone", label: "Hypnotist and everyone, no exceptions" },
];

function scopeLabel(scope: TriggerScope): string {
	return TRIGGER_SCOPES.find((s) => s.key === scope)?.label ?? scope;
}

/** Is `a` a wider scope than `b`? Wider = later in the tightest-first list. */
function scopeIsWider(a: TriggerScope, b: TriggerScope): boolean {
	return TRIGGER_SCOPE_KEYS.indexOf(a) > TRIGGER_SCOPE_KEYS.indexOf(b);
}

/** The scope a trigger actually fires under: the narrower of what its installer asked for and
 * what the subject allows. The installer can narrow it; they can never widen it (rule 1). */
export function effectiveScope(t: Trigger): TriggerScope {
	const global = getTriggerScope();
	if (!t.scope) return global;
	return scopeIsWider(t.scope, global) ? global : t.scope;
}

/** Does this speaker clear the subject's chosen scope? The ladder itself is in ladder.ts, shared
 * with toy mode since v0.97.3. */
function speakerAllowedByScope(speaker: number, scope: TriggerScope): boolean {
	return allowedByLadder(speaker, scope);
}

export function triggersFiredBy(speaker: number, normalisedText: string): Trigger[] {
	if (!normalisedText) return [];
	const matching = listTriggers().filter((t) => triggerCanFire(t) && phraseMatches(t, normalisedText));
	// Yourself is decided by one setting and nothing else — including the installedBy
	// shortcut below, which would otherwise let a trigger you somehow planted in yourself
	// fire regardless of the setting.
	if (speaker === Player?.MemberNumber) return getFeatures().selfTrigger ? matching : [];
	return matching.filter((t) => t.installedBy === speaker || speakerAllowedByScope(speaker, effectiveScope(t)));
}

/** Triggers this speaker may RELEASE by name: the planter, or whoever the trigger's scope lets
 * use it. Never the subject herself (v1.35.1, DW: a player releasing her own "helper" by saying
 * the line was a bug); her ways out are the safeword and the trigger's own time limit. */
export function triggersReleasableBy(speaker: number, normalisedText: string): Trigger[] {
	if (!normalisedText) return [];
	// v1.2.2 (DW 2026-11-02, "not stopping triggers always"): a compulsion has NO phrase, and
	// "anything".includes("") is true, so a compulsion listed first was released in place of the
	// trigger actually named, and the named one kept holding her. Phrase triggers only, and the
	// longest phrase first, so "released from sleepy time" picks "sleepy time" over "sleep".
	const matching = listTriggers()
		.filter((t) => !t.fireOn && !!t.phrase && normalisedText.includes(t.phrase))
		.sort((a, b) => b.phrase.length - a.phrase.length);
	if (speaker === Player?.MemberNumber) return [];
	return matching.filter((t) => t.installedBy === speaker || speakerAllowedByScope(speaker, effectiveScope(t)));
}

/** Can this hypnotist still reach us at all? Firing needs Hypnosis Enabled and the trigger
 * permission — revoking either disarms every trigger they planted, without needing to hunt
 * them down individually. */
export function triggersArmed(): boolean {
	const features = getFeatures();
	return features.hypnoEnabled && features.triggerControl;
}

/** True while the trigger's installer has a live trance on us. Used only to keep a trigger
 * from double-firing the suggestions the hypnotist is already speaking directly. */
export function installerHasSession(trigger: Trigger): boolean {
	return isSessionActiveWith(trigger.installedBy);
}
