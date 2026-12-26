// What a hypnotist can say about a trigger while setting it up: "this trigger works once", "it lasts 2
// hours", "anyone can use it" (v0.87.0; one table since v1.62.0). Each entry is the whole of one option:
// the lines that ask for it, what the hypnotist is told, what is stored, how a save is checked, the words
// in the lists, and its lines in the popup. voice.ts, trigger-record.ts, storage.ts and popup-triggers.ts read
// the table, so a new option is an entry here and its field on Trigger (storage.ts). test/option-table.mjs
// checks that each entry is whole.
//
// A leaf but for other leaves: storage.ts imports it.

import { compulsionAct, type CompulsionAct } from "./compulsion-acts";
import { TRIGGER_SCOPES, TRIGGER_SCOPE_KEYS } from "./settings";
import { describeSpan } from "./words";
import { describeMoment, isMoment, momentSays, type TriggerMoment } from "./trigger-moment";
import type { Trigger, TriggerScope } from "./storage";

/** What each option asks for. */
interface OptionValues {
	/** True: once. False: every time. Kept as said, since what is not said depends on the trigger. */
	once: boolean;
	/** In ms; 0 takes back a time asked for earlier ("it lasts forever"). */
	lifespan: number;
	strict: boolean;
	whileWorn: true;
	noRemove: true;
	scope: TriggerScope;
	/** v1.77.0 (DW job17 item 11): how many times it works (1..20). Only the hypnotist is shown what is left. */
	uses: number;
	/** v1.77.0: how long it rests after each firing, in ms; this trigger only (DW). */
	rest: number;
	/** v1.77.0: a word trigger that works only when whispered to her; with who may say it, not part of it (DW). */
	whisperOnly: true;
	/** v1.85.0 (DW job17 item 28 B): it grows each time, and/or when its count starts over. */
	builds: { grow: boolean; reset?: "wake" | "forever" };
	/** v1.87.0 (DW job17 item 9, trigger-moment.ts): a word trigger that works only while she kneels, at night,
	 * while she wears her collar. */
	moment: TriggerMoment;
}
type OptionKind = keyof OptionValues;
/** One thing said about the trigger being set up. */
export type TriggerOption = { [K in OptionKind]: { kind: K; value: OptionValues[K] } }[OptionKind];
/** Everything said about it so far. */
export type Asked = Partial<OptionValues>;

/** Her own settings, which cap what can be asked for. */
export interface HerLimits {
	scope: TriggerScope;
	/** The longest a trigger may last, in ms; 0 is no limit. */
	lifespanMs: number;
	dropOnce: boolean;
	strictAll: boolean;
}

interface OptionDef<K extends OptionKind> {
	kind: K;
	/** Where it is kept on the trigger. */
	field: keyof Trigger;
	/** A saved value that is any good. Anything else is dropped on load, so the absent default governs. */
	ok: (value: any) => boolean;
	/** About the trigger's first step only: a later step of a chain is fired without it. */
	firstStepOnly?: true;
	says: { value: OptionValues[K] | ((m: RegExpExecArray) => OptionValues[K] | null); lines: string[] }[];
	/** Note it, and say back to the hypnotist exactly what was noted, or why it is ignored (rule 5).
	 * `act`: what the compulsion being set up waits for, if it waits for an act. */
	ask: (value: OptionValues[K], asked: Asked, act: CompulsionAct | undefined) => string;
	/** Put it on the trigger being saved, within her limits. Returns what her settings changed about it,
	 * for the hypnotist, who can't see them. Runs whether or not it was asked for. */
	store: (t: Trigger, asked: Asked, her: HerLimits, isDrop: boolean) => string | void;
	/** In a list, or "" when there is nothing to say. `side`: who reads it, the hypnotist (the Saved line,
	 * their planted list) or she herself (her lists); most say the same to both. */
	told: (t: Trigger, her: HerLimits, side?: "hypnotist" | "her") => string;
	/** Said in the one-line rows as well. */
	inRow?: true;
	/** The popup's lines for it, on a word trigger, a compulsion, or both. */
	popup: { id: string; label: string; on: "word" | "compulsion" | "both" }[];
}

