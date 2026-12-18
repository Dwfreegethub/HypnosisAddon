// Routines (v1.78.0; DW 2026-12-18): a set that keeps a whole stretch of a session, not only triggers.
// "You do the same 5 things at the start of most of your sessions. Record something to do those."
//
// DW's calls: the kind is picked when recording or writing (a set is Triggers or a Routine); it plays only
// once she is already under; lines go 10 s apart so they do not stack; a "wait 30 seconds" line holds the
// next one longer (up to 10 minutes); recording keeps everything said to her, talk included; her own
// "Routines" setting (Ask / Accept / Refuse) is separate from her trigger sets one.
//
// Pure: storage and trigger-sets.ts both read wait lines with it.

/** DW 2026-12-18: 10 s between lines, so they are less likely to stack. */
export const ROUTINE_LINE_GAP_MS = 10_000;
/** The longest a wait line holds the next one. */
export const MAX_ROUTINE_WAIT_MS = 10 * 60_000;
/** About as many lines as a set of triggers holds. */
export const MAX_ROUTINE_LINES = 40;

const NUMBER_WORDS: Record<string, number> = {
	a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
	fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, fifty: 50, sixty: 60, ninety: 90,
};
const WAIT_LINE = /^(?:wait|pause)(?:\s+for)?\s+(\d{1,4}|[a-z-]+)\s*(seconds?|secs?|s|minutes?|mins?|m)\.?$/i;

/** A wait line's length in ms ("wait 30 seconds", "pause for 2 minutes"), capped at 10 minutes; null if it
 * is not one. */
export function readWait(line: string): number | null {
	const m = WAIT_LINE.exec(String(line ?? "").trim());
	if (!m) return null;
	const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1].toLowerCase()];
	if (!n) return null;
	const ms = n * (/^m/i.test(m[2]) ? 60_000 : 1000);
	return Math.min(ms, MAX_ROUTINE_WAIT_MS);
}

/** A wait, as a line in a routine. */
export function waitLine(ms: number): string {
	const s = Math.round(Math.min(Math.max(ms, 1000), MAX_ROUTINE_WAIT_MS) / 1000);
	return s % 60 === 0 ? `wait ${s / 60} minute${s === 60 ? "" : "s"}` : `wait ${s} seconds`;
}

/** A routine's lines as kept: no wait first or last (nothing to hold), at most MAX_ROUTINE_LINES. */
export function trimRoutine(lines: string[]): string[] {
	const out = lines.slice(0, MAX_ROUTINE_LINES);
	while (out.length && readWait(out[0]) !== null) out.shift();
	while (out.length && readWait(out[out.length - 1]) !== null) out.pop();
	return out;
}

/** How long after each spoken line the next one comes: 10 s, or the waits between them if longer. One entry
 * per spoken line (the last is 0). */
export function routineGaps(lines: string[]): { line: string; after: number }[] {
	const out: { line: string; after: number }[] = [];
	let wait = 0;
	for (const l of lines) {
		const w = readWait(l);
		if (w !== null) {
			wait += w;
			continue;
		}
		if (out.length) out[out.length - 1].after = Math.min(Math.max(ROUTINE_LINE_GAP_MS, wait), MAX_ROUTINE_WAIT_MS);
		out.push({ line: l, after: 0 });
		wait = 0;
	}
	return out;
}

/** How many lines are said (waits not counted). */
export function spokenCount(lines: string[]): number {
	return lines.filter((l) => readWait(l) === null).length;
}
