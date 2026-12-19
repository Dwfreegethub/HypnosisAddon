// Open to others (v1.32.0; DW 2026-12-01). The hypnotist who has her under can let other people in
// the room command her too: "Missy, you obey Rei too" names one, "Missy, you obey everyone in the
// room" opens her to all. "Missy, Rei no longer commands you" shuts one out again, and "Missy, only I
// command you" closes it. It all ends with the trance.
//
// DW's answers:
//   - Named people or everyone; both can be used in one trance.
//   - The others give SPOKEN SUGGESTIONS ONLY. Planting, deepening, waking, carrying past waking and
//     opening her to anyone else stay with her hypnotist. Handing her over (v1.33.0) is at the end.
//   - Blocked on her own list, or on her BC blacklist: never, whoever opens her.
//   - Commands from several people queue and land a little apart (voice.ts, enqueueCommand); her
//     hypnotist's go to the top of the queue but still keep the pause.
//   - The others borrow her hypnotist's trust; her depth is the gate, as it is for everyone.
//   - Her setting "Others can command me when my hypnotist allows", No by default; Extreme sets Yes.
//   - Hiding who said what is a separate feature, later. Here the room sees who spoke.
//
// SKILL LEVELS LATER (DW). Everything another person can do passes through mayGive() with what kind
// of command it is. Today every kind is allowed; locking some behind a skill level is a change to
// that one function, not to every handler.
//
// A leaf beside session.ts: it reads the session and settings and never imports voice.ts.
import { log } from "./log";
import { tellPlayer, tellRoom } from "./notify";
import { sendHiddenMessage } from "./messaging";
import { displayNameOf, roomCharacter, roomName } from "./names";
import { normalize, mentionsAnyName, playerOwnNames } from "./voice-common";
import { isSessionActiveWith, isHypnotized, currentHypnotistId, openRecord, openToOthers as openSession, closeToOthers, handOffer, setHandOffer, handOver } from "./session";
import { hearingMode, setHearing } from "./suppression";
import { followTargetId, releaseFollow } from "./follow";
import { getOpenToOthers, accessLevelOf } from "./storage";
import { allowedByLadder } from "./ladder";

/** What another person is trying to do, for mayGive(). One per kind of handler in voice.ts and
 * voice-activities.ts that the others reach. */
export type CommandKind = "suggestion" | "body-part" | "activity" | "touch-other" | "phantom" | "illusion" | "feel-real" | "picked-item";

/** THE place a skill level would go (DW: "I might want to lock some commands behind skill levels at
 * some point"). Every kind is open today. */
export function mayGive(_sender: number, _kind: CommandKind): boolean {
	return true;
}

/** Is `sender` someone other than her hypnotist whom she takes commands from right now? Read fresh
 * every time, so a setting turned off, a block, or someone leaving counts at once. */
export function isOpenTo(sender: number): boolean {
	if (!isHypnotized() || !sender || sender === Player?.MemberNumber) return false;
	const hypnotist = currentHypnotistId();
	if (sender === hypnotist) return false;
	if (getOpenToOthers() === "no") return false;
	const open = openRecord();
	if (!open.everyone && !open.members.includes(sender)) return false;
	if (open.except.includes(sender)) return false;
	return admissible(sender);
}

/** Never: not in the room, Blocked on her own list, or on her BC blacklist (her owner always passes,
 * as BC's own ladder has it). */
export function admissible(member: number): boolean {
	if (!roomCharacter(member)) return false;
	if (accessLevelOf(member) === "blocked") return false;
	return allowedByLadder(member, "notblack");
}

/** May `sender` give her this kind of command now: her hypnotist, or someone she is open to. */
export function canCommand(sender: number, kind: CommandKind): boolean {
	if (isSessionActiveWith(sender)) return true;
	return isOpenTo(sender) && mayGive(sender, kind);
}

/** One of the others, as opposed to her hypnotist (for the queue). */
export function isOtherVoice(sender: number): boolean {
	return !isSessionActiveWith(sender) && isOpenTo(sender);
}

