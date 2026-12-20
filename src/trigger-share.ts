// Handing a trigger over (v1.84.0; DW 2026-12-18, job17 item 28 C). Its planter can let someone else use
// a word trigger, or give a trigger away, and she must say yes first:
//
//   "Missy, Rei can use dolly too"         share: Rei can set it off and release it; the planter keeps it
//   "Missy, dolly belongs to Rei now"      give: Rei becomes its planter (words and compulsions:
//   "Missy, the second compulsion belongs to Rei now", or "I give dolly to Rei")
//   "Missy, Rei can no longer use dolly"   the planter takes a share back, no yes needed
//   "Missy, only I can use dolly"          every share of it ends
//
// DW's answers: both, told apart by the wording; her yes is a Yes/No box on her screen, and no answer in
// 2 minutes is a No; only while she is under the planter; Rei must be in the room. Defaults (recorded in
// job17.md): only the planter hands a trigger over; never to someone Blocked on her list or on her BC
// blacklist; a share needs no other scope check, since her yes covers it; at most 3 people share one
// trigger; a share is for word triggers, a give for words and compulsions; her safeword and release word
// work as before; her trigger list shows who shares one.
//
// A line here only counts when what it names is one of the speaker's own triggers, so "Rei can use the
// bathroom too" is read as it always was. Nothing here ever says another planter's word.
import { log } from "./log";
import { tellPlayer } from "./notify";
import { sendHiddenMessage } from "./messaging";
import { roomName, displayNameOf } from "./names";
import { normalize, mentionsAnyName, playerOwnNames } from "./voice-common";
import { isSessionActiveWith, isHypnotized } from "./session";
import { askPlayer } from "./ask";
import { admissible, memberNamed } from "./others";
import { listTriggers, reassignTrigger, updateTriggers, getTriggerView, type Trigger } from "./storage";
import { tellHypnotist, tellHypnotistWithList } from "./trigger-notes";
import { describeAction } from "./trigger-actions";
import { doesWords } from "./trigger-choices";
import { ORDINALS } from "./planted";

/** DW's default: up to 3 people share one trigger. */
export const MAX_SHARERS = 3;
/** DW: no answer in 2 minutes is a No. */
export const SHARE_ASK_MS = 2 * 60_000;

export type ShareLine =
	| { kind: "share"; who: string; what: string }
	| { kind: "give"; who: string; what: string }
	| { kind: "unshare"; who: string; what: string }
	| { kind: "only"; what: string };

const TAIL = String.raw`(?: too| as well| also)?(?: now| from now on)?`;
const SHARE = [new RegExp(String.raw`^(.+?) (?:can|may) (?:also )?use (.+?)${TAIL}$`), new RegExp(String.raw`^i (?:let|allow) (.+?) (?:to )?use (.+?)${TAIL}$`)];
const GIVE_WHAT_FIRST = [/^(.+?) (?:belongs|now belongs) to (.+?)(?: now| from now on)?$/];
const GIVE_I = /^i (?:give|hand) (.+?) (?:over )?to (.+?)(?: now)?$/;
const UNSHARE = /^(.+?) (?:can no longer|cannot|may no longer|may not|can not) use (.+?)(?: any ?more| now)?$/;
const ONLY = /^only i (?:can|may) use (.+?)(?: now| from now on)?$/;
const NOT_A_NAME = /^(?:i|me|my|you|your|yourself|it|this|that|we|they|everyone|anyone)$/;

/** The line with her own names taken out (they address her), already normalised. */
function withoutOwnNames(text: string): string {
	const own = playerOwnNames().map((n) => normalize(n)).filter(Boolean);
	return text
		.split(" ")
		.filter((w) => !own.includes(w))
		.join(" ")
		.trim();
}

/** Pure: a hand-over line, or null. `what` is the trigger as said (a word, or "the second compulsion"). */
export function parseShareLine(content: string): ShareLine | null {
	const text = withoutOwnNames(normalize(content));
	if (!text) return null;
	const ok = (who: string, what: string) => !!who && !!what && !NOT_A_NAME.test(who) && !NOT_A_NAME.test(what);
	let m = ONLY.exec(text);
	if (m) return { kind: "only", what: m[1].trim() };
	m = UNSHARE.exec(text);
	if (m && ok(m[1].trim(), m[2].trim())) return { kind: "unshare", who: m[1].trim(), what: m[2].trim() };
	m = GIVE_I.exec(text);
	if (m && ok(m[2].trim(), m[1].trim())) return { kind: "give", who: m[2].trim(), what: m[1].trim() };
	for (const p of GIVE_WHAT_FIRST) {
		m = p.exec(text);
		if (m && ok(m[2].trim(), m[1].trim())) return { kind: "give", who: m[2].trim(), what: m[1].trim() };
	}
	for (const p of SHARE) {
		m = p.exec(text);
		if (m && ok(m[1].trim(), m[2].trim())) return { kind: "share", who: m[1].trim(), what: m[2].trim() };
	}
	return null;
}

