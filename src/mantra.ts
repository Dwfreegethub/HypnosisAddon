// Mantras (v1.92.0, DW 2026-12-20, job18 item 2): "Missy, every few minutes you will say: I love to
// obey". Said FOR her, aloud, on a clock, through the same path as "you will say" (voice.ts
// speakForSubject: a gag garbles it, Made to Speak must still be on, at most a few forced lines a
// minute).
//
// DW's answers:
//   - It lasts while she is under, and "that will stay with you" carries it past the wake like any
//     suggestion. "You can stop saying it" (or "you may speak freely") ends it at any time.
//   - The hypnotist's own number ("every 5 minutes"); with no number ("every few minutes", "every so
//     often", "your mantra is …") a fresh 3 to 5 minutes each time. Never more often than every 2
//     minutes, and one mantra at a time: a new one replaces the old. That is the flood limit.
//
// Said once when it is given, so the hypnotist sees it took, then on its clock.
// Planted and carried as a "mantra:<minutes>:<words>" action; 0 minutes is "every few".
import { log } from "./log";
import { scheduleTimer, cancelTimer } from "./timers";
import { unwrapSaid, wordsKey } from "./must-say";

export const MANTRA_MIN_MINUTES = 2;
export const MANTRA_MAX_MINUTES = 60;
/** "Every few minutes": a fresh pick in this range each time. */
const FEW_MIN = 3;
const FEW_MAX = 5;
const TIMER_KEY = "mantra";

const NUMBER_WORDS: Record<string, number> = {
	one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
	fifteen: 15, twenty: 20, thirty: 30, "forty five": 45, sixty: 60,
};

