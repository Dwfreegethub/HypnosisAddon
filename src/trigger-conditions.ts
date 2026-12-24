// What sets off a compulsion, a trigger with a condition in place of a word: waking, someone arriving or
// speaking, something done to her, a time of day. The condition in words, arming it, and matching it.
// Each kind is an entry in compulsion-kinds.ts; the lines are read in trigger-words.ts, and voice.ts
// watches for what happens and fires it. Split from triggers.ts (v1.63.1).
import { log } from "./log";
import { displayNameOf, roomCharacter } from "./names";
import { compulsionKind, doesMatches, doesOverlap, SELF_WATCH, type OwnKind, type PersonKind, type TriggerCondition } from "./compulsion-kinds";
import { listTriggers, forgetTrigger, updateTriggers, isReactionOf, type Trigger } from "./storage";
import { onWake, onTotalStop } from "./teardown";
import { triggerCanFire } from "./trigger-strength";
import { nth } from "./trigger-builds";
/** A condition in words, from the installer's side ("5 minutes after they wake"). */
export function describeConditionFor(c: TriggerCondition & { oneShot?: true }, installerId: number, subject: "they" | "you"): string {
	const named = (watchName?: string, watchMember?: number) =>
		watchName === "*"
			? "anyone"
			: relationWords(watchName, subject === "they" ? "their" : "your") ??
			(watchMember === installerId
				? subject === "they" ? "you" : "the one who set it"
				: watchName
					? watchName.replace(/(^|\s)([a-z])/g, (_m: string, sp: string, ch: string) => sp + ch.toUpperCase()) // "rei" reads "Rei" (v1.16.9)
					: "someone");
	const who = named(c.watchName, c.watchMember);
	const toDoer = c.watchName !== "*" && c.watchMember === installerId && subject === "they";
	const gated = c.gate ? (subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on") : "";
	// Chance and counting (v1.98.0): "sometimes, when …", "when …, every 3rd time" (or once, "the 3rd time").
	const counted = c.nthTime ? `, ${c.oneShot ? "the" : "every"} ${nth(c.nthTime)} time` : "";
	return (c.sometimes ? "sometimes, " : "") + (compulsionKind(c.fireOn)?.says(c, { subject, who, toDoer, other: named(c.otherName, c.otherMember) }) ?? "") + counted + gated;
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
	other?: number,
): Trigger[] {
	const self = member === Player?.MemberNumber;
	const kind = compulsionKind(event);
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
		if (t.otherName && !isOther(t, member, other)) return false;
		return watchedBy(t, member);
	});
}
/** Is this member who it waits for: anyone, a relation, a number, or a name? */
export function watchedBy(t: Pick<Trigger, "watchName" | "watchMember">, member: number): boolean {
	if (t.watchName === "*") return true;
	const rel = relationMatches(t.watchName, member);
	if (rel !== null) return rel;
	if (t.watchMember === member) return true;
	const C = roomCharacter(member);
	return !!t.watchName && [nameKey(C?.Name), nameKey(C?.Nickname)].includes(t.watchName);
}
/** Is `other` who it says they do it to (v1.102.0)? "Anyone" is never themselves, as DW has it for her own acts. */
function isOther(t: Trigger, member: number, other: number | undefined): boolean {
	if (other === undefined) return false;
	if (t.otherName === SELF_WATCH || other === member) return t.otherName === SELF_WATCH && other === member;
	return watchedBy({ watchName: t.otherName, watchMember: t.otherMember }, other);
}
/** Why someone else's doing can't be the cue, or null. */
function theirsRefusal(c: TriggerCondition): string | null {
	if (c.fireOn !== "theirs") return null;
	if (!c.watchName) return 'only "anyone" can be the one who does that to them ("whenever anyone gags Rei")';
	if (c.watchName === "*") return 'it has to be about someone in particular, or a busy room sets it off all the time: a name, "I", or "your owner" ("whenever Rei kneels")';
	if ([Player?.Name, Player?.Nickname].map(nameKey).includes(c.watchName)) return 'say "you" for what they do themselves ("whenever you kneel")';
	return null;
}

/** The compulsions her own doing sets off (v1.76.0): she came into this room, had an orgasm, said this
 * line. `detail` is the room's name or the line. None is a reaction of a word. */
