// Trigger sets (v1.26.0; DW 2026-11-28, modelled on how LSCG passes spells between players): a
// hypnotist records the triggers they plant into a named set, then plants the whole set in someone
// else in one go. PR 1: recording, planting, the popup section and her setting. PR 2 (v1.28.0):
// teaching and learning sets between players, and the Sets tab in settings.
//
// TEACHING AND LEARNING (DW: "Both ways", and "You do not automaticly learn everything"). Teach: the
// one who knows a set offers it (set-offer); the other gets Learn it / View lines / No thanks. Learn:
// ask someone which sets they know (set-list-ask, answered with names and sizes only), pick one and
// ask for it (set-request); they get Teach / No, and only a set asked for is kept when it comes
// (set-give). Either way both people agree. A set is words only, so learning one plants nothing. The
// types are new, so they go only to someone whose ECHS is new enough (TEACH_VERSION).
//
// A SET IS WORDS. What is kept is the lines the hypnotist said, her name taken out, and planting a
// set says them again, 4 s apart (DW). Her client reads each line exactly as if it were typed, so her
// trust, depth, permissions and refusals all apply unchanged (rule 1), and a set can do nothing the
// hypnotist could not do by typing. The planter's own name in a line ("when DW speaks") is kept as
// "{me}", so a set still means its planter when someone else plants it (PR 2).
//
// RECORDING keeps every line ECHS can read as planting (classifyPlantingLine, trigger-words.ts's own
// parsers, run on the hypnotist's client), whether or not it landed on the person it was said to:
// DW, "Anything that is a valid command, regardless if it landed on that person because it might
// work on someone else". Grouped by trigger, from its start to "remember trigger"; a trigger
// cancelled, or never given anything to do, is left out. Only lines said to the one being recorded
// from count (her name in the line, or a whisper to her).
//
// HER SETTING (DW): "Trigger sets: Ask me each time / Accept them / Refuse them". Before the first
// line, the planter's client asks hers (trigger-set-ask), and hers answers (trigger-set-answer). Both
// are new message types, which an older client would print as raw text (messaging.ts), so the ask
// goes only to someone whose ECHS says it is new enough (badge.ts peerFor). Ask uses the ask.ts box.
// Her setting covers sets only: the same lines typed by hand are planting as it always was.
//
// The end summary asks her client what is planted (planted.ts) before and after, so it reports what
// is really in her, not what was said (rule 5).
//
// ROUTINES (v1.78.0, routine.ts; DW 2026-12-18): a set of the other kind, picked when recording or writing.
// It keeps every line said to her, talk included, in order, with "wait 30 seconds" lines between, and is
// said 10 s apart (or as its waits say) only while she is under. Played the same way as a set of
// triggers, so her client still reads each line as if typed. Her own "Routines" setting asks first.

import { log } from "./log";
import { registerHiddenHandler, sendHiddenMessage, HypnoMessage } from "./messaging";
import { tellPlayer } from "./notify";
import { classifyPlantingLine, isDeepeningLine, type PlantingLine } from "./trigger-words";
import { MAX_ROUTINE_LINES, readWait, routineGaps, spokenCount, trimRoutine, waitLine } from "./routine";
import { isSessionActiveWith } from "./session";
import { getSessionView } from "./session-view";
import { peerFor } from "./badge";
import { askPlanted, plantedEntriesFor, plantedNote, receivePlanted, PLANTED_ASK_MS } from "./planted";
import { askPlayer } from "./ask";
import { depthRefusal } from "./depth";
import { lastingRefusal } from "./lasting";
import { nameOrNumber, displayNameOf, escapeRegExp, roomCharacter, roomName } from "./names";
import { versionAtLeast } from "./update";
import { plural } from "./words";
import {
	getFeatures,
	getTriggerSetMode,
	getRoutineMode,
	findTriggerSet,
	forgetTriggerSet,
	saveTriggerSet,
	MAX_SET_TRIGGERS,
	MAX_SET_TRIGGER_LINES,
	MAX_SET_NAME_LENGTH,
	MAX_TRIGGER_SETS,
	listTriggerSets,
	cleanTriggerSet,
	freeSetName,
	rememberTrigger,
	type SetTrigger,
	type TriggerSet,
	type PlantedEntry,
} from "./storage";

/** The first version that knows the two messages below. */
export const SETS_VERSION = "1.26.0";
/** DW 2026-11-28: 4 s between lines. */
export const SET_LINE_GAP_MS = 4000;
/** The first version that knows routines (routine.ts): playing, teaching and learning one. */
export const ROUTINE_VERSION = "1.78.0";
/** Her ask box gives her 30 s; a little more for the answer to travel. */
export const SET_ANSWER_WAIT_MS = 40_000;
export const ME_TOKEN = "{me}";

const me = (): number | undefined => (typeof Player === "object" ? Player?.MemberNumber : undefined);

/** The ROOM's name, so a set being planted notices a change of room. */
function chatRoomTitle(): string {
	return typeof ChatRoomData === "object" && ChatRoomData ? String(ChatRoomData.Name ?? "") : "";
}