// --- The lines ----------------------------------------------------------------------------------------
const WHO = "(?:everyone|everybody|anyone|anybody)(?: else)?(?: (?:here|in (?:this|the) room))?";
const OBEY = "(?:obey|listen to|answer to|take (?:orders|commands) from)";
const OPEN_ALL = [new RegExp(`\\byou (?:will )?(?:now )?${OBEY} ${WHO}(?: too| as well| now)*$`), new RegExp(`\\b${WHO} (?:can|may) (?:now )?(?:command|control) you(?: too| as well| now)*$`)];
const OPEN_ONE = [
	new RegExp(`\\byou (?:will )?(?:now )?(?:also )?${OBEY} (.+?) (?:too|as well|also)(?: now)?$`),
	/^(.+?) (?:can|may) (?:also )?(?:command|control) you(?: too| as well| also)(?: now)?$/,
];
const CLOSE_ALL = [
	/\bonly i (?:command|control) you(?: now)?$/,
	new RegExp(`\\byou (?:will )?(?:now )?${OBEY} only me(?: now| again)*$`),
	new RegExp(`\\byou (?:will )?(?:now )?${OBEY} me alone(?: now| again)*$`),
	/\bno one else (?:commands|controls) you(?: now| any more| anymore)?$/,
];
const CLOSE_ONE = [
	new RegExp(`\\byou (?:will )?no longer ${OBEY} (.+?)(?: now)?$`),
	new RegExp(`\\byou (?:will )?(?:do not|will not) ${OBEY} (.+?) (?:any more|anymore)$`),
	/\bstop (?:obeying|listening to) (.+?)(?: now)?$/,
	/^(.+?) (?:no longer|cannot|can no longer) (?:command|control)s? you(?: now| any more| anymore)?$/,
];

export type OpenLine = { kind: "open"; who: "everyone" | string } | { kind: "close"; who: "all" | string };

/** Pure: is this an opening or closing line, and for whom? `who` is the name as typed (lower case),
 * her own name taken off the front. */
export function parseOpenLine(content: string): OpenLine | null {
	const text = withoutOwnName(normalize(content));
	if (!text) return null;
	if (CLOSE_ALL.some((p) => p.test(text))) return { kind: "close", who: "all" };
	if (OPEN_ALL.some((p) => p.test(text))) return { kind: "open", who: "everyone" };
	for (const [kind, patterns] of [["close", CLOSE_ONE], ["open", OPEN_ONE]] as const) {
		for (const p of patterns) {
			const who = p.exec(text)?.[1]?.trim();
			if (who && !NOT_A_NAME.test(who)) return { kind, who };
		}
	}
	return null;
}

/** "You obey me too", "you listen to my voice too", "I can no longer control you": about the
 * speaker, not someone else. */
const NOT_A_NAME = /^(?:i|me|my|you|your|yourself|it|this|that)\b/;

/** "missy you obey rei too" -> "you obey rei too". Her own names, said first, are the address. */
function withoutOwnName(text: string): string {
	const own = playerOwnNames().map((n) => normalize(n)).filter(Boolean);
	let t = text;
	for (let changed = true; changed; ) {
		changed = false;
		for (const n of own) {
			if (t === n) return "";
			if (t.startsWith(n + " ")) {
				t = t.slice(n.length + 1);
				changed = true;
			}
		}
		if (t.startsWith("and ")) {
			t = t.slice(4);
			changed = true;
		}
	}
	return t;
}

/** Who in the room answers to `name`, by name or nickname. Several = null (never guess). */
export function memberNamed(name: string): number | null {
	const roster: any[] = typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
	const hits = roster.filter((c) => c && c.MemberNumber !== Player?.MemberNumber && [c.Name, c.Nickname].some((n) => typeof n === "string" && normalize(n) === name));
	return hits.length === 1 ? hits[0].MemberNumber : null;
}

function tellSender(sender: number, text: string): void {
	sendHiddenMessage({ type: "trigger-status", text: `[command] ${text}` }, sender);
}

/** Subject side: an opening or closing line. True when the line was one (said to her, by anyone),
 * so nothing else reads it. Only her hypnotist can open or close her. */
