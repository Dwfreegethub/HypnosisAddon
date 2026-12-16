// "You will forget this" (v1.39.0, DW 2026-12-11). Post-hypnotic amnesia, on her own screen only.
//
// Blind, deafen and Anonymous act in the moment: she never properly takes in what happens. This acts
// AFTERWARDS: she sees, hears and answers everything as it happens, and when she wakes, that stretch
// of her chat folds away into one grey line, "…there is a gap here you can't quite recall…". Her
// hypnotist can give it back ("you remember everything now", in or out of trance); the safeword
// always does.
//
// Decided with DW, one question at a time:
//   - What is lost, by wording: "you will forget this" = from the moment it is said; "you will
//     forget all of this" = the whole trance so far. Either way it folds when she wakes.
//   - The look: the lines fold into one gap line (hidden, not deleted, so they can come back).
//   - Which lines: everything, her own lines too, EXCEPT out-of-character (in brackets) chat and
//     whispers, and local notices (ECHS's own and BC's): consent talk always stays readable.
//   - Remembering: the hypnotist who said it, by word, in or out of trance; the safeword always.
//
// HOW: BC's chat log is HTML (#TextAreaChatLog, one div per line). Every line passes through
// ChatRoomAppendChat (R134, checked live), so a hook notes each div and when it arrived. The data a
// line was made from (its type, its text, for OOC) is only seen one call up, in ChatRoomMessageDisplay,
// so that hook holds it for the append underneath. Folding adds a class that hides the div; the gap
// line is a div of ours put before the first one. Nothing is sent anywhere and nobody else's screen
// changes. A reload starts a fresh log, which takes the lines away anyway; other add-ons' saved chat
// history (WCE) is outside our reach, as for every on-screen illusion.

import { plural } from "./words";
import { log } from "./log";
import { tellPlayer } from "./notify";
import { sendHiddenMessage } from "./messaging";
import { onWake, onTotalStop } from "./teardown";

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

/** One chat line, as it was appended. */
interface Line {
	div: any;
	at: number;
	/** OOC, a local notice or a room separator: never forgotten. */
	keep: boolean;
}

/** A stretch already folded away: the lines, the gap line we added, and whose words did it. */
interface Folded {
	hypnotist: number;
	divs: any[];
	gap: any | null;
}

/** Lines seen recently. Pruned to what a forget could still reach. */
let lines: Line[] = [];
const MAX_LINES = 2000;
/** "You will forget this", said but not yet folded: it folds when she wakes. */
let pending: { hypnotist: number; from: number } | null = null;
let folded: Folded[] = [];
/** The message ChatRoomMessageDisplay is drawing right now, for the append beneath it. */
let drawing: any = null;

export const FORGOTTEN_CLASS = "echs-forgotten";
export const GAP_CLASS = "echs-forget-gap";
export const GAP_TEXT = "…there is a gap here you can't quite recall…";