function wordRe(names: string[]): RegExp | null {
	const list = names.map((n) => String(n ?? "").trim()).filter((n) => n.length > 0).map(escapeRegExp);
	return list.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.join("|")})(?![\\p{L}\\p{N}])`, "giu") : null;
}

/** Does the line name any of these? */
export function namesIn(line: string, names: string[]): boolean {
	const re = wordRe(names);
	return !!re && re.test(line);
}

/** Her name out, the planter's own as {me}, and the commas a name leaves behind tidied. Pure. */
export function storedLine(line: string, herNames: string[], myNames: string[]): string {
	let out = line;
	const hers = wordRe(herNames);
	if (hers) out = out.replace(hers, " ");
	const mine = wordRe(myNames);
	if (mine) out = out.replace(mine, ME_TOKEN);
	return out
		.replace(/\s+([,;:.!?])/g, "$1")
		.replace(/([,;:])(?:\s*[,;:])+/g, "$1")
		.replace(/^[\s,;:.!?-]+/, "")
		.replace(/[\s,;:-]+$/, "")
		.replace(/\s+/g, " ")
		.trim();
}

/** A stored line said to someone: their name in front, {me} back to the planter's name. Pure. */
export function spokenLine(stored: string, herName: string, myName: string): string {
	return `${herName}, ${stored.split(ME_TOKEN).join(myName)}`;
}

// --- recording -------------------------------------------------------------------------------------

export type RecordNote = { ok: boolean; text: string };
type OpenTrigger = { label: string; lines: string[]; acts: boolean; word: boolean };
/** Lines grouped into triggers, from the word to "remember trigger": recording and a set written by hand. */
type Builder = { kept: SetTrigger[]; open: OpenTrigger | null };
type Recording = Builder & {
	name: string;
	/** A routine (v1.78.0): every line said to her, in `lines`. */
	routine: boolean;
	lines: string[];
	subject: number;
	subjectName: string;
	herNames: string[];
	notes: RecordNote[];
};
let recording: Recording | null = null;
const MAX_NOTES = 12;

export function setRecording(): Readonly<Recording> | null {
	return recording;
}

function note(ok: boolean, text: string): void {
	if (!recording) return;
	recording.notes.push({ ok, text });
	if (recording.notes.length > MAX_NOTES) recording.notes.splice(0, recording.notes.length - MAX_NOTES);
	bump();
}

/** Start recording a set from what is planted in `subject`. Null on success, else why not. */
export function startSetRecording(name: string, subject: number, routine = false): string | null {
	const clean = name.replace(/\s+/g, " ").trim().slice(0, MAX_SET_NAME_LENGTH);
	if (!clean) return "Give the set a name first.";
	if (recording) return `You are already recording "${recording.name}".`;
	if (playing) return "Wait for the set being planted to finish.";
	if (findTriggerSet(clean)) return `You already have a set called "${findTriggerSet(clean)!.name}". Pick another name.`;
	const c = roomCharacter(subject);
	if (!c) return "They are not in the room.";
	recording = {
		name: clean,
		subject,
		subjectName: nameOrNumber(c, subject),
		herNames: [c.Name, c.Nickname].filter(Boolean),
		kept: [],
		open: null,
		notes: [],
		routine,
		lines: [],
	};
	log(`trigger set: recording ${routine ? "the routine " : ""}"${clean}" from ${subject}`);
	bump();
	return null;
}

/** Stop and keep what was recorded. Returns what to tell the hypnotist. */
export function stopSetRecording(): string {
	const r = recording;
	if (!r) return "Nothing is being recorded.";
	recording = null;
	bump();
	if (r.routine) {
		const lines = trimRoutine(r.lines);
		if (!spokenCount(lines)) return `Nothing was kept for "${r.name}": nothing was said to ${r.subjectName}.`;
		const why = saveTriggerSet({ name: r.name, triggers: [], madeAt: Date.now(), routine: true, lines });
		if (why) return `"${r.name}" was not saved: ${why}`;
		log(`trigger set: saved the routine "${r.name}", ${lines.length} line(s)`);
		return `Saved the routine "${r.name}": ${plural(spokenCount(lines), "line")}.`;
	}
	const dropped = r.open ? ` The trigger still open (${r.open.label}) was not finished, so it was left out.` : "";
	if (!r.kept.length) return `Nothing was kept for "${r.name}": no trigger was finished with "remember trigger".${dropped}`;
	const why = saveTriggerSet({ name: r.name, triggers: r.kept, madeAt: Date.now() });
	if (why) return `"${r.name}" was not saved: ${why}`;
	log(`trigger set: saved "${r.name}", ${r.kept.length} trigger(s)`);
	return `Saved the set "${r.name}": ${plural(r.kept.length, "trigger")}.${dropped}`;
}

export function cancelSetRecording(): void {
	if (!recording) return;
	log(`trigger set: recording "${recording.name}" cancelled`);
	recording = null;
	bump();
}

/** A chat line this client is sending. Recorded if it is part of planting in the one being recorded
 * from. `whisperTo`: the whisper's target, when it is one. */
export function recordOutgoing(content: string, whisperTo?: number | null): void {
	const r = recording;
	if (!r || typeof content !== "string") return;
	const raw = content.trim();
	if (!raw || raw.startsWith("(") || raw.startsWith("/") || raw.startsWith("*")) return;
	if (!(whisperTo === r.subject || namesIn(raw, r.herNames))) return;
	const myNames = [Player?.Name, Player?.Nickname].filter(Boolean) as string[];
	const text = storedLine(raw, r.herNames, myNames);
	if (r.routine) {
		if (!text) return;
		if (r.lines.length >= MAX_ROUTINE_LINES) return note(false, `the routine is full (${MAX_ROUTINE_LINES} lines), left out: "${clip(text)}"`);
		r.lines.push(text);
		note(true, `${isOrder(text, myNames[0] ?? "") ? "order" : "said"}: "${clip(text)}"`);
		return;
	}
	const kind = text ? classifyPlantingLine(text.split(ME_TOKEN).join(myNames[0] ?? "")) : null;
	if (!kind) {
		// Ordinary talk between triggers is not worth a mark; inside one it is, since it was not kept.
		if (r.open) note(false, `not something a trigger holds, left out: "${clip(text || raw)}"`);
		return;
	}
	takeLine(r, text, kind, note);
}

/** A line ECHS reads as an order, a deepener or part of planting (for the notes only: her client decides). */
function isOrder(stored: string, mine: string): boolean {
	const line = stored.split(ME_TOKEN).join(mine);
	return !!classifyPlantingLine(line) || isDeepeningLine(line);
}

/** A wait, put into the routine being recorded (the popup's wait buttons). */
export function addRoutineWait(ms: number): string {
	const r = recording;
	if (!r?.routine) return "No routine is being recorded.";
	if (!r.lines.length) return "Say something first: a routine does not start with a wait.";
	if (r.lines.length >= MAX_ROUTINE_LINES) return `The routine is full (${MAX_ROUTINE_LINES} lines).`;
	const line = waitLine(ms);
	r.lines.push(line);
	note(true, line);
	return `Added "${line}".`;
}

/** One stored line into the trigger being built, or a new one. `note` says what came of it. */
function takeLine(r: Builder, text: string, kind: PlantingLine, note: (ok: boolean, text: string) => void): void {
	const open = r.open;
	switch (kind.kind) {
		case "start":
			if (open?.word) {
				// Her client renames the word being recorded; so does the set.
				open.lines.push(text);
				open.label = `"${kind.phrase}"`;
				open.acts ||= kind.acts;
				note(true, `renamed to "${kind.phrase}"`);
				return;
			}
			if (open) {
				note(false, `finish ${open.word ? open.label : `"${open.label}"`} first, left out: "${clip(text)}"`);
				return;
			}
			if (r.kept.length >= MAX_SET_TRIGGERS) {
				note(false, `the set is full (${MAX_SET_TRIGGERS} triggers), left out`);
				return;
			}
			r.open = { label: `"${kind.phrase}"`, lines: [text], acts: kind.acts, word: true };
			note(true, `started "${kind.phrase}"`);
			return;
		case "condition":
			if (open?.word && kind.person) {
				// A reaction of the word being recorded (v1.16.13).
				addLine(open, text, true, note);
				return;
			}
			if (open) {
				note(false, `finish ${open.word ? open.label : `"${open.label}"`} first, left out: "${clip(text)}"`);
				return;
			}
			if (r.kept.length >= MAX_SET_TRIGGERS) {
				note(false, `the set is full (${MAX_SET_TRIGGERS} triggers), left out`);
				return;
			}
			r.open = { label: clip(text, 60), lines: [text], acts: kind.acts, word: false };
			note(true, `started a compulsion: "${clip(text, 60)}"`);
			return;
		case "option":
		case "action":
			if (!open) {
				note(false, `no trigger started, left out: "${clip(text)}"`);
				return;
			}
			addLine(open, text, kind.kind === "action", note);
			return;
		case "cancel":
			if (open) {
				r.open = null;
				note(false, `${open.label} cancelled, not kept`);
			}
			return;
		case "commit":
			if (!open) return;
			r.open = null;
			if (!open.acts) {
				note(false, `${open.label} had nothing to do, not kept`);
				return;
			}
			r.kept.push({ label: open.label, lines: [...open.lines, text] });
			note(true, `kept ${open.label} (${r.kept.length} of ${MAX_SET_TRIGGERS})`);
			return;
	}
}

function addLine(open: OpenTrigger, text: string, acts: boolean, note: (ok: boolean, text: string) => void): void {
	if (open.lines.length >= MAX_SET_TRIGGER_LINES - 1) {
		note(false, `${open.label} is as long as a trigger in a set can be, left out`);
		return;
	}
	open.lines.push(text);
	open.acts ||= acts;
	note(true, clip(text));
}

function clip(s: string, max = 50): string {
	return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

// --- writing a set by hand (v1.70.0; DW 2026-12-18, job17 8b part 1) -----------------------------------
// The same lines recording keeps, typed or pasted on the popup's Sets tab with no one under you, one a
// line, no name needed. Grouped exactly as recording groups them (takeLine), so a written set is no
// different from a recorded one: planting it still says each line to her, and her client decides.

/** A set's lines to edit: one a line, a blank line between triggers, {me} as your own name. */
export function setAsText(set: TriggerSet): string {
	const mine = myName();
	if (set.routine) return (set.lines ?? []).map((l) => l.split(ME_TOKEN).join(mine)).join("\n");
	return set.triggers.map((t) => t.lines.map((l) => l.split(ME_TOKEN).join(mine)).join("\n")).join("\n\n");
}

/** A clicked line, into the set being built: a new line, or onto the end of one left open with a comma ("when
 * anyone kisses you, "). A blank line before a new trigger. */
export function addToSetText(text: string, line: string): string {
	const lines = text.split(/\r?\n/);
	while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
	const last = lines[lines.length - 1] ?? "";
	if (/,\s*$/.test(last)) lines[lines.length - 1] = `${last.trimEnd()} ${line}`;
	else {
		if (/^\s*remember trigger\b/i.test(last)) lines.push("");
		lines.push(line);
	}
	return lines.join("\n");
}

/** The first line of a set copied out of ECHS (v1.70.0): "ECHS set: Doll". */
const EXPORT_HEAD = /^\s*ECHS (set|routine):\s*(.*)$/i;

/** A set as text to share: its name on the first line, then its lines. Pasted back, it reads as the same set. */
export function exportSetText(set: TriggerSet): string {
	return `ECHS ${set.routine ? "routine" : "set"}: ${set.name}\n${setAsText(set)}`;
}

/** Pasted text: the name from an "ECHS set:" first line, if there is one, and the lines after it. */
export function splitImported(text: string): { name: string; text: string; routine?: boolean } {
	const lines = String(text ?? "").split(/\r?\n/);
	const first = lines.findIndex((l) => l.trim());
	const m = first >= 0 ? EXPORT_HEAD.exec(lines[first]) : null;
	if (!m) return { name: "", text };
	return {
		name: m[2].trim().slice(0, MAX_SET_NAME_LENGTH),
		text: lines.slice(first + 1).join("\n").replace(/^\s*\n/, ""),
		routine: m[1].toLowerCase() === "routine",
	};
}

/** Written lines read as a routine (v1.78.0): every line kept, in order, a note on each. Pure but for the names. */
export function readRoutineText(text: string): { lines: string[]; notes: RecordNote[] } {
	const lines: string[] = [];
	const notes: RecordNote[] = [];
	const myNames = [Player?.Name, Player?.Nickname].filter(Boolean) as string[];
	for (const raw of String(text ?? "").split(/\r?\n/)) {
		const line = raw.trim();
		if (!line) continue;
		if (lines.length >= MAX_ROUTINE_LINES) {
			notes.push({ ok: false, text: `past ${MAX_ROUTINE_LINES} lines, left out: "${clip(line)}"` });
			continue;
		}
		const wait = readWait(line);
		if (wait !== null) {
			lines.push(waitLine(wait));
			notes.push({ ok: true, text: `${waitLine(wait)} before the next line` });
			continue;
		}
		if (/^[(/*]/.test(line)) {
			notes.push({ ok: false, text: `OOC, emotes and commands can't go in a routine: "${clip(line)}"` });
			continue;
		}
		const stored = storedLine(line, [], myNames);
		if (!stored) continue;
		lines.push(stored);
		notes.push({ ok: true, text: `${isOrder(stored, myNames[0] ?? "") ? "order" : "said"}: "${clip(line)}"` });
	}
	const kept = trimRoutine(lines);
	if (kept.length < lines.length) notes.push({ ok: false, text: "a wait at the start or the end holds nothing, so it is left out" });
	return { lines: kept, notes };
}

