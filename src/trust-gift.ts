import { log } from "./log";
import { session, SubjectSession } from "./session-state";

// --- "I trust you" (v0.94.0, DW 2026-09-26) ----------------------------------------------
//
// The subject says "I trust you, Eri" (or whispers "I trust you" to Eri, or types
// /echs trust Eri). For the next 5 minutes, an induction from Eri skips the Agree / Ignore /
// Fight box and goes ahead as Agree, and for that one induction her trust in Eri counts as at
// least 65. DW's choices: the name is required; it reaches session and arousal only; a floor of
// 65; and it is USED UP BY ONE INDUCTION. So once an induction takes it, it lasts for that
// induction and the trance it leads to (retries after a miss included), and then it is gone,
// however soon; if no induction comes within 5 minutes, it lapses unused.
//
// Where it reaches, and why here: it is in trustStep(), so it helps the induction LAND, and
// it makes deepening certain. Since v0.97.0 it adds nothing to depth itself: depth no longer comes
// from the chance, and the gift's only part in it is that she goes along with it (Agree), which is
// her own stance (trust.md §11a). It does not open the lasting effects (lasting.ts): those outlast it.
// Nothing is stored: a gift is a moment, and a reload forgets it.
//
// It is her own client, reading her own words (rule 1). The safeword clears it (rule 2).
const TRUST_GIFT_MINUTES = 5;
export const TRUST_GIFT_FLOOR = 65;
interface TrustGift {
	memberId: number;
	name: string;
	/** Until when an unused gift is waiting for an induction. */
	until: number;
	/** The session object the gift was spent on. `session` is replaced wholesale by
	 * freshSession() whenever an encounter ends, so identity is exactly "this induction". */
	spentOn: SubjectSession | null;
}
let trustGift: TrustGift | null = null;

export function trustGiftWaiting(memberId: number): boolean {
	return !!trustGift && trustGift.memberId === memberId && !trustGift.spentOn && Date.now() < trustGift.until;
}

/** The floor the gift lends right now, or 0. */
export function trustGiftFloor(memberId: number): number {
	const g = trustGift;
	if (!g || g.memberId !== memberId) return 0;
	if (g.spentOn) return g.spentOn === session && session.phase !== "Idle" ? TRUST_GIFT_FLOOR : 0;
	return Date.now() < g.until ? TRUST_GIFT_FLOOR : 0;
}

/** Spend the gift on the encounter in progress. */
export function spendTrustGift(): void {
	if (trustGift) trustGift.spentOn = session;
	log(`trust gift spent on this induction (floor ${TRUST_GIFT_FLOOR})`);
}

/** Was their gift spent on the encounter in progress? */
export function trustGiftSpent(memberId: number): boolean {
	return !!trustGift && trustGift.memberId === memberId && trustGift.spentOn === session;
}

/** A new gift, waiting for an induction. Replaces any other. Returns how many minutes it waits. */
export function offerTrustGift(memberId: number, name: string, from = Date.now()): number {
	// `from`: when it starts waiting. Given during their cooldown, from its end (v1.66.8): before, a
	// gift given then was spent on the wait and gone by the time they could try again.
	trustGift = { memberId, name, until: Math.max(Date.now(), from) + TRUST_GIFT_MINUTES * 60_000, spentOn: null };
	log(`trust gift to ${name} [${memberId}], waiting ${TRUST_GIFT_MINUTES} min`);
	return TRUST_GIFT_MINUTES;
}

/** The safeword takes it back (rule 2). */
export function clearTrustGift(): void {
	trustGift = null;
}
