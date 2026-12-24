// Shared by voice.ts and voice-activities.ts: reading a chat line (normalize, unstutter, stripOOC,
// her names), the command pulse, and the timings both pace by.
// Split out of voice.ts (v1.29.7); it imports nothing from voice.ts directly, so voice.ts can never be half-loaded when it runs.

import { escapeRegExp } from "./names";
import { startCommandPulse } from "./screen-effects";
import { getFeatures, getPulseRgb } from "./storage";
import { noteSuggestionLanded } from "./session";

/** The command pulse, if she wants it: a command landed or a trigger fired. */
export function pulse(): void {
	if (!getFeatures().commandPulse) return;
	startCommandPulse(getPulseRgb());
}

/** A spoken command took: tell the session, and pulse. */
export function noteLanded(sender: number): void {
	noteSuggestionLanded(sender);
	pulse();
}

// --- Normalisation -------------------------------------------------------------------
// Doing this well is most of what buys wording flexibility: expand contractions and strip
// punctuation FIRST, so each pattern below only has to describe one canonical phrasing
// instead of every typographic variant of it.
/** When the line being acted on now was said: its arrival for a command that waited its beat, or now
 * for one acted on at once. Found live (v1.42.2): "you will forget this" marked its start when it
 * LANDED, so the next line, "kneel", said in the 2 to 5 s before that, stayed on her screen above
 * the gap. Set by voice.ts's command queue; read by forgetting (voice-suggestions.ts). Here since
 * v1.55.0, so the suggestion table need not import voice.ts. */
let landingHeardAt: number | null = null;
export function lineHeardAt(): number {
	return landingHeardAt ?? Date.now();
}
export function setLineHeardAt(at: number | null): void {
	landingHeardAt = at;
}