// Options the installer can speak while a trigger is being recorded (v0.87.0, design.md "Trigger
// Overhaul"). Worded the way someone would say it in a scene, not as settings — DW asked for these
// to sound as natural as possible.
//
// Matched against a light normalisation that KEEPS DIGITS: normalize() turns "lasts 2 hours" into
// "lasts hours". Apostrophes become spaces, so "you'll" is "you ll" and "it's" is "it s".
//
// Every pattern is anchored on the trigger itself ("this trigger", "it", "the word") or on who says
// it, never on a bare time or a bare "once". A recording is in progress when these are heard, and a
// line that is not an option is RECORDED as a suggestion — so "Missy, for the next hour you cannot
// move" has to stay a suggestion, not quietly become a lifespan. Checked before trigger-words.ts's start patterns,
// because "only when I say it exactly" contains TRIGGER_START's "when I say (.+)".
const OPT_SUBJ = String.raw`(?:this trigger|that trigger|the trigger|this compulsion|the compulsion|this word|that word|this phrase|that phrase|it)`;
/** What goes in front of an option's verb (v1.29.4, a player's report). Filler words may sit around
 * "will": "it will also last forever", "it still works every time", "it will always work every time".
 * And the trigger may go unsaid when "will" opens the line, with at most the name before it: "Missy, will
 * work every time, you hear me?". Not after you/I/we/she/he/they, so "you will stay for 2 hours" stays a
 * suggestion. The lookbehind keeps the name out of the match, so takeOptions does not cut it out. */
const OPT_FILL = String.raw`(?:(?:also|still|always|now|just|really|even|then|truly|definitely|surely) )*`;
const OPT_HEAD = String.raw`(?:\b${OPT_SUBJ} ${OPT_FILL}(?:will )?${OPT_FILL}|(?<=^(?!(?:you|i|we|she|he|they) )(?:[a-z]+ )?)${OPT_FILL}will ${OPT_FILL})`;
const OPT_YOU = String.raw`(?:you will|you ll|you)`;
const OPT_OBEY = String.raw`(?:obey|respond to|answer|react to)`;
/** "this trigger only works" (v1.87.0), before a moment: "… while you kneel", "… at night". "Only" is a must, so
 * "this trigger works while you kneel" stays the compulsions' "holds while", and "you will kneel at night" a
 * suggestion. Bare at the start of the line too, after the name: "Missy, only at night". No capture groups. */
const OPT_ONLY = String.raw`(?:${OPT_HEAD}(?:only (?:works?|fires?|goes off)|(?:works?|fires?|goes off) only)|\bthis (?:will )?(?:only (?:works?|fires?|goes off)|works? only)|^(?:[a-z]+ )?only(?: works?)?)`;
export const OPT_NUM = String.raw`(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty five|forty|fifty|sixty|ninety|half an?)`;
export const OPT_UNIT = String.raw`(minutes?|mins?|hours?|hrs?|days?)`;
/** How many times (v1.77.0): "3 times", "three times". */
const OPT_COUNT = String.raw`(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)`;
const COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20 };
export const MAX_USES = 20;
/** "3 times" in a number, or null past MAX_USES or under one. */
function countOf(word: string): number | null {
	const n = /^\d+$/.test(word) ? Number(word) : COUNT_WORDS[word];
	return n && n >= 1 && n <= MAX_USES ? n : null;
}
/** The shortest and longest rest. */
const MIN_REST_MS = 60_000;
const MAX_REST_MS = 7 * 86_400_000;
/** "once an hour": the unit alone. */
const PER_UNIT_MS: Record<string, number> = { minute: 60_000, hour: 3_600_000, day: 86_400_000, night: 86_400_000, week: 7 * 86_400_000 };
const restWithin = (ms: number | null) => (ms && ms >= MIN_REST_MS ? Math.min(ms, MAX_REST_MS) : null);
const NUMBER_WORDS: Record<string, number> = {
	a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
	ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, "forty five": 45, forty: 40,
	fifty: 50, sixty: 60, ninety: 90, "half a": 0.5, "half an": 0.5,
};
const UNIT_MS: Record<string, number> = { m: 60_000, h: 3_600_000, d: 86_400_000 };

/** "2 hours", from an OPT_NUM and an OPT_UNIT capture, in ms. */
export function spanMs(m: RegExpExecArray): number | null {
	const amount = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
	const ms = UNIT_MS[m[2][0]];
	return amount && ms ? Math.round(amount * ms) : null;
}

/** Longest lifespan an installer may ask for. Past a month the ask means nothing next to decay,
 * and an absurd number ("lasts 99999 days") should land somewhere sane rather than overflow. */
const MAX_REQUESTED_LIFESPAN_MS = 30 * 86_400_000;
const REPEATS = "arousal repeats meanwhile (after 2, 2, 2, 5, then every 10 minutes) and orgasm too (5, 10, then every 20)";

export function scopeLabel(scope: TriggerScope): string {
	return TRIGGER_SCOPES.find((s) => s.key === scope)?.label ?? scope;
}

