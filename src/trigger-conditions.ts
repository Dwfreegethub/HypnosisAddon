// What sets off a compulsion, a trigger with a condition in place of a word: waking, someone arriving or
// speaking, something done to her, a time of day. The condition in words, arming it, and matching it.
// Each kind is an entry in compulsion-kinds.ts; the lines are read in trigger-words.ts, and voice.ts
// watches for what happens and fires it. Split from triggers.ts (v1.63.1).
import { log } from "./log";
import { displayNameOf, roomCharacter } from "./names";
import { compulsionKind, type OwnKind, type PersonKind, type TriggerCondition } from "./compulsion-kinds";
import { listTriggers, forgetTrigger, updateTriggers, isReactionOf, type Trigger } from "./storage";
import { onWake, onTotalStop } from "./teardown";
import { triggerCanFire } from "./trigger-strength";
/** A condition in words, from the installer's side ("5 minutes after they wake"). */
export function describeConditionFor(c: TriggerCondition, installerId: number, subject: "they" | "you"): string {
	const who =
		c.watchName === "*"
			? "anyone"
			: relationWords(c.watchName, subject === "they" ? "their" : "your") ??
			(c.watchMember === installerId
				? subject === "they" ? "you" : "the one who set it"
				: c.watchName
					? c.watchName.replace(/(^|\s)([a-z])/g, (_m: string, sp: string, ch: string) => sp + ch.toUpperCase()) // "rei" reads "Rei" (v1.16.9)
					: "someone");
	const toDoer = c.watchName !== "*" && c.watchMember === installerId && subject === "they";
	const gated = c.gate ? (subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on") : "";
	return (compulsionKind(c.fireOn)?.says(c, { subject, who, toDoer }) ?? "") + gated;
}

/** A stored trigger's condition in the SUBJECT's words, or null for a phrase trigger. Includes
 * whether a wake compulsion is armed and how long is left. */
export function describeCondition(t: Trigger): string | null {
	if (!t.fireOn) return null;
	const base = describeConditionFor(t as TriggerCondition, t.installedBy, "you");
	const left = compulsionKind(t.fireOn)?.left?.(t, Date.now());
	if (left) return `${base} — ${left}`;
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
		if (triggerCanFire(t) && compulsionKind(t.fireOn)?.wake?.(t, now)) armed++;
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
	const wake = listTriggers().filter((t) => compulsionKind(t.fireOn)?.endsWithSafeword);
	for (const t of wake) forgetTrigger(t.key);
	if (wake.length) log(`total stop discarded ${wake.length} wake compulsion(s)`);
});

// --- her owner and lovers (v1.93.0, DW job18 item 5) -------------------------------------------------
// "When your owner comes in": kept as "@owner" (or "@lover", any of her lovers), and matched against BC's
// own Ownership and Lovership when it happens, so it follows whoever that is then.
export const RELATIONS: Record<string, string> = { "your owner": "@owner", "your lover": "@lover" };
/** "your owner" / "their owner" for a kept relation, or null for anyone else. */
export function relationWords(watchName: string | undefined, their: string): string | null {
	if (watchName === "@owner") return `${their} owner`;
	if (watchName === "@lover") return `${their} lover`;
	return null;
}
/** Is this member who a kept relation names? Null when the watch is not a relation. */
export function relationMatches(watchName: string | undefined, member: number): boolean | null {
	const P: any = typeof Player !== "undefined" ? Player : null;
	if (watchName === "@owner") return typeof P?.Ownership?.MemberNumber === "number" && P.Ownership.MemberNumber === member;
	if (watchName === "@lover") return Array.isArray(P?.Lovership) && P.Lovership.some((l: any) => l?.MemberNumber === member);
	return null;
}

function nameKey(s: unknown): string {
	return String(s ?? "")
		.toLowerCase()
		.replace(/[^a-z]+/g, " ")
		.trim();
}

/** The compulsions this member sets off. Never the subject themself, but for what its kind says she may
 * (`byHerself`). `activity` is what was done, for an act (v1.16.9). */
export function compulsionsFor(
	event: PersonKind,
	member: number,
	activity = "",
	isOn: (t: Trigger) => boolean = () => false,
	group?: string,
): Trigger[] {
	const self = member === Player?.MemberNumber;
	const kind = compulsionKind(event);
	const C = roomCharacter(member);
	const names = [nameKey(C?.Name), nameKey(C?.Nickname)].filter(Boolean);
	const all = listTriggers();
	return all.filter((t) => {
		if (t.fireOn !== event || !triggerCanFire(t)) return false;
		if (self && !kind?.byHerself?.(t)) return false;
		// A reaction (v1.16.13): only while its word holds her.
		if (t.gate) {
			const word = all.find((p) => isReactionOf(t, p));
			if (!word || !isOn(word)) return false;
		}
		if (kind?.matches && !kind.matches(t, activity, group)) return false;
		if (t.watchName === "*") return true;
		const rel = relationMatches(t.watchName, member);
		if (rel !== null) return rel;
		if (t.watchMember === member) return true;
		return !!t.watchName && names.includes(t.watchName);
	});
}

/** The compulsions her own doing sets off (v1.76.0): she came into this room, had an orgasm, said this
 * line. `detail` is the room's name or the line. None is a reaction of a word. */
export function ownCompulsionsFor(event: OwnKind, detail = ""): Trigger[] {
	const kind = compulsionKind(event);
	return listTriggers().filter((t) => t.fireOn === event && !t.gate && triggerCanFire(t) && (!kind?.matches || kind.matches(t, detail)));
}

/** A watched name as said ("rei", "i", "anyone") resolved against the room at planting. */
export function resolveWatch(said: string, installerId: number): { watchName: string; watchMember?: number } | null {
	const word = nameKey(said);
	if (!word) return null;
	if (["anyone", "anybody", "someone", "somebody", "everyone", "everybody"].includes(word)) return { watchName: "*" };
	if (RELATIONS[word]) return { watchName: RELATIONS[word] };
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