/** Written lines read as a set: the triggers they make, and a note on each line. Pure but for the names. */
export function readSetText(text: string): { triggers: SetTrigger[]; notes: RecordNote[] } {
	const b: Builder = { kept: [], open: null };
	const notes: RecordNote[] = [];
	const note = (ok: boolean, t: string) => notes.push({ ok, text: t });
	const myNames = [Player?.Name, Player?.Nickname].filter(Boolean) as string[];
	for (const raw of String(text ?? "").split(/\r?\n/)) {
		const line = raw.trim();
		if (!line) continue;
		const stored = storedLine(line, [], myNames);
		const kind = stored ? classifyPlantingLine(stored.split(ME_TOKEN).join(myNames[0] ?? "")) : null;
		if (!kind) {
			note(false, `not something a trigger holds: "${clip(line)}"`);
			continue;
		}
		takeLine(b, stored, kind, note);
	}
	if (b.open) note(false, `${b.open.label} has no "remember trigger" at the end, so it is left out`);
	return { triggers: b.kept, notes };
}

/** Save a written set. `was`: the name of the set being edited, if any. Returns what to tell you, and
 * whether it was saved. */
export function saveWrittenSet(name: string, text: string, was = "", routine = false): { saved: boolean; text: string } {
	const clean = name.replace(/\s+/g, " ").trim().slice(0, MAX_SET_NAME_LENGTH);
	if (!clean) return { saved: false, text: "Give the set a name first." };
	const old = was ? findTriggerSet(was) : undefined;
	const clash = findTriggerSet(clean);
	if (clash && clash !== old) return { saved: false, text: `You already have a set called "${clash.name}". Pick another name.` };
	if (routine) {
		const { lines } = readRoutineText(text);
		if (!spokenCount(lines)) return { saved: false, text: "Nothing to keep: the routine has no lines to say." };
		if (old && old.name.toLowerCase() !== clean.toLowerCase()) forgetTriggerSet(old.name);
		const why = saveTriggerSet({ name: clean, triggers: [], madeAt: Date.now(), routine: true, lines, ...(old?.from ? { from: old.from } : {}) }, true);
		if (why) return { saved: false, text: `"${clean}" was not saved: ${why}` };
		log(`trigger set: ${old ? "edited" : "wrote"} the routine "${clean}", ${lines.length} line(s)`);
		bump();
		return { saved: true, text: `Saved the routine "${clean}": ${plural(spokenCount(lines), "line")}.` };
	}
	const { triggers } = readSetText(text);
	if (!triggers.length) return { saved: false, text: 'Nothing to keep: no trigger ends with "remember trigger".' };
	if (old && old.name.toLowerCase() !== clean.toLowerCase()) forgetTriggerSet(old.name);
	const why = saveTriggerSet({ name: clean, triggers, madeAt: Date.now(), ...(old?.from ? { from: old.from } : {}) }, true);
	if (why) return { saved: false, text: `"${clean}" was not saved: ${why}` };
	log(`trigger set: ${old ? "edited" : "wrote"} "${clean}", ${triggers.length} trigger(s)`);
	bump();
	return { saved: true, text: `Saved the set "${clean}": ${plural(triggers.length, "trigger")}.` };
}

