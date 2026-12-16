// The lines that set up, release, remove and strengthen triggers, read into what they ask for. Split
// from voice.ts (v1.63.1). Text in, intent out: nothing here asks who said it, whether she is under, or
// changes anything, so the popup, trigger sets and the tests read lines the way her client does. What is
// done with them is voice.ts's.
//
// The options ("this trigger works once") are in trigger-options.ts, the acts a compulsion can wait for
// in compulsion-acts.ts. Imports nothing from voice.ts.
import { findOption, parseTriggerOption, spanMs, OPT_NUM, OPT_UNIT, type TriggerOption } from "./trigger-options";
import { escapeRegExp } from "./names";
import { normalize, isSelfReferential, playerOwnNames, SAY_TIME_WORDS } from "./voice-common";
import { matchSuggestion, matchBodyPartCommand } from "./voice-suggestions";
import { matchActivityCommand } from "./voice-activities";
import { COMPULSION_ACTS, DEFAULT_ACT_OBJECT } from "./compulsion-acts";
import { ORDINALS } from "./planted";
import { unwrapSaid } from "./must-say";
import { parseClock } from "./clock";
import { matchSeeIllusion } from "./see";
import { matchFeelReal } from "./feel-real";
import { matchPhantomTouch } from "./phantom";
const TRIGGER_START = [
	/\byour trigger (?:word|phrase) is (.+)$/,
	/\bthe trigger (?:word|phrase) is (.+)$/,
	/\byour (?:new )?trigger is (.+)$/,
	/\bwhen (?:i say|you hear) (.+)$/,
];
const TRIGGER_COMMIT = [/\bremember (?:the |this |that )?trigger\b/, /\bthe trigger is set\b/, /\block (?:it |that )?in\b/];
const TRIGGER_CANCEL = [/\b(?:forget|cancel|never mind|nevermind) (?:the |that |this )?trigger\b/];
// An instant drop, recorded into the trigger being planted (v0.90.0). Every form ends in trance or
// "under", never a bare "drop": "drop on your knees" is kneel, and must stay kneel.
// "under" alone, never "under the table": a following object makes it a place, not a trance.
const DROP_INTO = String.raw`(?:straight |right |back |deep |deeply |down )*(?:into (?:a )?(?:deep )?trance|under(?! (?:the|a|an|my|your|his|her|their|it|that|this|there)\b))`;
export const TRIGGER_DROP = [
	new RegExp(String.raw`\byou (?:will |ll )?(?:drop|sink|fall|slip|go) ${DROP_INTO}\b`),
	new RegExp(String.raw`\b(?:it|this|that|this trigger|that trigger|the word|the words) (?:will )?(?:drops?|puts?|sends?|takes?) you ${DROP_INTO}\b`),
];

/** Strip the subject's own name out of a captured phrase.
 *
 * Needed because the name gate requires the name SOMEWHERE in the line, and the phrase is
 * captured to end-of-line — so "your trigger word is sleepy, Missy" would otherwise store
 * the trigger as "sleepy missy" and never fire when the hypnotist just says "sleepy". */
export function cleanPhrase(raw: string): string {
	let phrase = raw.trim();
	for (const name of playerOwnNames()) {
		const n = normalize(String(name));
		if (!n) continue;
		phrase = phrase.replace(new RegExp(`\\b${escapeRegExp(n)}\\b`, "g"), " ");
	}
	return phrase.replace(/\s+/g, " ").trim();
}

