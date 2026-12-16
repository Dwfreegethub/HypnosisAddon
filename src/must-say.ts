// "Repeat after me" (v1.41.0, DW 2026-12-11): words she has to say HERSELF before anything else
// will come out. Players said other add-ons do it this way, instead of saying the words for her;
// DW: "there is room for both", and no word "type" anywhere (immersion). Picked by wording:
//
//   said for her (voice.ts, speakForSubject): "you will say 'I obey'"
//   she says it:  "repeat after me: I obey", "say it: 'I obey'", "you must say 'I obey'",
//                 "you need to say 'I obey'", "tell me 'I obey'", "you cannot speak until you say
//                 'I obey'"
//
// Until she says it, room speech and whispers are held back: the send returns false, so BC keeps
// the text in her box, and she is told what she must say (rule 5). Emotes, OOC in brackets and
// /echs commands still work. Case and punctuation don't matter, the words must. No timer (DW): it
// holds until she says it, wakes, is released ("you may speak freely") or uses the safeword. "Three
// times" is three separate lines. Under "Made to Speak".

import { log } from "./log";
import { tellPlayer } from "./notify";
import { withForcedSpeech } from "./effects";
import { sendHiddenMessage } from "./messaging";
import { playerOwnNames } from "./voice-common";
import { escapeRegExp } from "./names";

interface Required {
	text: string;
	key: string;
	left: number;
	from: number;
}
let required: Required | null = null;

