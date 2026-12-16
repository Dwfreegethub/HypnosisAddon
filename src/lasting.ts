// Who may use the lasting effects (v1.60.0, job14.md Part D, DW 2026-12-11 and 2026-12-16): illusions,
// planting triggers, and suggestions that outlive the trance.
//
// This replaces "earned depth", a second depth without arousal, drugs or deepening in it, which only
// those three read. It protected her from an aroused stranger leaving something behind, but nobody
// could tell why 80 was not deep enough. The question is now asked in the open: is this one of the
// people she chose? Depth still applies on top, the same single depth everything else reads.
//
// Asked when something is GIVEN, about whoever is speaking, the others she is open to included. Not
// asked when a planted trigger fires: that was settled at planting, and who may fire it has its own
// setting. Nor for reinforcing, which plants nothing new.
//
// A leaf beside session-answers.ts: depth.ts must not import this (it imports storage only).
import { allowedByLadder } from "./ladder";
import { relationshipWith } from "./trust";
import { trustWith } from "./storage";
import { toyModeFor } from "./session-answers";
import { LASTING_SCOPES, accessLevelOf, getLastingFor, listKeyholders, type FeatureToggles } from "./storage";

/** Trust built with her that counts whatever the setting says (DW). An "I trust you" does not: it is
 * for one induction, and these outlast it. */
export const LASTING_TRUST = 65;

const LASTING_KEYS = new Set<keyof FeatureToggles>(["illusionControl", "triggerControl", "carryForward"]);

export function isLasting(key: keyof FeatureToggles): boolean {
	return LASTING_KEYS.has(key);
}

/** May this person use the lasting effects on her? Her own block first; then her BC owner, anyone
 * holding her keys, the trust they have built, toy mode for them; then her setting. */
export function lastingAllowed(memberId: number): boolean {
	if (accessLevelOf(memberId) === "blocked") return false;
	// relationshipWith() before the ladder, so /echs relate stands in for a real one in the testing room.
	const relation = relationshipWith(memberId);
	if (relation === "owner") return true;
	if (listKeyholders().some((k) => k.id === memberId)) return true;
	if (trustWith(memberId) >= LASTING_TRUST) return true;
	if (toyModeFor(memberId)) return true;
	const scope = getLastingFor();
	if (relation === "lover" && scope !== "owner") return true;
	if (relation === "friend" && scope !== "owner" && scope !== "lovers") return true;
	return allowedByLadder(memberId, scope);
}

/** Why this feature is not theirs to use, or null. Worded to follow "Refused —", and never as a
 * matter of depth, so nobody spends the scene trying to take her deeper. */
export function lastingRefusal(key: keyof FeatureToggles, memberId: number): string | null {
	if (!isLasting(key) || lastingAllowed(memberId)) return null;
	const who = LASTING_SCOPES.find((s) => s.key === getLastingFor())?.label ?? "people they chose";
	return `their "Lasting effects are for" setting is "${who}", and you are not one of them. Going deeper won't help; more trust (${LASTING_TRUST}) or their keys would`;
}
