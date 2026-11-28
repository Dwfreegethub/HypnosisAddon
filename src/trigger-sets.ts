// Trigger sets (v1.26.0; DW 2026-11-28, modelled on how LSCG passes spells between players): a
// hypnotist records the triggers they plant into a named set, then plants the whole set in someone
// else in one go. PR 1 of 2: recording, planting, the popup section and her setting. Teaching and
// learning sets between players, and the Known sets settings tab, are PR 2.
//
// A SET IS WORDS. What is kept is the lines the hypnotist said, her name taken out, and planting a
// set says them again, 4 s apart (DW). Her client reads each line exactly as if it were typed, so her
// trust, depth, permissions and refusals all apply unchanged (rule 1), and a set can do nothing the
// hypnotist could not do by typing. The planter's own name in a line ("when DW speaks") is kept as
// "{me}", so a set still means its planter when someone else plants it (PR 2).
//
// RECORDING keeps every line ECHS can read as planting (classifyPlantingLine, voice.ts's own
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

import { log } from "./log";
import { registerHiddenHandler, sendHiddenMessage, HypnoMessage } from "./messaging";
import { tellPlayer } from "./notify";
import { classifyPlantingLine } from "./voice";
import { getSessionView, isSessionActiveWith } from "./session";
import { peerFor } from "./badge";
import { askPlanted, plantedEntriesFor, plantedNote, receivePlanted, PLANTED_ASK_MS } from "./planted";
import { askPlayer } from "./ask";
import { depthRefusal } from "./depth";
import { nameOrNumber } from "./names";
import {
	getFeatures,
	getTriggerSetMode,
	findTriggerSet,
	saveTriggerSet,
	MAX_SET_TRIGGERS,
	MAX_SET_TRIGGER_LINES,
	MAX_SET_NAME_LENGTH,
	type SetTrigger,
	type TriggerSet,
	type PlantedEntry,
} from "./storage";

/** The first version that knows the two messages below. */
export const SETS_VERSION = "1.26.0";
/** DW 2026-11-28: 4 s between lines. */
export const SET_LINE_GAP_MS = 4000;
/** Her ask box gives her 30 s; a little more for the answer to travel. */
export const SET_ANSWER_WAIT_MS = 40_000;
export const ME_TOKEN = "{me}";

const me = (): number | undefined => (typeof Player === "object" ? Player?.MemberNumber : undefined);

function roomChars(): any[] {
	return typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
}
function charFor(member: number): any {
	return roomChars().find((c: any) => c?.MemberNumber === member);
}
function roomName(): string {
	return typeof ChatRoomData === "object" && ChatRoomData ? String(ChatRoomData.Name ?? "") : "";
}
const shown = (c: any, member: number): string => (c ? String(c.Nickname || c.Name) : `#${member}`);