/** "the second compulsion" / "compulsion 2" -> 2, or null. */
function compulsionNumber(what: string): number | null {
	const m = /^(?:the )?(.+?) compulsion$/.exec(what);
	if (m) {
		const i = ORDINALS.indexOf(m[1]);
		if (i >= 0) return i + 1;
	}
	const d = /^(?:the )?compulsion (?:number )?(\d+)$/.exec(what);
	return d && Number(d[1]) > 0 ? Number(d[1]) : null;
}

/** The speaker's own trigger the words name, or null. `compulsionsOf` numbers their compulsions as their
 * lists do (passed in by voice.ts). */
function ownTriggerNamed(sender: number, what: string, compulsionsOf: (h: number) => Trigger[]): Trigger | null {
	const n = compulsionNumber(what);
	if (n) return compulsionsOf(sender)[n - 1] ?? null;
	const word = what.replace(/^(?:the )?(?:trigger |word )?/, "").replace(/^["']|["']$/g, "");
	return listTriggers().find((t) => !t.fireOn && !!t.phrase && t.installedBy === sender && (t.phrase === word || t.phrase === what)) ?? null;
}

/** How a trigger is named to its planter (and to the one it goes to). */
function labelOf(t: Trigger): string {
	return t.phrase ? `"${t.phrase}"` : "the compulsion";
}

/** What she is told it does, by her own "My triggers list" setting. Never its word. */
function herView(t: Trigger, planter: string): string {
	const view = getTriggerView();
	if (view === "hidden") return `It is one of the triggers ${planter} planted in you.`;
	if (view === "who") return `It is one of ${planter}'s triggers in you.`;
	const does = doesWords(t, describeAction);
	return `It is one of ${planter}'s triggers in you. What it does: ${does.join("; ") || "nothing at first"}.`;
}

/** Is this member one of the people the trigger is shared with? */
export function sharesTrigger(t: Trigger, member: number): boolean {
	return !!t.sharedWith?.some((s) => s.id === member);
}

/** The names it is shared with, for her list and the planter's. */
export function sharerNames(t: Trigger): string[] {
	return (t.sharedWith ?? []).map((s) => s.name);
}

function refuse(sender: number, why: string): true {
	tellHypnotist(sender, `[trigger] Not handed over: ${why}`);
	return true;
}

/** Subject side: a share, give or take-back line from a planter. True when it was one and nothing else
 * should read it. */
export function handleShareLine(sender: number, content: string, compulsionsOf: (h: number) => Trigger[]): boolean {
	if (!sender || sender === Player?.MemberNumber || !mentionsAnyName(content, playerOwnNames())) return false;
	const parsed = parseShareLine(content);
	if (!parsed) return false;
	const t = ownTriggerNamed(sender, parsed.what, compulsionsOf);
	if (!t) return false; // not one of theirs: an ordinary line
	const her = displayNameOf(Player);
	const label = labelOf(t);
	if (parsed.kind === "only") {
		const had = sharerNames(t);
		if (!had.length) return refuse(sender, `nobody else uses ${label}.`);
		for (const s of t.sharedWith ?? []) tellHypnotist(s.id, `[trigger] You can no longer use ${label} on ${her}.`);
		delete t.sharedWith;
		updateTriggers();
		log(`trigger share: ${t.key} unshared from everyone`);
		tellHypnotistWithList(sender, `[trigger] Only you can use ${label} now (${had.join(", ")} no longer can).`);
		tellPlayer(`Only ${roomName(sender)} can use that trigger of theirs on you now.`);
		return true;
	}
	if (parsed.kind === "unshare") {
		const member = memberNamed(parsed.who);
		const s = t.sharedWith?.find((x) => x.id === member || normalize(x.name) === parsed.who);
		if (!s) return refuse(sender, `${parsed.who} does not use ${label}.`);
		t.sharedWith = t.sharedWith!.filter((x) => x !== s);
		if (!t.sharedWith.length) delete t.sharedWith;
		updateTriggers();
		log(`trigger share: ${t.key} unshared from ${s.id}`);
		tellHypnotist(s.id, `[trigger] You can no longer use ${label} on ${her}.`);
		tellHypnotistWithList(sender, `[trigger] ${s.name} can no longer use ${label}.`);
		tellPlayer(`${s.name} can no longer use that trigger of ${roomName(sender)}'s on you.`);
		return true;
	}
	// Share or give: only while she is under the planter, to someone here she allows.
	if (!isHypnotized() || !isSessionActiveWith(sender)) return refuse(sender, `${her} must be under you to agree to it.`);
	if (parsed.kind === "share" && t.fireOn) return refuse(sender, `only a word trigger can be shared. A compulsion can be given ("${her}, the compulsion belongs to Rei now").`);
	const member = memberNamed(parsed.who);
	if (!member) return refuse(sender, `I can't find just one person here called "${parsed.who}".`);
	const name = roomName(member);
	if (member === sender) return refuse(sender, `${label} is already yours.`);
	if (!admissible(member)) return refuse(sender, `${her} cannot hand it to ${name}.`);
	if (parsed.kind === "share") {
		if (sharesTrigger(t, member)) return refuse(sender, `${name} can already use ${label}.`);
		if ((t.sharedWith?.length ?? 0) >= MAX_SHARERS) return refuse(sender, `${MAX_SHARERS} people already share ${label}. Take one back first ("${her}, Rei can no longer use ...").`);
	}
	const planter = roomName(sender);
	const giving = parsed.kind === "give";
	const asked = askPlayer({
		title: giving ? `Give a trigger to ${name}?` : `Let ${name} use a trigger?`,
		lines: giving
			? [`${planter} wants to give one of their triggers in you to ${name}. ${name} would become its planter: they could use it and remove it, and ${planter} could not.`, herView(t, planter), "Your safeword still clears it."]
			: [`${planter} wants ${name} to be able to set off one of their triggers in you, as ${planter} can, until ${planter} takes it back.`, herView(t, planter), "Your safeword still clears it."],
		accept: "Yes",
		decline: "No",
		timeoutMs: SHARE_ASK_MS,
	});
	if (!asked) return refuse(sender, `${her} has another question open. Try again in a moment.`);
	tellHypnotist(sender, `[trigger] Asked ${her} whether ${name} may ${giving ? "have" : "use"} ${label}. No answer in ${Math.round(SHARE_ASK_MS / 60_000)} minutes is a No.`);
	const key = t.key;
	asked.then((answer) => {
		if (answer !== "accept") {
			tellHypnotist(sender, `[trigger] ${her} said no${answer === "timeout" ? " (no answer)" : ""}: ${name} ${giving ? "does not get" : "cannot use"} ${label}.`);
			return;
		}
		// Checked again: two minutes is long enough for things to change.
		const now = listTriggers().find((x) => x.key === key && x.installedBy === sender);
		if (!now) return void tellHypnotist(sender, `[trigger] ${her} said yes, but ${label} is no longer yours to hand over.`);
		if (!admissible(member)) return void tellHypnotist(sender, `[trigger] ${her} said yes, but ${name} has left or may not have it now.`);
		if (giving) {
			reassignTrigger(now, member, name.slice(0, 60));
			log(`trigger share: ${key} given to ${member}`);
			tellHypnotist(sender, `[trigger] ${her} said yes: ${label} is ${name}'s now. You no longer hold it.`);
			tellHypnotistWithList(member, `[trigger] ${planter} gave you ${label} in ${her}, and ${her} agreed: you are its planter now. What it does: ${doesWords(now, describeAction).join("; ") || "nothing at first"}.`);
			tellPlayer(`That trigger is ${name}'s now.`);
			return;
		}
		if (sharesTrigger(now, member) || (now.sharedWith?.length ?? 0) >= MAX_SHARERS) return void tellHypnotist(sender, `[trigger] ${her} said yes, but ${name} can't be added to ${label} now.`);
		(now.sharedWith ??= []).push({ id: member, name: name.slice(0, 60) });
		updateTriggers();
		log(`trigger share: ${key} shared with ${member}`);
		tellHypnotistWithList(sender, `[trigger] ${her} said yes: ${name} can use ${label} too. "${her}, ${name} can no longer use ${t.phrase}" takes it back.`);
		sendHiddenMessage({ type: "trigger-status", text: `[trigger] ${planter} lets you use "${now.phrase}" on ${her}, and ${her} agreed. What it does: ${doesWords(now, describeAction).join("; ") || "nothing at first"}.` }, member);
		tellPlayer(`${name} can use that trigger of ${planter}'s on you now.`);
	});
	return true;
}
