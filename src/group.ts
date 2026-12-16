// Group hypnosis, the hypnotist's half (v1.52.0, job9.md; DW 2026-12-11): someone reaches for
// everyone in the room at once.
//
// Each subject's own client runs its own induction (session.ts takeAttempt, group flag): her box or
// her settings answer, the roll uses the group odds, a miss uses up nothing and has no retry. This
// client only sends the call and collects the answers into ONE private summary (job9 §12): who went
// under, who didn't, who was skipped and why. The room sees each person's usual lines, nothing more.
//
// Who is called (job9 §2): everyone in the room whose ECHS has said it is here, is new enough to know
// a group call, and has hypnosis on. Their own client refuses the rest (blocked, in someone else's
// trance, away, in a cooldown with you), privately, and the summary says why. People without ECHS
// are only counted.
//
// One group per hypnotist (job9 §5): no new call while one is answering or anyone it put under is
// still under you in it.

import { log } from "./log";
import { registerHiddenHandler, sendHiddenMessage } from "./messaging";
import { tellPlayer } from "./notify";
import { peerFor } from "./badge";
import { displayNameOf, nameOrNumber } from "./names";
import { getSessionView } from "./session-view";
import { memberInRoom } from "./names";
import { skillValue } from "./storage";
import { groupAddress, parseGroupNaming, isGroupJoin, isGroupLeave, isGroupDismiss, isGroupInductionLine, isGroupMetaLine } from "./group-words";
import { escapeRegExp } from "./names";
import { registerStatusFilter } from "./triggers";

/** The first build that knows a group call. Older ones would print it as raw text. */
export const GROUP_MIN_VERSION = "1.52.0";
/** The longest a call can take: a minute to answer the box, then her induction time (at most a
 * minute), and some slack. Anyone not heard from by then is "no answer". */
export const GROUP_ANSWER_MS = 150_000;

interface Call {
	pending: Set<number>;
	under: number[];
	notUnder: number[];
	skipped: { id: number; why: string }[];
	noEchs: number;
	timer: ReturnType<typeof setTimeout> | null;
}

let call: Call | null = null;
const members = new Set<number>();
/** What the group answers to (v1.53.0), "" while "everyone" reaches it. */
let groupName = "";
/** When we last spoke to the group, for gathering its replies into one line (job9 §10). */
let lastGroupLineAt = 0;
/** Replies from the group within this long of a line to it are gathered into one line. Commands take
 * 2 to 5 seconds to land, so the replies come in within about that. */
export const GROUP_NOTE_WINDOW_MS = 10_000;
export const GROUP_NOTE_GATHER_MS = 6_000;
let notes: { id: number; text: string }[] = [];
let notesTimer: ReturnType<typeof setTimeout> | null = null;

function me(): number | undefined {
	return typeof Player === "object" ? Player?.MemberNumber : undefined;
}

function roomOthers(): any[] {
	const list = typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
	return list.filter((c: any) => typeof c?.MemberNumber === "number" && c.MemberNumber !== me());
}

function nameOf(member: number): string {
	const c = roomOthers().find((x: any) => x.MemberNumber === member);
	return nameOrNumber(c, member);
}

export function versionAtLeast(version: string | undefined, min: string): boolean {
	const parse = (v: string) => v.split(/[^0-9]+/).filter(Boolean).slice(0, 3).map(Number);
	const a = parse(version ?? "");
	const b = parse(min);
	if (a.length < 3) return false;
	for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
	return true;
}

/** Who is in our group right now: went under in it, still under us, still here. Leaves on its own
 * when a trance ends (a wake, a safeword, a timeout) or someone goes. */
export function groupMembers(): number[] {
	for (const m of [...members]) {
		// Her "under" answer comes just before the update that says so, so only a phase that is plainly
		// over counts as gone.
		const phase = getSessionView(m)?.phase;
		const over = phase === "Idle" || phase === "CooldownRequired" || phase === "AttemptFailed";
		if (over || memberInRoom(m) === false) members.delete(m);
	}
	if (!members.size && !call) groupName = "";
	return [...members];
}

/** Is a group of ours going: a call still being answered, or anyone in it? */
export function groupActive(): boolean {
	return call !== null || groupMembers().length > 0;
}

/** Is a call still being answered? */
export function groupCalling(): boolean {
	return call !== null;
}