// --- planting a set ----------------------------------------------------------------------------------

/** `last`: no trigger is left open after it. `after`: ms until the next line. */
type Step = { text: string; trigger: number; last: boolean; after: number };
type Playing = {
	set: TriggerSet;
	subject: number;
	subjectName: string;
	room: string;
	phase: "asking" | "sending" | "checking";
	steps: Step[];
	next: number;
	timer: any;
	before: PlantedEntry[] | null;
};
let playing: Playing | null = null;
/** Lines this client is sending for a set, so the outgoing hook knows them from hand-typed ones. */
const ownLines = new Set<string>();
let lastSummary = "";
let version = 0;

/** Changes whenever anything shown in the popup changes. */
export function setsKey(): string {
	return `${version}`;
}
function bump(): void {
	version++;
}

export function setPlaying(): { name: string; subjectName: string; phase: Playing["phase"]; sent: number; total: number; routine: boolean } | null {
	return playing
		? { name: playing.set.name, subjectName: playing.subjectName, phase: playing.phase, sent: playing.next, total: playing.steps.length, routine: !!playing.set.routine }
		: null;
}
export function lastSetSummary(): string {
	return lastSummary;
}

function underMe(subject: number): boolean {
	return getSessionView(subject)?.phase === "Hypnotized";
}

/** The lines a set says to someone, in order. Pure. */
export function setSteps(set: TriggerSet, herName: string, myName: string): Step[] {
	const steps: Step[] = [];
	if (set.routine) {
		// A trigger planted inside a routine is followed as recording follows one, so stopping in the middle
		// of it lets it go.
		const b: Builder = { kept: [], open: null };
		for (const { line, after } of routineGaps(set.lines ?? [])) {
			const kind = classifyPlantingLine(line.split(ME_TOKEN).join(myName));
			if (kind) takeLine(b, line, kind, () => {});
			steps.push({ text: spokenLine(line, herName, myName), trigger: -1, last: !b.open, after });
		}
		return steps;
	}
	set.triggers.forEach((t, i) =>
		t.lines.forEach((l, j) => steps.push({ text: spokenLine(l, herName, myName), trigger: i, last: j === t.lines.length - 1, after: SET_LINE_GAP_MS })),
	);
	return steps;
}

/** A set's size, for lists: "3 triggers" or "routine, 6 lines". */
export function setSize(set: TriggerSet): string {
	return set.routine ? `routine, ${plural(spokenCount(set.lines ?? []), "line")}` : plural(set.triggers.length, "trigger");
}