/** Out of character: the text is in brackets (the same rule as anonymous.ts). */
function isOOC(text: unknown): boolean {
	return typeof text === "string" && /^\s*\(/.test(text);
}

function hasClass(div: any, c: string): boolean {
	return !!div?.classList?.contains?.(c);
}

/** Note a line as it is appended. Exported for the tests. */
export function noteLine(div: any, data: any = drawing, at: number = Date.now()): void {
	if (!div) return;
	const type = data?.Type;
	const keep =
		hasClass(div, "ChatMessageLocalMessage") ||
		hasClass(div, "chat-room-sep") ||
		hasClass(div, GAP_CLASS) ||
		((type === "Chat" || type === "Whisper") && isOOC(data?.Content));
	lines.push({ div, at, keep });
	if (lines.length > MAX_LINES) lines = lines.slice(-MAX_LINES);
}

/** "You will forget this" / "…all of this": mark from `from` (now, or when the trance began). Said
 * twice, the earlier start wins, so "all of this" after "this" still reaches back. */
export function startForget(hypnotist: number, from: number): void {
	pending = pending ? { hypnotist, from: Math.min(pending.from, from) } : { hypnotist, from };
	log(`forget: marked from ${new Date(from).toISOString()} for ${hypnotist}`);
}

/** Who marked it and from when, for the reconnect save. */
export function pendingForget(): { hypnotist: number; from: number } | null {
	return pending ? { ...pending } : null;
}

export function isForgetPending(): boolean {
	return pending != null;
}

/** She woke: what was marked folds away. Returns how many lines went, or -1 if nothing was marked. */
export function foldPending(until: number = Date.now()): number {
	if (!pending) return -1;
	const { hypnotist, from } = pending;
	pending = null;
	// Strictly after `from`: "you will forget this" is on her screen, stamped the moment it was heard
	// (BC draws a line before ECHS reads it), and it stays readable above the gap. What follows goes.
	const divs = lines.filter((l) => !l.keep && l.at > from && l.at <= until && l.div?.isConnected !== false).map((l) => l.div);
	if (!divs.length) return 0;
	for (const d of divs) d.classList?.add?.(FORGOTTEN_CLASS);
	const gap = makeGap(divs[0]);
	folded.push({ hypnotist, divs, gap });
	log(`forget: folded ${divs.length} line(s)`);
	return divs.length;
}

function makeGap(before: any): any | null {
	const doc = before?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
	if (!doc?.createElement || typeof before?.before !== "function") return null;
	const gap = doc.createElement("div");
	gap.className = `ChatMessage ChatMessageLocalMessage ${GAP_CLASS}`;
	gap.textContent = GAP_TEXT;
	before.before(gap);
	return gap;
}

function unfold(f: Folded): number {
	for (const d of f.divs) d.classList?.remove?.(FORGOTTEN_CLASS);
	f.gap?.remove?.();
	return f.divs.length;
}

/** "You remember everything now", from the one who made her forget. Cancels a forget still waiting
 * for her to wake, too. Null when they have nothing of hers to give back. */
export function rememberFrom(hypnotist: number): { restored: number; cancelled: boolean } | null {
	const mine = folded.filter((f) => f.hypnotist === hypnotist);
	const cancelled = pending?.hypnotist === hypnotist;
	if (!mine.length && !cancelled) return null;
	if (cancelled) pending = null;
	folded = folded.filter((f) => f.hypnotist !== hypnotist);
	const restored = mine.reduce((n, f) => n + unfold(f), 0);
	return { restored, cancelled };
}

/** The safeword, or the permission turned off: everything comes back, nothing stays marked. */
export function rememberAll(): number {
	pending = null;
	const restored = folded.reduce((n, f) => n + unfold(f), 0);
	folded = [];
	return restored;
}

/** Does this person have anything of hers to give back? */
export function hasForgottenFor(hypnotist: number): boolean {
	return pending?.hypnotist === hypnotist || folded.some((f) => f.hypnotist === hypnotist);
}

/** For the tests: start clean. */
export function resetForget(): void {
	lines = [];
	pending = null;
	folded = [];
	drawing = null;
}

// She wakes (a wake, the check-in, a gentle wake, a timeout): what was marked folds. Told to her in
// a local notice, which is itself never folded, and to the hypnotist who said it.
onWake(() => {
	const who = pending?.hypnotist;
	const n = foldPending();
	if (n < 0 || who == null) return;
	tellPlayer(n ? "You try to think back over the trance, and find only a soft, blank gap." : "You try to think back over the trance, but there is nothing there to lose.");
	sendHiddenMessage({ type: "trigger-status", text: `[forget] They wake with a gap where that part of the trance was (${plural(n, "line")}).` }, who);
});

// The safeword (rule 2): everything comes back, and nothing stays marked.
onTotalStop(() => {
	if (rememberAll()) tellPlayer("Everything that was hidden from your memory comes back.");
});

const STYLE_ID = "echs-forget-style";

function injectStyle(): void {
	if (typeof document === "undefined" || !document.head || document.getElementById(STYLE_ID)) return;
	const style = document.createElement("style");
	style.id = STYLE_ID;
	// !important: BC's own room separators toggle `hidden` on lines when collapsed and uncollapsed,
	// which must never bring a forgotten line back.
	style.textContent = `.${FORGOTTEN_CLASS}{display:none !important}.${GAP_CLASS}{color:#888;font-style:italic}`;
	document.head.appendChild(style);
}

export function installForget(modApi: ModApi): void {
	injectStyle();
	modApi.hookFunction("ChatRoomMessageDisplay", 10, (args, next) => {
		const before = drawing;
		drawing = args[0];
		try {
			return next(args);
		} finally {
			drawing = before;
		}
	});
	modApi.hookFunction("ChatRoomAppendChat", 10, (args, next) => {
		const result = next(args);
		try {
			noteLine(args[0]);
		} catch {
			// Noting a line must never stop the chat from showing it.
		}
		return result;
	});
}
