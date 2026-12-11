// Fractionation (v1.42.0, DW 2026-12-11, job13.md): wake her and drop her again soon after, and
// each cycle takes hold harder.
//
// DW's decisions:
//  - A chain starts or goes on only when her hypnotist wakes her ("wake up") or Wake gently brings
//    her all the way up. Her own wake, fighting out, a timeout, Wake now and the safeword end it.
//  - The next drop counts if the same hypnotist puts her back under within 5 minutes, by an
//    induction or a planted drop trigger. Anyone else's trance ends the chain.
//  - Three cycles, each adding less: roll +12/+8/+4, landing +6/+4/+2, fighting out -10/-7/-3,
//    the induction window 75%/60%/50% of hers. A fourth adds nothing more.
//  - Toy mode lands at her ceiling already, so for her the landing and roll bonus do nothing; the
//    shorter window and the harder fight still apply (DW: "Deeper + harder to fight").
//  - Never past her "sink deeper" limit. Full depth only; earned depth, which gates what outlives
//    the trance, is untouched (the same rule as sink deeper).
//  - Both are told in feel words, no numbers; the room hears nothing extra.
//  - Her setting, on the Inductions tab, default on; Extreme holds it; keyholders can change it.
//
// Not saved across a reload: the window is five minutes, and a reload mid-trance only loses the
// harder fight for the rest of that trance.

import { getFractionation } from "./storage";
import { sendHiddenMessage } from "./messaging";
import { tellPlayer } from "./notify";
import { onTotalStop } from "./teardown";
import { log } from "./log";

export const FRACTION_WINDOW_MS = 5 * 60_000;
export const FRACTION_MAX = 3;
/** Cumulative, by cycle (index 0 = no cycle). */
const ROLL_BONUS = [0, 12, 20, 24];
const LAND_BONUS = [0, 6, 10, 12];
const FIGHT_PENALTY = [0, 10, 17, 20];
const WINDOW_SHARE = [1, 0.75, 0.6, 0.5];

export const FRACTION_HER_LINE = "It's easier to go back down this time.";
export const FRACTION_HYPNOTIST_LINE = "[trance] They slip back under more easily than before.";

/** The open chain: who woke her, after how many cycles, and when. */
let chain: { hypnotist: number; cycles: number; wokeAt: number } | null = null;
/** The cycle the trance she is in now came from (0: none). */
let live = 0;

function on(): boolean {
	return getFractionation() !== "off";
}

/** Which cycle a drop by this hypnotist, now, would be (0: it would not be one). */
export function fractionCycleFor(hypnotist: number | null): number {
	if (!on() || !chain || hypnotist == null || chain.hypnotist !== hypnotist) return 0;
	if (Date.now() - chain.wokeAt > FRACTION_WINDOW_MS) return 0;
	return Math.min(chain.cycles + 1, FRACTION_MAX);
}

const at = (table: number[], cycle: number) => table[Math.max(0, Math.min(FRACTION_MAX, cycle))];
export const fractionRollBonus = (cycle: number) => at(ROLL_BONUS, cycle);
export const fractionLandBonus = (cycle: number) => at(LAND_BONUS, cycle);
export const fractionWindowShare = (cycle: number) => at(WINDOW_SHARE, cycle);

/** Taken off her chance of fighting up and out, for the trance she is in. */
export function fractionFightPenalty(): number {
	return on() ? at(FIGHT_PENALTY, live) : 0;
}

/** She went under. `cycle` is what fractionCycleFor said when the drop began. Any trance closes the
 * open chain: a cycle carries on into this trance, anything else ends it. */
export function fractionLanded(hypnotist: number | null, cycle: number): void {
	chain = null;
	live = on() ? Math.max(0, Math.min(FRACTION_MAX, cycle)) : 0;
	if (!live) return;
	tellPlayer(FRACTION_HER_LINE);
	if (hypnotist != null) sendHiddenMessage({ type: "trigger-status", text: FRACTION_HYPNOTIST_LINE }, hypnotist);
	log(`fractionation: cycle ${live} with ${hypnotist}`);
}

/** The trance ended. `counts`: her hypnotist woke her, or Wake gently finished. */
export function fractionTranceEnded(hypnotist: number | null, counts: boolean): void {
	const cycles = live;
	live = 0;
	chain = counts && on() && hypnotist != null ? { hypnotist, cycles, wokeAt: Date.now() } : null;
	if (chain) log(`fractionation: chain open with ${hypnotist} after ${cycles} cycle(s)`);
}

/** The safeword (and tests). */
export function resetFractionation(): void {
	chain = null;
	live = 0;
}

onTotalStop(resetFractionation);
