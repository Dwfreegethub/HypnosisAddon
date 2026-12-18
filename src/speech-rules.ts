// Speech rules (v1.75.0; DW 2026-12-18, job17 item 7): "call me Mistress", "never say no". A word she must
// use, or one she must not say. The check is only whether the word is in the line (DW 2026-12-17), so ECHS
// never has to judge when "Mistress" was due.
//
// DW's decisions:
//   - a line that breaks a rule is HELD BACK, as pet speech and "repeat after me" do: BC keeps the text in
//     her box and she is told why, privately (rule 5). Nothing is added or changed for her;
//   - it covers what she says aloud in the room and whispers to whoever set the rule, while that person is
//     in the room. Whispers to anyone else are free, so she can still talk privately;
//   - two kinds for now: a word she must use, a word she must not say;
//   - said live it lasts the trance, and ends on waking, the release ("you may speak freely", "you can say
//     no again"), a time or cue ("for 10 minutes", "until I snap my fingers"), the safeword or a clean
//     slate. Planted in a trigger, or carried ("that will stay with you"), it goes on after waking under
//     the usual lasting-effects rules.
//
// Anything OOC in brackets, emotes and /echs commands are never checked (her lifeline). Under "Speech
// Restriction", at its depth; its own hard limit. Planted and carried as a "rule:must:<word>" or
// "rule:ban:<word>" action.

import { log } from "./log";
import { tellPlayer } from "./notify";
import { isForcedSpeech } from "./effects";
import { playerOwnNames } from "./voice-common";
import { escapeRegExp } from "./names";

export type RuleKind = "must" | "ban";
export interface SpeechRule {
	kind: RuleKind;
	/** The word or words as said: "Mistress", "no". */
	text: string;
	/** Who set it: their whispers and the room while they are here are checked. Null when not known
	 * (an old save): then room speech always is, and no whisper. */
	from: number | null;
}

/** More than this and nobody could keep track. The oldest goes. */
export const MAX_RULES = 5;
const MAX_WORDS = 3;
const MAX_TEXT = 40;

let rules: SpeechRule[] = [];