/** Begin planting a set. Null when it began (her client is being asked), else why not. */
export function plantSet(name: string, subject: number): string | null {
	const set = findTriggerSet(name);
	if (!set) return `You have no set called "${name}".`;
	if (playing) return `"${playing.set.name}" is still being planted.`;
	if (recording) return "Stop recording first.";
	const c = roomCharacter(subject);
	if (!c) return "They are not in the room.";
	const herName = nameOrNumber(c, subject);
	if (!underMe(subject)) return `${herName} is not under with you.`;
	const peer = peerFor(subject);
	const needs = set.routine ? ROUTINE_VERSION : SETS_VERSION;
	if (!versionAtLeast(peer?.version, needs))
		return `${herName}'s ECHS is ${peer?.version ? `v${peer.version}` : "an older version"}; ${set.routine ? "routines" : "trigger sets"} need v${needs} or newer on both sides.`;
	const myName = displayNameOf(Player);
	playing = { set, subject, subjectName: herName, room: chatRoomTitle(), phase: "asking", steps: setSteps(set, herName, myName), next: 0, timer: null, before: null };
	lastSummary = "";
	sendHiddenMessage(
		set.routine
			? { type: "trigger-set-ask", name: set.name, count: spokenCount(set.lines ?? []), routine: true }
			: { type: "trigger-set-ask", name: set.name, count: set.triggers.length },
		subject,
	);
	playing.timer = setTimeout(() => finishPlaying(`No answer from ${herName}'s ECHS, so nothing was planted.`), SET_ANSWER_WAIT_MS);
	log(`trigger set: asking ${subject} to accept "${set.name}"`);
	bump();
	return null;
}

/** Stop a set being planted. `reason` is told to the hypnotist. */
export function stopSet(reason = "You stopped the set."): void {
	if (!playing) return;
	const p = playing;
	// Stopped in the middle of a trigger while she is still under: let that one go, so she is not left
	// recording half of it.
	if (p.phase === "sending" && p.next > 0 && !p.steps[p.next - 1].last && underMe(p.subject) && roomCharacter(p.subject) && chatRoomTitle() === p.room) {
		sendOwn(`${p.subjectName}, cancel the trigger`);
	}
	finishPlaying(`${reason} ${p.next} of ${p.steps.length} lines of "${p.set.name}" were said.`);
}

function finishPlaying(summary: string): void {
	if (playing?.timer) clearTimeout(playing.timer);
	playing = null;
	lastSummary = summary;
	tellPlayer(summary);
	bump();
}

function sendOwn(text: string): void {
	ownLines.add(text);
	try {
		ServerSend("ChatRoomChat", { Content: text, Type: "Chat" });
	} finally {
		setTimeout(() => ownLines.delete(text), 10_000);
	}
}

function sendNext(): void {
	const p = playing;
	if (!p || p.phase !== "sending") return;
	if (chatRoomTitle() !== p.room || !roomCharacter(p.subject)) return stopSet(`${p.subjectName} is not in the room any more.`);
	if (!underMe(p.subject)) return stopSet(`${p.subjectName} is not under with you any more.`);
	const step = p.steps[p.next];
	sendOwn(step.text);
	p.next++;
	bump();
	if (p.next < p.steps.length) {
		p.timer = setTimeout(sendNext, step.after);
		return;
	}
	if (p.set.routine) {
		// What each line did is hers to say, and her client said it as each one came.
		p.phase = "checking";
		p.timer = setTimeout(() => finishPlaying(`"${p.set.name}" said to ${p.subjectName}: all ${plural(p.steps.length, "line")}. Their ECHS decided each one.`), 1500);
		return;
	}
	// All said. Give her client a moment to finish the last one, then ask what is in her.
	p.phase = "checking";
	p.timer = setTimeout(() => {
		askPlanted(p.subject);
		p.timer = setTimeout(() => finishPlaying(summarise(p)), PLANTED_ASK_MS + 500);
	}, 1500);
}

const entryKey = (e: PlantedEntry) => (e.word ? `w:${e.word.toLowerCase()}` : `c:${e.when.toLowerCase()}`);

/** What landed, from her lists before and after. */
function summarise(p: Playing): string {
	const head = `"${p.set.name}" planted in ${p.subjectName}`;
	const after = plantedNote(p.subject)?.triggers ?? [];
	const before = new Set((p.before ?? []).map(entryKey));
	const fresh = after.filter((e) => !before.has(entryKey(e)));
	const words = new Set(after.filter((e) => e.word).map((e) => e.word.toLowerCase()));
	let landed = 0;
	const missing: string[] = [];
	let compulsions = 0;
	for (const t of p.set.triggers) {
		const word = /^"(.*)"$/.exec(t.label)?.[1];
		if (word) {
			if (words.has(word.toLowerCase())) landed++;
			else missing.push(t.label);
		} else compulsions++;
	}
	const newCompulsions = Math.min(compulsions, fresh.filter((e) => !e.word).length);
	landed += newCompulsions;
	const total = p.set.triggers.length;
	const parts = [`${head}: ${landed} of ${plural(total, "trigger")} took.`];
	if (missing.length) parts.push(`Not in them: ${missing.join(", ")}.`);
	if (compulsions > newCompulsions) parts.push(`${plural(compulsions - newCompulsions, "compulsion")} did not take.`);
	if (landed < total) parts.push("Their ECHS said why for each one above.");
	return parts.join(" ");
}

/** Her answer arrived. */
function onAnswer(sender: number, message: HypnoMessage): void {
	const p = playing;
	if (!p || p.subject !== sender || p.phase !== "asking" || message.name !== p.set.name) return;
	clearTimeout(p.timer);
	if (message.planted !== undefined) {
		receivePlanted(sender, p.subjectName, message.planted);
		p.before = plantedNote(sender)?.triggers ?? [];
	}
	if (message.answer !== "accept") {
		const why = typeof message.why === "string" && message.why ? message.why.slice(0, 160) : "they said no";
		finishPlaying(`"${p.set.name}" was not ${p.set.routine ? "run on" : "planted in"} ${p.subjectName}: ${why}.`);
		return;
	}
	p.phase = "sending";
	log(`trigger set: ${sender} accepted "${p.set.name}", ${p.steps.length} lines`);
	bump();
	sendNext();
}

/** A chat line this client is sending: recorded, or, if a set is being planted and the hypnotist
 * typed it themselves, the set stops (they took over). */
