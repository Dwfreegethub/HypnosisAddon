// Removing a trigger planted in you (v1.29.0; DW 2026-11-28). Her own removal (/echs forgettrigger,
// the settings Planted tab's Forget, the popup's forget, which types the command) comes here. Her
// setting decides what a try does:
//
//   Legacy (the default): it is removed, as it always was.
//   Struggle: one of four things happens. DW: "Remove triger, lower the level, tigger it by accident,
//     raise the level". Weighted by its strength, so a weak trigger mostly gives way and a strong one
//     mostly fights back. One try every 30 minutes, whichever trigger (DW: "Once per 30 min regardless
//     of the trigger"). Forget All is not offered.
//   Can't: she can't remove them at all; its planter (by saying so) or a full keyholder still can.
//
// Unchanged in every mode: the Extreme lock refuses removal, a trigger holding her can't be removed,
// and the safeword (unless turned off) clears whatever is holding her. Her planter, if here, is told
// what a Struggle try did (DW).

import { log } from "./log";
import { displayNameOf } from "./names";
import { tellPlayer } from "./notify";
import { extremeLocked, extremeRefusal } from "./extreme";
import { tellHypnotist, describeCondition, triggerStrength, TRIGGER_GHOST_THRESHOLD } from "./triggers";
import { sweptTriggers, isTriggerInEffect, fireTriggerAsPlanter } from "./voice";
import { tierOf, tierLabel, DEPTH_TIERS, MAX_GATE_DEPTH } from "./depth";
import { forgetTrigger, updateTriggers, getTriggerRemoval, getLastRemovalTry, setLastRemovalTry, type Trigger } from "./storage";

export type RemovalOutcome = "removed" | "lowered" | "fired" | "raised";
export const STRUGGLE_GAP_MS = 30 * 60_000;
/** One tier: what "lower the level" and "raise the level" move it by. */
export const TIER_STEP = 20;
/** Remove / lower / set off / raise, at Drifting and at Blank; the tiers between are in proportion. */
const WEAK = [40, 35, 15, 10];
const STRONG = [10, 25, 35, 30];
const OUTCOMES: RemovalOutcome[] = ["removed", "lowered", "fired", "raised"];

/** The four odds, in percent, for a trigger this strong. Pure. */
export function struggleOdds(strength: number): number[] {
	const i = DEPTH_TIERS.findIndex((t) => t.key === tierOf(strength));
	const f = Math.max(0, i) / (DEPTH_TIERS.length - 1);
	return WEAK.map((w, k) => Math.round(w + (STRONG[k] - w) * f));
}

/** Which outcome a roll in [0, 1) lands on. Pure. */
export function pickOutcome(strength: number, roll: number): RemovalOutcome {
	const odds = struggleOdds(strength);
	const total = odds.reduce((a, b) => a + b, 0);
	let at = roll * total;
	for (let k = 0; k < odds.length; k++) {
		if (at < odds[k]) return OUTCOMES[k];
		at -= odds[k];
	}
	return OUTCOMES[OUTCOMES.length - 1];
}

/** Why she may not remove triggers herself at all, or null. Shared with Forget All. */
export function removalModeRefusal(): string | null {
	const mode = getTriggerRemoval();
	if (mode === "cant") return "You can't remove triggers planted in you (your Triggers tab setting). Whoever planted one can, by saying so, and so can a full keyholder.";
	return null;
}

function minutes(ms: number): string {
	const m = Math.max(1, Math.ceil(ms / 60_000));
	return `${m} minute${m === 1 ? "" : "s"}`;
}

/** The trigger as its planter knows it. */
function plantersName(t: Trigger): string {
	return t.phrase ? `"${t.phrase}"` : describeCondition(t) ?? "a compulsion";
}

function herName(): string {
	return displayNameOf(Player) || "They";
}

/** Her try at trigger `index` (as /echs triggers numbers them). Returns what she is told. */
export function tryForgetTrigger(index: number, now: number = Date.now(), roll: number = Math.random()): string {
	const all = sweptTriggers();
	const t = all[index - 1];
	if (!t) return `There is no trigger ${index}.`;
	if (extremeLocked()) return extremeRefusal();
	if (isTriggerInEffect(t)) {
		return (
			`Trigger ${index} is holding you right now, so it can't be removed. ` +
			"Wait for it to wear off, have whoever set it release you, or use /echs safeword."
		);
	}
	const refusal = removalModeRefusal();
	if (refusal) return refusal;
	if (getTriggerRemoval() === "legacy") {
		forgetTrigger(t.key);
		log(`forgot trigger ${index} (by ${t.installedByName})`);
		return `Trigger ${index} forgotten.`;
	}
	const since = now - getLastRemovalTry();
	if (since < STRUGGLE_GAP_MS) return `You tried to pull one out ${minutes(since)} ago. You can try again in ${minutes(STRUGGLE_GAP_MS - since)}.`;
	setLastRemovalTry(now);
	const strength = triggerStrength(t);
	let outcome = pickOutcome(strength, roll);
	let her = "";
	let them = "";
	if (outcome === "lowered") {
		const after = triggerStrength({ ...t, plantedDepth: t.plantedDepth - TIER_STEP });
		if (after < TRIGGER_GHOST_THRESHOLD) outcome = "removed";
		else {
			t.plantedDepth -= TIER_STEP;
			updateTriggers();
			her = `Trigger ${index} loosens but holds on: it is weaker now (${tierLabel(tierOf(after))}).`;
			them = `it weakened (${tierLabel(tierOf(after))})`;
		}
	}
	if (outcome === "removed") {
		forgetTrigger(t.key);
		her = `Trigger ${index} comes loose. It is gone.`;
		them = "it came out: it is gone";
	} else if (outcome === "raised") {
		t.plantedDepth = Math.min(MAX_GATE_DEPTH, t.plantedDepth + TIER_STEP);
		updateTriggers();
		const now2 = tierLabel(tierOf(triggerStrength(t)));
		her = `Trigger ${index} digs in deeper. It is stronger now (${now2}).`;
		them = `it dug in deeper (${now2})`;
	} else if (outcome === "fired") {
		her = `Pulling at trigger ${index} sets it off.`;
		them = "it went off";
	}
	log(`removal try on trigger ${index}: ${outcome} (strength ${strength}, odds ${struggleOdds(strength).join("/")})`);
	tellPlayer(her);
	if (typeof ChatRoomCharacter !== "undefined" && ChatRoomCharacter?.some?.((c: any) => c?.MemberNumber === t.installedBy) && t.installedBy !== Player?.MemberNumber) {
		tellHypnotist(t.installedBy, `[trigger] ${herName()} tried to remove ${plantersName(t)}: ${them}.`);
	}
	// Fired last, so she reads why before it takes hold.
	if (outcome === "fired") fireTriggerAsPlanter(t);
	return "";
}
