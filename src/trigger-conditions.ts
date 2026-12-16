// What sets off a compulsion, a trigger with a condition in place of a word: waking, someone arriving or
// speaking, something done to her, a time of day. The condition in words, arming it, and matching it.
// Split from triggers.ts (v1.63.1). The lines that ask for one are in trigger-words.ts, and voice.ts
// watches for what happens and fires it.
import { log } from "./log";
import { displayNameOf, roomCharacter } from "./names";
import { describeSpan } from "./words";
import { compulsionAct, actMatches } from "./compulsion-acts";
import { describeClock, nextSlot, CLOCK_LATE_MS } from "./clock";
import { listTriggers, forgetTrigger, updateTriggers, isReactionOf, type Trigger } from "./storage";
import { onWake, onTotalStop } from "./teardown";
import { triggerCanFire } from "./trigger-strength";
/** What a delayed compulsion waits for (trigger overhaul Build 6). Parsed in trigger-words.ts. */
export interface TriggerCondition {
	fireOn: "wake" | "arrive" | "speak" | "act" | "clock";
	/** clock (v1.49.0): the time of day on her clock, minutes after midnight. */
	clockMinute?: number;
	/** wake: how long after. 0 = the moment they wake. */
	delayMs?: number;
	/** arrive/speak: who, as a normalised name, or "*" for anyone. */
	watchName?: string;
	/** arrive/speak: their member number, when known. */
	watchMember?: number;
	/** act (v1.16.9): what they do to her, a compulsion-acts.ts key. */
	act?: string;
	/** A reaction (v1.16.13): the key of the word trigger that switches it on. */
	gate?: string;
}

/** The longest "after you wake" an installer may ask for. */
export const MAX_WAKE_DELAY_MS = 86_400_000;