/** Is `a` a wider scope than `b`? Wider = later in the tightest-first list. */
function scopeIsWider(a: TriggerScope, b: TriggerScope): boolean {
	return TRIGGER_SCOPE_KEYS.indexOf(a) > TRIGGER_SCOPE_KEYS.indexOf(b);
}

/** Who may fire it: the narrower of what its installer asked for and what she allows. The installer can
 * narrow it, never widen it (rule 1). */
export function scopeWithin(asked: TriggerScope | undefined, hers: TriggerScope): TriggerScope {
	return !asked || scopeIsWider(asked, hers) ? hers : asked;
}

/** Can this compulsion hold while something lasts: an item or garment on (or off), or a pose? */
function canHold(act: CompulsionAct | undefined): boolean {
	return !!(act?.items || act?.clothes || act?.pose?.states.length);
}

function option<K extends OptionKind>(def: OptionDef<K>): OptionDef<any> {
	return def;
}

// In this order in the lists. A line is tried against each in turn, so strict comes before scope, whose
// "only when I say it" would take "only when I say it exactly".
export const TRIGGER_OPTIONS: OptionDef<any>[] = [
	option({
		kind: "once", field: "oneShot", firstStepOnly: true, inRow: true,
		ok: (v) => typeof v === "boolean",
		says: [
			{ value: true, lines: [
				String.raw`${OPT_HEAD}(?:only )?works? (?:only )?(?:once|one time)\b(?! (?:an?|per|every|each|in) )`,
				String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) (?:only )?(?:once|one time)\b`,
				String.raw`\b(?:it is|it s|this is) (?:a )?one (?:time|shot|use)(?: only| trigger| thing)?\b`,
				String.raw`\bonce and then (?:it is |it s |it will be )?(?:gone|done|forgotten)\b`,
			] },
			{ value: false, lines: [
				String.raw`${OPT_HEAD}works? every (?:single )?time\b`,
				String.raw`\b${OPT_YOU} ${OPT_OBEY} (?:it|this|that|this trigger|that trigger) every (?:single )?time\b`,
			] },
		],
		ask: (value, asked) => {
			asked.once = value;
			return value ? "it will work once, then be gone" : "it will work every time";
		},
		// Not said: a word works every time. A compulsion is one-time ("5 minutes after you wake, kneel" means
		// the next time), and so is a drop, where her setting is the ceiling whatever was said (decision 10).
		store: (t, { once, uses }, her, isDrop) => {
			// "works 3 times" (v1.77.0) in place of once: counted down instead (the uses option).
			if (once ?? (!uses && (!!t.fireOn || isDrop))) t.oneShot = true;
			else if (isDrop && her.dropOnce) {
				t.oneShot = true;
				return "Their settings let a drop trigger work only once, so it will.";
			}
		},
		told: (t) => (t.oneShot && !t.spent ? "works once" : ""),
		popup: [
			{ id: "once", label: "this trigger works only once", on: "word" },
			{ id: "every", label: "this trigger works every time", on: "both" },
		],
	}),
	option({
		kind: "lifespan", field: "expiresAt",
		ok: (v) => typeof v === "number" && v > 0,
		says: [
			{ value: spanMs, lines: [
				String.raw`${OPT_HEAD}(?:only )?(?:lasts?|holds?|stays?|works?) (?:for )?(?:the next )?(?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
				String.raw`${OPT_HEAD}(?:fades?|wears? off|goes away|disappears?|ends?|expires?) (?:in|after) (?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
				String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) for (?:the next )?(?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
			] },
			{ value: 0, lines: [
				String.raw`${OPT_HEAD}(?:lasts?|stays?|holds?) forever\b`,
				String.raw`${OPT_HEAD}never (?:fades?|wears? off|goes away|ends?|expires?)\b`,
			] },
		],
		ask: (ms, asked) => {
			if (ms <= 0) {
				delete asked.lifespan;
				return "no time limit of its own (decay still applies)";
			}
			asked.lifespan = Math.min(ms, MAX_REQUESTED_LIFESPAN_MS);
			return `it will last ${describeSpan(asked.lifespan)}`;
		},
		// Her ceiling applies even when nothing was asked for: a subject who caps triggers at an hour gets
		// that on every trigger planted from now on.
		store: (t, { lifespan = Infinity }, her) => {
			const capped = her.lifespanMs > 0 && lifespan > her.lifespanMs;
			const ms = capped ? her.lifespanMs : lifespan;
			if (ms !== Infinity) t.expiresAt = t.installedAt + ms;
			if (capped) return `Their settings let a trigger live at most ${describeSpan(her.lifespanMs)}, so it ends then.`;
		},
		told: (t) => {
			if (typeof t.expiresAt !== "number") return "";
			const left = t.expiresAt - Date.now();
			return left > 0 ? `ends in ${describeSpan(left)}` : "expired";
		},
		popup: [{ id: "lasts", label: "it lasts 2 hours", on: "word" }],
	}),
	option({
		kind: "strict", field: "strict",
		ok: (v) => typeof v === "boolean",
		says: [{ value: true, lines: [
			String.raw`\bonly (?:when|if) (?:you hear |i say )?(?:it|the word|the words|the phrase|those words|that word|that phrase) (?:exactly|on its own|by itself|alone)\b`,
			String.raw`\bonly the (?:exact|whole) (?:word|words|phrase)\b`,
			String.raw`\b(?:exactly|precisely) as i say it\b`,
			String.raw`\b(?:it|the word|the words|the phrase) (?:has|have|needs?) to be (?:said )?(?:exactly|on its own|by itself|whole)\b`,
			String.raw`\bnot (?:as )?(?:a )?part of (?:another|other|a longer) words?\b`,
		] }],
		ask: (value, asked) => {
			asked.strict = value;
			return value ? "only the whole words will fire it" : "it fires anywhere in a line";
		},
		store: (t, { strict }, her) => {
			if (strict) t.strict = true;
			else if (her.strictAll) return "Their settings make every trigger fire on the whole words only.";
		},
		told: (t) => (t.strict ? "whole words only" : ""),
		popup: [{ id: "exact", label: "only when you hear it exactly (whole words)", on: "word" }],
	}),
	// Holds while the item is on (v1.16.20, DW), or the garment off (v1.18.0), or while she keeps a pose
	// (v1.19.8): "this trigger holds while you wear it", "until it comes off", "while you kneel".
	option({
		kind: "whileWorn", field: "whileWorn", firstStepOnly: true, inRow: true,
		ok: (v) => v === true,
		says: [{ value: true, lines: [
			String.raw`${OPT_HEAD}(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:wear|have) (?:it|them|that|the item)(?: on)?|(?:it|they|that|the item) (?:is|s|are|re|comes?|come|gets?|get) (?:off|removed|taken off)|(?:it|they|that|the item) (?:is|s|are|re|stays?|stay) on)\b`,
			// A garment taken off (v1.18.0): "this trigger holds while you are naked", "until you are
			// dressed again", "while it stays off", "until it goes back on".
			String.raw`${OPT_HEAD}(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:are|re|stay|remain) (?:naked|undressed|bare|stripped|nude|topless|bottomless|barefoot)|you (?:are|re|get) dressed(?: again)?|(?:it|they|that) (?:is|s|are|re|stays?|stay) off|(?:it|they|that) (?:goes?|go|is put|are put|comes?|come) back on)\b`,
			// A pose (v1.19.8, DW): "this trigger holds while you kneel", "while you stay like that",
			// "until you stand up", "as long as you stay on your knees".
			String.raw`${OPT_HEAD}(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:stay |remain |are |keep )?(?:kneel(?:ing)?|on your knees|on all fours|hogtied|like that|that way|like this|in that (?:pose|position)|in this (?:pose|position)|(?:with )?your (?:arms|hands|legs) (?:up|out|down|behind your back|spread|open|closed|together))|you (?:stand|get) up|you move(?: again)?|you change (?:your )?(?:pose|position))\b`,
		] }],
		ask: (_value, asked, act) => {
			// "you move" has no pose to stay in.
			if (act?.pose && !act.pose.states.length) return "\"whenever you move\" has no pose to stay in, so holding while it lasts is ignored; name the pose (kneel, raise your arms…)";
			if (!act) return "\"this trigger holds while…\" (worn, undressed or posed) is for compulsions (gags you, you kneel…), so it's ignored; for a word trigger that works only in a moment, say \"this trigger only works while you kneel\" (or \"… at night\", \"… while you wear a collar\")";
			if (!canHold(act)) return "\"this trigger holds while…\" (worn, undressed or posed) only works on an item, clothing or pose compulsion (gags you, takes your top off, you kneel…), so it's ignored";
			asked.whileWorn = true;
			if (act!.pose) return `it holds while they stay that way (${act!.pose.self.replace(/^you /, "").replace(/\byour\b/g, "their")}) and lets go when they move out of it; ${REPEATS}`;
			const until = act!.clothes?.dir === "off" ? "until that garment goes back on" : act!.clothes ? "for as long as they wear that garment and lets go when it comes off" : "for as long as they wear the item and lets go when it comes off";
			return `it holds ${until}; ${REPEATS}`;
		},
		store: (t, { whileWorn }) => {
			if (whileWorn && canHold(compulsionAct(t.act))) t.whileWorn = true;
		},
		told: (t) => (!t.whileWorn ? "" : compulsionAct(t.act)?.pose ? "holds while in the pose" : "holds while worn"),
		popup: [
			{ id: "worn", label: "this trigger holds while you wear it (item, or clothing put on)", on: "compulsion" },
			{ id: "bare", label: "this trigger holds while you are undressed (clothing taken off)", on: "compulsion" },
			{ id: "posehold", label: "this trigger holds while you stay like that (poses: until they move out of it)", on: "compulsion" },
		],
	}),
	// v1.19.4 (DW): "you cannot take it off", "you are unable to take it off".
	option({
		kind: "noRemove", field: "noRemove", firstStepOnly: true, inRow: true,
		ok: (v) => v === true,
		says: [{ value: true, lines: [
			String.raw`\byou (?:cannot|can t|can not|cant|will not|won t|wont|are not able to|are unable to|may not|must not) (?:take (?:it|them|that) off|take off (?:it|them|that)|remove (?:it|them|that)|get (?:it|them|that) off|struggle out of (?:it|them|that))\b`,
		] }],
		ask: (_value, asked, act) => {
			// An item only: a garment can't be held on her by her own client (the wardrobe is BC's).
			if (!act?.items) return "they can be kept from taking off only an item a compulsion is about (gags you, ties your arms, plugs you…), so it's ignored";
			asked.whileWorn = true;
			asked.noRemove = true;
			return "they can't take the item off themselves while it holds (no removing, struggling out or swapping it); anyone else still can, and that lets it go. It holds while they wear it, as \"holds while you wear it\" does";
		},
		store: (t, { noRemove }) => {
			if (noRemove && compulsionAct(t.act)?.items) t.noRemove = true;
		},
		told: (t) => (t.noRemove ? "can't take it off" : ""),
		popup: [{ id: "noremove", label: "you cannot take it off (item compulsions: they can't remove it while it holds)", on: "compulsion" }],
	}),
	// v1.77.0 (DW job17 item 11): "this trigger works 3 times". Counted down as it fires (trigger-strength.ts
	// markSpent); used up like a one-time one at nought. Her lists say nothing of it (DW: a surprise to her).
	option({
		kind: "uses", field: "usesLeft", firstStepOnly: true,
		ok: (v) => Number.isInteger(v) && v >= 0 && v <= MAX_USES,
		says: [{ value: (m) => countOf(m[1]), lines: [
			String.raw`${OPT_HEAD}(?:only )?works? (?:only )?${OPT_COUNT} times?\b`,
			String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) (?:only )?${OPT_COUNT} times?\b`,
			String.raw`${OPT_HEAD}(?:fades?|is gone|goes away|wears? off|disappears?) after ${OPT_COUNT} (?:times|uses|firings)\b`,
		] }, { value: 2, lines: [String.raw`${OPT_HEAD}(?:only )?works? (?:only )?twice\b`] }],
		ask: (n, asked) => {
			asked.uses = n;
			if (n === 1) {
				asked.once = true;
				return "it will work once, then be gone";
			}
			delete asked.once;
			return `it will work ${n} times, then be gone (they aren't shown how many are left)`;
		},
		store: (t, { uses }) => {
			if (!uses || uses < 2 || t.oneShot) return;
			t.usesLeft = uses;
			t.maxUses = uses;
		},
		told: (t, _her, side = "hypnotist") =>
			side === "her" || typeof t.usesLeft !== "number" ? "" : `works ${t.maxUses ?? t.usesLeft} times, ${t.usesLeft} left`,
		popup: [{ id: "uses", label: "this trigger works 3 times (then it is gone; only you see how many are left)", on: "both" }],
	}),
	// v1.77.0: "it works at most once an hour", "it rests 10 minutes between". This trigger only (DW).
	option({
		kind: "rest", field: "restBetweenMs", firstStepOnly: true,
		ok: (v) => typeof v === "number" && v >= MIN_REST_MS && v <= MAX_REST_MS,
		says: [
			{ value: (m) => restWithin(PER_UNIT_MS[m[1]] ?? null), lines: [
				String.raw`${OPT_HEAD}(?:only )?works? (?:at most |no more than |only )?once (?:an?|per|each) (minute|hour|day|night|week)\b`,
			] },
			{ value: (m) => restWithin(spanMs(m)), lines: [
				String.raw`${OPT_HEAD}(?:only )?works? (?:at most |no more than |only )?once (?:every|in) ${OPT_NUM} ${OPT_UNIT}\b`,
				String.raw`${OPT_HEAD}(?:needs? to |has to |must )?(?:rests?|recharges?|waits?) (?:for )?(?:at least )?${OPT_NUM} ${OPT_UNIT}(?: (?:between|after each|after it fires|after it works|before it works again))?\b`,
			] },
		],
		ask: (ms, asked) => {
			asked.rest = ms;
			return `it will rest ${describeSpan(ms)} after each time it fires`;
		},
		store: (t, { rest }) => {
			if (rest) t.restBetweenMs = rest;
		},
		told: (t) => {
			if (!t.restBetweenMs) return "";
			const left = (t.lastFiredAt ?? 0) + t.restBetweenMs - Date.now();
			return `rests ${describeSpan(t.restBetweenMs)} after it fires${left > 0 ? ` (resting, ${describeSpan(left)} left)` : ""}`;
		},
		popup: [{ id: "rest", label: "this trigger works at most once an hour (rests after each time)", on: "both" }],
	}),
	// v1.85.0 (trigger-builds.ts): "it grows each time", with "… until you wake" / "… forever" for when the
	// count starts over (an hour with no firing if unsaid). The reset alone works too, for a trigger that only
	// counts ("the third time you will also …").
	option({
		kind: "builds", field: "grows", firstStepOnly: true, inRow: true,
		ok: (v) => v === true,
		says: [
			{ value: (m) => ({ grow: true, ...(m[1] ? { reset: /wake/.test(m[1]) ? ("wake" as const) : ("forever" as const) } : {}) }), lines: [
				String.raw`${OPT_HEAD}(?:grows?|builds?(?: up)?|(?:gets?|grows?) (?:a (?:little|bit) )?(?:stronger|deeper|longer)(?: and (?:stronger|deeper|longer))?) (?:each|every) time(?: it fires| you hear it| it is said| i say it)?(?: (until you wake(?: up)?|forever|for good))?\b`,
				String.raw`\b(?:each|every) time (?:it fires |you hear it |i say it )?(?:it|the trigger|this trigger) (?:grows?|builds?|gets? (?:stronger|deeper))(?: (until you wake(?: up)?|forever|for good))?\b`,
			] },
			{ value: { grow: false, reset: "wake" }, lines: [
				String.raw`\b(?:the |its |your )?count (?:resets|starts over|starts again|goes back to (?:zero|nothing)) (?:when|each time|every time|whenever) you wake(?: up)?\b`,
			] },
			{ value: { grow: false, reset: "forever" }, lines: [
				String.raw`\b(?:the |its |your )?count (?:never resets|never starts over|lasts forever|is kept forever)\b`,
				String.raw`\b${OPT_SUBJ} keeps count forever\b`,
			] },
		],
		ask: (v, asked) => {
			const prev = asked.builds;
			asked.builds = { grow: v.grow || !!prev?.grow, ...(v.reset ?? prev?.reset ? { reset: v.reset ?? prev?.reset } : {}) };
			const reset = asked.builds.reset === "wake" ? "the count starts over each time they wake" : asked.builds.reset === "forever" ? "the count never starts over" : "the count starts over after an hour with no firing";
			return v.grow ? `it grows each time it fires: longer and deeper, up to 3 times as long (${reset})` : `${reset}`;
		},
		store: (t, { builds }) => {
			if (!builds) return;
			if (builds.grow) t.grows = true;
			if (!builds.reset) return;
			if (t.grows || t.atCount?.length) t.buildReset = builds.reset;
			else return "Nothing on it counts its firings, so when the count starts over doesn't matter.";
		},
		told: (t, _her, side) => {
			if (!t.grows && !t.atCount?.length) return "";
			const wake = side === "her" ? "you wake" : "they wake";
			const reset = t.buildReset === "wake" ? `starts over when ${wake}` : t.buildReset === "forever" ? "never starts over" : "starts over after a quiet hour";
			const at = t.buildCount ? `, ${t.buildCount} so far` : "";
			return t.grows ? `grows each time (${reset}${at})` : `counts its firings (${reset}${at})`;
		},
		popup: [{ id: "grows", label: "it grows each time", on: "both" }],
	}),
	// v1.77.0: "this trigger only works when whispered". With who may say it (DW): "only I can use it" too is
	// only my whisper. A word trigger's only.
	option({
		kind: "whisperOnly", field: "whisperOnly", firstStepOnly: true, inRow: true,
		ok: (v) => v === true,
		says: [{ value: true, lines: [
			String.raw`${OPT_HEAD}(?:only )?works? (?:only )?(?:when|if) (?:it is |it s |they are |they re )?whispered\b`,
			String.raw`${OPT_HEAD}(?:only )?works? (?:only )?(?:in|as) (?:a )?whispers?\b`,
			String.raw`\bonly (?:when|if) (?:it is |it s )?whispered\b`,
			String.raw`\bonly (?:when|if) (?:i|someone|anyone|it is|they) whispers? (?:it|this|that|the word|the words|those words)(?: to you)?\b`,
			String.raw`\b(?:${OPT_SUBJ}|the word|the words|the phrase) (?:must|has to|needs to) be whispered\b`,
		] }],
		ask: (_v, asked) => {
			asked.whisperOnly = true;
			return "it works only when whispered to them; said aloud it does nothing (a compulsion has no word, so it ignores this)";
		},
		store: (t, { whisperOnly }) => {
			if (whisperOnly && !t.fireOn) t.whisperOnly = true;
		},
		told: (t) => (t.whisperOnly ? "only when whispered" : ""),
		popup: [{ id: "whisper", label: "this trigger only works when whispered", on: "word" }],
	}),
	// v1.87.0 (trigger-moment.ts): "this trigger only works while you kneel", "… at night", "… while you wear
	// your collar". At any other time it does nothing to her. Its planter is told for a word; a compulsion (v1.109.0)
	// stays silent, as kisses and arrivals happen all the time (DW).
	option({
		kind: "moment", field: "moment", firstStepOnly: true, inRow: true,
		ok: isMoment,
		says: momentSays(OPT_ONLY),
		ask: (m, asked) => {
			asked.moment = m;
			return `it works only ${describeMoment(m, "they")}; at any other time it does nothing (you are told so for a trigger word, not for a compulsion)`;
		},
		store: (t, { moment }) => {
			if (moment) t.moment = moment;
		},
		told: (t, _her, side = "hypnotist") => (t.moment ? `only ${describeMoment(t.moment, side === "her" ? "you" : "they")}` : ""),
		popup: [
			{ id: "moment-pose", label: "this trigger only works while you kneel (or are on all fours, your arms are behind your back…)", on: "both" },
			{ id: "moment-time", label: "this trigger only works at night (10pm to 6am on their clock; or in the morning, during the day…)", on: "both" },
			{ id: "moment-worn", label: "this trigger only works while you wear a collar (or are gagged, cannot see, wear anything tagged pet…)", on: "both" },
		],
	}),
	option({
		kind: "scope", field: "scope",
		ok: (v) => TRIGGER_SCOPE_KEYS.includes(v),
		says: [
			{ value: "everyone", lines: [
				String.raw`\b(?:anyone|anybody|everyone|whoever) (?:can|may|could) (?:use|say|fire) (?:it|this|that|this trigger|that trigger|the word|the words|those words)\b`,
				String.raw`\bwhoever says (?:it|this|that|the word|the words|those words)\b`,
				String.raw`\bno matter who says (?:it|this|that|the word|the words|those words)\b`,
				String.raw`\b${OPT_SUBJ} works for (?:anyone|anybody|everyone)\b`,
			] },
			{ value: "owner", lines: [
				String.raw`\byour owner (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`,
			] },
			{ value: "lovers", lines: [
				String.raw`\byour (?:lovers?|partners?) (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`,
			] },
			{ value: "friends", lines: [
				String.raw`\byour friends? (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`,
			] },
			{ value: "hypnotist", lines: [
				String.raw`\bonly (?:i|me) (?:can|may|could) (?:use|say|fire) (?:it|this|that|this trigger|that trigger)\b`,
				String.raw`\b${OPT_SUBJ} (?:only )?works for me(?: alone| only)?\b`,
				String.raw`\bonly (?:from|in) my voice\b`,
				String.raw`\bonly (?:when|if) i say (?:it|this|that|the word|the words|those words)\b`,
			] },
		],
		ask: (scope, asked) => {
			asked.scope = scope;
			return `who can fire it: ${scopeLabel(scope)}`;
		},
		store: (t, { scope }, her) => {
			if (!scope) return;
			t.scope = scope;
			if (scopeIsWider(scope, her.scope)) return `Their settings only allow "${scopeLabel(her.scope)}", so that is who can fire it.`;
		},
		told: (t, her) => (t.scope ? `fired by: ${scopeLabel(scopeWithin(t.scope, her.scope))}` : ""),
		popup: [
			{ id: "anyone", label: "anyone can use it", on: "word" },
			{ id: "only-me", label: "only I can use it", on: "word" },
			{ id: "owner", label: "your owner can use it", on: "word" },
			{ id: "lovers", label: "your lovers can use it", on: "word" },
			{ id: "friends", label: "your friends can use it", on: "word" },
		],
	}),
];

