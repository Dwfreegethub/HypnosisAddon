// A planted release word (v1.81.0; DW 2026-12-18, job17 item 12). "Missy, your release word is pineapple", said
// by a hypnotist while she is under them. Later, anyone who says it (not she herself, not someone she blocked or
// can't hear) wakes her from that hypnotist's trance and lets go of what that hypnotist's triggers are holding.
// Their triggers stay planted. One a hypnotist: a new one replaces the last. The safeword stays separate and always
// works; a release word is one more way out, and like every release it is never gated by a permission.
//
// Pure: voice.ts reads the lines with these and does the releasing.

import { saidWord, wordKey } from "./compulsion-kinds";

const SET_WORD = /\byour (?:release|wake up|waking) (?:word|phrase) (?:is now|is|will be) (.+)$/;
const FORGET_WORD = /\b(?:forget|drop|lose) (?:your|the) (?:release|wake up|waking) (?:word|phrase)\b/;
/** Words that can't be a release word: nothing to say, or ones said all the time. */
const NOT_A_WORD = /^(?:it|this|that|nothing|anything|something|a|the|and|yes|no|ok|okay|you|me|i|hi|hello)$/;
/** Up to three words, as with "whenever you say …". */
const MAX_WORDS = 3;

/** "your release word is pineapple": the word, "" when it names none, or null when the line is not one. */
export function parseReleaseWord(normalised: string): string | null {
	const m = SET_WORD.exec(normalised);
	if (!m) return null;
	const word = wordKey(m[1].replace(/ (?:now|from now on|okay|ok)$/, ""));
	if (!word || NOT_A_WORD.test(word) || word.split(" ").length > MAX_WORDS || word.length > 40) return "";
	return word;
}

/** "forget your release word". */
export function isForgetReleaseWord(normalised: string): boolean {
	return FORGET_WORD.test(normalised);
}

/** Is the word in what was said, whole? */
export function saysReleaseWord(line: string, word: string): boolean {
	return saidWord(line, word);
}