/** A condition in words, from the installer's side ("5 minutes after they wake"). */
export function describeConditionFor(c: TriggerCondition, installerId: number, subject: "they" | "you"): string {
	const verbWake = subject === "they" ? "they wake" : "you wake";
	if (c.fireOn === "wake") return c.delayMs ? `${describeSpan(c.delayMs)} after ${verbWake}` : `the moment ${verbWake}`;
	if (c.fireOn === "clock") return `at ${describeClock(c.clockMinute ?? 0)}${subject === "they" ? " their time" : ""}`;
	const who =
		c.watchName === "*"
			? "anyone"
			: c.watchMember === installerId
				? subject === "they" ? "you" : "the one who set it"
				: c.watchName
					? c.watchName.replace(/(^|\s)([a-z])/g, (_m: string, sp: string, ch: string) => sp + ch.toUpperCase()) // "rei" reads "Rei" (v1.16.9)
					: "someone";
	const gated = c.gate ? (subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on") : "";
	if (c.fireOn === "act") {
		const act = compulsionAct(c.act);
		// A pose (v1.19.7) by anyone reads as hers: "when you kneel", "when they kneel".
		if (act?.pose && c.watchName === "*") {
			const self = subject === "they" ? act.pose.self.replace(/\byou\b/g, "they").replace(/\byour\b/g, "their") : act.pose.self;
			return `when ${self}${gated}`;
		}
		const plural = c.watchName !== "*" && c.watchMember === installerId && subject === "they";
		const words = act ? (plural ? act.base : act.label) : "does something to you";
		return `when ${who} ${subject === "they" ? words.replace(/\byou\b/, "them").replace(/\byour\b/, "their") : words}${gated}`;
	}
	return (c.fireOn === "arrive" ? `when ${who} comes in` : `when ${who} speaks`) + gated;
}

/** A stored trigger's condition in the SUBJECT's words, or null for a phrase trigger. Includes
 * whether a wake compulsion is armed and how long is left. */
export function describeCondition(t: Trigger): string | null {
	if (!t.fireOn) return null;
	const base = describeConditionFor(t as TriggerCondition, t.installedBy, "you");
	if (t.fireOn === "wake" && t.dueAt) {
		const left = t.dueAt - Date.now();
		return left > 0 ? `${base} — due in ${describeSpan(left)}` : `${base} — due now`;
	}
	if (t.fireOn === "clock" && t.clockMinute !== undefined) {
		const left = nextSlot(t.clockMinute, Math.max(t.clockFrom ?? 0, Date.now() - CLOCK_LATE_MS)) - Date.now();
		return left > 0 ? `${base} — next in ${describeSpan(left)}` : `${base} — due now`;
	}
	return base;
}

// --- delayed compulsions: arming and matching (Build 6) ---------------------------------------
//
// "5 minutes after you wake" arms when ANY trance ends by an ordinary wake or timeout: a due time is
// stored, and voice.ts's poller fires it when it comes round. A stored time, not a timer, because
// timers die with the page and with every clearAllTimers(), and DW's rule is that the clock keeps
// running while logged out (2026-09-25).
//
// ANY TRANCE, NOT ONLY THE INSTALLER'S (v1.13.1; a player's report, DW 2026-11-21). Until then
// only a trance with whoever planted it armed it, so a "when you open your eyes, take something off"
// never went off when someone else had her under, and players read "when you wake" as every time. It matches the arrive/speak compulsions, which never asked who. It still fires as
// its installer's (fireTrigger(t, t.installedBy)), and the safeword still discards it (below).
onWake((hypnotistId) => {
	if (hypnotistId == null) return;
	const now = Date.now();
	let armed = 0;
	for (const t of listTriggers()) {
		if (t.fireOn !== "wake" || t.dueAt || !triggerCanFire(t)) continue;
		t.dueAt = now + (t.delayMs ?? 0);
		armed++;
	}
	if (armed) {
		updateTriggers();
		log(`armed ${armed} wake compulsion(s) from ${hypnotistId}`);
	}
});

// The safeword and the hard floor discard every wake compulsion, armed or waiting. Nothing that
// was waiting for her to wake may go off minutes after she said stop (rule 2). Phrase, arrival and
// speech triggers are left alone, exactly as the safeword has always left planted triggers.
onTotalStop(() => {
	const wake = listTriggers().filter((t) => t.fireOn === "wake");
	for (const t of wake) forgetTrigger(t.key);
	if (wake.length) log(`total stop discarded ${wake.length} wake compulsion(s)`);
});

/** Wake compulsions whose time has come. */
export function dueCompulsions(now: number = Date.now()): Trigger[] {
	return listTriggers().filter((t) => t.fireOn === "wake" && !!t.dueAt && t.dueAt <= now && triggerCanFire(t));
}

function nameKey(s: unknown): string {
	return String(s ?? "")
		.toLowerCase()
		.replace(/[^a-z]+/g, " ")
		.trim();
}

/** Arrival, speech or activity compulsions this member sets off. Never the subject themself, except
 * a clothing compulsion for anyone (v1.18.0, DW: who took it off doesn't matter unless the hypnotist
 * names someone) and, since v1.19.4, an item one (DW: "make the bondage compulsions work if someone
 * self binds themself"). `activity` is the BC activity name, for "act" (v1.16.9). */
export function compulsionsFor(
	event: "arrive" | "speak" | "act",
	member: number,
	activity = "",
	isOn: (t: Trigger) => boolean = () => false,
): Trigger[] {
	const self = member === Player?.MemberNumber;
	if (self && event !== "act") return [];
	const C = roomCharacter(member);
	const names = [nameKey(C?.Name), nameKey(C?.Nickname)].filter(Boolean);
	const all = listTriggers();
	return all.filter((t) => {
		if (t.fireOn !== event || !triggerCanFire(t)) return false;
		if (self && !(t.watchName === "*" && (compulsionAct(t.act)?.clothes || compulsionAct(t.act)?.items || compulsionAct(t.act)?.pose))) return false;
		// A reaction (v1.16.13): only while its word holds her.
		if (t.gate) {
			const word = all.find((p) => isReactionOf(t, p));
			if (!word || !isOn(word)) return false;
		}
		if (event === "act" && !actMatches(t.act, activity)) return false;
		if (t.watchName === "*") return true;
		if (t.watchMember === member) return true;
		return !!t.watchName && names.includes(t.watchName);
	});
}

/** A watched name as said ("rei", "i", "anyone") resolved against the room at planting. */
export function resolveWatch(said: string, installerId: number): { watchName: string; watchMember?: number } | null {
	const word = nameKey(said);
	if (!word) return null;
	if (["anyone", "anybody", "someone", "somebody", "everyone", "everybody"].includes(word)) return { watchName: "*" };
	if (word === "i" || word === "me") {
		return { watchName: nameKey(displayNameOf(roomCharacter(installerId))) || "the hypnotist", watchMember: installerId };
	}
	// Pronouns name nobody we can watch for.
	if (["you", "he", "she", "they", "it", "that", "this", "we", "him", "her", "them", "the", "a"].includes(word)) return null;
	const inRoom = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
		(c: any) => c?.MemberNumber !== Player?.MemberNumber && (nameKey(c?.Name) === word || nameKey(c?.Nickname) === word),
	);
	return inRoom ? { watchName: word, watchMember: inRoom.MemberNumber } : { watchName: word };
}