export function onOutgoingChat(type: string, data: any): void {
	if (type !== "ChatRoomChat" || (data?.Type !== "Chat" && data?.Type !== "Whisper")) return;
	const content = data?.Content;
	if (typeof content !== "string" || ownLines.has(content)) return;
	// While her answer is awaited, talking is fine; once lines are going out, typing takes over.
	if (playing?.phase === "sending") {
		stopSet("You spoke, so the set stopped.");
		return;
	}
	const whisperTo = data?.Type === "Whisper" ? data?.Target : null;
	recordOutgoing(content, whisperTo);
	rememberOutgoing(content, whisperTo);
}

// --- remembering what you plant (v1.72.0; DW 2026-12-18, job17 8b part 3) ---------------------------------
// Always on, quietly: the lines of every trigger you finish planting in someone under you, grouped as
// recording groups them, kept in your settings (the last 30) for the Sets tab, where one can go into a set.
// Words only, from your own side; what is really planted in her is still only her client's to say.

/** One trigger being planted in each person under you, by member number. */
const watching = new Map<number, Builder>();

/** A line you sent: part of planting in someone under you? */
export function rememberOutgoing(content: string, whisperTo?: number | null): void {
	const raw = typeof content === "string" ? content.trim() : "";
	if (!raw || raw.startsWith("(") || raw.startsWith("/") || raw.startsWith("*")) return;
	const room: any[] = typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
	const myNames = [Player?.Name, Player?.Nickname].filter(Boolean) as string[];
	for (const [id] of watching) if (!underMe(id)) watching.delete(id);
	for (const c of room) {
		const id = c?.MemberNumber;
		if (typeof id !== "number" || id === me() || !underMe(id)) continue;
		const herNames = [c.Name, c.Nickname].filter(Boolean);
		if (!(whisperTo === id || namesIn(raw, herNames))) continue;
		const text = storedLine(raw, herNames, myNames);
		const kind = text ? classifyPlantingLine(text.split(ME_TOKEN).join(myNames[0] ?? "")) : null;
		if (!kind) continue;
		const b = watching.get(id) ?? { kept: [], open: null };
		watching.set(id, b);
		takeLine(b, text, kind, () => {});
		const done = b.kept.pop();
		if (!done) continue;
		rememberTrigger({ subject: id, subjectName: nameOrNumber(c, id), label: done.label, lines: done.lines, at: Date.now() });
		log(`trigger set: remembered ${done.label} planted in ${id}`);
		bump();
	}
}

/** For the suites. */
export function resetRememberingForTest(): void {
	watching.clear();
}

// --- her side --------------------------------------------------------------------------------------

/** Her answer, and why it is not yes, in the planter's words. */
async function decide(sender: number, name: string, count: number, routine = false): Promise<{ answer: "accept" | "refuse"; why?: string }> {
	const f = getFeatures();
	if (!f.hypnoEnabled) return { answer: "refuse", why: "their hypnosis is off" };
	if (!isSessionActiveWith(sender)) return { answer: "refuse", why: "they are not under with you" };
	if (routine) return decideRoutine(sender, name, count);
	if (!f.triggerControl) return { answer: "refuse", why: "they have not allowed triggers" };
	const notTheirs = lastingRefusal("triggerControl", sender);
	if (notTheirs) return { answer: "refuse", why: notTheirs };
	const depth = depthRefusal("triggerControl");
	if (depth) return { answer: "refuse", why: `planting a trigger ${depth}` };
	const who = roomName(sender);
	const mode = getTriggerSetMode();
	if (mode === "refuse") {
		tellPlayer(`${who} tried to plant a set of triggers in you. Your settings refuse trigger sets.`);
		return { answer: "refuse", why: "their settings refuse trigger sets" };
	}
	if (mode === "accept") return { answer: "accept" };
	// "Hide what is planted" hides the set's name too: it may say what the triggers do.
	const what = f.suppressTriggerSetup ? `a set of ${plural(count, "trigger")}` : `"${name}", a set of ${plural(count, "trigger")}`;
	const asked = askPlayer({
		title: "A set of triggers",
		lines: [`${who} wants to plant ${what} in you, one line every few seconds.`, "Each one is planted the usual way: your own settings still decide each trigger."],
		accept: "Let them",
		decline: "Not now",
	});
	if (!asked) return { answer: "refuse", why: "they are answering something else; try again shortly" };
	const answer = await asked;
	if (answer === "accept") {
		if (!isSessionActiveWith(sender)) return { answer: "refuse", why: "they are not under with you any more" };
		return { answer: "accept" };
	}
	return { answer: "refuse", why: answer === "timeout" ? "they did not answer" : "they said not now" };
}

/** A routine (v1.78.0): her "Routines" setting. Each line is then read as if typed, so the rest is per line. */
async function decideRoutine(sender: number, name: string, count: number): Promise<{ answer: "accept" | "refuse"; why?: string }> {
	const who = roomName(sender);
	const mode = getRoutineMode();
	if (mode === "refuse") {
		tellPlayer(`${who} tried to run a routine on you. Your settings refuse routines.`);
		return { answer: "refuse", why: "their settings refuse routines" };
	}
	if (mode === "accept") return { answer: "accept" };
	const asked = askPlayer({
		title: "A routine",
		lines: [`${who} wants to run "${name}" on you: ${plural(count, "line")}, one every 10 seconds or more.`, "Each line is read as if they typed it: your own settings still decide each one."],
		accept: "Let them",
		decline: "Not now",
	});
	if (!asked) return { answer: "refuse", why: "they are answering something else; try again shortly" };
	const answer = await asked;
	if (answer === "accept") {
		if (!isSessionActiveWith(sender)) return { answer: "refuse", why: "they are not under with you any more" };
		return { answer: "accept" };
	}
	return { answer: "refuse", why: answer === "timeout" ? "they did not answer" : "they said not now" };
}

async function onAsk(sender: number, message: HypnoMessage): Promise<void> {
	if (sender === me()) return;
	const name = typeof message.name === "string" ? message.name.slice(0, MAX_SET_NAME_LENGTH) : "";
	const routine = message.routine === true;
	const count = Math.max(0, Math.min(routine ? MAX_ROUTINE_LINES : MAX_SET_TRIGGERS, Number(message.count) || 0));
	if (!name) return;
	const { answer, why } = await decide(sender, name, count, routine);
	log(`trigger set "${name}" from ${sender}: ${answer}${why ? ` (${why})` : ""}`);
	sendHiddenMessage(
		{ type: "trigger-set-answer", name, answer, ...(why ? { why } : {}), ...(answer === "accept" ? { planted: plantedEntriesFor(sender) } : {}) },
		sender,
	);
}

