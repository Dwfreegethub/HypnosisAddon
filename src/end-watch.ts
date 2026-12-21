// Live orders that end on their own (v1.68.0; DW 2026-12-18, job17 items 4 and 5): "kneel for 10 minutes",
// "kneel until I snap my fingers", "you can't speak until you orgasm". end-cue.ts reads the words; this
// holds each order and lets it go when its time is up or its cue comes, whichever is first.
//
// DW's decisions:
//   - the cue comes from the hypnotist, a person named, or anyone ("until anyone comes in");
//   - a touch that names a part counts only on that part ("until I kiss your neck");
//   - an orgasm counts only when it is a real one, not resisted or ruined;
//   - waking, the safeword and the ordinary release end it as they end any live line; "that will stay
//     with you" carries it past the trance, cue and all;
//   - the end is a quiet line on her screen only;
//   - (v1.68.1) a planted trigger takes a cue too: its hold ends on the cue, or at its time if the cue
//     never comes; and every order outlives a page reload, cue and time both, so nobody is left holding
//     something whose cue can no longer reach it.
//
// The time is checked by the compulsion poll (voice.ts, every 5 s), not a timer: every trance end clears
// the timers, and a carried order has to outlive that.
//
// A RELOAD. The orders are saved in their own key on this device, as the reconnect save is, and read back
// at the first poll after login. What they hold comes back by its own way (recovery.ts), sometimes a little
// later, so for RELOAD_GRACE_MS an order whose time is up but finds nothing yet to undo waits rather than
// going: ended too early it would be gone before the hold came back, and the hold would then have no end.
import { log } from "./log";
import { tellPlayer } from "./notify";
import { tellHypnotist } from "./trigger-notes";
import { normalize } from "./voice-common";
import { displayNameOf, roomCharacter } from "./names";
import { appliedSuggestions, isCarried, dropCarried, noteReleased } from "./carry";
import { undoAction } from "./trigger-actions";
import { resolveWatch, relationWords, relationMatches } from "./trigger-conditions";
import { compulsionAct, actMatches } from "./compulsion-acts";
import { onTeardown, onTotalStop } from "./teardown";
import { describeWait } from "./chain";
import { wornGarments } from "./undress";
import { cueWho, describeCue, type EndAsk, type EndCue, type EndRule, type EndWatch as Watch } from "./end-cue";
import { endPoseHold } from "./poses";

export interface EndOrder {
	/** What the line put on her (carry.ts ids). */
	ids: string[];
	sender: number;
	/** When the time is up, 0 = no time said. */
	endAt: number;
	cue: EndCue | null;
	watch: Watch | null;
	/** A trigger's hold (its key, or a chain step's "bell#2"): the trigger's own release ends it, and
	 * its time is the trigger's, not this order's. */
	trigger?: string;
}

let orders: EndOrder[] = [];

/** voice.ts lets a trigger's hold go by key, true if it was holding. Handed over, as this file must not
 * import voice.ts. */
let releaseTriggerHold: (key: string) => boolean = () => false;
let triggerHolding: (key: string) => boolean = () => false;
export function registerTriggerHoldRelease(release: (key: string) => boolean, holding: (key: string) => boolean): void {
	releaseTriggerHold = release;
	triggerHolding = holding;
}

// --- the save on this device ---------------------------------------------------------------------
const RELOAD_GRACE_MS = 150_000;
let loaded = false;
let graceUntil = 0;

function saveKey(): string | null {
	const n = Player?.MemberNumber;
	return typeof n === "number" && n > 0 ? `HypnosisAddon_EndOrders_${n}` : null;
}

function save(): void {
	const key = saveKey();
	if (!key || !loaded) return;
	try {
		if (orders.length) localStorage.setItem(key, JSON.stringify(orders));
		else localStorage.removeItem(key);
	} catch (err) {
		log(`could not save orders: ${err}`);
	}
}

const isWatch = (w: any) => w === null || (!!w && typeof w.watchName === "string" && (w.watchMember === undefined || typeof w.watchMember === "number"));

/** Read the save once, at the first poll with her number known. What is in memory already (an order
 * given before the poll came round) is kept, and the saved ones are added to it. */
export function loadEndOrders(now: number = Date.now()): void {
	if (loaded) return;
	const key = saveKey();
	if (!key) return;
	loaded = true;
	graceUntil = now + RELOAD_GRACE_MS;
	let saved: any[] = [];
	try {
		saved = JSON.parse(localStorage.getItem(key) ?? "[]");
	} catch {
		saved = [];
	}
	if (!Array.isArray(saved)) saved = [];
	for (const o of saved) {
		if (!o || !Array.isArray(o.ids) || !o.ids.every((i: unknown) => typeof i === "string") || typeof o.sender !== "number" || typeof o.endAt !== "number") continue;
		if (o.cue !== null && (typeof o.cue?.kind !== "string" || !isWatch(o.watch))) continue;
		if (o.trigger !== undefined && typeof o.trigger !== "string") continue;
		orders.push({ ids: o.ids, sender: o.sender, endAt: o.endAt, cue: o.cue ?? null, watch: o.watch ?? null, ...(o.trigger ? { trigger: o.trigger } : {}) });
	}
	if (saved.length) log(`orders back after a reload: ${orders.length}`);
	save();
}

/** For the suites: forget the save was read, as a fresh page would. */
export function resetEndOrdersForTest(): void {
	orders = [];
	loaded = false;
	graceUntil = 0;
}

/** What is waiting to end, for the suites and /echs effects. */
export function endOrders(): EndOrder[] {
	return orders.map((o) => ({ ...o, ids: [...o.ids] }));
}