/** Reach for everyone in the room. Returns what to tell the hypnotist. */
export function callGroup(): string {
	if (call) return "You are already reaching for everyone. Wait for them to answer.";
	const already = groupMembers();
	if (already.length) return `Your group is still under: ${already.map(nameOf).join(", ")}. Only one group at a time.`;
	const next: Call = { pending: new Set(), under: [], notUnder: [], skipped: [], noEchs: 0, timer: null };
	const message = { type: "group-call", hypnotistName: displayNameOf(Player) || "Someone", skill: skillValue() };
	for (const c of roomOthers()) {
		const id: number = c.MemberNumber;
		const peer = peerFor(id);
		if (!peer) next.noEchs++;
		else if (peer.open === false) next.skipped.push({ id, why: "hypnosis is off" });
		else if (!versionAtLeast(peer.version, GROUP_MIN_VERSION)) next.skipped.push({ id, why: "their ECHS is too old" });
		else next.pending.add(id);
	}
	if (!next.pending.size) {
		const bits = [next.skipped.length ? `skipped: ${describeSkipped(next.skipped)}` : "", next.noEchs ? withoutEchs(next.noEchs) : ""].filter(Boolean);
		return `Nobody here can be reached${bits.length ? ` (${bits.join("; ")})` : ""}.`;
	}
	call = next;
	for (const id of next.pending) sendHiddenMessage(message, id);
	next.timer = setTimeout(finishCall, GROUP_ANSWER_MS);
	log(`group call sent to ${[...next.pending].join(", ")}`);
	const n = next.pending.size;
	return `You reach for everyone in the room: ${n === 1 ? "1 person" : `${n} people`}. You'll get one summary when they have all answered.`;
}

function withoutEchs(n: number): string {
	return `${n === 1 ? "1 person" : `${n} people`} here ${n === 1 ? "doesn't" : "don't"} run ECHS`;
}

function describeSkipped(list: { id: number; why: string }[]): string {
	return list.map((s) => `${nameOf(s.id)} (${s.why})`).join(", ");
}

/** A refusal's words, as the summary says them: lower case, no full stop. */
function why(reason: string): string {
	const r = reason.trim().replace(/[.!]+$/, "");
	return r.charAt(0).toLowerCase() + r.slice(1);
}

function onAnswer(sender: number, message: Record<string, any>): void {
	if (!call || !call.pending.has(sender)) return;
	call.pending.delete(sender);
	const outcome = String(message.outcome ?? "");
	if (outcome === "under") {
		call.under.push(sender);
		members.add(sender);
	} else if (outcome === "resisted") call.notUnder.push(sender);
	else call.skipped.push({ id: sender, why: why(typeof message.reason === "string" ? message.reason.slice(0, 120) : "") || "refused" });
	if (!call.pending.size) finishCall();
}

/** The one summary (job9 §12). Exported for the tests. */
export function finishCall(): void {
	const c = call;
	if (!c) return;
	call = null;
	if (c.timer) clearTimeout(c.timer);
	const names = (ids: number[]) => ids.map(nameOf).join(", ");
	const lines = [
		c.under.length ? `Under: ${names(c.under)}.` : "Nobody went under.",
		c.notUnder.length ? `Didn't go under: ${names(c.notUnder)}.` : "",
		c.skipped.length ? `Skipped: ${describeSkipped(c.skipped)}.` : "",
		c.pending.size ? `No answer: ${names([...c.pending])}.` : "",
		c.noEchs ? `${withoutEchs(c.noEchs).replace(/^./, (x) => x.toUpperCase())}.` : "",
	].filter(Boolean);
	tellPlayer(`Group induction. ${lines.join(" ")}`);
	log(`group call finished: under ${c.under.length}, not ${c.notUnder.length}, skipped ${c.skipped.length}, no answer ${c.pending.size}`);
}

export function installGroup(): void {
	registerHiddenHandler("group-answer", onAnswer);
	registerStatusFilter(gatherNote);
}

/** For the tests: forget everything. */
export function resetGroupForTests(): void {
	if (call?.timer) clearTimeout(call.timer);
	if (notesTimer) clearTimeout(notesTimer);
	call = null;
	members.clear();
	groupName = "";
	lastGroupLineAt = 0;
	notes = [];
	notesTimer = null;
}

// --- Part 2 (v1.53.0): the group itself -----------------------------------------------------

export function currentGroupName(): string {
	groupMembers();
	return groupName;
}

function underUs(member: number): boolean {
	return getSessionView(member)?.phase === "Hypnotized" && memberInRoom(member) !== false;
}

/** Name the group ("" takes the name away). Returns what to tell the hypnotist. */
export function nameGroup(raw: string): string {
	const list = groupMembers();
	if (!list.length) return "You have no group to name. /echs group reaches for everyone first.";
	const name = raw.trim().toLowerCase().replace(/[^a-z\s-]/g, "").replace(/\s+/g, " ").slice(0, 24).trim();
	groupName = name;
	for (const m of list) sendHiddenMessage({ type: "group-name", name }, m);
	log(`group named "${name}"`);
	return name ? `Your group answers to "${name}" now. "Everyone" no longer reaches them; their own names still do.` : `Your group has no name now: "everyone" reaches them again.`;
}

