// The words of group hypnosis (v1.53.0, job9.md): how a line speaks to a group, names it, adds or
// removes someone, dismisses it, or starts a group induction. Pure: both sides read lines the same
// way, the subject's client (voice.ts groupAddressedLine) and the hypnotist's (group.ts noteOwnLine).
//
// DW's rules (job9 §6, §7, §8, §11; the spoken start 2026-12-13):
//   - "everyone" / "everybody" / "all of you" / "you all" reach the whole group until it has a name;
//     after that ONLY the name does ("dolls, kneel"). At the start of the line, or at the end after a
//     comma ("kneel, dolls").
//   - Naming: "you are my dolls", "you will answer to dolls" (to the group).
//   - Joining: "Rei, you are one of my dolls now" / "you are one of the group now"; leaving: "…no longer
//     one of my dolls" / "…no longer in the group". Dismissing: "the group is dismissed".
//   - The spoken start: a line OPENING with everyone / everybody / all of you that is an induction
//     line ("look at me", "listen to my voice", "look into my eyes", "watch the spiral", …).

import { escapeRegExp } from "./names";

export const DEFAULT_GROUP_WORDS = ["everyone", "everybody", "all of you", "you all"];
export const GROUP_NAME_MAX = 24;

const LEAD = String.raw`(?:(?:ok(?:ay)?|now|alright|right|and)[,]?\s+)?`;

function wordsFor(name: string): string[] {
	const n = name.trim().toLowerCase();
	if (!n) return DEFAULT_GROUP_WORDS;
	// "dolls" also answers to "doll" and "my dolls"; "doll" to "dolls".
	const singular = n.endsWith("s") ? n.slice(0, -1) : "";
	return [...new Set([n, `my ${n}`, ...(singular ? [singular, `my ${singular}`] : [`${n}s`, `my ${n}s`])])];
}

/** The part of the line said to the group, or null when it isn't said to it. `name` is the group's
 * name, "" while it has none. */
export function groupAddress(text: string, name: string): string | null {
	const line = String(text ?? "").trim();
	const alt = wordsFor(name)
		.sort((a, b) => b.length - a.length)
		.map((w) => w.split(/\s+/).map(escapeRegExp).join(String.raw`\s+`))
		.join("|");
	const start = new RegExp(String.raw`^${LEAD}(?:${alt})\b\s*[,:;!.\-]*\s*(.+)$`, "i").exec(line);
	if (start && start[1].trim()) return start[1].trim();
	// At the end only after a comma ("kneel, dolls"), so "you are one of my dolls" is not said to them.
	const end = new RegExp(String.raw`^(.+?)\s*,\s*(?:${alt})\s*([.!?]*)$`, "i").exec(line);
	if (end && end[1].trim()) return `${end[1].trim()}${end[2] ?? ""}`;
	return null;
}

function cleanName(raw: string): string | null {
	const n = raw
		.toLowerCase()
		.replace(/["'“”‘’]/g, "")
		.replace(/\b(?:now|from now on|together)\b/g, "")
		.replace(/[^a-z\s-]/g, "")
		.replace(/\s+/g, " ")
		.trim();
	if (!n || n.length > GROUP_NAME_MAX || n.split(" ").length > 3) return null;
	if (/^(?:group|everyone|everybody|all|you all|one)$/.test(n)) return null;
	return n;
}

/** "you are my dolls" / "you will answer to dolls": the new name, or null. Said to the group. */
export function parseGroupNaming(rest: string): string | null {
	const t = String(rest ?? "").trim().replace(/[.!?]+$/, "");
	let m = /^(?:you\s+are|you're)\s+(?:all\s+)?(?:now\s+)?my\s+(?!group\b)(.+)$/i.exec(t);
	if (m && !/^one of\b/i.test(m[1])) return cleanName(m[1]);
	m = /^(?:you\s+(?:all\s+)?)?(?:will\s+)?(?:now\s+)?answer\s+to\s+(?:the\s+name\s+)?(.+)$/i.exec(t);
	if (m) return cleanName(m[1]);
	return null;
}

const GROUP_REF = (name: string) => {
	const own = name ? `|my\\s+${escapeRegExp(name)}|${escapeRegExp(name)}` : "";
	return String.raw`(?:(?:the|my)\s+group${own})`;
};

/** "you are one of my dolls now" / "you are part of the group" (said to one person). */
export function isGroupJoin(rest: string, name: string): boolean {
	const t = String(rest ?? "").trim().replace(/[.!?]+$/, "");
	return new RegExp(String.raw`^(?:you\s+are|you're)\s+(?:now\s+)?(?:one\s+of|part\s+of|in)\s+${GROUP_REF(name)}(?:\s+now)?$`, "i").test(t);
}

/** "you are no longer one of my dolls" / "you are no longer in the group". */
export function isGroupLeave(rest: string, name: string): boolean {
	const t = String(rest ?? "").trim().replace(/[.!?]+$/, "");
	return new RegExp(String.raw`^(?:you\s+are|you're)\s+no\s+longer\s+(?:one\s+of|part\s+of|in)\s+${GROUP_REF(name)}$`, "i").test(t);
}

/** "the group is dismissed" / "you are dismissed as a group". */
export function isGroupDismiss(text: string): boolean {
	const t = String(text ?? "").trim().replace(/[.!?]+$/, "");
	return /^(?:(?:the|my)\s+group\s+is\s+(?:dismissed|disbanded|over)|(?:you\s+are|you're)\s+(?:all\s+)?dismissed\s+as\s+a\s+group|i\s+dismiss\s+the\s+group)$/i.test(t);
}

/** Any of the group's own lines, which are never commands to her. */
export function isGroupMetaLine(rest: string, name: string): boolean {
	return parseGroupNaming(rest) !== null || isGroupJoin(rest, name) || isGroupLeave(rest, name) || isGroupDismiss(rest);
}

const INDUCTION = [
	String.raw`look\s+(?:at\s+me|into\s+my\s+eyes)`,
	String.raw`(?:listen|focus|attend)\s+(?:only\s+)?(?:to|on)\s+my\s+voice`,
	String.raw`watch\s+(?:the|my)\s+(?:spiral|pendulum|watch|light|swirl)`,
	String.raw`(?:relax|breathe)\s+and\s+(?:sleep|listen|let\s+go|sink)`,
	String.raw`(?:you\s+are|you're)\s+(?:all\s+)?getting\s+(?:very\s+)?sleepy`,
];

/** The spoken start: opens with everyone / everybody / all of you, and is an induction line. */
export function isGroupInductionLine(text: string): boolean {
	const m = new RegExp(String.raw`^${LEAD}(?:everyone|everybody|all\s+of\s+you)\b\s*[,:;!.\-]*\s*(.+)$`, "i").exec(String(text ?? "").trim());
	if (!m) return false;
	return new RegExp(String.raw`^(?:now\s+)?(?:${INDUCTION.join("|")})\b`, "i").test(m[1]);
}