/** Letters, digits and single spaces, lower case: what "the same words" means here. */
export function wordsKey(s: string): string {
	return s
		.toLowerCase()
		.replace(/[‘’ʼ']/g, "")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

/** The message without its OOC (bracketed) parts. */
function inCharacter(msg: string): string {
	return msg.replace(/\([^)]*\)?/g, " ");
}

// --- Wording -----------------------------------------------------------------------------------

const TIMES = /[\s,.;:]*\b(one|two|three|four|five|\d+)\s+times?[.!]*$|[\s,.;:]*\b(once|twice|thrice)[.!]*$/i;
const TIME_WORDS: Record<string, number> = { one: 1, once: 1, two: 2, twice: 2, three: 3, thrice: 3, four: 4, five: 5 };
const QUOTED = String.raw`["“'‘].+["”'’]`;
/** Each lead, and what follows it. The broad ones ("tell me", "say it") need the words quoted or
 * after a colon, so "tell me how you feel" is never a demand to say "how you feel". */
const LEADS: RegExp[] = [
	/\b(?:repeat|say) after me\s*[,:]?\s+(.+?)\s*$/i,
	/\byou (?:must|need to|have to|will have to|are going to have to) say\s*[,:]?\s+(.+?)\s*$/i,
	/\byou (?:cannot|can['‘’ʼ]?t|can not|will not be able to|won['‘’ʼ]?t be able to) (?:speak|talk|say anything(?: else)?) until you(?:['‘’ʼ]ve| have)? said\s*[,:]?\s+(.+?)\s*$/i,
	/\byou (?:cannot|can['‘’ʼ]?t|can not|will not be able to|won['‘’ʼ]?t be able to) (?:speak|talk|say anything(?: else)?) until you say\s*[,:]?\s+(.+?)\s*$/i,
	new RegExp(String.raw`\b(?:say it|say this|tell me)\s*(?::\s*(.+?)|,?\s+(${QUOTED}))\s*$`, "i"),
];

/** The words alone: a trailing vocative (", Missy", the name gate) and wrapping quotes taken off,
 * even with punctuation after the closing quote ("'thank you'."). Shared by "repeat after me" here
 * and "you will say" (trigger-words.ts parseSayClause), so the two cannot drift apart again (v1.53.6: the
 * v1.53.1 quote fix had reached only one of them). */
export function unwrapSaid(text: string): string {
	for (const name of playerOwnNames()) {
		const n = String(name).trim();
		if (n) text = text.replace(new RegExp(`[,\\s]+${escapeRegExp(n)}[.!?]*$`, "i"), "");
	}
	return text.trim().replace(/^["“'‘]\s*(.*?)\s*["”'’][.!?,;:]*$/s, "$1").trim();
}

/** The words she must say, and how many times, from a raw line; or null. */
export function parseMustSay(raw: string): { text: string; times: number } | null {
	for (const lead of LEADS) {
		const m = lead.exec(raw);
		if (!m) continue;
		let text = (m[1] ?? m[2] ?? "").trim();
		let times = 1;
		const t = TIMES.exec(text);
		if (t) {
			const w = (t[1] ?? t[2]).toLowerCase();
			times = /^\d+$/.test(w) ? Number(w) : TIME_WORDS[w] ?? 1;
			text = text.slice(0, t.index);
		}
		text = unwrapSaid(text);
		if (!wordsKey(text)) continue;
		return { text: text.slice(0, 200), times: Math.max(1, Math.min(5, times)) };
	}
	return null;
}

const RELEASE: RegExp[] = [
	/\byou (?:can|may) (?:speak|talk) freely(?: again)?\b/,
	/\byou (?:can|may) say (?:whatever|what) you (?:like|want)\b/,
	/\byou (?:do not|don t|no longer) (?:have|need) to say (?:it|that|those words)\b/,
];
export function isSpeakFreely(normalised: string): boolean {
	return RELEASE.some((p) => p.test(normalised));
}

// --- The action id: "mustsay:<times>:<text>" -------------------------------------------------------

export const MUST_SAY_PREFIX = "mustsay:";
export function mustSayActionId(text: string, times: number): string {
	return `${MUST_SAY_PREFIX}${Math.max(1, Math.min(5, times))}:${text.slice(0, 200)}`;
}
export function parseMustSayAction(id: string): { text: string; times: number } | null {
	if (!id.startsWith(MUST_SAY_PREFIX)) return null;
	const rest = id.slice(MUST_SAY_PREFIX.length);
	const colon = rest.indexOf(":");
	if (colon < 0) return null;
	const times = Number(rest.slice(0, colon));
	const text = rest.slice(colon + 1);
	if (!text || !Number.isInteger(times) || times < 1) return null;
	return { text, times: Math.min(times, 5) };
}
export function describeMustSay(m: { text: string; times: number }): string {
	return `nothing else comes out until you say "${m.text}"${m.times > 1 ? ` ${m.times} times` : ""}`;
}

// --- State -------------------------------------------------------------------------------------

/** Set the words. `from` is told when she has said them. */
export function requireSay(from: number, text: string, times: number): void {
	required = { text, key: wordsKey(text), left: Math.max(1, Math.min(5, times)), from };
	tellPlayer(
		`The words "${text}" wait on your tongue. Nothing else will come out until you say them${required.left > 1 ? `, ${required.left} times` : ""}.`,
	);
	log(`must say "${text}" x${required.left} (from ${from})`);
}
/** Back on after a reload, with the count she had left. Quiet: recovery says she is still under. */
export function restoreMustSay(m: { text: string; left: number; from: number }): void {
	if (!m?.text) return;
	required = { text: m.text, key: wordsKey(m.text), left: Math.max(1, Math.min(5, Number(m.left) || 1)), from: m.from };
}
export function clearMustSay(): boolean {
	const had = required != null;
	required = null;
	return had;
}
export function currentMustSay(): { text: string; left: number; from: number } | null {
	return required ? { text: required.text, left: required.left, from: required.from } : null;
}

/** What happens to a line she sends while words are required. */
export type MustSayOutcome = "free" | "said" | "held";
export function mustSayOutcome(msg: string): MustSayOutcome {
	if (!required) return "free";
	const ic = wordsKey(inCharacter(msg));
	// Entirely out of character: her lifeline.
	if (!ic) return "free";
	return ic === required.key ? "said" : "held";
}

let lastHeld = { text: "", at: 0 };

function gate(args: any[], index: number, next: (args: any[]) => any): any {
	const msg = args[index];
	if (!required || typeof msg !== "string") return next(args);
	const outcome = mustSayOutcome(msg);
	if (outcome === "free") return next(args);
	if (outcome === "held") {
		// A held whisper comes straight back through the chat send: told once.
		const repeat = lastHeld.text === msg && Date.now() - lastHeld.at < 1000;
		lastHeld = { text: msg, at: Date.now() };
		if (!repeat) tellPlayer(`No other words will come until you say: "${required.text}"`);
		return false;
	}
	// The words themselves: they go out past a silence or pet speech, as words said for her do.
	const r = required;
	const sent = withForcedSpeech(() => next(args));
	if (sent === false) return sent;
	r.left--;
	if (r.left > 0) {
		// The count always shown: two identical notices in a row would be folded into one.
		tellPlayer(`Again: "${r.text}" (${r.left} more)`);
	} else {
		required = null;
		sendHiddenMessage({ type: "trigger-status", text: `[say] They said it: "${r.text}".` }, r.from);
		log(`must say: said "${r.text}"`);
	}
	return sent;
}

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

export function installMustSay(modApi: ModApi): void {
	// Priority 11: before the silence (10) and pet speech (9), so the words themselves get past both.
	modApi.hookFunction("ChatRoomSendChatMessage", 11, (args, next) => gate(args, 0, next));
	modApi.hookFunction("ChatRoomSendWhisper", 11, (args, next) => {
		if (typeof args[0] !== "number" || args[0] < 0) return next(args);
		return gate(args, 1, next);
	});
}
