// Trigger discovery (v1.30.0; DW 2026-11-30, design.md "Trigger Discovery"). A hypnotist who has her
// under asks "Missy, what has been planted in you?" and her client answers, privately, with what her
// depth lets slip of the triggers someone else planted.
//
// DW's decisions:
//   - Only the hypnotist who asked sees the answer; the room sees her murmur, nothing more.
//   - Nothing is certain. Each trigger is rolled on its own, by her depth:
//       Drifting  nothing surfaces
//       Yielding  "something is there", 50%
//       Entranced how many (always), and each one's effect, 60%
//       Deep      effect 80%, and a hint at the word, 65% ("a short word starting with S")
//       Blank     effect always, and the word itself, 85% (else the hint)
//     DW: "at each level there is some RND and not a guarntee that you will be able to figure out
//     the word or get a letter"; "shift blank to 85% and the rest go down from there".
//   - One probe every 10 minutes. After the first one that finds something, the odds are halved for
//     the rest of the session, and every probe after that one also brings her up a level, until she
//     wakes, even in toy mode (DW: "Half once. Then brings her up a level each other time").
//   - Her Triggers-tab setting "Hypnotists can find my triggers" (Yes by default) can refuse it.
//
// A hint is the same every time for the same word, so asking again in a later trance can't narrow it.
// The word never travels unless it surfaced: each trigger goes by a scrambled id that cannot be turned
// back into it. Her client decides everything (rule 1); the hypnotist only ever gets the answer.

import { log } from "./log";
import { tellPlayer, tellRoom } from "./notify";
import { sendHiddenMessage } from "./messaging";
import { displayNameOf, nameOrNumber, roomCharacter } from "./names";
import { normalize, mentionsAnyName, playerOwnNames } from "./voice-common";
import { plantedEntryFor } from "./planted";
import { tierLabel, type DepthTier } from "./depth";
import { isSessionActiveWith, isHypnotized, currentTier, probeRecord, noteProbe, liftOneTier } from "./session";
import { getFeatures, getTriggerProbe, getTriggerView, type Trigger, type FoundEntry } from "./storage";

export const PROBE_GAP_MS = 10 * 60_000;
/** After the first find, every chance is multiplied by this for the rest of the session. */
export const AFTER_FIND_FACTOR = 0.5;
/** No more than this many trigger rows travel in one answer. */
const MAX_FOUND = 30;

/** The chances at one depth, in percent, before any halving. */
export interface ProbeOdds {
	/** Yielding's "something is there". */
	sense: number;
	/** The count, which needs no roll. */
	count: boolean;
	effect: number;
	hint: number;
	word: number;
}

const ODDS: Record<DepthTier, ProbeOdds> = {
	drifting: { sense: 0, count: false, effect: 0, hint: 0, word: 0 },
	yielding: { sense: 50, count: false, effect: 0, hint: 0, word: 0 },
	entranced: { sense: 0, count: true, effect: 60, hint: 0, word: 0 },
	deep: { sense: 0, count: true, effect: 80, hint: 65, word: 0 },
	blank: { sense: 0, count: true, effect: 100, hint: 100, word: 85 },
};

/** The chances at this depth, after the halving if `factor` says so. Pure. */
export function probeOdds(tier: DepthTier, factor: number = 1): ProbeOdds {
	const o = ODDS[tier];
	return { sense: o.sense * factor, count: o.count, effect: o.effect * factor, hint: o.hint * factor, word: o.word * factor };
}

const NUMBER_WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** "a short word starting with S", "a phrase of three words, starting with P". The same every time
 * for the same word, and only ever the first letter and the size. Pure. */
export function hintFor(phrase: string): string {
	const words = normalize(phrase).split(" ").filter(Boolean);
	if (!words.length) return "a word they can't shape";
	const letter = words[0][0].toUpperCase();
	if (words.length > 1) return `a phrase of ${NUMBER_WORDS[words.length] ?? words.length} words, starting with ${letter}`;
	const n = words[0].length;
	return `${n <= 4 ? "a short word" : n <= 7 ? "a word" : "a long word"} starting with ${letter}`;
}

/** What a compulsion gives instead of a hint: it has no word. */
export const COMPULSION_HINT = "set off by something that happens, not a word";

/** The id a trigger goes by: stable for this trigger, unreadable as its word. Pure. */
export function foundId(t: Trigger): string {
	let h = 5381;
	for (const ch of `${t.key}|${t.installedAt}`) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
	return h.toString(36);
}

export interface ProbeResult {
	/** How many there are; -1 when this depth does not tell. */
	count: number;
	sensed: boolean;
	found: FoundEntry[];
}

/** One probe, rolled. `roll` returns [0, 1). Pure but for the roll. */
export function rollProbe(triggers: Trigger[], tier: DepthTier, factor: number, roll: () => number = Math.random): ProbeResult {
	const o = probeOdds(tier, factor);
	const hit = (pct: number) => pct > 0 && roll() * 100 < pct;
	const result: ProbeResult = { count: o.count ? triggers.length : -1, sensed: false, found: [] };
	if (!triggers.length) return result;
	if (o.sense) {
		result.sensed = hit(o.sense);
		return result;
	}
	for (const t of triggers.slice(0, MAX_FOUND)) {
		const entry = plantedEntryFor(t);
		const compulsion = !t.phrase;
		const does = hit(o.effect) ? entry.does.slice(0, 8) : [];
		let word = "";
		let hint = "";
		if (hit(o.word)) word = compulsion ? entry.when || "" : t.phrase;
		else if (hit(o.hint)) hint = compulsion ? COMPULSION_HINT : hintFor(t.phrase);
		if (does.length || word || hint) result.found.push({ id: foundId(t), word, hint, does });
	}
	return result;
}

