// How long a live order holds, and what ends it (v1.68.0; DW 2026-12-18, job17 items 4 and 5): "kneel for
// 10 minutes", "kneel until I snap my fingers", "you can't speak until you orgasm", "kneel for 10 minutes
// or until I say free" (whichever comes first). The pure half: the words in, what they ask for out.
// end-watch.ts holds the orders and watches for the cue.
//
// The cue reads as a compulsion's condition does, so "until anyone kisses your neck" means what "when
// anyone kisses your neck" would (compulsion-kinds.ts). Three cues are its own: a word said, snapping
// fingers, and her orgasm.
//
// Imports nothing that changes anything: the popup and the tests read lines with it.
import { normalize } from "./voice-common";
import { takeHold } from "./chain";
import { compulsionKind, type PersonKind } from "./compulsion-kinds";
import { compulsionAct } from "./compulsion-acts";
import { BODY_PARTS } from "./selftouch";

export type EndCue =
	/** "until I say free": a line from them with those words in it. */
	| { kind: "word"; who: string; word: string }
	/** "until I snap my fingers": an emote from them that snaps. */
	| { kind: "snap"; who: string }
	/** "until I speak", "until anyone comes in", "until Rei kisses your neck", "until you strip". `act`
	 * and `part` for an act: `groups` are BC's groups the part is (DW: the part must match). */
	| { kind: PersonKind; who: string; act?: string; part?: string; groups?: string[] }
	/** "until you orgasm": a real one, never resisted or ruined (DW). */
	| { kind: "orgasm" }
	/** "until I say so", "until I release you": the ordinary hold, which ends when they release it. */
	| { kind: "plain" }
	/** Words after "until" that name no cue ECHS knows. */
	| { kind: "unknown"; said: string };

/** Who a cue waits for, as resolved against the room when it was said. "*" anyone, "you" herself, else a
 * name as said, lower-case. */
export interface EndWatch {
	watchName: string;
	watchMember?: number;
}

/** A cue kept on a trigger or a chain step (v1.68.1): what ends its hold, who it waits for, and the cue in
 * her words as it was planted ("GameBot snaps their fingers"). */
export interface EndRule {
	cue: EndCue;
	watch: EndWatch | null;
	words: string;
}

export interface EndAsk {
	/** The line without its time and its "until …". */
	text: string;
	/** "for 10 minutes": how long it holds, 0 = no limit said. */
	holdMs: number;
	cue: EndCue | null;
}

// To the end of its sentence: "kneel until I say free. Good girl." keeps "Good girl."
const UNTIL = /(?:\s*,\s*|\s+)(?:or\s+)?(?:at least\s+)?(?:until|till|til)\s+([^.!?;]*)/i;

/** The "until …" part of a line as typed, or "". voice.ts reads names in it as who to wait for, never
 * as someone else being spoken to ("Missy, kneel until Rei says go"). */
export function untilText(raw: string): string {
	return UNTIL.exec(raw)?.[0] ?? "";
}

/** A line's time and cue taken out of it. A line with neither comes back as it was. */
export function splitEnd(raw: string): EndAsk {
	let text = raw;
	let cue: EndCue | null = null;
	const u = UNTIL.exec(text);
	if (u) {
		cue = readCue(u[1]);
		text = text.slice(0, u.index) + text.slice(u.index + u[0].length);
	}
	const hold = takeHold(text);
	if (!u && !hold.holdMs) return { text: raw, holdMs: 0, cue: null };
	return { text: hold.text.replace(/\s{2,}/g, " ").replace(/\s+([,.!?])/g, "$1").trim(), holdMs: hold.holdMs, cue };
}

const WHO = String.raw`([a-z]+)`;
const PLAIN = /^(?:i|we) (?:say so|say otherwise|tell you(?: (?:so|otherwise|to stop|that you can|you can|to))?|let you|release you|allow (?:it|you)|am (?:done|finished)|decide|wake you|bring you back)\b|^(?:you are|you re) (?:released|told|allowed|let go)\b|^further notice\b|^told otherwise\b/;
const ORGASM = /^you (?:cum|climax|orgasm|have (?:an |your )?(?:orgasm|climax)|come(?! (?:back|in|here|to|out|over|down|up|with)\b))\b/;
const SNAP = new RegExp(String.raw`^${WHO} snaps? (?:(?:my|his|her|their|your) )?fingers?\b|^${WHO} snaps?$`);
const SAYS = new RegExp(String.raw`^${WHO} says? (?:the (?:words?|phrase) )?(.+)$`);
const NOT_A_WORD = /^(?:anything|something|a word|so|otherwise|stop(?: it)?|that you can|you can|when)$/;

/** What the words after "until" ask for. */
export function readCue(said: string): EndCue {
	const n = normalize(said);
	if (!n) return { kind: "unknown", said };
	if (PLAIN.test(n)) return { kind: "plain" };
	if (ORGASM.test(n)) return { kind: "orgasm" };
	const snap = SNAP.exec(n);
	if (snap) return { kind: "snap", who: snap[1] ?? snap[2] };
	const says = SAYS.exec(n);
	if (says && !NOT_A_WORD.test(says[2])) return { kind: "word", who: says[1], word: says[2] };
	// The rest read as a compulsion's condition would: "when anyone comes in", "when I speak", "when Rei
	// kisses your neck", "when you strip".
	for (const kind of ["arrive", "speak", "act"] as const) {
		for (const c of compulsionKind(kind)!.read(`when ${n}`)) {
			if (c.index !== 0 || !c.asks) continue;
			const asks = c.asks as { who: string; act?: string };
			if (kind !== "act") return { kind, who: asks.who };
			const act = compulsionAct(asks.act);
			// A touch names the part it must land on; an item, a garment or a pose says it already.
			const part = !act || act.items || act.clothes || act.pose ? undefined : /\byour ([a-z]+)\b/.exec(n)?.[1];
			const groups = part ? BODY_PARTS[part] : undefined;
			return { kind, who: asks.who, act: asks.act, ...(part && groups ? { part, groups } : {}) };
		}
	}
	return { kind: "unknown", said: said.trim() };
}

/** Does this cue wait for someone (rather than a time, her orgasm, or nothing)? */
export function cueWho(cue: EndCue | null): string | null {
	return cue && "who" in cue ? cue.who : null;
}

/** The cue in words. `who`: the one it waits for as the reader knows them ("Rei", "anyone", "you").
 * `subject`: "you" for her own screen, "they" for the hypnotist's. `doerIsReader`: the hypnotist told
 * about their own cue ("until you snap your fingers"). */
export function describeCue(cue: EndCue, who: string, subject: "you" | "they", doerIsReader = false): string {
	const second = doerIsReader || who === "you";
	const their = second ? "your" : "their";
	switch (cue.kind) {
		case "orgasm":
			return subject === "you" ? "you orgasm" : "they orgasm";
		case "word":
			return `${who} ${second ? "say" : "says"} "${cue.word}"`;
		case "snap":
			return `${who} ${second ? "snap" : "snaps"} ${their} fingers`;
		case "plain":
		case "unknown":
			return "";
	}
	const says = compulsionKind(cue.kind)!.says({ fireOn: cue.kind, watchName: who === "anyone" ? "*" : who, act: cue.act } as any, { subject, who, toDoer: doerIsReader });
	let words = says.replace(/^when /, "");
	if (cue.part) words = words.replace(/\b(you|them)$/, subject === "you" ? `your ${cue.part}` : `their ${cue.part}`);
	return words;
}