// --- teaching and learning (v1.28.0) -----------------------------------------------------------------

export const TEACH_VERSION = "1.28.0";
/** How long an ask to learn waits for the set to come. Their box gives them 60 s. */
export const REQUEST_WAIT_MS = 5 * 60_000;
const BOX_MS = 60_000;

/** Can this person be taught, or asked for, a set? */
export function canTrade(member: number): boolean {
	return member !== me() && !!roomCharacter(member) && versionAtLeast(peerFor(member)?.version, TEACH_VERSION);
}

/** A set's lines to read, {me} shown as whoever plants it. */
export function readableLines(set: TriggerSet): string[] {
	if (set.routine) return (set.lines ?? []).map((l, i) => `${i + 1}. ${l.split(ME_TOKEN).join("[planter]")}`);
	const out: string[] = [];
	set.triggers.forEach((t, i) => {
		out.push(`${i + 1}. ${t.label.split(ME_TOKEN).join("[planter]")}`);
		for (const l of t.lines) out.push(`    ${l.split(ME_TOKEN).join("[planter]")}`);
	});
	return out;
}

/** What goes out with a set: its words, never who taught it to us. */
const wire = (set: TriggerSet) =>
	set.routine ? { name: set.name, triggers: [], madeAt: set.madeAt, routine: true, lines: set.lines } : { name: set.name, triggers: set.triggers, madeAt: set.madeAt };

/** A routine goes only to an ECHS that knows them (an older one could not read it). */
function routineTooOld(set: TriggerSet, member: number): boolean {
	return !!set.routine && !versionAtLeast(peerFor(member)?.version, ROUTINE_VERSION);
}
function myName(): string {
	return displayNameOf(Player);
}

/** Offer one of ours. Null when offered, else why not. */
export function teachSet(name: string, to: number): string | null {
	const set = findTriggerSet(name);
	if (!set) return `You have no set called "${name}".`;
	const c = roomCharacter(to);
	if (!c) return "They are not in the room.";
	if (!canTrade(to)) return `${nameOrNumber(c, to)}'s ECHS is too old to learn sets (needs v${TEACH_VERSION}).`;
	if (routineTooOld(set, to)) return `${nameOrNumber(c, to)}'s ECHS is too old to learn routines (needs v${ROUTINE_VERSION}).`;
	sendHiddenMessage({ type: "set-offer", set: wire(set), from: myName() }, to);
	log(`trigger set: offered "${set.name}" to ${to}`);
	lastSummary = `Offered "${set.name}" to ${nameOrNumber(c, to)}. They choose whether to learn it.`;
	bump();
	return null;
}

/** Who made a set, when a room bot that collects sets passes one on (v1.73.0): credited beside the bot. */
function madeBy(message: HypnoMessage): string {
	return typeof message.madeBy === "string" ? message.madeBy.replace(/\s+/g, " ").trim().slice(0, 30) : "";
}

/** Keep a set someone taught us. Returns the name it is kept under. */
function keep(set: TriggerSet, from: string, maker = ""): string {
	const name = freeSetName(set.name, from);
	saveTriggerSet({ ...set, name, from: maker ? `${from}, made by ${maker}` : from, madeAt: Date.now() });
	return name;
}

/** Learner: a set offered. */
async function onOffer(sender: number, message: HypnoMessage): Promise<void> {
	if (sender === me()) return;
	const set = cleanTriggerSet(message.set);
	const answer = (a: Record<string, unknown>) => sendHiddenMessage({ type: "set-offer-answer", name: set?.name ?? "", ...a }, sender);
	if (!set) return answer({ answer: "invalid" });
	const who = roomName(sender);
	if (listTriggerSets().length >= MAX_TRIGGER_SETS) {
		tellPlayer(`${who} offered to teach you the set "${set.name}", but you know ${MAX_TRIGGER_SETS} sets already. Forget one first.`);
		return answer({ answer: "full" });
	}
	const asked = askPlayer({
		title: `${who} offers to teach you ${set.routine ? "a routine" : "a set of triggers"}`,
		lines: [`"${set.name}": ${setSize(set)}.`, "Learning it only keeps its words, for you to plant in someone later. Nothing is planted in you."],
		accept: "Learn it",
		decline: "No thanks",
		more: { label: "View lines", lines: readableLines(set) },
		timeoutMs: BOX_MS,
	});
	if (!asked) return answer({ answer: "busy" });
	const a = await asked;
	if (a !== "accept") return answer({ answer: a === "timeout" ? "timeout" : "declined" });
	if (listTriggerSets().length >= MAX_TRIGGER_SETS) return answer({ answer: "full" });
	const kept = keep(set, who);
	tellPlayer(`You learned "${kept}" from ${who}.`);
	log(`trigger set: learned "${kept}" from ${sender}`);
	bump();
	answer({ answer: "learned" });
}

const OFFER_WORDS: Record<string, string> = {
	learned: "learned it",
	declined: "said no thanks",
	timeout: "did not answer",
	busy: "were answering something else; try again shortly",
	full: "know as many sets as they can",
	invalid: "could not read it",
};

/** Teacher: their answer. */
function onOfferAnswer(sender: number, message: HypnoMessage): void {
	const who = roomName(sender);
	const name = typeof message.name === "string" ? message.name.slice(0, MAX_SET_NAME_LENGTH) : "";
	// A room bot that collects sets keeps each one until its host has checked it (v1.73.0).
	lastSummary =
		message.answer === "learned" && message.review === true
			? `${who} kept "${name}". Once it has been checked, anyone can learn it from them.`
			: `${who} ${OFFER_WORDS[String(message.answer)] ?? "did not say"}: "${name}".`;
	tellPlayer(lastSummary);
	bump();
}

/** What others know, as they told us. `sets` null while asking. */
const theirSets = new Map<number, { sets: { name: string; count: number; routine?: boolean }[] | null; at: number }>();
/** Sets we asked for: "member:name" to when. Only these are kept when they come. */
const requested = new Map<string, number>();
const reqKey = (member: number, name: string) => `${member}:${name.toLowerCase()}`;