export function handleOpenLine(sender: number, content: string): boolean {
	const parsed = parseOpenLine(content);
	if (!parsed) return false;
	if (!mentionsAnyName(content, playerOwnNames())) return false;
	if (!isSessionActiveWith(sender) || !isHypnotized()) {
		log(`heard an open-to-others line from ${sender} but she is not under with them`);
		return true;
	}
	const her = displayNameOf(Player);
	const hypnotist = roomName(sender);
	if (parsed.kind === "close") {
		if (parsed.who === "all") {
			const open = openRecord();
			closeToOthers("all");
			tellSender(sender, `Only you command ${her} now.`);
			if (open.everyone || open.members.length) {
				tellRoom(`${her} answers only to ${hypnotist} again.`);
				tellPlayer(`Only ${hypnotist}'s voice reaches you now.`);
			}
			log("open to others: closed");
			return true;
		}
		const member = memberNamed(parsed.who);
		if (!member) {
			tellSender(sender, `I can't find just one person here called "${parsed.who}".`);
			return true;
		}
		closeToOthers(member);
		const name = roomName(member);
		tellSender(sender, `${name} no longer commands ${her}.`);
		tellRoom(`${her} no longer obeys ${name}.`);
		tellPlayer(`${name}'s voice no longer reaches you.`);
		log(`open to others: closed to ${member}`);
		return true;
	}
	if (getOpenToOthers() === "no") {
		tellSender(sender, `Refused — ${her} does not let a hypnotist open her to others' commands.`);
		return true;
	}
	if (parsed.who === "everyone") {
		openSession("everyone");
		tellSender(sender, `${her} takes suggestions from everyone in the room now. They cannot plant, deepen or wake her. "${her}, only I command you" ends it.`);
		tellRoom(`${her} will obey anyone in the room now.`);
		tellPlayer("Every voice in the room can reach you now.");
		log("open to others: everyone");
		return true;
	}
	const member = memberNamed(parsed.who);
	if (!member) {
		tellSender(sender, `I can't find just one person here called "${parsed.who}".`);
		return true;
	}
	const name = roomName(member);
	if (member === sender) {
		tellSender(sender, `You already command ${her}.`);
		return true;
	}
	if (!admissible(member)) {
		// Blocked or blacklisted read the same: which one is hers to know.
		tellSender(sender, `Refused — ${her} does not take commands from ${name}.`);
		return true;
	}
	openSession(member);
	tellSender(sender, `${her} takes suggestions from ${name} too now. They cannot plant, deepen or wake her. "${her}, ${name} no longer commands you" ends it.`);
	tellRoom(`${her} will obey ${name} too now.`);
	tellPlayer(`${name}'s voice can reach you now too.`);
	log(`open to others: ${member}`);
	return true;
}

// --- Handing her over (v1.33.0; DW 2026-12-01, part 2) ----------------------------------------------
// "Missy, I give you to Rei": Rei is offered her and must take her ("I take Missy") within
// HAND_OFFER_MS. Until then nothing changes. Taken, Rei is her only hypnotist and whoever handed her
// over has no control left at all. The same setting as opening her to others covers it, and the same
// people can never be handed her (blocked, blacklisted). Her depth and the trance carry over.
export const HAND_OFFER_MS = 2 * 60_000;

const HAND_GIVE = [/^i (?:give|hand) you (?:over )?to (.+?)(?: now)?$/, /^i (?:am |m )?(?:giving|handing) you (?:over )?to (.+?)(?: now)?$/, /^you (?:belong|are given) to (.+?) now$/];
const HAND_KEEP = [/^i (?:keep|am keeping) you(?: after all)?$/, /^i take (?:that|it) back$/];
const HAND_TAKE = /^(?:i (?:will |ll )?(?:take|accept)(?: you)?(?: now)?|(?:you are|is) mine(?: now)?|i take over)$/;

export type HandLine = { kind: "give"; who: string } | { kind: "keep" } | { kind: "take" };

/** Pure: a hand-over line, as her hypnotist ("give", "keep") or as the one offered her ("take").
 * Taking needs her name somewhere in the line ("I take Missy"), which is then left out. */