/** These ids were said again, or released: an older order no longer ends them. */
export function forgetEndOf(ids: string[]): void {
	if (!ids.length || !orders.length) return;
	const before = orders.length;
	orders = orders.map((o) => (o.trigger ? o : { ...o, ids: o.ids.filter((id) => !ids.includes(id)) })).filter((o) => o.ids.length);
	if (orders.length !== before) save();
}

/** A trigger's hold let go (its time, its release, the safeword): its order goes with it. */
export function forgetTriggerEnd(key: string): void {
	const before = orders.length;
	orders = orders.filter((o) => o.trigger !== key);
	if (orders.length !== before) save();
}

/** Resolve a cue's "who" for whoever said it: the rule a trigger keeps, or null (the hypnotist is told
 * why). */
export function makeEndRule(sender: number, cue: EndCue | null): EndRule | null {
	if (!cue) return null;
	if (cue.kind === "unknown") {
		tellHypnotist(sender, `[trigger] "until ${cue.said}" is not a cue I know, so that part is left out.`);
		return null;
	}
	if (cue.kind === "plain") return null;
	const who = cueWho(cue);
	let watch: Watch | null = null;
	if (who) {
		watch = who === "you" ? { watchName: "you" } : resolveWatch(who, sender);
		if (!watch) {
			tellHypnotist(sender, `[trigger] I could not tell who "${who}" is, so the "until" part is left out.`);
			return null;
		}
	}
	return { cue, watch, words: describeCue(cue, whoWords(watch, sender, "her"), "you") };
}

/** A trigger (or a chain step) took hold, and was planted with a cue: wait for it. Its time is the
 * trigger's own clock. */
export function startTriggerEnd(key: string, ids: string[], rule: EndRule, planter: number): void {
	orders = orders.filter((o) => o.trigger !== key);
	orders.push({ ids: [...ids], sender: planter, endAt: 0, cue: rule.cue, watch: rule.watch, trigger: key });
	tellPlayer(`This holds until ${rule.words}.`);
	save();
}

/** Who a watch is, as the reader knows them. */
function whoWords(w: Watch | null, sender: number, reader: "her" | "hypnotist"): string {
	if (!w) return "";
	if (w.watchName === "*") return "anyone";
	if (w.watchName === "you") return reader === "her" ? "you" : "they";
	const rel = relationWords(w.watchName, reader === "her" ? "your" : "their");
	if (rel) return rel;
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
	save();
	const time = ask.holdMs ? `for ${describeWait(ask.holdMs)}` : "";
	const herCue = cue ? `until ${describeCue(cue, whoWords(watch, sender, "her"), "you")}` : "";
	const hypCue = cue ? `until ${describeCue(cue, whoWords(watch, sender, "hypnotist"), "they", watch?.watchMember === sender)}` : "";
	const join = (a: string, b: string) => (a && b ? `${a}, or ${b}` : a || b);
	tellPlayer(`This holds ${join(time, herCue)}.`);
	tellHypnotist(sender, `[suggestion] It holds ${join(time, hypCue)}.`);
	log(`order ${ids.join(",")} ends ${join(time, herCue)}`);
}

/** Let an order go: what it put on her and still holds comes off. */
function finish(o: EndOrder, line: string, why: string, now: number = Date.now()): void {
	// A timed pose's hold (v1.96.3, set beside startEnd in voice.ts) ends with the order.
	endPoseHold(`order:${o.ids.join(",")}`);
	let undone = 0;
	if (o.trigger) {
		// Out of the list first: letting the hold go comes back here through forgetTriggerEnd.
		orders = orders.filter((x) => x !== o);
		if (releaseTriggerHold(o.trigger)) undone++;
	} else {
		const holding = o.ids.filter((id) => appliedSuggestions().includes(id) || isCarried(id));
		// Just after a reload what it holds may not be back on her yet: wait for it (see the top).
		if (!holding.length && now < graceUntil) return;
		orders = orders.filter((x) => x !== o);
		for (const id of holding) {
			undoAction(id);
			noteReleased(id);
			dropCarried(id);
			undone++;
		}
	}
	save();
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
	const rel = relationMatches(w.watchName, member);
	if (rel !== null) return rel;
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

/** Someone left the room (v1.93.0, main.ts, from BC's ServerLeave / ServerDisconnect). */
export function noteEndLeave(member: number): void {
	for (const o of [...orders]) if (o.cue?.kind === "leave" && isWho(o, member)) finish(o, "Someone leaves, and it lets go of you.", "a departure");
}

/** She had a real orgasm (main.ts, from BC's ActivityOrgasmStart). */
export function noteEndOrgasm(): void {
	for (const o of [...orders]) if (o.cue?.kind === "orgasm") finish(o, "As the orgasm fades, so does the hold on you.", "her orgasm");
}

/** The time is up for any order whose time was said. The compulsion poll asks. */
export function checkEndTimes(now: number = Date.now()): void {
	loadEndOrders(now);
	for (const o of [...orders]) if (o.endAt && now >= o.endAt) finish(o, "Your time is up. It lets go of you.", "time", now);
	// After the grace, an order holding nothing any more (let go some other way during a reload) goes.
	const holds = (o: EndOrder) => (o.trigger ? triggerHolding(o.trigger) : o.ids.some((id) => appliedSuggestions().includes(id) || isCarried(id)));
	if (now >= graceUntil && orders.some((o) => !holds(o))) {
		orders = orders.filter(holds);
		save();
	}
}

// A trance's end takes everything it put on her, so its orders go too; only what "that will stay with
// you" carries keeps its order. The safeword ends them all (rule 2).
// A trigger's order goes with its hold, which is not the trance's to end.
onTeardown(() => {
	orders = orders.map((o) => (o.trigger ? o : { ...o, ids: o.ids.filter(isCarried) })).filter((o) => o.ids.length);
	save();
});
onTotalStop(() => {
	orders = [];
	save();
});
