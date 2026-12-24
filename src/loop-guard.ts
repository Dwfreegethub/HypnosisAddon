// No endless loops between two people's compulsions (v1.102.0; DW 2026-12-24: "If Missy reacts to Rei and Rei
// reacts to Missy that could cause an infinite loop").
//
// THE CHAIN. When a trigger or compulsion acts on her, her ECHS first tells the room, on the hidden channel, who has
// already reacted to get here: [Rei, Missy]. For the next few seconds, what she does carries that list. Whoever it
// sets off adds themselves; nobody goes off when they are on it already. So a chain passes each person once at the
// most and always ends, however many people are in it, while a domino (Rei, then Missy, then Zed) still runs.
// Something done by hand carries no list, so it starts a fresh one.
//
// THE COUNT, for what sends no list (an older ECHS, another add-on's automatic replies): a compulsion that keeps
// going off goes quiet until what sets it off has stopped for a while.
//
// A list from the room can only hold a compulsion back, never set one off, so a made-up one does no harm.

import { registerHiddenHandler, sendHiddenMessage } from "./messaging";
import { onTotalStop } from "./teardown";
import { log } from "./log";

/** How long what someone does belongs to the list they sent. It is sent again before each step. */
const DEED_MS = 10_000;
/** The same for a line said: shorter, so a line typed by hand soon after is their own again. */
const SAID_MS = 5_000;
/** Something done to her can take this long to bring on an orgasm. */
const INBOUND_MS = 60_000;
/** Sent again at the most this often for the same list. */
const RESEND_MS = 3_000;
/** A chain never gets longer than this, however many people there are. */
export const MAX_CHAIN = 8;

type Heard = { who: number[]; until: number };
const deeds = new Map<number, Heard[]>();
const lines = new Map<number, Heard[]>();
/** The list each trigger last went off with, for its later steps and its letting go. */
const lastOf = new Map<string, number[]>();
let inbound: Heard[] = [];
let current: number[] | null = null;
let sent = { key: "", at: -Infinity };

const me = (): number => Player?.MemberNumber ?? 0;
const live = (list: Heard[] | undefined): Heard[] => (list ?? []).filter((h) => h.until > Date.now());
const union = (list: Heard[]): number[] => [...new Set(list.flatMap((h) => h.who))];

registerHiddenHandler("reaction", (from, message) => {
	const who = message.who;
	if (!Array.isArray(who) || !who.length || who.length > MAX_CHAIN || !who.every((n) => Number.isInteger(n))) return;
	const [at, ms] = message.said === true ? ([lines, SAID_MS] as const) : ([deeds, DEED_MS] as const);
	at.set(from, [...live(at.get(from)).slice(-9), { who: who as number[], until: Date.now() + ms }]);
});

/** Who has already reacted, for what this member just did (or said). Empty: they did it themselves. */
export function chainOf(member: number, said = false): number[] {
	return union(live((said ? lines : deeds).get(member)));
}
/** Would she be going round again? */
export function comesRound(who: number[]): boolean {
	return who.includes(me()) || who.length >= MAX_CHAIN;
}
/** Something was done to her: what it brings on in her belongs to the same chain. */
export function noteInbound(who: number[]): void {
	if (who.length) inbound = [...live(inbound).slice(-9), { who, until: Date.now() + INBOUND_MS }];
}
export const inboundChain = (): number[] => union(live(inbound));

function send(who: number[], said: boolean): void {
	const others = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).some((c: any) => c?.MemberNumber !== me());
	if (!others || typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return;
	const key = who.join();
	if (!said) {
		if (sent.key === key && Date.now() - sent.at < RESEND_MS) return;
		sent = { key, at: Date.now() };
	}
	sendHiddenMessage({ type: "reaction", who, ...(said ? { said: true } : {}) });
}

/** This trigger goes off because of `cause`: the list it now carries. */
export function startChain(key: string, cause: number[]): void {
	lastOf.set(key, [...new Set([...cause, me()])].slice(-MAX_CHAIN));
}
/** Do something on a trigger's behalf, telling the room first. */
export function asReaction<T>(key: string, fn: () => T): T {
	const was = current;
	current = lastOf.get(key) ?? [me()];
	try {
		send(current, false);
		return fn();
	} finally {
		current = was;
	}
}
/** ECHS is about to say a line for her. */
export function beforeSaying(): void {
	send(current ?? [me()], true);
}

// --- the count ---------------------------------------------------------------------------------------
const WINDOW_MS = 10 * 60_000;
const HOUR_MS = 3_600_000;
const wentOff = new Map<string, number[]>();
const quietUntil = new Map<string, number>();

/** May it go off again? "stop": it has just gone off too often, so say so once. "quiet": still resting, and
 * what sets it off is still going on, so the rest starts over. `limit`: in ten minutes; `hourly`: in an hour, for a
 * loop that takes minutes to go round (one kneels until the other stands). */
export function tooOften(key: string, limit: number, hourly = Infinity): "no" | "stop" | "quiet" {
	const now = Date.now();
	if (now < (quietUntil.get(key) ?? 0)) {
		quietUntil.set(key, now + WINDOW_MS);
		return "quiet";
	}
	const times = (wentOff.get(key) ?? []).filter((t) => now - t < HOUR_MS);
	wentOff.set(key, times);
	if (times.length < hourly && times.filter((t) => now - t < WINDOW_MS).length < limit) return "no";
	wentOff.delete(key);
	quietUntil.set(key, now + WINDOW_MS);
	log(`compulsion went off too often (${times.length} in the last hour): quiet until it stops being set off (${key})`);
	return "stop";
}
export function noteWentOff(key: string): void {
	wentOff.set(key, [...(wentOff.get(key) ?? []), Date.now()]);
}

onTotalStop(() => {
	lastOf.clear();
	wentOff.clear();
	quietUntil.clear();
	inbound = [];
});