// Words a trigger makes the subject say (v0.90.0, Build 5): "Missy, you will say 'I obey'", with an
// optional "three times" for a mantra. Read from the RAW line, not the normalised one — the words
// are spoken back exactly as the hypnotist typed them, capitals and punctuation included.
// "answer"/"reply"/"respond" count only with "with", so "you will answer my questions" stays
// conversation. Nothing-to-say objects ("say nothing", "not a word") are silence, not speech.
const SAY_RAW =
	/\byou(?:\s+will|\s*['‘’ʼ]ll)?\s+(?:say|repeat|recite|(?:answer|reply|respond)\s+with)(?:\s+(?:the\s+words|these\s+words|this))?\s*[,:]?\s+(.+?)\s*$/i;
/** The same clause on NORMALISED text, to split it off a start line. */
export const SAY_NORM = /\byou (?:will |ll )?(?:say|repeat|recite|(?:answer|reply|respond) with)\b/;
const SAY_TIMES = /[\s,.;:]*\b(one|two|three|four|five|\d+)\s+times?[.!]*$|[\s,.;:]*\b(once|twice|thrice)[.!]*$/i;
const NOT_WORDS = /^(?:nothing|anything|a word|not a word|no more|another word|a thing|out loud|aloud)[.!]*$/i;

/** The words, and how many times, from a raw line — or null. Exported for the suite. */
export function parseSayClause(raw: string): { text: string; times: number } | null {
	const match = SAY_RAW.exec(raw);
	if (!match) return null;
	let text = match[1];
	let times = 1;
	const t = SAY_TIMES.exec(text);
	if (t) {
		const word = (t[1] ?? t[2]).toLowerCase();
		times = /^\d+$/.test(word) ? Number(word) : SAY_TIME_WORDS[word] ?? 1;
		text = text.slice(0, t.index);
	}
	text = unwrapSaid(text);
	if (!text || NOT_WORDS.test(text)) return null;
	return { text, times: Math.max(1, Math.min(5, times)) };
}

// Delayed compulsions (trigger overhaul Build 6): a start line that names a CONDITION instead of a
// word. "Missy, five minutes after you wake, you will kneel" · "when Rei comes in, you will kneel"
// · "when I speak, you will say 'yes'". Matched on the digit-keeping normalisation the options use,
// since "5 minutes" must survive. Checked before TRIGGER_START, whose "when you hear (.+)" would
// otherwise read "when you hear Rei's voice" as a trigger word.
// v1.16.12 (DW 2026-11-22): "whenever" / "every time" / "each time" / "any time" start one too,
// and mean it works every time without being told (EVERY_LEAD).
const COND_LEAD = String.raw`(?:whenever|every time|each time|any time|when|as soon as|the moment|once)`;
const EVERY_LEAD = /^\s*(?:whenever|every time|each time|any time)\b/;
// v0.92.4 (DW, 2026-09-26: "after you wake" lines woke her instead of planting). These all plant
// now: "after you wake", "upon waking", "when you awaken", "once you are awake again". Not "on
// waking": "come on, you, wake up" would read as a condition.
const WAKE_VERB = String.raw`(?:you (?:wake(?: up)?|awaken|awake|are (?:wide )?awake(?: again)?|open your eyes|come out of (?:it|trance|the trance|this))|waking(?: up)?|awakening)`;
const WAKE_LEAD = String.raw`(?:${COND_LEAD}|(?:right |just |soon |straight )?after|upon)`;
const COND_WAKE_DELAY = new RegExp(String.raw`\b(?:in |exactly |about |some )?${OPT_NUM} ${OPT_UNIT} after ${WAKE_VERB}\b`);
const COND_WAKE_NOW = new RegExp(String.raw`\b${WAKE_LEAD} ${WAKE_VERB}\b`);
const COND_ARRIVE = new RegExp(
	String.raw`\b${COND_LEAD} ([a-z]+) (?:comes? (?:in|back|here)|arrives?|enters?|walks? in|joins? us|shows? up|gets? here)\b`,
);
const COND_SPEAK = new RegExp(
	String.raw`\b${COND_LEAD} ([a-z]+) (?:speaks?|talks?|says (?:anything|something)|speaks? to you|talks? to you)\b|\b(?:when|as soon as) you hear ([a-z]+) s voice\b`,
);

// "when anyone kisses you, ..." (v1.16.9): something done TO her with a BC activity. The verb list is
// compulsion-acts.ts's; the body part after "your" is not checked. "you" as the doer is no one.
// Clothing (v1.18.0) can also be said with no doer ("whenever you take your top off"): anyone.
const COND_ACTS = COMPULSION_ACTS.map((a) => ({
	key: a.key,
	re: new RegExp(String.raw`\b${COND_LEAD} (?!you\b)([a-z]+) ${a.phrase ?? `${a.verb} ${a.object ?? DEFAULT_ACT_OBJECT}`}\b`),
	anyone: a.anyonePhrase ? new RegExp(String.raw`\b${COND_LEAD} ${a.anyonePhrase}\b`) : null,
}));

/** What a condition line asks for, before the name is resolved against the room. `rest` is what
 * follows the clause ("you will kneel"), lower-cased; "" when the line ends at the clause. */
export type ParsedCondition = (
	| { fireOn: "wake"; delayMs: number; rest: string }
	| { fireOn: "arrive" | "speak"; who: string; rest: string }
	| { fireOn: "act"; who: string; act: string; rest: string }
	| { fireOn: "clock"; minute: number; rest: string }
) & { every?: true };

/** Does this line plant a compulsion that watches a person (arrival or speech)? */
export function personCondition(content: string): boolean {
	const c = parseCondition(content);
	return !!c && c.fireOn !== "wake" && c.fireOn !== "clock";
}

/** The pure half, exported for the suite. */
export function parseCondition(content: string): ParsedCondition | null {
	// normalize, not a bare punctuation strip (v1.36.0): the strip turned "you can't move" into
	// "you can t move", which no suggestion matches, so every compulsion typed with a contraction
	// was refused. normalize expands them first, as every live line already is.
	const text = normalize(content);
	// v1.16.28: the clause must not follow a suggestion on the same line. "you feel nothing when I
	// touch you" is the numbing, not a "when I touch you" compulsion (it started one and swallowed
	// the next lines; found by the UI lab review). Whatever comes before the clause may be a name or
	// "listen", never something that would land on its own.
	const afterSuggestion = (m: RegExpExecArray) => {
		const before = text.slice(0, m.index).trim();
		return !!before && (isRecordableAction(before) || isDeepeningLine(before));
	};
	const after = (m: RegExpExecArray) =>
		text
			.slice(m.index + m[0].length)
			.replace(/^\s*(?:(?:and|then|so)\s+)*/, "")
			.trim();
	let m = COND_WAKE_DELAY.exec(text);
	if (m && !afterSuggestion(m)) {
		const delayMs = spanMs(m);
		return delayMs ? { fireOn: "wake", delayMs, rest: after(m) } : null;
	}
	// "whenever …" means every time (v1.16.12).
	const every = (m: RegExpExecArray) => (EVERY_LEAD.test(m[0]) ? { every: true as const } : {});
	m = COND_WAKE_NOW.exec(text);
	if (m && !afterSuggestion(m)) return { fireOn: "wake", delayMs: 0, rest: after(m), ...every(m) };
	// A time of day on her clock (v1.49.0, clock.ts): "at 9pm, kneel", "every day at 9pm, kneel".
	const clock = parseClock(text);
	if (clock) {
		const cm = { index: clock.index, 0: text.slice(clock.index, clock.index + clock.length) } as unknown as RegExpExecArray;
		// "kneel at 9pm": the clause follows a suggestion, so it is not a compulsion start.
		if (!afterSuggestion(cm) && onlyNameBefore(text.slice(0, clock.index))) return { fireOn: "clock", minute: clock.minute, rest: after(cm), ...(clock.every ? { every: true as const } : {}) };
	}
	m = COND_ARRIVE.exec(text);
	if (m && !afterSuggestion(m)) return { fireOn: "arrive", who: m[1], rest: after(m), ...every(m) };
	m = COND_SPEAK.exec(text);
	if (m && !afterSuggestion(m)) return { fireOn: "speak", who: m[1] ?? m[2], rest: after(m), ...every(m) };
	for (const a of COND_ACTS) {
		m = a.re.exec(text);
		if (m && !afterSuggestion(m)) return { fireOn: "act", who: m[1], act: a.key, rest: after(m), ...every(m) };
		m = a.anyone?.exec(text) ?? null;
		if (m && !afterSuggestion(m)) return { fireOn: "act", who: "anyone", act: a.key, rest: after(m), ...every(m) };
	}
	return null;
}

/** Nothing before a clock clause but her name and a filler word or two (v1.49.0): "Missy, see you
 * tomorrow at 9pm" is chat, not a compulsion, and must not start a recording. */
function onlyNameBefore(before: string): boolean {
	let b = ` ${before} `;
	for (const n of playerOwnNames()) {
		const w = normalize(String(n));
		if (w) b = b.split(` ${w} `).join(" ");
	}
	// One word may be left: a name or nickname she goes by that ECHS does not know.
	return b.replace(/\b(?:listen|now|and|so|then|okay|ok|remember|from now on|good girl|good boy|pet)\b/g, " ").trim().split(" ").filter(Boolean).length <= 1;
}

/** A pause in a raw line: punctuation, a dash, or a joining "and" / "then". */
const PAUSE = /[,;:.!?]+\s*|\s[-–—]+\s|\s(?:and|then)\s/g;

/** Is this, on its own, something that would be recorded into a trigger? */
function isRecordableAction(text: string): boolean {
	return !!matchFeelReal(text) || !!matchSeeIllusion(text) || !!matchPhantomTouch(text) || !!matchActivityCommand(text) || !!matchSuggestion(text) || !!matchBodyPartCommand(text);
}

/** Split a start line's raw capture at the first pause after which an action follows. `start` is
 * the TRIGGER_START pattern that matched; it is run again on the raw, lower-cased line so the
 * capture keeps its punctuation. Returns null when there is no such pause. */
function splitStartAtAction(content: string, start: RegExp): { head: string; rest: string } | null {
	const raw = content.toLowerCase().replace(/[‘’ʼ]/g, "'");
	const m = start.exec(raw);
	if (!m) return null;
	const captured = m[1];
	PAUSE.lastIndex = 0;
	let p: RegExpExecArray | null;
	while ((p = PAUSE.exec(captured))) {
		const head = captured.slice(0, p.index).trim();
		const rest = captured.slice(p.index + p[0].length).replace(/^\s*(?:(?:and|then)\s+)*/, "").trim();
		// A deepening is split off too, though a trigger cannot hold one, so the phrase is not
		// polluted with it ("silver bell sink deeper") and the hypnotist is told why (v0.95.0).
		if (head && rest && (isRecordableAction(rest) || isDeepeningLine(rest))) return { head, rest };
	}
	return null;
}

export type TriggerControl =
	| { kind: "condition"; condition: ParsedCondition }
	| { kind: "say"; text: string; times: number }
	/** `drop` when the start line carried its own drop clause ("when you hear X, you will drop
	 * into trance"): the phrase is X, and the drop is recorded straight away.
	 *
	 * `rest`: an action said on the same line after a pause ("when you hear X, kneel"), raw, to be
	 * recorded as if said on its own line (v0.92.0). */
	| { kind: "start"; phrase: string; drop?: boolean; say?: { text: string; times: number }; rest?: string }
	| { kind: "drop" }
	| { kind: "commit" }
	| { kind: "cancel" }
	| { kind: "option"; option: TriggerOption }
	| null;

/** The pure half of trigger-control parsing: text in, intent out. Split from the handler
 * so the phrase capture and name-stripping — the fiddly part — can be tested without a
 * live session, exactly like matchSuggestion. */
export function parseTriggerControl(content: string): TriggerControl {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return null;
	if (TRIGGER_CANCEL.some((p) => p.test(text))) return { kind: "cancel" };
	if (TRIGGER_COMMIT.some((p) => p.test(text))) return { kind: "commit" };
	// A condition first (v1.16.12): a line that starts a compulsion and also says "this trigger works
	// every time" is a compulsion with an option, not an option on nothing.
	const condition = parseCondition(content);
	if (condition) return { kind: "condition", condition };
	const option = parseTriggerOption(content);
	if (option) return { kind: "option", option };
	for (const pattern of TRIGGER_START) {
		const match = pattern.exec(text);
		if (!match) continue;
		// "when you hear sleepy time, you will drop into trance": the start pattern captures to the
		// end of the line, so the drop clause would become part of the phrase. Split it off.
		const captured = match[1];
		// "when you hear X, you will say Y": the same split, for words to say. The words come from
		// the RAW line, since they are spoken back verbatim.
		const sayAt = SAY_NORM.exec(captured);
		if (sayAt && sayAt.index > 0) {
			const say = parseSayClause(content);
			if (say) {
				const head = captured.slice(0, sayAt.index).replace(/(?:\s+(?:and|then|so))+\s*$/, "");
				return { kind: "start", phrase: cleanPhrase(head), say };
			}
		}
		for (const drop of TRIGGER_DROP) {
			const d = drop.exec(captured);
			if (d && d.index > 0) {
				// "...is ember glow and you will drop": the joining word is not part of the phrase.
				const head = captured.slice(0, d.index).replace(/(?:\s+(?:and|then|so))+\s*$/, "");
				return { kind: "start", phrase: cleanPhrase(head), drop: true };
			}
		}
		// Any other action said on the same line, after a PAUSE: "when you hear ember glow, touch
		// your breasts three times" (DW, 2026-09-26 — it planted the whole line as the word). Split
		// only where the hypnotist actually paused, so a phrase with no pause in it keeps its old
		// meaning. Read from the raw line: the pause marks and "3 times" live there.
		const split = splitStartAtAction(content, pattern);
		if (split) return { kind: "start", phrase: cleanPhrase(normalize(split.head)), rest: split.rest };
		return { kind: "start", phrase: cleanPhrase(captured) };
	}
	if (TRIGGER_DROP.some((p) => p.test(text))) return { kind: "drop" };
	if (SAY_NORM.test(text)) {
		const say = parseSayClause(content);
		if (say) return { kind: "say", ...say };
	}
	return null;
}

/** What a line does in planting a trigger, read the way her client reads it (v1.26.0, for recording
 * a trigger set on the HYPNOTIST's client, trigger-sets.ts). `text` has her name already taken out.
 * `acts`: the line gives the trigger something to do. Null: not part of planting. Pure: nothing here
 * reads a session, a recording or the room. */
export type PlantingLine =
	| { kind: "start"; phrase: string; acts: boolean }
	| { kind: "condition"; person: boolean; acts: boolean }
	| { kind: "option" | "commit" | "cancel" }
	| { kind: "action" };
export function classifyPlantingLine(text: string): PlantingLine | null {
	const parsed = parseTriggerControl(text);
	if (parsed) {
		if (parsed.kind === "start") return { kind: "start", phrase: parsed.phrase, acts: !!(parsed.rest || parsed.drop || parsed.say) };
		if (parsed.kind === "condition") {
			const c = parsed.condition;
			return { kind: "condition", person: c.fireOn !== "wake", acts: !!takeOptions(c.rest, text).rest };
		}
		if (parsed.kind === "say" || parsed.kind === "drop") return { kind: "action" };
		return { kind: parsed.kind };
	}
	// Raw, as isTriggerSetupLine hands the same matchers the line.
	return normalize(text) && isRecordableAction(text) ? { kind: "action" } : null;
}

/** Options said inside a condition line ("…, this trigger works every time"), taken out of the rest
 * (normalised) and out of the raw line (words to say are read from it), and returned (v1.16.12). */
export function takeOptions(rest: string, raw: string): { rest: string; raw: string; options: TriggerOption[] } {
	const options: TriggerOption[] = [];
	for (let guard = 0; guard < 5 && rest; guard++) {
		const found = findOption(rest);
		if (!found) break;
		const { option, match: m } = found;
		if (option) options.push(option);
		const words = m[0].trim().split(" ").filter(Boolean);
		if (words.length) raw = raw.replace(new RegExp(String.raw`(?:[\s,;:.!?-]*\b(?:and|then|so)\b)?[\s,;:.!?-]*${words.join(String.raw`[^a-z0-9]+`)}[\s,;:.!?-]*`, "i"), " ");
		rest = (rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length))
			.replace(/\s+/g, " ")
			.replace(/(?:\s*\b(?:and|then|so)\b)+\s*$/, "")
			.trim();
	}
	return { rest, raw, options };
}

// Releasing a trigger by name: "Missy, you are released from frozen".
//
// This exists so that general release wording doesn't have to work outside a trance. A
// trigger fires out of trance, so something must be able to undo it out of trance — but
// making every release phrase work there meant ordinary hypnosis wording kept operating on
// someone who wasn't under. Naming the trigger is narrow, needs knowledge of the phrase
// (which only the hypnotist has), and undoes exactly what that trigger applied.
export const TRIGGER_RELEASE = [
	/\byou are released from (.+)$/,
	/\bi release you from (.+)$/,
	/\brelease (?:the )?trigger (.+)$/,
];

// Releasing compulsions (v1.16.10; DW 2026-11-22). A compulsion has no word to name, so it is
// released as "the compulsion": every compulsion the speaker planted that is holding her lets go,
// and stays planted. Checked before the word release, which would read "the compulsion" as a word.
const COMPULSION_WORDS = String.raw`(?:(?:the|your|that|this|those|these|all|every|of|my)\s+)*compulsions?\b`;
export const COMPULSION_RELEASE = [
	new RegExp(String.raw`\byou are (?:now )?released from ${COMPULSION_WORDS}`),
	new RegExp(String.raw`\bi release you from ${COMPULSION_WORDS}`),
	new RegExp(String.raw`\brelease ${COMPULSION_WORDS}`),
];

// One compulsion by its number (v1.19.6, DW 2026-11-26: two compulsions on blindfolds, "and there
// is currently not a way to remove one without removing them all"). Numbered as the hypnotist's lists
// show them: their compulsions in the planted list, in order (compulsionNumbers in planted.ts).
// Spoken as an ordinal, "forget the second compulsion", which an older ECHS leaves alone (it would
// read "forget compulsion 2" as all of them). A digit, "compulsion 2", works here too. Checked before
// the all-of-them wording, which would otherwise take it.
const ORDINAL_RE = ORDINALS.join("|");
const COMPULSION_NO_SPOKEN = {
	release: new RegExp(String.raw`\b(?:you are (?:now )?released from|i release you from|release) (?:the |your |that |my )?(${ORDINAL_RE}) compulsion\b`),
	forget: new RegExp(String.raw`\b(?:forget|remove|erase|delete) (?:the |your |that |my )?(${ORDINAL_RE}) compulsion\b`),
};
// normalize() drops digits, so the digit form is read from the line as typed.
const COMPULSION_NO_DIGIT = /\b(released from|release you from|release|forget|remove|erase|delete)\s+(?:the\s+|your\s+|that\s+|my\s+)?compulsion\s*(?:number\s*|no\.?\s*|#\s*)?(\d{1,2})\b/;

/** Pure: "forget the second compulsion" / "you are released from compulsion 2", or null. */
export function parseNumberedCompulsion(content: string): { verb: "release" | "forget"; n: number } | null {
	const text = normalize(content);
	if (!text) return null;
	for (const verb of ["release", "forget"] as const) {
		const m = COMPULSION_NO_SPOKEN[verb].exec(text);
		if (m) return { verb, n: ORDINALS.indexOf(m[1]) + 1 };
	}
	const d = COMPULSION_NO_DIGIT.exec(content.toLowerCase());
	if (d && Number(d[2]) > 0) return { verb: /^release/.test(d[1]) ? "release" : "forget", n: Number(d[2]) };
	return null;
}

/** Pure: "you are released from the compulsion" and its kin. */
export function isCompulsionReleaseLine(content: string): boolean {
	const text = normalize(content);
	return !!text && COMPULSION_RELEASE.some((p) => p.test(text));
}

export function isTriggerReleaseLine(content: string): boolean {
	const text = normalize(content);
	return !!text && (TRIGGER_RELEASE.some((p) => p.test(text)) || COMPULSION_RELEASE.some((p) => p.test(text)));
}

// --- The hypnotist removing a trigger they planted (v1.3.0, DW 2026-11-02) ---------------------
// Release undoes what a trigger is doing now; this deletes it, so it never fires again. Until now
// only the subject could (`/echs forgettrigger`), so a hypnotist who regretted one, or whose
// "when anyone comes in" kept going off, had no way to take it back.
//
// ONLY THE ONE WHO PLANTED IT. Releasing is open to anyone her scope lets fire it, because undoing
// can't hurt her; deleting is wiping out someone else's work, which is theirs alone (DW's call).
// No trance needed: taking a trigger away can only help her, and making the hypnotist put her
// under again just to remove it would be the wrong way round. Her name is needed, as for anything
// spoken to her that changes what is in her. A trigger holding her lets go first, then goes.
const TRIGGER_REMOVE_ALL = [
	/\b(?:forget|remove|erase|delete) (?:every|all) (?:of )?(?:the |my |your )?triggers?\b/,
];
/** "forget your compulsions" (v1.16.10): every compulsion the speaker planted, word triggers kept. */
const TRIGGER_REMOVE_COMPULSIONS = new RegExp(String.raw`\b(?:forget|remove|erase|delete) ${COMPULSION_WORDS}`);
const TRIGGER_REMOVE = [
	/\b(?:forget|remove|erase|delete) (?:the |that |your )?trigger (?:word |phrase )?(.+)$/,
	/\bthe trigger (.+?) is gone(?: now)?$/,
];
/** Only a removal when it names one of their triggers: "I take back what I said" is conversation. */
const TRIGGER_TAKE_BACK = /\bi take back (?:the |that |your )?(?:trigger (?:word |phrase )?)?(.+)$/;

export type TriggerRemoval = { kind: "all" } | { kind: "compulsions" } | { kind: "compulsion"; n: number } | { kind: "one"; phrase: string; soft?: boolean } | null;

/** Pure: what removal, if any, this line asks for. A captured phrase that is only her name ("forget
 * the trigger, Missy") is no removal, so it can still cancel a trigger being set up. */
export function parseTriggerRemoval(content: string): TriggerRemoval {
	const text = normalize(content);
	if (!text) return null;
	if (TRIGGER_REMOVE_ALL.some((p) => p.test(text))) return { kind: "all" };
	const numbered = parseNumberedCompulsion(content);
	if (numbered?.verb === "forget") return { kind: "compulsion", n: numbered.n };
	if (TRIGGER_REMOVE_COMPULSIONS.test(text)) return { kind: "compulsions" };
	for (const pattern of TRIGGER_REMOVE) {
		const match = pattern.exec(text);
		if (!match) continue;
		const phrase = cleanPhrase(match[1]);
		if (phrase) return { kind: "one", phrase };
	}
	const back = TRIGGER_TAKE_BACK.exec(text);
	const backPhrase = back ? cleanPhrase(back[1]) : "";
	if (backPhrase) return { kind: "one", phrase: backPhrase, soft: true };
	return null;
}

/** A removal line that must never go on to fire the word it names. The soft "I take back" form
 * is left out: it is only a removal when it matched. */
export function isTriggerRemovalLine(content: string): boolean {
	const parsed = parseTriggerRemoval(content);
	return parsed !== null && !(parsed.kind === "one" && parsed.soft);
}

export const REINFORCE = [
	/\b(?:that|the|your) triggers? (?:will |)(?:holds?|stays?|remains?|settles? deeper)\b/,
	/\breinforce (?:that|the|your) triggers?\b/,
	/\b(?:that|the|your) triggers? (?:is|are) (?:stronger|deeper) now\b/,
	/\blet (?:that|the|your) triggers? (?:settle|sink) deeper\b/,
];

/** Pure: is this the reinforcing wording? For the popup's suite. */
export function isReinforceLine(content: string): boolean {
	return REINFORCE.some((p) => p.test(normalize(content)));
}

// --- "Sink deeper" (v0.95.0, DW 2026-09-26, from job.md) --------------------------------------
// One tier deeper mid-trance; session.tryDeepen() decides, from her settings, whether it may and
// whether it takes. Every outcome is said to the hypnotist (rule 5), in bands only, never the tier.
const DEEPEN = [
	/\b(?:sink|go|drop|fall|sleep|relax|slip|drift|let go|melt|float) (?:down )?(?:even |much |a little |a bit |further and |ever )?deeper\b/,
	/\bdeeper and deeper\b/,
	/\bdeeper (?:down )?(?:into|in) (?:trance|the trance|sleep)\b/,
];
const DEEPEN_NEGATED =
	/\b(?:do not|don t|dont|never|not|no|cannot|can t)\s+(?:(?:sink|go|drop|fall|sleep|relax|slip|drift|let go|melt|float)\s+(?:any\s+)?)?deeper\b/;

export function isDeepeningLine(content: string): boolean {
	const text = normalize(content);
	return DEEPEN.some((p) => p.test(text)) && !DEEPEN_NEGATED.test(text);
}