// --- reading a line ------------------------------------------------------------------------------------
const PATTERNS = TRIGGER_OPTIONS.flatMap((o) =>
	o.says.flatMap(({ value, lines }) => lines.map((src) => ({ kind: o.kind, value, pattern: new RegExp(src) }))),
);

/** The first option in a normalised line, and where it was said. `option` is null when the words are an
 * option's but the amount makes no sense ("lasts 0 hours"). */
export function findOption(text: string): { option: TriggerOption | null; match: RegExpExecArray } | null {
	for (const { kind, value, pattern } of PATTERNS) {
		const match = pattern.exec(text);
		if (!match) continue;
		const v = typeof value === "function" ? value(match) : value;
		return { option: v === null ? null : ({ kind, value: v } as TriggerOption), match };
	}
	return null;
}

function optionText(content: string): string {
	return content
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

/** Every option a line asks for, one of each kind: "this trigger works once and lasts 2 hours" (v1.62.0;
 * only the first used to count). */
export function parseTriggerOptions(content: string): TriggerOption[] {
	const found: TriggerOption[] = [];
	let text = optionText(content);
	for (let guard = 0; guard < 8 && text; guard++) {
		const hit = findOption(text);
		if (!hit) break;
		const { option, match } = hit;
		if (option && !found.some((o) => o.kind === option.kind)) found.push(option);
		// "… and lasts 2 hours": still about the trigger, so an "it" stands in for what was cut out.
		text = `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length).replace(/^\s*(?:(?:and|then|so|but)\s+)+/, "it ")}`.replace(/\s+/g, " ").trim();
	}
	return found;
}

/** "…, but only while you kneel" at the end of a compulsion's line (v1.109.0), spelled out as "and this only works
 * while you kneel", which is read as an option; left as it was, the limit was dropped without a word. Anything after
 * "only" that is not a moment ("only when I say it") stays, and so do words in quotes. */
export function spellOutMoment(line: string): string {
	const tail = /[\s,;]*(?:\b(?:but|and)\s+)?\bonly\s+((?:while|when|whenever|if|as long as|at|in|during|by|after)\s[^"“”]*[^"“”'’.!\s])[.!\s]*$/i.exec(line);
	if (!tail) return line;
	const said = `this only works ${tail[1]}`;
	const options = parseTriggerOptions(said);
	return options.length === 1 && options[0].kind === "moment" ? `${line.slice(0, tail.index)} and ${said}` : line;
}

/** The first of them, or null. */
export function parseTriggerOption(content: string): TriggerOption | null {
	return parseTriggerOptions(content)[0] ?? null;
}

// --- using the table -------------------------------------------------------------------------------------
/** Note one option. Returns what the hypnotist is told. */
export function askOption(option: TriggerOption, asked: Asked, act: CompulsionAct | undefined): string {
	return TRIGGER_OPTIONS.find((o) => o.kind === option.kind)!.ask(option.value, asked, act);
}

/** Put everything asked for on the trigger being saved, and say what her settings changed. */
export function storeOptions(t: Trigger, asked: Asked, her: HerLimits, isDrop: boolean): string[] {
	return TRIGGER_OPTIONS.map((o) => o.store(t, asked, her, isDrop)).filter((note): note is string => !!note);
}

/** The trigger's options in words. `row`: only those a one-line row has room for. */
export function optionWords(t: Trigger, her: HerLimits, row = false, side: "hypnotist" | "her" = "hypnotist"): string[] {
	return TRIGGER_OPTIONS.filter((o) => !row || o.inRow).map((o) => o.told(t, her, side)).filter(Boolean);
}

/** A saved trigger, its unusable options dropped. */
export function cleanOptions(t: Trigger): void {
	for (const { field, ok } of TRIGGER_OPTIONS) if (t[field] !== undefined && !ok(t[field])) delete t[field];
}

/** The fields a later step of a chain is fired without. */
export const FIRST_STEP_FIELDS = TRIGGER_OPTIONS.filter((o) => o.firstStepOnly).map((o) => o.field);

/** The popup's option lines for a word trigger or a compulsion. What is typed is the label, without the
 * note in brackets. */
export function optionLines(on: "word" | "compulsion"): { id: string; label: string; phrase: string }[] {
	return TRIGGER_OPTIONS.flatMap((o) => o.popup)
		.filter((l) => l.on === on || l.on === "both")
		.map(({ id, label }) => ({ id, label, phrase: label.replace(/ \(.*\)$/, "") }));
}
