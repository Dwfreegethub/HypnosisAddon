// Random choices on a trigger (v1.83.0; DW 2026-12-18, job17 item 28 A). Each time it fires, ONE of its
// choices happens (equal chance, never the same one twice in a row), along with its every-time actions.
//
//   "Missy, your trigger word is dolly"
//   "Missy, either kneel and blush, or giggle"    <- a list on one line: two choices
//   "Missy, or cry"                               <- "or" starts the next choice
//   "Missy, that is the list"                     <- closes it; what follows happens every time
//   "Missy, you will blush"                       <- every time
//   "Missy, remember trigger"
//
// One choice per line while recording; "or" at the start of a line starts the next. A list may also
// start without "either": "Missy, kneel" then "Missy, or giggle" makes the line before it choice 1.
// "That is the list" can end a line too ("Missy, or cry, that is the list"). A choice may hold several
// actions; the trigger's 8-action cap counts them all. Choices are for step 1 only (not later chain
// steps). Only words: sets, imports and remembered triggers carry it because they carry the lines.
//
// Firing: `lastPick` is saved on the trigger, so the hold, its release and a reload all work on the
// actions that pick applied (liveActions) and nothing else.
import { countActions, countWords } from "./trigger-builds";
import type { Trigger } from "./storage";

/** DW's default (2026-12-18): up to five choices on one trigger. */
export const MAX_CHOICES = 5;

/** What a line said about choices, with the planter's names already taken out. */
export interface ChoiceWords {
	/** "either" starts a list; "or" starts the next choice. */
	lead: "either" | "or" | null;
	/** The words of each choice, in order: several only after "either". */
	parts: string[];
	/** Ended with "that is the list". */
	closes: boolean;
}

const CLOSE = /[\s,;:.!-]*(?:\band\s+)?\bthat(?:\s+is|'s|s|\s+s)\s+(?:the|your|my)\s+(?:whole\s+)?list\b[\s.!]*$/i;
const LEAD = /^(either|or)\b[\s,;:-]*/i;
const EITHER_SPLIT = /\s*,?\s*\bor\b\s+/i;
const TRIM = /^[\s,;:]+|[\s,;:.]+$/g;

/** Does the line end with "that is the list"? (Sets keep such a line.) */
export function endsChoiceList(text: string): boolean {
	return CLOSE.test(text.replace(/[\u2018\u2019]/g, "'"));
}

/** Read a line's choice words, or null when it has none. */
export function readChoiceWords(body: string): ChoiceWords | null {
	let text = body.replace(/[\u2018\u2019]/g, "'").trim();
	let closes = false;
	const c = CLOSE.exec(text);
	if (c) {
		closes = true;
		text = text.slice(0, c.index);
	}
	text = text.replace(TRIM, "");
	let lead: ChoiceWords["lead"] = null;
	const m = LEAD.exec(text);
	if (m) {
		lead = m[1].toLowerCase() as "either" | "or";
		text = text.slice(m[0].length);
	}
	if (!lead && !closes) return null;
	const parts = (lead === "either" ? text.split(EITHER_SPLIT) : [text]).map((p) => p.replace(TRIM, "")).filter(Boolean);
	return { lead, parts, closes };
}

/** Words cut at "and" / "then" (not inside double quotes): "kneel and blush" -> ["kneel", "blush"].
 * Used for any line said while a trigger is set up, choices included (voice.ts handleSeveralActions),
 * and only when each piece is an action on its own, so "hands and knees" stays whole. */
export function splitChoiceActions(part: string): string[] {
	const pieces: string[] = [];
	let from = 0;
	let quoted = false;
	const sep = /^\s*,?\s*\b(?:and then|and|then)\b\s+/i;
	for (let i = 0; i < part.length; i++) {
		const ch = part[i];
		if (ch === '"' || ch === "\u201c" || ch === "\u201d") quoted = !quoted;
		if (quoted || !/[\s,]/.test(ch) || (i > 0 && /[\s,]/.test(part[i - 1]))) continue;
		const m = sep.exec(part.slice(i));
		if (!m) continue;
		pieces.push(part.slice(from, i));
		from = i + m[0].length;
		i = from - 1;
	}
	pieces.push(part.slice(from));
	return pieces.map((p) => p.replace(TRIM, "")).filter(Boolean);
}

/** The actions the trigger's last firing applied: its every-time ones and the choice it picked. */
export function liveActions(t: Pick<Trigger, "actions" | "choices" | "lastPick" | "atCount" | "buildCount">): string[] {
	const pick = t.choices && t.lastPick !== undefined ? (t.choices[t.lastPick] ?? []) : [];
	// Actions that joined in on a count (v1.85.0, trigger-builds.ts).
	const counted = countActions(t);
	return pick.length || counted.length ? [...t.actions, ...pick, ...counted] : t.actions;
}

/** Every action it could apply: every-time ones and all its choices. */
export function allActions(t: Pick<Trigger, "actions" | "choices" | "atCount">): string[] {
	const counted = (t.atCount ?? []).flatMap((c) => c.actions);
	return t.choices || counted.length ? [...t.actions, ...(t.choices ?? []).flat(), ...counted] : t.actions;
}

/** Pick the next choice: equal chance, never the one picked last time. `rand` is for the suites. */
export function pickChoice(t: Pick<Trigger, "choices" | "lastPick">, rand: () => number = Math.random): number {
	const n = t.choices?.length ?? 0;
	if (n < 2) return 0;
	const last = t.lastPick;
	if (last === undefined || last < 0 || last >= n) return Math.min(n - 1, Math.floor(rand() * n));
	const i = Math.min(n - 2, Math.floor(rand() * (n - 1)));
	return i >= last ? i + 1 : i;
}

/** Its choices in words: "one of: kneel and blush / giggle", or "" with none. */
export function choiceWords(t: Pick<Trigger, "choices">, describe: (id: string) => string): string {
	if (!t.choices?.length) return "";
	return `one of: ${t.choices.map((c) => c.map(describe).join(" and ")).join(" / ")}`;
}

/** What a trigger does, in words, choices included: for the lists and detail views. */
export function doesWords(t: Pick<Trigger, "actions" | "choices" | "atCount">, describe: (id: string) => string): string[] {
	const words = t.actions.map(describe);
	const choices = choiceWords(t, describe);
	return [...words, ...(choices ? [choices] : []), ...countWords(t, describe)];
}

/** On load and import: a malformed list goes (its actions are not guessed at), and a pick out of range. */
export function cleanChoices(t: Trigger): void {
	if (t.choices !== undefined) {
		const ok =
			Array.isArray(t.choices) &&
			t.choices.length >= 2 &&
			t.choices.length <= MAX_CHOICES &&
			t.choices.every((c) => Array.isArray(c) && c.length > 0 && c.every((a) => typeof a === "string"));
		if (!ok) delete t.choices;
	}
	if (t.lastPick !== undefined && !(t.choices && Number.isInteger(t.lastPick) && t.lastPick >= 0 && t.lastPick < t.choices.length)) delete t.lastPick;
}