export function theirSetList(member: number): { sets: { name: string; count: number; routine?: boolean }[] | null; at: number } | null {
	return theirSets.get(member) ?? null;
}

/** Ask someone which sets they know. Null when asked, else why not. */
export function askSetList(member: number, now: number = Date.now()): string | null {
	const c = roomCharacter(member);
	if (!c) return "They are not in the room.";
	if (!canTrade(member)) return `${nameOrNumber(c, member)}'s ECHS is too old to teach sets (needs v${TEACH_VERSION}).`;
	theirSets.set(member, { sets: null, at: now });
	sendHiddenMessage({ type: "set-list-ask" }, member);
	bump();
	return null;
}

/** Ask for one of their sets. Null when asked, else why not. */
export function requestSet(member: number, name: string, now: number = Date.now()): string | null {
	const c = roomCharacter(member);
	if (!c) return "They are not in the room.";
	if (!canTrade(member)) return `${nameOrNumber(c, member)}'s ECHS is too old to teach sets (needs v${TEACH_VERSION}).`;
	if (listTriggerSets().length >= MAX_TRIGGER_SETS) return `You know ${MAX_TRIGGER_SETS} sets already. Forget one first.`;
	requested.set(reqKey(member, name), now);
	sendHiddenMessage({ type: "set-request", name }, member);
	lastSummary = `Asked ${nameOrNumber(c, member)} to teach you "${name}". They choose.`;
	bump();
	return null;
}

/** Someone asks to learn one of ours: Teach / No. */
async function onRequest(sender: number, message: HypnoMessage): Promise<void> {
	if (sender === me()) return;
	const name = typeof message.name === "string" ? message.name.slice(0, MAX_SET_NAME_LENGTH) : "";
	const set = findTriggerSet(name);
	const no = (why: string) => sendHiddenMessage({ type: "set-give", name, refused: why }, sender);
	if (!set) return no("they don't know a set by that name any more");
	if (routineTooOld(set, sender)) return no(`it is a routine, and routines need v${ROUTINE_VERSION}`);
	const who = roomName(sender);
	const asked = askPlayer({
		title: `${who} asks to learn your ${set.routine ? "routine" : "set"} "${set.name}"`,
		lines: [`${setSize(set)}. They would keep all its lines, to plant in others.`],
		accept: "Teach",
		decline: "No",
		more: { label: "View lines", lines: readableLines(set) },
		timeoutMs: BOX_MS,
	});
	if (!asked) return no("they were answering something else; try again shortly");
	const a = await asked;
	if (a !== "accept") return no(a === "timeout" ? "they did not answer" : "they said no");
	sendHiddenMessage({ type: "set-give", name, set: wire(set), from: myName() }, sender);
	tellPlayer(`You taught "${set.name}" to ${who}.`);
	log(`trigger set: taught "${set.name}" to ${sender} on request`);
}

/** The set we asked for, or why not. Only one we asked for, lately, is kept. */
function onGive(sender: number, message: HypnoMessage, now: number = Date.now()): void {
	const name = typeof message.name === "string" ? message.name.slice(0, MAX_SET_NAME_LENGTH) : "";
	const key = reqKey(sender, name);
	const at = requested.get(key);
	if (at === undefined || now - at > REQUEST_WAIT_MS) {
		log(`trigger set: ignored a set from ${sender} nobody asked for`);
		return;
	}
	requested.delete(key);
	const who = roomName(sender);
	if (typeof message.refused === "string") {
		lastSummary = `${who} did not teach you "${name}": ${message.refused.slice(0, 120)}.`;
		tellPlayer(lastSummary);
		bump();
		return;
	}
	const set = cleanTriggerSet(message.set);
	if (!set) return;
	if (listTriggerSets().length >= MAX_TRIGGER_SETS) {
		lastSummary = `${who} taught you "${name}", but you know ${MAX_TRIGGER_SETS} sets already, so it was not kept.`;
		tellPlayer(lastSummary);
		bump();
		return;
	}
	const maker = madeBy(message);
	const kept = keep(set, who, maker);
	lastSummary = `You learned "${kept}" from ${who}${maker ? ` (made by ${maker})` : ""}.`;
	tellPlayer(lastSummary);
	bump();
}

export function installTriggerSets(modApi: any): void {
	registerHiddenHandler("trigger-set-ask", (sender, message) => void onAsk(sender, message));
	registerHiddenHandler("trigger-set-answer", onAnswer);
	registerHiddenHandler("set-offer", (sender, message) => void onOffer(sender, message));
	registerHiddenHandler("set-offer-answer", onOfferAnswer);
	registerHiddenHandler("set-list-ask", (sender) => {
		if (sender === me()) return;
		sendHiddenMessage(
			{ type: "set-list", sets: listTriggerSets().map((s) => (s.routine ? { name: s.name, count: spokenCount(s.lines ?? []), routine: true } : { name: s.name, count: s.triggers.length })) },
			sender,
		);
	});
	registerHiddenHandler("set-list", (sender, message) => {
		const sets = (Array.isArray(message.sets) ? message.sets : [])
			.slice(0, MAX_TRIGGER_SETS)
			.filter((s: any) => s && typeof s.name === "string" && s.name.trim())
			.map((s: any) => ({
				name: String(s.name).slice(0, MAX_SET_NAME_LENGTH),
				count: Math.max(0, Math.min(s.routine === true ? MAX_ROUTINE_LINES : MAX_SET_TRIGGERS, Number(s.count) || 0)),
				...(s.routine === true ? { routine: true } : {}),
			}));
		theirSets.set(sender, { sets, at: Date.now() });
		bump();
	});
	registerHiddenHandler("set-request", (sender, message) => void onRequest(sender, message));
	registerHiddenHandler("set-give", (sender, message) => onGive(sender, message));
	modApi.hookFunction("ServerSend", 0, ((args: any[], next: (a: any[]) => any) => {
		try {
			onOutgoingChat(args[0], args[1]);
		} catch (err) {
			log("trigger sets: outgoing line not read:", err);
		}
		return next(args);
	}) as any);
}