// Remembers the last line: every handler normalises the same chat line again (~25 times a line).
let lastRaw: string | null = null;
let lastNormal = "";
export function normalize(text: string): string {
	if (text === lastRaw) return lastNormal;
	lastRaw = text;
	return (lastNormal = normalizeOnce(text));
}
function normalizeOnce(text: string): string {
	return text
		.toLowerCase()
		.replace(/[‘’ʼ]/g, "'") // curly apostrophes → straight
		.replace(/\bcan'?t\b/g, "cannot")
		.replace(/\bcan not\b/g, "cannot")
		.replace(/\bdon'?t\b/g, "do not")
		.replace(/\bwon'?t\b/g, "will not")
		.replace(/\bmustn'?t\b/g, "must not")
		.replace(/\bdoesn'?t\b/g, "does not")
		.replace(/\bisn'?t\b/g, "is not")
		.replace(/\baren'?t\b/g, "are not")
		.replace(/\byou'?re\b/g, "you are")
		.replace(/\byou'?ve\b/g, "you have")
		.replace(/\bur\b/g, "your")
		// Punctuation → space, so "move!" == "move". Digits stay (v1.33.2): they used to go too, so
		// "your trigger word is test1" planted "test" and a "test1" trigger fired on "test2".
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

/** Undo BC's arousal stutter, so "M-Missy, y-you c-cannot move" reads as it was typed.
 *
 * BC stutters on the SENDER's client (SpeechTransformStutter in Speech.js, verified R132):
 * at the start of a word it inserts that word's own first letter and a dash, at most once per
 * word, and the first word of a line always. So "Missy" arrives as "M-Missy", and normalize()
 * then turns the dash into a space and leaves a stray "m" in front of every stuttered word:
 * the name gate missed and "k-kneel" matched nothing.
 *
 * The transform only ever adds, so removing "X-" in front of a word that starts with X gets
 * the original back exactly. A repeated "k-k-kneel" is taken too, since players type their
 * own stutters. Only at the start of a word: "re-read" and "co-op" are left alone.
 *
 * Gag garbling is NOT undone here, and is not meant to be: it destroys the words, and a
 * gagged hypnotist's attached ungarbled copy is deliberately ignored (DW, 2026-09-24). A
 * gag still works as a gag. */
export function unstutter(content: string): string {
	return String(content ?? "").replace(/(?<![\p{L}\p{N}'’-])(\p{L})(?:-\1)*-(?=\1)/giu, "");
}

/** Strip out-of-character asides before anything reads the line.
 *
 * Parentheses are BC's own OOC convention, and until now the add-on ignored that completely:
 * normalize() turns punctuation into spaces, so "(ooc: brb, you cannot move)" was parsed
 * exactly as if it had been said in character. A player stepping out of a scene to say
 * something practical could fire a suggestion, build trust, or set off a trigger.
 *
 * Returns null when there is nothing left in character, which the caller must treat as "this
 * message does not exist" — no matching, no trust, no trigger firing.
 *
 * Deliberately strips SPANS rather than only whole-line asides. "Missy you cannot move (back
 * in 5)" is a real thing people type, and the in-character half of it should still land while
 * the aside is discarded. */
export function stripOOC(content: string): string | null {
	const text = String(content ?? "");
	// Counts depth rather than matching "(...)" with a flat pattern. The flat pattern stopped at
	// the FIRST ")", so a doubled "((brb))" — the other common OOC habit — left its second ")"
	// behind as in-character text: the speech gate then saw speech and blocked the lifeline.
	// Nested asides "(brb (dog))" had the same leftover.
	let kept = "";
	let depth = 0;
	for (const ch of text) {
		if (ch === "(") {
			depth++;
			kept += " "; // an aside separates the words either side of it
		} else if (ch === ")" && depth > 0) {
			depth--;
		} else if (depth === 0) {
			// A ")" with no "(" to close is not an aside; it stays, so ":)" is still speech.
			kept += ch;
		}
		// Anything else is inside an aside. An unclosed "(" is an aside that ran to the end of
		// the line — people do not close them — so depth never returns to 0 and the rest drops.
	}
	const final = kept.replace(/\s+/g, " ").trim();
	return final.length ? final : null;
}

/** A bare word ("smile", "pout") is matched unless it is a noun or about someone else: "a smile",
 * "your smile", "you make me smile", "I grin". */
export const NOT_HERS = String.raw`(?<!\b(?:i|we|a|an|your|my|her|his|their|me|us|them|him|that|the) )`;
export const bare = (word: string) => new RegExp(String.raw`${NOT_HERS}\b${word}\b`);

// --- Entry point ---------------------------------------------------------------------

/** A line the speaker is plainly saying about themselves, not to the subject — "I need to
 * get up early". Cheap guard against ordinary conversation tripping a suggestion; the
 * presence of "you" anywhere is enough to treat the line as addressed outward again. */
export function isSelfReferential(text: string): boolean {
	return /^(i|we)\b/.test(text) && !/\byou\b/.test(text);
}

/** A name of several words as it may be typed: "Rose Marie", "rose-marie". Not "Rose, Marie": those are two people. */
export function wordsOfName(name: string): RegExp | null {
	const words = String(name ?? "").match(/[\p{L}\p{N}]+/gu) ?? [];
	return words.length > 1 ? new RegExp(String.raw`(?<![\p{L}\p{N}])${words.join(String.raw`[ '’._-]+`)}(?![\p{L}\p{N}])`, "giu") : null;
}

/** The line without any longer name in the room that has one of `names` inside it (v1.102.1): "Rose Marie,
 * kneel" does not name Rose. */
function withoutLongerNames(content: string, names: string[]): string {
	if (typeof ChatRoomCharacter === "undefined" || !Array.isArray(ChatRoomCharacter)) return content;
	const short = names.map((n) => normalize(String(n ?? ""))).filter(Boolean);
	let out = content;
	for (const c of ChatRoomCharacter as any[]) {
		for (const name of [c?.Name, c?.Nickname]) {
			const long = normalize(String(name ?? ""));
			if (!long.includes(" ") || short.includes(long) || !short.some((n) => ` ${long} `.includes(` ${n} `))) continue;
			const re = wordsOfName(name);
			if (re) out = out.replace(re, " ");
		}
	}
	return out;
}

/** Questions and "what if": asked, not ordered (v1.102.1). "Would you like to strip?" took her clothes off. "Can
 * you", "will you", "would you kneel" stay: people order politely. Cut to the end of the clause, so "would you
 * like to strip? Then strip" still orders. */
const ASKED = new RegExp(
	String.raw`\b(?:` +
		[
			String.raw`(?:would|wouldn'?t) you (?:(?:really|also|still|ever) )?(?:like|love|want|prefer|enjoy|rather|mind)`,
			String.raw`(?:do|don'?t) you (?:(?:really|also|still) )?(?:like|love|want|wish|enjoy|need|prefer|ever|often|usually)`,
			String.raw`did(?:n'?t)? you`,
			String.raw`have you ever`,
			String.raw`are(?:n'?t)? you (?:going|about|planning|trying|allowed|ready|willing) to`,
			String.raw`should(?:n'?t)? (?:you|i|we)`,
			String.raw`shall (?:i|we)`,
			String.raw`what if`,
		].join("|") +
		String.raw`)\b[^,.;!?\n\r]*`,
	"gi",
);
/** To its comma; without one, only the verb: "if you love me touch your breasts" is still an order. */
const IF_CLAUSE = /\bif you\b(?:[^,.;!?\n\r]*,|(?: [a-z]+ly)? [a-z]+)/gi;
export function withoutQuestions(content: string): string {
	return content.replace(/[‘’ʼ]/g, "'").replace(ASKED, " ").replace(IF_CLAUSE, " ");
}

/** Does this line address the subject by name? Required for any suggestion to land, so
 * that ordinary conversation — even conversation that happens to contain a trigger phrase —
 * stays inert unless the hypnotist deliberately names who they're talking to.
 *
 * Pure and name-injected rather than reading Player directly, so it can be tested. */
export function mentionsAnyName(content: string, names: string[]): boolean {
	const text = normalize(withoutLongerNames(content, names));
	// Normalising the names the same way means punctuation and case can't cause a miss:
	// "Missy," and "MISSY" both reduce to the same thing the text did.
	const cleaned = names.map((n) => normalize(String(n ?? ""))).filter((n) => n.length > 0);
	// No usable name to check against → refuse rather than fall open. A name gate that
	// silently stops gating is worse than one that stops working.
	if (cleaned.length === 0) return false;
	return cleaned.some((n) => new RegExp(`\\b${escapeRegExp(n)}\\b`).test(text));
}

/** The names the subject answers to. Nickname included because that's what BC shows other
 * players when it's set, so it's what a hypnotist would naturally type. */
export function playerOwnNames(): string[] {
	return [Player?.Name, Player?.Nickname].filter(Boolean) as string[];
}

/** A whisper to her is addressed to her by definition, so it needs no name (v0.100.3, Claire's
 * feedback 2026-09-28: "if you whisper to someone you dont have to use their name for each command
 * given"). Returns the in-character line with her name put on the front when it has none, so every
 * name gate after this (suggestions, triggers, wake, sink deeper, body parts, commanded touch, the
 * one-voice hearing filter) treats it as said to her, without each learning about whispers.
 *
 * `whisperedToMe` is a whisper from someone else: BC delivers a whisper only to its target and
 * echoes it to its sender, so a whisper we receive whose sender is not us was sent to us (R132
 * ChatRoom.js reads the target the same way). OOC is already gone by this point: a whisper entirely
 * in (parentheses) never gets here. */
export function asAddressed(inCharacter: string, whisperedToMe: boolean): string {
	if (!whisperedToMe) return inCharacter;
	const names = playerOwnNames();
	if (!names.length || mentionsAnyName(inCharacter, names)) return inCharacter;
	return `${names[0]}, ${inCharacter}`;
}

export const SAY_TIME_WORDS: Record<string, number> = { one: 1, once: 1, two: 2, twice: 2, three: 3, thrice: 3, four: 4, five: 5 };

export const TRIGGER_STEP_BASE_MS = 1200;
export const TRIGGER_STEP_JITTER_MS = 800;
