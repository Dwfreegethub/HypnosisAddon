// Delay chains (v1.43.0; DW 2026-12-11, job7): "Missy, your trigger word is bell, kneel, 30 minutes
// later you will stand, 20 minutes later you will giggle". A trigger or compulsion carries later
// steps; each runs a set wait after the one before. The pure half lives here (reading the words,
// the limits); recording a step is trigger-record.ts, running a chain is voice.ts.
//
// Imports nothing from voice.ts or the trigger files, so both may use it.

/** One later step of a chain: how long after the step before, and what it does. */
import { plural } from "./words";
import type { EndRule } from "./end-cue";

export interface ChainStep {
	waitMs: number;
	/** Action ids, as a trigger's own `actions`. */
	actions: string[];
	/** How long this step's hold lasts when the hypnotist said ("kneel for 10 minutes"). Absent =
	 * her usual "Minutes a fired trigger lasts". */
	holdMs?: number;
	/** "until I snap my fingers" on this step (v1.68.1): its hold ends on the cue, or at its time. */
	until?: EndRule;
}

/** A chain on its way: the next step (1 = the first later step) and the wait left before it.
 * `session`: the hypnotist whose trance it was started in; it ends with that trance (DW decision 5). */
export interface ChainRun {
	next: number;
	leftMs: number;
	session?: number;
}

/** Everyone but her BC owner and her full keyholders (DW decision 8). */
export const CHAIN_STEPS_MAX = 10;
export const CHAIN_WAIT_MAX_MS = 4 * 3_600_000;
/** Her BC owner and full keyholders: no wait limit, but 25 steps (storage: one blob, one message). */
export const CHAIN_STEPS_MAX_BIG = 25;
/** A whole chain (every wait added up) never runs past the longest a trigger may last (8a). */
export const CHAIN_TOTAL_MAX_MS = 30 * 86_400_000;
/** Shorter than this reads as the same moment; the command beat alone is 2 to 5 seconds. */
export const CHAIN_WAIT_MIN_MS = 10_000;
/** The longest one step may be asked to hold: the same as her own setting's top. */
export const HOLD_MAX_MS = 86_400_000;

const NUM = String.raw`(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty five|forty|fifty|sixty|ninety|half an?)`;
const UNIT = String.raw`(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)`;
const WORDS: Record<string, number> = {
	a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
	ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, "forty five": 45, forty: 40,
	fifty: 50, sixty: 60, ninety: 90, "half a": 0.5, "half an": 0.5,
};
const UNIT_MS: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

/** Is this planter her BC owner or a full keyholder (decision 8)? keyholder.ts answers; registered
 * from there so voice.ts need not import it (an import from voice.ts reorders the bundle's start). */
let bigPlanter: (member: number) => boolean = () => false;
export function registerBigPlanter(check: (member: number) => boolean): void {
	bigPlanter = check;
}
export function isBigPlanter(member: number): boolean {
	return bigPlanter(member);
}

/** "30" "minutes" -> ms, or 0. */
export function spanMs(num: string, unit: string): number {
	const n = num.toLowerCase().replace(/\s+/g, " ");
	const amount = /^\d+$/.test(n) ? Number(n) : WORDS[n];
	const ms = UNIT_MS[unit.toLowerCase()[0]];
	return amount && ms ? Math.round(amount * ms) : 0;
}

// Where a later step starts: "30 minutes later", "then an hour later", "half an hour later",
// "after 20 minutes", "then after another 5 minutes". Not "fades after 10 minutes" (a lifespan) and
// not "5 minutes after you wake" (a wake compulsion: there the number comes first).
const STEP_LEAD = new RegExp(
	String.raw`(?:^|[,;.!?]+\s*|\s+[-–—]+\s*|\s+)(?:(?:and|so)\s+)?(?:then\s+)?(?:` +
		String.raw`(?:(?:about|exactly|some|another|roughly)\s+)?${NUM}\s+${UNIT}\s+later` +
		String.raw`|(?<!(?:fades?|wears? off|goes away|disappears?|ends?|expires?|lasts?)\s)after\s+(?:(?:another|about|exactly|roughly)\s+)?${NUM}\s+${UNIT}(?!\s+after\b)` +
		String.raw`)\b[,:]?\s*`,
	"gi",
);

// "for 10 minutes" on a clause: how long that step holds. Not a lifespan ("this trigger lasts for
// 10 minutes", "you will obey it for an hour"), which takeOptions reads.
const HOLD = new RegExp(
	String.raw`[,]?\s*(?<!(?:lasts?|holds?|works?|it|this|that|trigger|obey|respond to|answer|react to)\s)\bfor\s+(?:(?:about|exactly|the next)\s+)?${NUM}\s+${UNIT}\b`,
	"i",
);

// "even after you wake": keep a chain started in a trance going once she wakes (decision 5).
const KEEP = /[,]?\s*(?:and\s+)?\beven (?:after|when|once|if) you (?:wake(?: up)?|open your eyes|come (?:back|up|out of it))\b/i;

export interface ChainSplit {
	/** The line before the first step phrase (the planting itself, or a step's first part). */
	first: string;
	steps: { waitMs: number; text: string }[];
}

/** Split a raw line at its step phrases. `steps` is empty when it has none. Text is kept raw, so
 * words to say keep their case. A step phrase with nothing after it is dropped. */
