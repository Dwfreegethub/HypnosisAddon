// How strong a planted trigger still is: its fading, what reinforces it, and when it is gone or used up.
// Split from triggers.ts (v1.63.1). Reads and writes stored triggers; knows nothing of lines or sessions.
import { log, isTestingMode } from "./log";
import { listTriggers, forgetTrigger, updateTriggers, getTriggerDecayRate, type Trigger } from "./storage";
import { tierOf, tierLabel } from "./depth";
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
 * arousal at Deep is gone in about nine hours where any other at the same tier and the same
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

/** Is this trigger finished — used up, expired or faded to nothing — and no longer holding the
 * subject? Then it is no longer a trigger at all: it is pruned, and its word is no longer hidden
 * in chat (DW, 2026-09-25: option A — only live trigger words are concealed). */
export function triggerIsGone(t: Trigger, isHolding: (t: Trigger) => boolean): boolean {
	return (!!t.spent || triggerStrength(t) <= 0) && !isHolding(t);
}

/** Faded to nothing, and gone. Called on every read of the list rather than on a timer, for
 * the same reason the strength is derived: there is no moment we are guaranteed to be running.
 *
 * A trigger currently HOLDING the subject is spared — letting a decay tick silently drop the
 * thing that is gripping someone would leave the grip applied with nothing left to release it,
 * which is the stranded-effect bug this codebase has fixed twice already. It goes on the next
 * read after it lets go. */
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
	return !t.spent && !isExpired(t) && !isResting(t);
}

/** Resting after a firing (v1.77.0, "it works at most once an hour"): this trigger only. */
export function isResting(t: Trigger, now: number = Date.now()): boolean {
	return !!t.restBetweenMs && !!t.lastFiredAt && now - t.lastFiredAt < t.restBetweenMs;
}

/** A one-shot has fired: it will not fire again. Deleted at once if it is holding nothing;
 * otherwise it stays, spent, until it lets go — see `forgetIfSpent`. Deleting it while it holds
 * would strand its effects with nothing left to release them. */
export function markSpent(t: Trigger, holding: boolean): void {
	// "works 3 times" (v1.77.0): one fewer; used up, as a one-time one, at nought.
	if (typeof t.usesLeft === "number" && !t.oneShot) {
		t.usesLeft = Math.max(0, t.usesLeft - 1);
		if (t.usesLeft > 0) {
			updateTriggers();
			return;
		}
		log(`trigger "${t.phrase}" has worked its ${t.maxUses ?? ""} times`);
	} else if (!t.oneShot) return;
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
	if (t.restBetweenMs) t.lastFiredAt = Date.now();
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
