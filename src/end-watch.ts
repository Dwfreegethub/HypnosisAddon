// Live orders that end on their own (v1.68.0; DW 2026-12-18, job17 items 4 and 5): "kneel for 10 minutes",
// "kneel until I snap my fingers", "you can't speak until you orgasm". end-cue.ts reads the words; this
// holds each order and lets it go when its time is up or its cue comes, whichever is first.
//
// DW's decisions:
//   - the cue comes from the hypnotist, a person named, or anyone ("until anyone comes in");
//   - a touch that names a part counts only on that part ("until I kiss your neck");
//   - an orgasm counts only when it is a real one, not resisted or ruined;
//   - waking, the safeword and the ordinary release end it as they end any live line; "that will stay
//     with you" carries it past the trance, cue and all (in memory: after a reload it holds until released);
//   - the end is a quiet line on her screen only.
//
// The time is checked by the compulsion poll (voice.ts, every 5 s), not a timer: every trance end clears
// the timers, and a carried order has to outlive that.
import { log } from "./log";
import { tellPlayer } from "./notify";
import { tellHypnotist } from "./trigger-notes";
import { normalize } from "./voice-common";
import { displayNameOf, roomCharacter } from "./names";
import { appliedSuggestions, isCarried, dropCarried, noteReleased } from "./carry";
import { undoAction } from "./trigger-actions";
import { resolveWatch } from "./trigger-conditions";
import { compulsionAct, actMatches } from "./compulsion-acts";
import { onTeardown, onTotalStop } from "./teardown";
import { describeWait } from "./chain";
import { wornGarments } from "./undress";
import { cueWho, describeCue, type EndAsk, type EndCue } from "./end-cue";

interface Watch {
	/** "*" anyone, "you" herself, else a name as said, lower-case. */
	watchName: string;
	watchMember?: number;
}

export interface EndOrder {
	/** What the line put on her (carry.ts ids). */
	ids: string[];
	sender: number;
	/** When the time is up, 0 = no time said. */
	endAt: number;
	cue: EndCue | null;
	watch: Watch | null;
}

let orders: EndOrder[] = [];

/** What is waiting to end, for the suites and /echs effects. */
export function endOrders(): EndOrder[] {
	return orders.map((o) => ({ ...o, ids: [...o.ids] }));
}

/** These ids were said again, or released: an older order no longer ends them. */
export function forgetEndOf(ids: string[]): void {
	if (!ids.length || !orders.length) return;
	orders = orders.map((o) => ({ ...o, ids: o.ids.filter((id) => !ids.includes(id)) })).filter((o) => o.ids.length);
}

/** Who a watch is, as the reader knows them. */
function whoWords(w: Watch | null, sender: number, reader: "her" | "hypnotist"): string {
	if (!w) return "";
	if (w.watchName === "*") return "anyone";
	if (w.watchName === "you") return reader === "her" ? "you" : "they";
	if (w.watchMember === sender) return reader === "her" ? displayNameOf(roomCharacter(sender)) || "your hypnotist" : "you";
	const C = w.watchMember != null ? roomCharacter(w.watchMember) : null;
	return C ? displayNameOf(C) : w.watchName.replace(/(^|\s)([a-z])/g, (_m, sp: string, ch: string) => sp + ch.toUpperCase());
}

/** A line just put `ids` on her, and said how long or until what. */
export function startEnd(sender: number, ids: string[], ask: EndAsk, now: number = Date.now()): void {
	if (!ids.length) return;
	forgetEndOf(ids);
	let cue = ask.cue;
	if (cue?.kind === "unknown") {
		tellHypnotist(
			sender,
			`[suggestion] "until ${cue.said}" is not a cue I know, so that part is left out. Cues: a word you say, snapping your fingers, a touch, a garment off or on, someone coming in, you speaking, their orgasm.`,
		);
		cue = null;
	}
	if (cue?.kind === "plain") cue = null;
	let watch: Watch | null = null;
	const who = cueWho(cue);
	if (who) {
		watch = who === "you" ? { watchName: "you" } : resolveWatch(who, sender);
		if (!watch) {
			tellHypnotist(sender, `[suggestion] I could not tell who "${who}" is, so the "until" part is left out.`);
			cue = null;
		}
	}
	if (!cue && !ask.holdMs) return;
	orders.push({ ids: [...ids], sender, endAt: ask.holdMs ? now + ask.holdMs : 0, cue, watch });
	const time = ask.holdMs ? `for ${describeWait(ask.holdMs)}` : "";
	const herCue = cue ? `until ${describeCue(cue, whoWords(watch, sender, "her"), "you")}` : "";
	const hypCue = cue ? `until ${describeCue(cue, whoWords(watch, sender, "hypnotist"), "they", watch?.watchMember === sender)}` : "";
	const join = (a: string, b: string) => (a && b ? `${a}, or ${b}` : a || b);
	tellPlayer(`This holds ${join(time, herCue)}.`);
	tellHypnotist(sender, `[suggestion] It holds ${join(time, hypCue)}.`);
	log(`order ${ids.join(",")} ends ${join(time, herCue)}`);
}