/** The clock clause: "every 5 minutes", "every few minutes", "every so often". Group 1: a number. */
const EVERY = new RegExp(
	String.raw`[\s,;]*\b(?:every\s+(?:(\d+|${Object.keys(NUMBER_WORDS).join("|")})\s+minutes?|minute|(?:few|couple(?:\s+of)?|several)\s+minutes|so\s+often|now\s+and\s+then)|from\s+time\s+to\s+time|now\s+and\s+then)\b[\s,;:]*`,
	"i",
);
/** The words: "you will say: …", "say …", "repeat …", "chant …". Group 1. */
const SAY = /\b(?:(?:you|you\s+will|you['‘’ʼ]ll|i\s+want\s+you\s+to)\s+)?(?:say|repeat|recite|chant)(?:\s+(?:the\s+words|these\s+words|this|aloud|out\s+loud))?\s*[,:]?\s+(.+?)\s*$/i;
/** "Your mantra is: I obey" (no clock named: every few minutes). Group 1. */
const IS_MANTRA = /\byour\s+(?:new\s+)?mantra\s+(?:is|will\s+be)\s*[,:]?\s+(.+?)\s*$/i;
const NOT_WORDS = /^(?:nothing|anything|a word|not a word|no more|it|that|this)[.!]*$/i;

export interface Mantra {
	text: string;
	/** 0: every few minutes (3 to 5, fresh each time). */
	minutes: number;
	from: number | null;
}

/** The words and the clock from a raw line, or null. Only with a clock or the word "mantra": a plain
 * "you will say 'I obey'" is said once, as before. */
export function parseMantra(raw: string): { text: string; minutes: number } | null {
	let text: string | null = null;
	let minutes = 0;
	const every = EVERY.exec(raw);
	if (every) {
		const n = every[1]?.toLowerCase();
		if (n) minutes = /^\d+$/.test(n) ? Number(n) : NUMBER_WORDS[n] ?? 0;
		else if (/\bevery\s+minute\b/i.test(every[0])) minutes = 1;
		const rest = raw.slice(0, every.index) + " " + raw.slice(every.index + every[0].length);
		text = SAY.exec(rest.trim())?.[1] ?? IS_MANTRA.exec(rest.trim())?.[1] ?? null;
	} else {
		text = IS_MANTRA.exec(raw)?.[1] ?? null;
	}
	if (!text) return null;
	text = unwrapSaid(text);
	if (!wordsKey(text) || NOT_WORDS.test(text)) return null;
	return { text: text.slice(0, 200), minutes: clampMinutes(minutes) };
}

function clampMinutes(m: number): number {
	if (!m) return 0;
	return Math.max(MANTRA_MIN_MINUTES, Math.min(MANTRA_MAX_MINUTES, Math.round(m)));
}

const RELEASE: RegExp[] = [
	/\byou (?:can|may) stop (?:saying|repeating|chanting) (?:it|that|this|your mantra|those words|the words|the mantra)\b/,
	/\bstop (?:saying|repeating|chanting) (?:it|that|this|your mantra|those words|the words|the mantra)\b/,
	/\byou (?:do not|don t|no longer) (?:have|need) to (?:say|repeat|chant) (?:it|that|your mantra|the mantra|those words)(?: any ?more)?\b/,
	/\b(?:no more|forget your|drop your|let go of your) mantra\b/,
	/\byour mantra (?:is gone|ends|is over|fades|stops)\b/,
];
/** "You can stop saying it", "no more mantra". Normalised text. */
export function isMantraRelease(normalised: string): boolean {
	return RELEASE.some((p) => p.test(normalised));
}

// --- The action id: "mantra:<minutes>:<words>" -------------------------------------------------------

export const MANTRA_PREFIX = "mantra:";
export function mantraActionId(text: string, minutes: number): string {
	return `${MANTRA_PREFIX}${clampMinutes(minutes)}:${text.slice(0, 200)}`;
}
export function parseMantraId(id: string): { text: string; minutes: number } | null {
	if (!id.startsWith(MANTRA_PREFIX)) return null;
	const rest = id.slice(MANTRA_PREFIX.length);
	const colon = rest.indexOf(":");
	if (colon < 0) return null;
	const minutes = Number(rest.slice(0, colon));
	const text = rest.slice(colon + 1);
	if (!text || !Number.isInteger(minutes) || minutes < 0) return null;
	return { text, minutes: clampMinutes(minutes) };
}
export function describeMantra(m: { text: string; minutes: number }): string {
	return `says "${m.text}" ${clockWords(m.minutes)}`;
}
export function clockWords(minutes: number): string {
	return minutes ? `every ${minutes} minutes` : "every few minutes";
}
/** The same mantra, whatever the capitals and punctuation. */
export function sameMantra(a: { text: string }, b: { text: string }): boolean {
	return wordsKey(a.text) === wordsKey(b.text);
}

// --- The running mantra --------------------------------------------------------------------------------

let current: Mantra | null = null;
let speaker: ((text: string) => void) | null = null;

/** voice.ts hands over its speakForSubject, so a mantra goes the same way as every forced line. */
export function setMantraSpeaker(fn: (text: string) => void): void {
	speaker = fn;
}

function nextDelayMs(m: Mantra): number {
	const minutes = m.minutes || FEW_MIN + Math.random() * (FEW_MAX - FEW_MIN);
	return Math.round(minutes * 60_000);
}

function schedule(): void {
	if (!current) return;
	scheduleTimer(TIMER_KEY, nextDelayMs(current), () => {
		if (!current) return;
		say();
		schedule();
	});
}

/** Say it now (the clock's own step; exported for the suite). */
export function say(): void {
	if (current && speaker) speaker(current.text);
}

/** Start a mantra, replacing any other. `now`: said once at once (a live line, a trigger). */
export function startMantra(text: string, minutes: number, from: number | null, now = true): void {
	current = { text, minutes: clampMinutes(minutes), from };
	log(`mantra: "${text}" ${clockWords(current.minutes)} (from ${from})`);
	if (now) say();
	schedule();
}

/** Put a saved one back after a reload, without saying it at once. */
export function restoreMantra(saved: unknown): void {
	const m = saved as Partial<Mantra> | null;
	if (!m || typeof m.text !== "string" || !m.text) return;
	startMantra(m.text, typeof m.minutes === "number" ? m.minutes : 0, typeof m.from === "number" ? m.from : null, false);
}

export function stopMantra(): boolean {
	cancelTimer(TIMER_KEY);
	const had = !!current;
	current = null;
	return had;
}

export function currentMantra(): Mantra | null {
	return current;
}