export function parseHandLine(content: string): HandLine | null {
	const text = withoutOwnName(normalize(content));
	if (!text) return null;
	if (HAND_KEEP.some((p) => p.test(text))) return { kind: "keep" };
	for (const p of HAND_GIVE) {
		const who = p.exec(text)?.[1]?.trim();
		if (who && !NOT_A_NAME.test(who)) return { kind: "give", who };
	}
	const own = new Set(playerOwnNames().map((n) => normalize(n)));
	const rest = normalize(content)
		.split(" ")
		.filter((w) => !own.has(w))
		.join(" ");
	return HAND_TAKE.test(rest) ? { kind: "take" } : null;
}

/** Subject side: offering her, taking the offer back, or taking her. Read BEFORE her hearing filter
 * (voice.ts): the one offered her has to be heard accepting even if she hears only her hypnotist.
 * True when the line was one of these and nothing else should read it. */
export function handleHandLine(sender: number, content: string, now: number = Date.now()): boolean {
	const parsed = parseHandLine(content);
	if (!parsed || !mentionsAnyName(content, playerOwnNames())) return false;
	const her = displayNameOf(Player);
	if (parsed.kind === "take") {
		const offer = handOffer();
		// Not offered to them: an ordinary line ("Missy is mine now"), for anything else to read.
		if (!offer || offer.to !== sender) return false;
		if (!isHypnotized() || now - offer.at > HAND_OFFER_MS) {
			setHandOffer(null);
			tellSender(sender, `The offer of ${her} has lapsed.`);
			return true;
		}
		if (getOpenToOthers() !== "handover" || !admissible(sender)) {
			setHandOffer(null);
			tellSender(sender, `Refused — ${her} cannot be handed to you now.`);
			return true;
		}
		const from = handOver(sender);
		if (from == null) return true;
		const name = roomName(sender);
		const was = roomName(from);
		// What pointed at whoever had her: her one voice moves to the new one; following lets go,
		// since that was the old hypnotist's command, not the new one's.
		const hearing = hearingMode();
		if (hearing?.kind === "voice" && hearing.member === from) setHearing({ kind: "voice", member: sender });
		if (followTargetId() === from) releaseFollow();
		tellSender(sender, `${her} is yours now. You are her only hypnotist.`);
		sendHiddenMessage({ type: "trigger-status", text: `[command] ${her} is ${name}'s now. She no longer answers to you.` }, from);
		tellRoom(`${was} hands ${her} over to ${name}. ${her} answers to ${name} now.`);
		tellPlayer(`${name}'s voice is the one you follow now.`);
		return true;
	}
	if (!isSessionActiveWith(sender) || !isHypnotized()) {
		log(`heard a hand-over line from ${sender} but she is not under with them`);
		return true;
	}
	if (parsed.kind === "keep") {
		const offer = handOffer();
		if (!offer) return false;
		setHandOffer(null);
		tellSender(sender, `You keep ${her}. The offer to ${roomName(offer.to)} is gone.`);
		tellRoom(`${roomName(sender)} keeps ${her} after all.`);
		return true;
	}
	if (getOpenToOthers() !== "handover") {
		tellSender(sender, `Refused — ${her} does not let a hypnotist hand her to someone else.`);
		return true;
	}
	const member = memberNamed(parsed.who);
	if (!member) {
		tellSender(sender, `I can't find just one person here called "${parsed.who}".`);
		return true;
	}
	const name = roomName(member);
	if (member === sender) {
		tellSender(sender, `${her} is already yours.`);
		return true;
	}
	if (!admissible(member)) {
		tellSender(sender, `Refused — ${her} cannot be handed to ${name}.`);
		return true;
	}
	setHandOffer({ to: member, at: now });
	const minutes = Math.round(HAND_OFFER_MS / 60_000);
	tellSender(sender, `${name} is offered ${her}. Nothing changes until they take her ("I take ${her}"), within ${minutes} minutes. "${her}, I keep you" takes it back.`);
	tellSender(member, `${roomName(sender)} offers you ${her}. Say "I take ${her}" within ${minutes} minutes and you are her only hypnotist.`);
	tellRoom(`${roomName(sender)} offers ${her} to ${name}. "I take ${her}" accepts.`);
	tellPlayer(`${roomName(sender)} offers you to ${name}.`);
	log(`hand-over offered to ${member}`);
	return true;
}
