// What the hypnotist is told about the triggers they set in her, and the messages that carry it. Split
// from triggers.ts (v1.63.1).
import { roomName } from "./names";
import { tellPlayer } from "./notify";
import { sendHiddenMessage, registerHiddenHandler } from "./messaging";
import { plantedEntriesFor, receivePlanted, receiveFound } from "./planted";
import { ageTriggers } from "./trigger-strength";
/** Setup feedback goes to the HYPNOTIST, not the subject.
 *
 * It's the hypnotist who needs to know recording started, what was captured and that it
 * saved — they're the one driving. Sending it to the subject was backwards, and worse, it
 * showed them the trigger phrase, which the design doc explicitly wants hidden ("trigger
 * words can be hidden from the subject entirely"). A subject who can read their own
 * trigger word can simply avoid reacting to it. */
export function tellHypnotist(hypnotistId: number, text: string): void {
	if (heldNotes) heldNotes.push({ id: hypnotistId, text });
	else sendHiddenMessage({ type: "trigger-status", text }, hypnotistId);
}

/** The same, when what they planted just changed: their list goes along, for their notes
 * (planted.ts says why it rides on this message). */
export function tellHypnotistWithList(hypnotistId: number, text: string): void {
	if (heldNotes) heldNotes.push({ id: hypnotistId, text, list: true });
	else sendHiddenMessage({ type: "trigger-status", text, planted: plantedEntriesFor(hypnotistId) }, hypnotistId);
}

// Held notices (v1.16.33, UI lab review F2). A compulsion line begins recording before it knows
// whether what follows can be kept, so "RECORDING..." and "Noted..." went out and were then
// contradicted by "Nothing after that could be kept". The condition handler holds the notices while
// it tries and sends them only if it worked. The handler that holds always releases (try/finally).
export type HeldNote = { id: number; text: string; list?: true };
let heldNotes: HeldNote[] | null = null;
/** Start holding hypnotist notices instead of sending them. */
export function holdHypnotistNotes(): void {
	heldNotes = [];
}
/** Stop holding, and hand back what was held (unsent). */
export function takeHeldNotes(): HeldNote[] {
	const held = heldNotes ?? [];
	heldNotes = null;
	return held;
}
/** Send held notices, in order. */
export function sendHeldNotes(notes: HeldNote[]): void {
	for (const n of notes) (n.list ? tellHypnotistWithList : tellHypnotist)(n.id, n.text);
}

/** Something that may take a subject's notice before it is shown (v1.53.0: group.ts gathers its
 * group's replies into one line). Registered rather than imported, so this file needs nothing back. */
let statusFilter: ((sender: number, text: string) => boolean) | null = null;
export function registerStatusFilter(fn: (sender: number, text: string) => boolean): void {
	statusFilter = fn;
}

/** The hypnotist's side: show status their subject sent us. */
export function installTriggers(): void {
	registerHiddenHandler("trigger-status", (sender, message) => {
		const text = typeof message.text === "string" ? message.text : "";
		// v1.16.39 (review F9): the "[trigger] " / "[trance] " tag came out as "[[trigger] …]", since
		// tellPlayer brackets the line itself. Dropped here, so an older subject's notices read the same.
		const shown = text.replace(/^\[(?:trigger|trance)\]\s*/, "");
		if (shown && !statusFilter?.(sender, shown)) tellPlayer(shown);
		if (message.planted !== undefined) receivePlanted(sender, roomName(sender), message.planted);
		// What a probe found (v1.30.0). Rides on this message too, so an older ECHS shows the words
		// and ignores the rest (planted.ts says why there are no new message types for this).
		if (message.found !== undefined) receiveFound(sender, roomName(sender), message.found);
	});

	// TESTING ONLY. Registered unconditionally — it has to already exist when you enter the
	// testing room — but `ageTriggers` below refuses unless testing mode is live, so outside the
	// room a stray message only gets a refusal back. This one WRITES, which is why its gate is
	// the sharp one: an ungated version would let anyone in the room age somebody's triggers to
	// nothing, which is the opposite of what the decay clock is for.
	//
	// It exists so the bot can drive the decay scenario. Eight steps, of which only the first
	// happens on a timescale a person can sit through: see ageTriggers below.
	registerHiddenHandler("test-age", (sender, message) => {
		const days = Number(message.days ?? 1);
		const index = message.index == null ? undefined : Number(message.index);
		const result = ageTriggers(days, index);
		// BOTH SIDES ARE TOLD, because neither can see the other's screen. A silent
		// success here would be indistinguishable from a message that never arrived,
		// which is the defect this codebase has fixed in three other places already.
		if (result.refusal) {
			tellHypnotist(sender, `[trigger] Aging refused — ${result.refusal}.`);
			return;
		}
		tellHypnotist(
			sender,
			`[trigger] Aged ${result.aged} trigger(s) by ${days} day(s). ${result.lines.join("  |  ")}`,
		);
		// The subject is told too. Nothing may happen to their triggers unseen, and a
		// testing affordance is not an exception to that.
		const who = roomName(sender);
		tellPlayer(`TESTING: ${who} aged ${result.aged} trigger(s) by ${days} day(s).`);
		result.lines.forEach(tellPlayer);
	});
}