export function ownCompulsionsFor(event: OwnKind, detail = ""): Trigger[] {
	const kind = compulsionKind(event);
	return listTriggers().filter((t) => t.fireOn === event && !t.gate && triggerCanFire(t) && (!kind?.matches || kind.matches(t, detail)));
}

// --- what she does to someone, or herself (v1.97.0, DW job18 item 8) -----------------------------------
/** Is this member the one it waits for? `C` is who she did it to. */
function watchesMember(t: Pick<Trigger, "watchName" | "watchMember">, C: any): boolean {
	const self = C?.MemberNumber === Player?.MemberNumber;
	if (t.watchName === SELF_WATCH || self) return t.watchName === SELF_WATCH && self;
	if (t.watchName === "*") return true;
	const rel = relationMatches(t.watchName, C?.MemberNumber);
	if (rel !== null) return rel;
	if (t.watchMember !== undefined) return t.watchMember === C?.MemberNumber;
	return !!t.watchName && [nameKey(C?.Name), nameKey(C?.Nickname)].includes(t.watchName);
}

/** The compulsions this act of hers sets off. */
export function doesCompulsionsFor(target: any, activity: string, groups: string[]): Trigger[] {
	return listTriggers().filter((t) => t.fireOn === "does" && triggerCanFire(t) && doesMatches(t, activity, groups) && watchesMember(t, target));
}

/** Could one person be who both of these wait for? */
function sameWatch(a: Pick<Trigger, "watchName" | "watchMember">, b: Pick<Trigger, "watchName" | "watchMember">): boolean {
	if (a.watchName === SELF_WATCH || b.watchName === SELF_WATCH) return a.watchName === b.watchName;
	if (a.watchName === "*" || b.watchName === "*" || a.watchName === b.watchName) return true;
	if (a.watchMember !== undefined && a.watchMember === b.watchMember) return true;
	// Her owner and lovers as they are now, and a name that was not in the room at planting.
	const P: any = Player;
	const members = [a.watchMember, b.watchMember, P?.Ownership?.MemberNumber, ...(Array.isArray(P?.Lovership) ? P.Lovership.map((l: any) => l?.MemberNumber) : [])];
	return members.some((n) => typeof n === "number" && [a, b].every((w) => watchesMember(w, roomCharacter(n) ?? { MemberNumber: n })));
}

/** DW 2026-12-24: one act of hers may have one that always goes off and two that sometimes do. Is there room
 * for this one? Null, or the one in the way. */
export function doesInTheWay(c: TriggerCondition): Trigger | null {
	if (c.fireOn !== "does") return null;
	const meets = (a: TriggerCondition | Trigger, b: Trigger) => doesOverlap(a, b) && sameWatch(a, b);
	const same = listTriggers().filter((t) => t.fireOn === "does" && triggerCanFire(t) && !!t.sometimes === !!c.sometimes && meets(c, t));
	if (!c.sometimes) return same[0] ?? null;
	// Two that never go off together leave room: "kiss Rei" and "kiss Zed", for a "kiss anyone".
	return same.find((a, i) => same.slice(i + 1).some((b) => meets(a, b))) ?? null;
}
/** Why it can't be planted, for the hypnotist. Someone else's is not described to them. */
export function doesRefusal(c: TriggerCondition, installerId: number, numberOf: (t: Trigger) => number = () => 0): string | null {
	const theirs = theirsRefusal(c);
	if (theirs) return theirs;
	const t = doesInTheWay(c);
	if (!t) return null;
	const rule = c.sometimes ? 'only two "sometimes" ones can wait for the same thing' : 'only one that always goes off can wait for the same thing (two "sometimes" ones may join it)';
	return t.installedBy === installerId
		? `${rule}, and you already planted one: ${describeConditionFor(t as TriggerCondition, installerId, "they")}. Forget that one first (${numberOf(t) > 0 ? `"forget compulsion ${numberOf(t)}"` : `"forget your compulsions"`}, or the popup's Triggers tab)`
		: `${rule}, and they already have one from someone else`;
}

/** A watched name as said ("rei", "i", "anyone") resolved against the room at planting. */
export function resolveWatch(said: string, installerId: number): { watchName: string; watchMember?: number } | null {
	const word = nameKey(said);
	if (!word) return null;
	if (["anyone", "anybody", "someone", "somebody", "everyone", "everybody"].includes(word)) return { watchName: "*" };
	if (RELATIONS[word]) return { watchName: RELATIONS[word] };
	if (word === "yourself") return { watchName: SELF_WATCH };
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
