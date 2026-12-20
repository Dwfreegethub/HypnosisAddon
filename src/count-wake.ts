// Waking on a count (v1.48.0, DW 2026-12-13): "Missy, on the count of five you will wake up", then
// "one", "two", "three"... Each number lifts her an even share of the way up from where the count
// started, and the last number wakes her (DW: even share, not one tier per number, so any count from
// 2 to 10 ends at the surface).
//
// DW's other answers:
//   - Stalled: a count that stops partway leaves her where it got to, still in trance. After 2 minutes
//     with no next number it is dropped; a new "on the count of" starts over from there.
//   - Locked in: while the count runs, deepening lines from the hypnotist do nothing (they are told
//     why). Other suggestions between numbers land as usual. Wake words, /echs wake and the
//     safeword still end it at once: waking is never gated.
//
// The numbers need no name: once the count is announced (named, in their trance), a line from that
// hypnotist that starts with a later number is a step. Pure parsing here; session.ts moves her.

/** How long a count waits for its next number before it is dropped. */
export const COUNT_STALE_MS = 120_000;
export const COUNT_MIN = 2;
export const COUNT_MAX = 10;

const WORDS: Record<string, number> = {
	one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};
const NUM = String.raw`(10|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten)`;

function value(word: string): number {
	return /^\d+$/.test(word) ? Number(word) : (WORDS[word] ?? 0);
}

// "on the count of five", "on a count of 5", "when I count to five", "I'll count (up) (from one) to
// five", "as I count to five", "by the count of five".
const START = [
	new RegExp(String.raw`\b(?:on|by|at) (?:the|a|my) count of ${NUM}\b`),
	new RegExp(String.raw`\b(?:i ll|i will|i am going to|i m going to|im going to|let me|as i|when i|while i|i) count (?:you )?(?:up )?(?:from (?:one|1|zero|0) )?(?:up )?to ${NUM}\b`),
];
// What makes it a WAKING count and not "on the count of three, kneel".
const WAKES = /\b(?:wake|wakes|waking|awake|awaken|come up|come back|surface|open your eyes|eyes open)\b/;

/** "on the count of five you will wake up" (already normalized) -> 5, or 0. */
export function countStart(text: string): number {
	if (!WAKES.test(text)) return 0;
	for (const p of START) {
		const m = p.exec(text);
		if (!m) continue;
		const n = value(m[1]);
		return n >= COUNT_MIN && n <= COUNT_MAX ? n : 0;
	}
	return 0;
}

/** A line that opens with a number ("two", "Three...", "and four", "5, wide awake") -> it, or 0.
 * Normalized text. "One more thing" is not a count: the number must stand alone as the first word. */
export function countNumber(text: string): number {
	const m = new RegExp(String.raw`^(?:and |now |then )?${NUM}(?:$|\s+(?!more\b|of\b|thing\b|last\b|day\b|time\b|minute|second|hour))`).exec(text.trim());
	return m ? value(m[1]) : 0;
}

/** Where a count leaves her after `n` of `total`, from `start`: an even share per number. */
export function countDepth(start: number, n: number, total: number): number {
	return Math.max(0, Math.round(start * (1 - n / total)));
}

// --- Counting her down, deeper (v1.88.0, DW 2026-12-20, job17 item 14) ---------------------------
// "Missy, as I count down from five you will sink deeper", then "five", "four"... "one". The numbers
// only build it: on the last one ("one") it is ONE deepening roll, with a bonus (session.ts). DW: it
// works a little better than a plain "deeper", more so on someone fighting, and is used less often.

// "count (you) down from five", "counting backwards from 10", "count down from five to one".
const DOWN_START = new RegExp(String.raw`\bcount(?:ing)? (?:you |her |him |them )?(?:down|backwards?|back down) from ${NUM}\b`);

/** "as I count down from five you will sink deeper" (already normalized) -> 5, or 0. Not when it
 * says to wake: counting down to waking is not a deepening. */
export function countDownStart(text: string): number {
	if (WAKES.test(text)) return 0;
	const m = DOWN_START.exec(text);
	if (!m) return 0;
	const n = value(m[1]);
	return n >= COUNT_MIN && n <= COUNT_MAX ? n : 0;
}