/** Letters, digits and single spaces, lower case: "the same word" here, as in must-say.ts. */
export function ruleKey(s: string): string {
	return s
		.toLowerCase()
		.replace(/[‘’ʼ']/g, "")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

// --- Wording --------------------------------------------------------------------------------------

const WORD = String.raw`["“'‘]?([a-z][a-z' -]*?)["”'’]?`;
const END = String.raw`\s*(?:[.!?,;]+.*)?$`;
/** "Mistress" from "call me Mistress, Missy." The rest of the line after the word's own punctuation is
 * dropped, and so is a trailing name of hers. */
const MUST: RegExp[] = [
	new RegExp(String.raw`\b(?:(?:you (?:will|must|shall|are to) )?(?:always )?(?:call|address) me(?: as)?|you (?:will|must|shall) (?:always )?refer to me as) ${WORD}${END}`, "i"),
	new RegExp(String.raw`\byou (?:will|must|shall) always (?:say|use(?: the word)?) ${WORD}(?: (?:when you speak|in every (?:line|sentence)|every time you speak))?${END}`, "i"),
	new RegExp(String.raw`\bevery (?:line|sentence|word you say|thing you say) (?:must|will|has to) (?:have|include|contain) (?:the word )?${WORD}(?: in it)?${END}`, "i"),
];
const BAN: RegExp[] = [
	new RegExp(String.raw`\b(?:you (?:will|shall|must|can) )?never say (?:the word )?${WORD}(?: again)?${END}`, "i"),
	new RegExp(String.raw`\byou (?:cannot|can['‘’ʼ]?t|can not|may not|must not|mustn['‘’ʼ]?t|are not allowed to|aren['‘’ʼ]?t allowed to|will not) say the word ${WORD}${END}`, "i"),
	new RegExp(String.raw`\byou (?:cannot|can['‘’ʼ]?t|can not|may not|must not|mustn['‘’ʼ]?t|are not allowed to|aren['‘’ʼ]?t allowed to) say ${WORD}(?: (?:anymore|any more))?${END}`, "i"),
	new RegExp(String.raw`\bthe word ${WORD} is (?:forbidden|banned|not allowed)(?: to you)?${END}`, "i"),
];
/** What is never a word to ban or require: these are silences and other lines ("you can't say anything"). */
const NOT_A_WORD = /^(?:anything(?: else)?|a (?:single )?word|a thing|words|that|this|it|so|when|if|later|back|up|over|tomorrow|soon|your name|my name)\b/;

function wordFrom(raw: string): string | null {
	let w = raw.replace(/\s+/g, " ").trim();
	for (const name of playerOwnNames()) {
		const n = String(name).trim();
		if (n) w = w.replace(new RegExp(`[,\\s]+${escapeRegExp(n)}$`, "i"), "").trim();
	}
	w = w
		.replace(/^the word /i, "")
		.replace(/(?: (?:to (?:me|anyone|anybody|someone)|again|anymore|any more|ever|always|from now on|when you speak|every time you speak|at all times))+$/i, "")
		.replace(/[-' ]+$/, "");
	const key = ruleKey(w);
	if (!key || key.split(" ").length > MAX_WORDS || NOT_A_WORD.test(key)) return null;
	return w.slice(0, MAX_TEXT);
}

/** The rule a raw line sets, or null. "until" belongs to the end cue (end-cue.ts takes it off first), and
 * a line still holding one ("you cannot speak until you say …") is someone else's. */
export function parseSpeechRule(raw: string): { kind: RuleKind; text: string } | null {
	// "You don't have to call me Mistress anymore" holds "call me Mistress": it is the release.
	if (/\buntil\b/i.test(raw) || parseRuleRelease(raw)) return null;
	for (const [kind, patterns] of [["must", MUST], ["ban", BAN]] as const) {
		for (const p of patterns) {
			const m = p.exec(raw);
			if (!m) continue;
			const text = wordFrom(m[1]);
			if (text) return { kind, text };
		}
	}
	return null;
}

/** Lets her off. "all": "you may speak freely" (handled with must-say, voice.ts). Otherwise one rule, by its
 * word: "you can say no again", "you don't have to call me Mistress anymore". */
const RELEASE_BAN = new RegExp(String.raw`\byou (?:can|may|are allowed to) say ${WORD} again${END}`, "i");
const RELEASE_MUST = new RegExp(
	String.raw`\byou (?:do not|don['‘’ʼ]?t|no longer) (?:have|need) to (?:call me|say|use(?: the word)?) ${WORD}(?: (?:anymore|any more))?${END}`,
	"i",
);
const RELEASE_ALL_MUST = /\byou (?:can|may) call me (?:whatever|what) you (?:like|want)\b/i;
export function parseRuleRelease(raw: string): { kind: RuleKind; text: string } | { kind: "must"; all: true } | null {
	if (RELEASE_ALL_MUST.test(raw)) return { kind: "must", all: true };
	for (const [kind, p] of [["ban", RELEASE_BAN], ["must", RELEASE_MUST]] as const) {
		const m = p.exec(raw);
		const text = m ? wordFrom(m[1]) : null;
		if (text) return { kind, text };
	}
	return null;
}

// --- The action id: "rule:<kind>:<word>" ------------------------------------------------------------

export const RULE_PREFIX = "rule:";
export function ruleActionId(kind: RuleKind, text: string): string {
	return `${RULE_PREFIX}${kind}:${text.slice(0, MAX_TEXT)}`;
}
export function parseRuleId(id: string): { kind: RuleKind; text: string } | null {
	if (!id.startsWith(RULE_PREFIX)) return null;
	const rest = id.slice(RULE_PREFIX.length);
	const colon = rest.indexOf(":");
	const kind = rest.slice(0, colon);
	const text = rest.slice(colon + 1);
	if (colon < 0 || (kind !== "must" && kind !== "ban") || !ruleKey(text)) return null;
	return { kind, text };
}
export function describeRule(r: { kind: RuleKind; text: string }): string {
	return r.kind === "must" ? `every line must have "${r.text}" in it` : `you cannot say "${r.text}"`;
}
/** Her own line when it lands. */
export function ruleLine(r: { kind: RuleKind; text: string }): string {
	return r.kind === "must"
		? `"${r.text}" settles on your tongue. Your words won't come out without it.`
		: `"${r.text}" slips out of reach. That word won't come out of you.`;
}

// --- State ------------------------------------------------------------------------------------------

const same = (a: { kind: RuleKind; text: string }, b: { kind: RuleKind; text: string }) => a.kind === b.kind && ruleKey(a.text) === ruleKey(b.text);

/** Set a rule, replacing the same one; the oldest goes past MAX_RULES. A word she must use stops being
 * banned and the other way round, or she could say nothing at all. */
export function applyRule(kind: RuleKind, text: string, from: number | null): void {
	const key = ruleKey(text);
	rules = rules.filter((r) => ruleKey(r.text) !== key);
	rules.push({ kind, text, from });
	if (rules.length > MAX_RULES) rules = rules.slice(-MAX_RULES);
	log(`speech rule: ${kind} "${text}" (from ${from})`);
}
export function removeRule(r: { kind: RuleKind; text: string }): boolean {
	const before = rules.length;
	rules = rules.filter((x) => !same(x, r));
	return rules.length !== before;
}
/** Every rule, or only one kind. True if there was one. */
export function clearRules(kind?: RuleKind): boolean {
	const before = rules.length;
	rules = kind ? rules.filter((r) => r.kind !== kind) : [];
	if (rules.length !== before) log(`speech rules cleared${kind ? ` (${kind})` : ""}`);
	return rules.length !== before;
}
export function currentRules(): SpeechRule[] {
	return rules.map((r) => ({ ...r }));
}
export function hasRule(r: { kind: RuleKind; text: string }): boolean {
	return rules.some((x) => same(x, r));
}
/** Put back after a reload. Quiet: recovery says she is still under. */
export function restoreRules(saved: unknown): void {
	if (!Array.isArray(saved)) return;
	for (const s of saved.slice(-MAX_RULES)) {
		if ((s?.kind === "must" || s?.kind === "ban") && typeof s.text === "string" && ruleKey(s.text))
			applyRule(s.kind, s.text.slice(0, MAX_TEXT), typeof s.from === "number" ? s.from : null);
	}
}

// --- What goes out ----------------------------------------------------------------------------------

/** The message without its OOC (bracketed) parts. */
const inCharacter = (msg: string) => msg.replace(/\([^)]*\)?/g, " ");
/** Is the word in the line, as whole words? A plural or possessive counts ("Mistresses", "Mistress's"). */
function hasWord(line: string, text: string): boolean {
	const key = ruleKey(text);
	return new RegExp(`(?:^| )${escapeRegExp(key)}(?:e?s)?(?= |$)`).test(line);
}

/** The rules a line to this person (null = the room) must keep. */
function rulesFor(target: number | null, present: (member: number) => boolean): SpeechRule[] {
	return rules.filter((r) => (target === null ? r.from === null || present(r.from) : r.from === target));
}

/** Why a line is held back, or null to let it go. */
export function ruleOutcome(msg: string, target: number | null, present: (member: number) => boolean): string | null {
	if (!rules.length) return null;
	const line = ruleKey(inCharacter(msg));
	// Entirely out of character: never checked.
	if (!line) return null;
	for (const r of rulesFor(target, present)) {
		const has = hasWord(line, r.text);
		if (r.kind === "must" && !has) return `Your words won't come out without "${r.text}".`;
		if (r.kind === "ban" && has) return `"${r.text}" won't come out of you.`;
	}
	return null;
}

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

let lastHeld = { text: "", at: 0 };

function gate(args: any[], index: number, target: number | null, present: (member: number) => boolean, next: (args: any[]) => any): any {
	// Words said for her, and "repeat after me" words, are never held by a rule.
	if (!rules.length || isForcedSpeech() || typeof args[index] !== "string") return next(args);
	const why = ruleOutcome(args[index], target, present);
	if (!why) return next(args);
	// A held whisper comes straight back through the chat send (BC reads false as "not a whisper"): told once.
	const repeat = lastHeld.text === args[index] && Date.now() - lastHeld.at < 1000;
	lastHeld = { text: args[index], at: Date.now() };
	if (!repeat) tellPlayer(why);
	log("speech rule held:", args[index]);
	return false;
}

/** `present`: is this member in the room now (names.ts roomCharacter), handed in for the tests. */
export function installSpeechRules(modApi: ModApi, present: (member: number) => boolean): void {
	// Priority 8: after "repeat after me" (11), the silence (10) and pet speech (9).
	modApi.hookFunction("ChatRoomSendChatMessage", 8, (args, next) => gate(args, 0, null, present, next));
	modApi.hookFunction("ChatRoomSendWhisper", 8, (args, next) => {
		// A whisper to nobody (BC's -1) is "not a whisper": the chat hook has it.
		if (typeof args[0] !== "number" || args[0] < 0) return next(args);
		return gate(args, 1, args[0], present, next);
	});
}