/** Let an order go: what it put on her and still holds comes off. */
function finish(o: EndOrder, line: string, why: string): void {
	orders = orders.filter((x) => x !== o);
	let undone = 0;
	for (const id of o.ids) {
		if (!appliedSuggestions().includes(id) && !isCarried(id)) continue;
		undoAction(id);
		noteReleased(id);
		dropCarried(id);
		undone++;
	}
	if (!undone) return;
	tellPlayer(line);
	log(`order ${o.ids.join(",")} ended: ${why}`);
}

/** Is `member` the one the order waits for? `herself`: her own doing counts for "anyone". */
function isWho(o: EndOrder, member: number, herself = false): boolean {
	const w = o.watch;
	if (!w) return false;
	const self = member === Player?.MemberNumber;
	if (w.watchName === "you") return self;
	if (self) return herself && w.watchName === "*";
	if (w.watchName === "*" || w.watchMember === member) return true;
	const C = roomCharacter(member);
	return [C?.Name, C?.Nickname].some((n) => !!n && normalize(String(n)) === w.watchName);
}

/** A line someone said or emoted, as main.ts reads it (OOC out). Before it is read as an order, so the
 * line that sets a cue can never be its own cue. */
export function noteEndLine(member: number, type: string, text: string): void {
	if (!orders.length || !text) return;
	const n = ` ${normalize(text)} `;
	const spoken = type === "Chat" || type === "Whisper";
	const snapped = type === "Emote" ? /\bsnap/.test(n) : spoken && /\*[^*]*\bsnap/i.test(text);
	for (const o of [...orders]) {
		const c = o.cue;
		if (!c || !isWho(o, member)) continue;
		if (c.kind === "speak" && spoken) finish(o, "The sound of that voice releases you.", "they spoke");
		else if (c.kind === "word" && spoken && n.includes(` ${c.word} `)) finish(o, `"${c.word}". It lets go of you.`, `"${c.word}" was said`);
		else if (c.kind === "snap" && snapped) finish(o, "The snap of fingers releases you.", "a snap");
	}
}

/** Something done to her: an activity (with the part it landed on), an item, a garment, a pose. The
 * same events the act compulsions read (voice.ts noteActivity). */
export function noteEndAct(member: number, activity: string, group?: string): void {
	for (const o of [...orders]) {
		const c = o.cue;
		if (c?.kind !== "act" || !actMatches(c.act, activity)) continue;
		if (c.groups && !(group && c.groups.includes(group))) continue;
		// "Until you strip" waits for the last garment, not the first.
		if (c.act === "undress" && wornGarments().length) continue;
		const act = compulsionAct(c.act);
		if (!isWho(o, member, !!(act?.clothes || act?.items || act?.pose))) continue;
		finish(o, act?.clothes || act?.items || act?.pose ? "With that, it lets go of you." : "That touch releases you.", `act ${activity}`);
	}
}

/** Someone came into the room. */
export function noteEndArrival(member: number): void {
	for (const o of [...orders]) if (o.cue?.kind === "arrive" && isWho(o, member)) finish(o, "Someone comes in, and it lets go of you.", "an arrival");
}

/** She had a real orgasm (main.ts, from BC's ActivityOrgasmStart). */
export function noteEndOrgasm(): void {
	for (const o of [...orders]) if (o.cue?.kind === "orgasm") finish(o, "As the orgasm fades, so does the hold on you.", "her orgasm");
}

/** The time is up for any order whose time was said. The compulsion poll asks. */
export function checkEndTimes(now: number = Date.now()): void {
	for (const o of [...orders]) if (o.endAt && now >= o.endAt) finish(o, "Your time is up. It lets go of you.", "time");
}

// A trance's end takes everything it put on her, so its orders go too; only what "that will stay with
// you" carries keeps its order. The safeword ends them all (rule 2).
onTeardown(() => {
	orders = orders.map((o) => ({ ...o, ids: o.ids.filter(isCarried) })).filter((o) => o.ids.length);
});
onTotalStop(() => {
	orders = [];
});