export function splitChainLine(raw: string): ChainSplit {
	const marks: { at: number; end: number; waitMs: number }[] = [];
	STEP_LEAD.lastIndex = 0;
	let m: RegExpExecArray | null;
	while ((m = STEP_LEAD.exec(raw))) {
		const num = m[1] ?? m[3];
		const unit = m[2] ?? m[4];
		marks.push({ at: m.index, end: m.index + m[0].length, waitMs: spanMs(num, unit) });
		if (m[0].length === 0) STEP_LEAD.lastIndex++;
	}
	if (!marks.length) return { first: raw, steps: [] };
	const steps = marks.map((mk, i) => ({
		waitMs: mk.waitMs,
		text: raw.slice(mk.end, i + 1 < marks.length ? marks[i + 1].at : raw.length).replace(/^[\s,;:.]+|[\s,;.]+$/g, ""), // a closing full stop is the line's, not the words'

	}));
	return { first: raw.slice(0, marks[0].at).replace(/[\s,;]+$/, ""), steps: steps.filter((s) => s.waitMs > 0) };
}

/** Take "for 10 minutes" out of a clause: the clause without it, and the hold asked for (0 = none). */
export function takeHold(raw: string): { text: string; holdMs: number } {
	const m = HOLD.exec(raw);
	if (!m) return { text: raw, holdMs: 0 };
	const ms = spanMs(m[1], m[2]);
	if (!ms) return { text: raw, holdMs: 0 };
	return { text: (raw.slice(0, m.index) + raw.slice(m.index + m[0].length)).replace(/\s{2,}/g, " ").trim(), holdMs: Math.min(ms, HOLD_MAX_MS) };
}

/** Take "even after you wake" out of a line. */
export function takeKeep(raw: string): { text: string; keep: boolean } {
	const m = KEEP.exec(raw);
	if (!m) return { text: raw, keep: false };
	return { text: (raw.slice(0, m.index) + raw.slice(m.index + m[0].length)).replace(/\s{2,}/g, " ").trim(), keep: true };
}

/** Her own limits (v1.47.0, decision 9): absent = none of her own. They only tighten ECHS's. */
export interface OwnChainLimits {
	steps?: number;
	waitMs?: number;
}

/** Why one more step of `waitMs` may not be added to a chain already holding `waits`, or null.
 * `big`: the planter is her BC owner or a full keyholder. `own`: her own settings, which hold for
 * everyone. In the hypnotist's words. */
export function stepRefusal(waits: number[], waitMs: number, big: boolean, own: OwnChainLimits = {}): string | null {
	if (own.steps !== undefined && waits.length >= own.steps)
		return own.steps === 0 ? "their own settings allow no later steps" : `their own settings allow at most ${plural(own.steps, "later step")}`;
	const max = big ? CHAIN_STEPS_MAX_BIG : CHAIN_STEPS_MAX;
	if (waits.length >= max) return `a chain can have at most ${max} later steps${big ? "" : " (their owner or a full keyholder can plant up to " + CHAIN_STEPS_MAX_BIG + ")"}`;
	if (waitMs < CHAIN_WAIT_MIN_MS) return "a step needs a wait of at least 10 seconds";
	if (own.waitMs !== undefined && waitMs > own.waitMs) return `their own settings allow a wait of at most ${describeWait(own.waitMs)} between steps`;
	if (!big && waitMs > CHAIN_WAIT_MAX_MS) return "a wait can be at most 4 hours (no limit for their owner or a full keyholder)";
	const total = waits.reduce((a, b) => a + b, 0) + waitMs;
	if (total > CHAIN_TOTAL_MAX_MS) return "a whole chain can last at most 30 days";
	return null;
}

/** "30 minutes", "2 hours", "45 seconds". */
export function describeWait(ms: number): string {
	if (ms < 60_000) return plural(Math.round(ms / 1000), "second");
	if (ms < 3_600_000) return plural(Math.round(ms / 60_000), "minute");
	if (ms < 86_400_000) {
		const h = Math.floor(ms / 3_600_000);
		const min = Math.round((ms % 3_600_000) / 60_000);
		return min ? `${plural(h, "hour")} ${plural(min, "minute")}` : plural(h, "hour");
	}
	const d = Math.floor(ms / 86_400_000);
	const h = Math.round((ms % 86_400_000) / 3_600_000);
	return h ? `${plural(d, "day")} ${plural(h, "hour")}` : plural(d, "day");
}

// A saved cue (v1.68.1, end-cue.ts), checked here, where storage.ts can import it without the parser.
const CUE_KINDS = ["word", "snap", "arrive", "speak", "act", "orgasm"];

/** A saved cue, checked: anything malformed is dropped (a reload or an old save). */
export function cleanEndRule(v: any): EndRule | undefined {
	const c = v?.cue;
	if (!c || !CUE_KINDS.includes(c.kind) || typeof v.words !== "string") return undefined;
	if (c.kind !== "orgasm" && typeof c.who !== "string") return undefined;
	if (c.kind === "word" && typeof c.word !== "string") return undefined;
	if (c.kind === "act" && typeof c.act !== "string") return undefined;
	if (c.groups !== undefined && !(Array.isArray(c.groups) && c.groups.every((g: unknown) => typeof g === "string"))) return undefined;
	const w = v.watch;
	if (w !== null && !(w && typeof w.watchName === "string" && (w.watchMember === undefined || typeof w.watchMember === "number"))) return undefined;
	return { cue: c, watch: w, words: v.words };
}