/** Add someone already under you one-on-one (job9 §7). */
export function addToGroup(member: number): string {
	const who = nameOf(member);
	if (members.has(member)) return `${who} is already in your group.`;
	if (!underUs(member)) return `${who} isn't under you. Put them under first, then add them.`;
	members.add(member);
	sendHiddenMessage({ type: "group-join", name: groupName }, member);
	log(`group: added ${member}`);
	return `${who} is one of your group now${groupName ? ` ("${groupName}")` : ""}.`;
}

/** Take someone out of the group: they stay under you, one-on-one. */
export function removeFromGroup(member: number): string {
	const who = nameOf(member);
	if (!members.delete(member)) return `${who} isn't in your group.`;
	sendHiddenMessage({ type: "group-leave" }, member);
	groupMembers();
	log(`group: removed ${member}`);
	return `${who} is no longer in your group. They are still under you, one-on-one.`;
}

/** End the group, not the trances (job9 §11): everyone stays under you, one-on-one. */
export function disbandGroup(): string {
	const list = groupMembers();
	if (!list.length) return "You have no group to dismiss.";
	for (const m of list) sendHiddenMessage({ type: "group-leave", dismissed: true }, m);
	members.clear();
	groupName = "";
	log("group dismissed");
	return `The group is dismissed. ${list.map(nameOf).join(", ")} ${list.length === 1 ? "is" : "are"} still under you, one-on-one.`;
}

/** Which person in the room this line names, if exactly one, with the rest of the line. */
function vocative(text: string): { id: number; rest: string } | null {
	const hits: { id: number; rest: string }[] = [];
	for (const c of roomOthers()) {
		for (const n of [c.Name, c.Nickname].filter((x: unknown) => typeof x === "string" && x)) {
			const e = escapeRegExp(n);
			const m = new RegExp(String.raw`^\s*${e}\b[\s,:;!.-]*(.+)$`, "i").exec(text) ?? new RegExp(String.raw`^(.+?)[\s,]+${e}\s*[.!?]*$`, "i").exec(text);
			if (m) {
				hits.push({ id: c.MemberNumber, rest: m[1].trim() });
				break;
			}
		}
	}
	return hits.length === 1 ? hits[0] : null;
}

/** Our own line, said out loud (main.ts): naming the group, adding or removing someone, dismissing
 * it, or the spoken start. Anything else said to the group marks the moment, for gathering replies. */
export function noteOwnGroupLine(text: string): void {
	const line = String(text ?? "").trim();
	if (!line) return;
	const list = groupMembers();
	// One person named first: "Rei, you are one of my dolls now" ends in the group's name too.
	const v = vocative(line);
	if (v && isGroupJoin(v.rest, groupName)) {
		if (!list.length) tellPlayer("You have no group yet: /echs group reaches for everyone first.");
		else tellPlayer(addToGroup(v.id));
		return;
	}
	if (v && isGroupLeave(v.rest, groupName)) {
		tellPlayer(removeFromGroup(v.id));
		return;
	}
	if (list.length) {
		if (isGroupDismiss(line)) {
			tellPlayer(disbandGroup());
			return;
		}
		const rest = groupAddress(line, groupName);
		if (rest !== null) {
			const name = parseGroupNaming(rest);
			if (name) {
				tellPlayer(nameGroup(name));
				return;
			}
			if (isGroupDismiss(rest)) {
				tellPlayer(disbandGroup());
				return;
			}
			if (!isGroupMetaLine(rest, groupName)) lastGroupLineAt = Date.now();
			return;
		}
	}
	// The spoken start (DW 2026-12-13): opens with everyone / all of you, and is an induction line.
	if (!list.length && !call && isGroupInductionLine(line)) tellPlayer(callGroup());
}

/** A notice from someone in the group, just after a line to the group: gathered into one line
 * (job9 §10). Returns true when it was taken. */
function gatherNote(sender: number, text: string): boolean {
	if (!members.has(sender) || Date.now() - lastGroupLineAt > GROUP_NOTE_WINDOW_MS) return false;
	notes.push({ id: sender, text });
	if (!notesTimer) notesTimer = setTimeout(flushNotes, GROUP_NOTE_GATHER_MS);
	return true;
}

/** Say the gathered notices, one line. Exported for the tests. */
export function flushNotes(): void {
	if (notesTimer) clearTimeout(notesTimer);
	notesTimer = null;
	const list = notes;
	notes = [];
	if (!list.length) return;
	tellPlayer(`Your group: ${list.map((n) => `${nameOf(n.id)}: ${n.text.replace(/^\[\w+\]\s*/, "")}`).join(" · ")}`);
}
