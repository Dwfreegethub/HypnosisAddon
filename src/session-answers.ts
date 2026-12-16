// Who she has chosen to answer without asking: toy mode, auto-stance and "When I'm away". Reads her
// settings only; session.ts acts on the answer. Split from session.ts (v1.57.0).
import { accessLevelOf, getAwayStance, getDefaultStance, getInductionSeconds, getToyMode, getToyScope, TOY_SCOPES, DEFAULT_STANCES, AWAY_STANCES } from "./storage";
import { isAway, idleMinutes } from "./away";
import { allowedByLadder } from "./ladder";
import { relationshipWith } from "./trust";
import type { SessionChoice } from "./session-state";

// --- Answering without being asked (v0.97.0, trust.md §12, DW 2026-09-27) -----------------------
//
// Two settings answer an induction before the box would appear. Toy mode, for the people she has
// chosen, skips the roll and lands at her ceiling. Auto-stance answers the box as Agree, Ignore or
// Fight. The hypnotist is never told which, or that either is set, beyond the prompt not appearing.
// Neither is used while she is away unless her "When I'm away" setting keeps it.

type Answer =
	| { kind: "ask" }
	| { kind: "toy" }
	| { kind: "stance"; stance: SessionChoice; wasAway: boolean }
	| { kind: "away" };

/** Does toy mode apply to this person? Her setting, on the Triggers tab's ladder (v0.97.3).
 *
 * The owner and lover checks go through relationshipWith() first, so `/echs relate` can stand in
 * for a real BC relationship in the testing room, as it does for the trust floors. Everything
 * else (whitelist, blacklist, Dominant) is BC's own, in allowedByLadder(). */
export function toyModeFor(memberId: number): boolean {
	// Her own list first (v1.17.0, DW): Toy for this person whatever toy mode says, Blocked never.
	const level = accessLevelOf(memberId);
	if (level === "toy") return true;
	if (level === "blocked") return false;
	if (!getToyMode()) return false;
	const scope = getToyScope();
	const relation = relationshipWith(memberId);
	if (relation === "owner") return true;
	if (relation === "lover" && scope !== "owner") return true;
	return allowedByLadder(memberId, scope);
}

export function answerWithoutAsking(memberId: number): Answer {
	const toy = toyModeFor(memberId);
	const stance = getDefaultStance();
	if (!toy && stance === "prompt") return { kind: "ask" };
	if (isAway()) {
		const rule = getAwayStance();
		if (rule === "refuse") return { kind: "away" };
		if (rule === "ignore") return { kind: "stance", stance: "ignore", wasAway: true };
	}
	if (toy) return { kind: "toy" };
	return { kind: "stance", stance: stance as SessionChoice, wasAway: false };
}

/** /echs chance lines for the settings that answer without asking. */
export function describeStanceSettings(memberId: number): string[] {
	const label = (list: { key: string; label: string }[], key: string) => list.find((r) => r.key === key)?.label ?? key;
	const lines: string[] = [];
	if (getToyMode()) {
		lines.push(
			`  toy mode: on for ${label(TOY_SCOPES, getToyScope()).toLowerCase()} — ` +
				(toyModeFor(memberId) ? `they would put you under, no roll, after your ${getInductionSeconds()}s induction` : "not for them"),
		);
	}
	if (getDefaultStance() !== "prompt") lines.push(`  your auto-answer: ${label(DEFAULT_STANCES, getDefaultStance())}`);
	if (getToyMode() || getDefaultStance() !== "prompt") {
		lines.push(`  when you are away: ${label(AWAY_STANCES, getAwayStance())} (${isAway() ? "you count as away now" : `idle ${idleMinutes()} min of 10`})`);
	}
	return lines;
}