/** Did this probe turn anything up? The count alone does not: it is what Entranced always gives. */
export function probeFoundSomething(r: ProbeResult): boolean {
	return r.sensed || r.found.length > 0;
}

/** The answer in words, for the hypnotist. */
export function describeProbe(r: ProbeResult, name: string): string[] {
	if (r.count === 0) return [`Nothing is planted in ${name} besides what you planted.`];
	if (r.sensed) return [`${name} frowns, as if something is there that they can't reach.`];
	if (!r.found.length) {
		return r.count > 0
			? [`${r.count} trigger${r.count === 1 ? " is" : "s are"} planted in ${name} besides yours. Nothing more surfaces.`]
			: [`${name} stirs, but nothing surfaces.`];
	}
	const lines = [`${r.count} trigger${r.count === 1 ? " is" : "s are"} planted in ${name} besides yours. What surfaces:`];
	for (const f of r.found) lines.push(`  • ${foundLine(f)}`);
	const hidden = r.count - r.found.length;
	if (hidden > 0) lines.push(`${hidden} more stay${hidden === 1 ? "s" : ""} hidden.`);
	return lines;
}

/** One found trigger in words, for chat and the popup. */
export function foundLine(f: FoundEntry): string {
	const what = f.word ? `"${f.word}"` : f.hint ? `Word: ${f.hint}` : "Word unknown";
	return f.does.length ? `${what}: ${f.does.join("; ")}` : what;
}

// --- The spoken line --------------------------------------------------------------------------------
/** What the popup types (after her name). */
export const PROBE_LINE = "what has been planted in you?";
const PROBE = [
	/\bwhat (?:has been|have been|was|is|got|s been|did .{1,20}) plant(?:ed)? in (?:you|your mind|your head)\b/,
	/\bwhat triggers (?:do you have|are (?:planted )?in you|have been planted|were planted)\b/,
	/\b(?:tell|show) me (?:about )?(?:your|the) triggers\b/,
	/\bwhat (?:is|has been) hidden in (?:you|your mind)\b/,
];

export function isProbeLine(content: string): boolean {
	const text = normalize(content);
	return PROBE.some((p) => p.test(text));
}

function minutes(ms: number): string {
	const m = Math.max(1, Math.ceil(ms / 60_000));
	return `${m} minute${m === 1 ? "" : "s"}`;
}

function tell(hypnotist: number, text: string, payload?: ProbeResult): void {
	sendHiddenMessage({ type: "trigger-status", text: `[trigger] ${text}`, ...(payload ? { found: payload } : {}) }, hypnotist);
}

/** Subject side. `others` is every live trigger in her that the asker did not plant. Returns true if
 * the line was a probe, whatever came of it. */
export function handleProbe(sender: number, line: string, others: () => Trigger[], now: number = Date.now(), roll: () => number = Math.random): boolean {
	if (!isProbeLine(line)) return false;
	if (!isSessionActiveWith(sender) || !isHypnotized()) {
		log(`heard a probe from ${sender} but she is not under with them`);
		return true;
	}
	if (!mentionsAnyName(line, playerOwnNames())) {
		log(`heard a probe from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	const her = displayNameOf(Player) || "They";
	if (getTriggerProbe() === "no") {
		tell(sender, `${her} does not let anyone search for what was planted in them.`);
		return true;
	}
	const record = probeRecord();
	const wait = record.lastProbeAt + PROBE_GAP_MS - now;
	if (record.lastProbeAt && wait > 0) {
		tell(sender, `${her} is still settling from the last search. Try again in ${minutes(wait)}.`);
		return true;
	}
	const tier = currentTier();
	const factor = record.found ? AFTER_FIND_FACTOR : 1;
	const lift = record.found && record.sinceFind >= 1;
	const result = rollProbe(others(), tier, factor, roll);
	const found = probeFoundSomething(result);
	noteProbe(now, found);
	log(`probe from ${sender} at ${tier}${factor < 1 ? " (halved)" : ""}: count ${result.count}, sensed ${result.sensed}, ${result.found.length} found`);

	const lines = describeProbe(result, her);
	tell(sender, lines[0], result);
	for (const l of lines.slice(1)) tell(sender, l);
	const asker = nameOrNumber(roomCharacter(sender), sender);
	tellRoom(`${her} murmurs something only ${asker} can hear.`);
	// Hers to know that she let something slip, unless she keeps her own triggers from herself.
	const quiet = getTriggerView() === "hidden" || !getFeatures().showTriggerWords;
	if (!found) tellPlayer(`${asker} searches your mind for what was planted there. Nothing comes loose.`);
	else if (quiet) tellPlayer(`${asker} searches your mind for what was planted there, and something answers through you. You don't keep hold of what.`);
	else tellPlayer(`${asker} searches your mind for what was planted there. You hear yourself let slip ${result.sensed ? "that something is there" : `${result.found.length} thing${result.found.length === 1 ? "" : "s"} about them`}.`);

	if (lift) {
		const up = liftOneTier();
		if (up.kind === "woke") tell(sender, `Being searched brings ${her} up and out. They are awake.`);
		else {
			tell(sender, `Being searched brings ${her} up a little.`);
			tellPlayer(`Being searched pulls you up a little. You are ${tierLabel(up.tier)} now.`);
		}
	}
	return true;
}