/** "1.26.0" >= "1.25.3"? Anything unreadable is too old. */
export function versionAtLeast(version: string | undefined, min: string): boolean {
	const parse = (v: string) => v.split(/[^0-9]+/).filter(Boolean).slice(0, 3).map(Number);
	const a = parse(version ?? "");
	const b = parse(min);
	if (a.length < 3) return false;
	for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
	return true;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function wordRe(names: string[]): RegExp | null {
	const list = names.map((n) => String(n ?? "").trim()).filter((n) => n.length > 0).map(escapeRe);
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
type Recording = {
	name: string;
	subject: number;
	subjectName: string;
	herNames: string[];
	kept: SetTrigger[];
	open: OpenTrigger | null;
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
export function startSetRecording(name: string, subject: number): string | null {
	const clean = name.replace(/\s+/g, " ").trim().slice(0, MAX_SET_NAME_LENGTH);
	if (!clean) return "Give the set a name first.";
	if (recording) return `You are already recording "${recording.name}".`;
	if (playing) return "Wait for the set being planted to finish.";
	if (findTriggerSet(clean)) return `You already have a set called "${findTriggerSet(clean)!.name}". Pick another name.`;
	const c = charFor(subject);
	if (!c) return "They are not in the room.";
	recording = {
		name: clean,
		subject,
		subjectName: shown(c, subject),
		herNames: [c.Name, c.Nickname].filter(Boolean),
		kept: [],
		open: null,
		notes: [],
	};
	log(`trigger set: recording "${clean}" from what is planted in ${subject}`);
	bump();
	return null;
}

/** Stop and keep what was recorded. Returns what to tell the hypnotist. */
export function stopSetRecording(): string {
	const r = recording;
	if (!r) return "Nothing is being recorded.";
	recording = null;
	bump();
	const dropped = r.open ? ` The trigger still open (${r.open.label}) was not finished, so it was left out.` : "";
	if (!r.kept.length) return `Nothing was kept for "${r.name}": no trigger was finished with "remember trigger".${dropped}`;
	const why = saveTriggerSet({ name: r.name, triggers: r.kept, madeAt: Date.now() });
	if (why) return `"${r.name}" was not saved: ${why}`;
	log(`trigger set: saved "${r.name}", ${r.kept.length} trigger(s)`);
	return `Saved the set "${r.name}": ${r.kept.length} trigger${r.kept.length === 1 ? "" : "s"}.${dropped}`;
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
	const kind = text ? classifyPlantingLine(text.split(ME_TOKEN).join(myNames[0] ?? "")) : null;
	if (!kind) {
		// Ordinary talk between triggers is not worth a mark; inside one it is, since it was not kept.
		if (r.open) note(false, `not something a trigger holds, left out: "${clip(text || raw)}"`);
		return;
	}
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
				note(false, `finish "${open.label}" first, left out: "${clip(text)}"`);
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
				addLine(open, text, true);
				return;
			}
			if (open) {
				note(false, `finish "${open.label}" first, left out: "${clip(text)}"`);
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
			addLine(open, text, kind.kind === "action");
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

function addLine(open: OpenTrigger, text: string, acts: boolean): void {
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

// --- planting a set ----------------------------------------------------------------------------------

type Step = { text: string; trigger: number; last: boolean };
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

export function setPlaying(): { name: string; subjectName: string; phase: Playing["phase"]; sent: number; total: number } | null {
	return playing ? { name: playing.set.name, subjectName: playing.subjectName, phase: playing.phase, sent: playing.next, total: playing.steps.length } : null;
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
	set.triggers.forEach((t, i) => t.lines.forEach((l, j) => steps.push({ text: spokenLine(l, herName, myName), trigger: i, last: j === t.lines.length - 1 })));
	return steps;
}

/** Begin planting a set. Null when it began (her client is being asked), else why not. */
export function plantSet(name: string, subject: number): string | null {
	const set = findTriggerSet(name);
	if (!set) return `You have no set called "${name}".`;
	if (playing) return `"${playing.set.name}" is still being planted.`;
	if (recording) return "Stop recording first.";
	const c = charFor(subject);
	if (!c) return "They are not in the room.";
	const herName = shown(c, subject);
	if (!underMe(subject)) return `${herName} is not under with you.`;
	const peer = peerFor(subject);
	if (!versionAtLeast(peer?.version, SETS_VERSION))
		return `${herName}'s ECHS is ${peer?.version ? `v${peer.version}` : "an older version"}; trigger sets need v${SETS_VERSION} or newer on both sides.`;
	const myName = String(Player?.Nickname || Player?.Name || "");
	playing = { set, subject, subjectName: herName, room: roomName(), phase: "asking", steps: setSteps(set, herName, myName), next: 0, timer: null, before: null };
	lastSummary = "";
	sendHiddenMessage({ type: "trigger-set-ask", name: set.name, count: set.triggers.length }, subject);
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
	if (p.phase === "sending" && p.next > 0 && !p.steps[p.next - 1].last && underMe(p.subject) && charFor(p.subject) && roomName() === p.room) {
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
	if (roomName() !== p.room || !charFor(p.subject)) return stopSet(`${p.subjectName} is not in the room any more.`);
	if (!underMe(p.subject)) return stopSet(`${p.subjectName} is not under with you any more.`);
	sendOwn(p.steps[p.next].text);
	p.next++;
	bump();
	if (p.next < p.steps.length) {
		p.timer = setTimeout(sendNext, SET_LINE_GAP_MS);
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
	const parts = [`${head}: ${landed} of ${total} trigger${total === 1 ? "" : "s"} took.`];
	if (missing.length) parts.push(`Not in them: ${missing.join(", ")}.`);
	if (compulsions > newCompulsions) parts.push(`${compulsions - newCompulsions} compulsion${compulsions - newCompulsions === 1 ? "" : "s"} did not take.`);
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
		finishPlaying(`"${p.set.name}" was not planted in ${p.subjectName}: ${why}.`);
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
	recordOutgoing(content, data?.Type === "Whisper" ? data?.Target : null);
}

// --- her side --------------------------------------------------------------------------------------

/** Her answer, and why it is not yes, in the planter's words. */
async function decide(sender: number, name: string, count: number): Promise<{ answer: "accept" | "refuse"; why?: string }> {
	const f = getFeatures();
	if (!f.hypnoEnabled) return { answer: "refuse", why: "their hypnosis is off" };
	if (!isSessionActiveWith(sender)) return { answer: "refuse", why: "they are not under with you" };
	if (!f.triggerControl) return { answer: "refuse", why: "they have not allowed triggers" };
	const depth = depthRefusal("triggerControl");
	if (depth) return { answer: "refuse", why: `planting a trigger ${depth}` };
	const who = nameOrNumber(charFor(sender), sender);
	const mode = getTriggerSetMode();
	if (mode === "refuse") {
		tellPlayer(`${who} tried to plant a set of triggers in you. Your settings refuse trigger sets.`);
		return { answer: "refuse", why: "their settings refuse trigger sets" };
	}
	if (mode === "accept") return { answer: "accept" };
	// "Hide what is planted" hides the set's name too: it may say what the triggers do.
	const what = f.suppressTriggerSetup ? `a set of ${count} trigger${count === 1 ? "" : "s"}` : `"${name}", a set of ${count} trigger${count === 1 ? "" : "s"}`;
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

async function onAsk(sender: number, message: HypnoMessage): Promise<void> {
	if (sender === me()) return;
	const name = typeof message.name === "string" ? message.name.slice(0, MAX_SET_NAME_LENGTH) : "";
	const count = Math.max(0, Math.min(MAX_SET_TRIGGERS, Number(message.count) || 0));
	if (!name) return;
	const { answer, why } = await decide(sender, name, count);
	log(`trigger set "${name}" from ${sender}: ${answer}${why ? ` (${why})` : ""}`);
	sendHiddenMessage(
		{ type: "trigger-set-answer", name, answer, ...(why ? { why } : {}), ...(answer === "accept" ? { planted: plantedEntriesFor(sender) } : {}) },
		sender,
	);
}

export function installTriggerSets(modApi: any): void {
	registerHiddenHandler("trigger-set-ask", (sender, message) => void onAsk(sender, message));
	registerHiddenHandler("trigger-set-answer", onAnswer);
	modApi.hookFunction("ServerSend", 0, ((args: any[], next: (a: any[]) => any) => {
		try {
			onOutgoingChat(args[0], args[1]);
		} catch (err) {
			log("trigger sets: outgoing line not read:", err);
		}
		return next(args);
	}) as any);
}
