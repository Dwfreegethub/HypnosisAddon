// What someone ELSE does, as the cue of a compulsion (v1.102.0, DW job18 item 15): "whenever Rei kneels, …", "when
// your owner orgasms, …", "whenever Rei is gagged, …", "whenever Rei kisses Zed, …", "whenever anyone spanks Rei, …".
// The words: reading them and putting them back. their-watch.ts sees it happen.
//
// It must be about someone named (or "I", her owner, a lover), or a busy room sets it off all the time.
//
// `seen` is what is kept, and what an event is compared with:
//   "pose:kneel"                a pose they come into (pose-states.ts)
//   "worn:gagged" "unworn:…"    something they come to have on, or are rid of (worn-states.ts)
//   "cloth:undress"             a garment coming off or going on (a clothing act of compulsion-acts.ts)
//   "orgasm"
//   "does:kiss" "done:kiss"     an activity they do to someone, or that is done to them (compulsion-acts.ts)
// A leaf but for other leaves.

import { actMatches, compulsionAct, COMPULSION_ACTS } from "./compulsion-acts";
import { BODY_PARTS } from "./body-parts";

export interface TheirAsk {
	who: string;
	seen: string;
	/** Who they do it to, or who does it to them: a name, "me", "anyone", "yourself" for themselves. */
	other?: string;
	part?: string;
}
export interface TheirClause {
	index: number;
	length: number;
	asks: TheirAsk;
}

const P = "(?:my|his|her|their|its)";
const HANDS = "(?:arms?|hands?|wrists?)";
const IS = "(?:is|am|are|gets?|s)";
const BACK = `behind ${P} back`;
/** Each state: what asks for it, and how it is said of someone ("kneels") or of you ("kneel"). {p}: their. */
const STATES: { seen: string; re: string; third: string; base: string }[] = [
	{ seen: "pose:kneel", re: `(?:kneels?(?: down)?|(?:drops?|falls?|sinks?|gets?|goes|go) (?:down )?(?:to|on|onto) ${P} knees|${IS} (?:kneeling|on ${P} knees))`, third: "kneels", base: "kneel" },
	{ seen: "pose:allfours", re: `(?:(?:gets?|goes|go|drops?|${IS}) (?:down )?on (?:all fours|${P} hands and knees)|crawls?)`, third: "gets on all fours", base: "get on all fours" },
	{ seen: "pose:stand", re: "(?:stands?(?: up)?|gets? up|rises?|is standing)", third: "stands up", base: "stand up" },
	{ seen: "pose:hogtied", re: `(?:${IS} hogtied)`, third: "is hogtied", base: "are hogtied" },
	{ seen: "pose:legs-spread", re: `(?:(?:spreads?|opens?|parts?) ${P} (?:legs|knees|thighs))`, third: "spreads {p} legs", base: "spread {p} legs" },
	{ seen: "pose:legs-closed", re: `(?:(?:closes?|crosses|cross) ${P} (?:legs|knees|thighs)|presses? ${P} legs together)`, third: "closes {p} legs", base: "close {p} legs" },
	{ seen: "pose:arms-back", re: `(?:(?:puts?|holds?|clasps?|crosses) ${P} ${HANDS} ${BACK})`, third: "puts {p} arms behind {p} back", base: "put {p} arms behind {p} back" },
	{ seen: "pose:arms-up", re: `(?:(?:raises?|lifts?) ${P} (?:arms|hands)|puts? ${P} ${HANDS} (?:up|over ${P} head|above ${P} head))`, third: "raises {p} arms", base: "raise {p} arms" },
	{ seen: "pose:arms-out", re: `(?:(?:holds?|spreads?|stretches) ${P} arms(?: out)?(?: wide)?)`, third: "holds {p} arms out", base: "hold {p} arms out" },
	{ seen: "pose:arms-down", re: `(?:(?:lowers?|drops?) ${P} ${HANDS}|puts? ${P} ${HANDS} down)`, third: "lowers {p} arms", base: "lower {p} arms" },
	{ seen: "orgasm", re: "(?:cums?|climax(?:es)?|orgasms?|(?:has|have) (?:an? |another )?(?:orgasm|climax)|comes?(?! (?:back|in|into|here|to|out|over|down|up|with|across|along|closer|near|and|online|on ?line|off|home|by|around|round)\\b))", third: "orgasms", base: "orgasm" },
	{ seen: "unworn:gagged", re: `(?:${IS} (?:ungagged|no longer gagged)|s gag (?:comes|is taken) off)`, third: "is ungagged", base: "are ungagged" },
	{ seen: "worn:gagged", re: `(?:${IS} gagged)`, third: "is gagged", base: "are gagged" },
	{ seen: "unworn:blind", re: `(?:can see again|s (?:blindfold|hood) (?:comes|is taken) off)`, third: "can see again", base: "can see again" },
	{ seen: "worn:blind", re: `(?:${IS} (?:blindfolded|hooded|blinded)|cannot see)`, third: "is blindfolded", base: "are blindfolded" },
	{ seen: "unworn:hands", re: `(?:${IS} (?:untied|unbound|uncuffed|set free|freed)|s (?:hands|arms|wrists) are (?:free|freed|untied))`, third: "is untied", base: "are untied" },
	{ seen: "worn:hands", re: `(?:${IS} (?:tied(?: up)?|bound(?: up)?|cuffed|restrained)|s (?:hands|arms|wrists) are (?:tied|bound|cuffed))`, third: "is tied up", base: "are tied up" },
	{ seen: "worn:leashed", re: `(?:${IS} (?:leashed|(?:put )?on a leash))`, third: "is leashed", base: "are leashed" },
	{ seen: "worn:caged", re: `(?:${IS} (?:caged|(?:put|locked) in (?:a|the) (?:cage|box|crate)))`, third: "is caged", base: "are caged" },
	{ seen: "worn:chaste", re: `(?:${IS} (?:locked |put )?in chastity)`, third: "is locked in chastity", base: "are locked in chastity" },
	{ seen: "worn:plugged", re: `(?:${IS} plugged)`, third: "is plugged", base: "are plugged" },
	{ seen: "worn:collar", re: `(?:${IS} collared)`, third: "is collared", base: "are collared" },
	{ seen: "cloth:off-top", re: `(?:takes? ${P} (?:top|shirt|blouse|dress|jacket|coat) off|takes? off ${P} (?:top|shirt|blouse|dress|jacket|coat))`, third: "takes {p} top off", base: "take {p} top off" },
	{ seen: "cloth:off-bra", re: `(?:takes? ${P} bra off|takes? off ${P} bra)`, third: "takes {p} bra off", base: "take {p} bra off" },
	{ seen: "cloth:off-panties", re: `(?:takes? ${P} (?:panties|underwear) off|takes? off ${P} (?:panties|underwear))`, third: "takes {p} panties off", base: "take {p} panties off" },
	{ seen: "cloth:undress", re: `(?:undress(?:es)?|strips?(?! (?:for|me|you|[a-z]+ (?:naked|bare))\\b)|${IS} (?:undressed|stripped)|takes? ${P} clothes off|takes? off ${P} clothes)(?: naked)?`, third: "undresses", base: "undress" },
	{ seen: "cloth:dress", re: `(?:${IS} dressed|dress(?:es)?(?: up)?|puts? ${P} clothes on|puts? on ${P} clothes)`, third: "gets dressed", base: "get dressed" },
];

/** What someone else puts on the one it is about: "whenever anyone gags Rei". */
const DONE_STATES: [string, string][] = [
	["worn:gagged", "gags?"],
	["worn:blind", "(?:blindfolds?|hoods?)"],
	["unworn:hands", "(?:unties|untie|frees?|unbinds?)"],
	["worn:hands", "(?:ties|tie|binds?|cuffs?|restrains?)"],
	["worn:leashed", "leash(?:es)?"],
	["worn:collar", "collars?"],
	["worn:plugged", "plugs?"],
	["cloth:undress", "(?:undress(?:es)?|strips?)"],
];

const NOBODY = String.raw`(?!(?:you|your|yours|yourself|it|this|that|these|those|he|she|they|we|there|what|who|the|a|an|my|his|her|their|its|our|him|them|us|to|on|in|at|for|with|and|or|no|not|up|down|all|some|any|one|then|so)\b)`;
const SUBJ = String.raw`(your (?:owner|lover)|${NOBODY}[a-z]+)`;
const SELF = "(?:myself|himself|herself|themselves|themself|itself)";
const WHOM = String.raw`(your (?:owner|lover)|(?!${SELF}\b)${NOBODY}[a-z]+)(?: else)?`;
const PART = `(${Object.keys(BODY_PARTS).join("|")})`;
const ANY = /^(?:anyone|anybody|someone|somebody|everyone|everybody)$/;
/** Acts one person does to another with an activity. "Sucks a strap-on" is the plain "sucks" here. */
const DEEDS = COMPULSION_ACTS.filter((a) => !a.items && !a.clothes && !a.pose && a.key !== "suck");

/** Every clause about someone else's doing in a normalised line. `lead`: "when", "whenever" and the like. */
export function* readTheirs(text: string, lead: string): Generator<TheirClause> {
	const find = (re: string) => new RegExp(String.raw`\b${lead} ${SUBJ} ${re}`).exec(text);
	const found = (m: RegExpExecArray, asks: TheirAsk): TheirClause => ({ index: m.index, length: m[0].length, asks });
	// Named first, or it would be read as someone doing it: "anyone spanks Rei" is about Rei.
	const deed = (m: RegExpExecArray, key: string, whom: string, part?: string): TheirClause => {
		const p = part && BODY_PARTS[part] ? { part } : {};
		if (ANY.test(m[1]) && whom !== "yourself" && !ANY.test(whom)) return found(m, { who: whom, seen: `done:${key}`, other: "anyone", ...p });
		return found(m, { who: m[1], seen: `does:${key}`, other: whom, ...p });
	};
	for (const a of DEEDS) {
		const verb = `(?:${a.verb})`;
		let m = find(`${verb} ${SELF}(?: on (?:the|${P}) ${PART})?\\b`);
		if (m) yield deed(m, a.key, "yourself", m[2]);
		m = find(`${verb} my ${PART}\\b`);
		// "Whenever I pat my thigh" is a gesture (the emote kind).
		if (m && m[1] !== "i") yield deed(m, a.key, "me", m[2]);
		m = find(`${verb} (?:his|her|their) (?:own )?${PART}\\b`);
		if (m) yield deed(m, a.key, "yourself", m[2]);
		m = find(`${verb} ${WHOM} s ${PART}\\b`);
		if (m) yield deed(m, a.key, m[2], m[3]);
		m = find(`${verb} ${WHOM}(?! s\\b)(?: on (?:the|his|her|their|my) ${PART})?\\b`);
		if (m) yield deed(m, a.key, m[2], m[3]);
	}
	for (const [seen, verb] of DONE_STATES) {
		const m = find(`${verb} ${WHOM}(?! s\\b)(?: up| naked| bare)?\\b`);
		// "Whenever Rei undresses, kneel": nothing says whom, so it is Rei undressing (below).
		if (m && seen === "cloth:undress" && !ANY.test(m[1])) continue;
		// Who did it can't be told from what they then have on, so only "anyone" may be said to.
		if (m && !ANY.test(m[2])) yield found(m, { who: ANY.test(m[1]) ? m[2] : "", seen });
	}
	for (const s of STATES) {
		const m = find(`${s.re}\\b`);
		if (m) yield found(m, { who: m[1], seen: s.seen });
	}
}

export function isSeen(v: unknown): boolean {
	if (typeof v !== "string") return false;
	if (STATES.some((s) => s.seen === v)) return true;
	const m = /^(?:does|done):(.+)$/.exec(v);
	return !!m && DEEDS.some((a) => a.key === m[1]);
}

/** Is this event what it waits for? An event is `pose:kneel`, `orgasm`, `worn:gagged`, a clothing event, or
 * `does:Kiss` / `done:Kiss` with where it landed. */
export function seenMatches(seen: string | undefined, part: string | undefined, event: string, group?: string): boolean {
	if (!seen) return false;
	const cloth = /^cloth:(.+)$/.exec(seen);
	if (cloth) return /^(?:off|on):/.test(event) && actMatches(cloth[1], event);
	const deed = /^(does|done):(.+)$/.exec(seen);
	if (!deed) return seen === event;
	const did = /^(does|done):(.+)$/.exec(event);
	if (!did || did[1] !== deed[1] || !actMatches(deed[2], did[2])) return false;
	return !part || (!!group && (BODY_PARTS[part] ?? []).includes(group));
}

/** "when Rei kneels", "when you kiss Zed's neck". `base`: the verb goes with "you". `other` is in words. */
export function theirWords(c: { seen?: string; actPart?: string; otherName?: string }, who: string, base: boolean, other: string): string {
	const state = STATES.find((s) => s.seen === c.seen);
	if (state) return `when ${who} ${(base ? state.base : state.third).replace(/\{p\}/g, base ? "your" : "their")}`;
	const [, how, key] = /^(does|done):(.+)$/.exec(c.seen ?? "") ?? [];
	const act = compulsionAct(key);
	if (!act) return `when ${who} does something`;
	const [doer, whom] = how === "done" ? ["anyone", who] : [who, c.otherName === "@self" ? (base ? "yourself" : "themselves") : other];
	const own = whom === "you" ? "your" : /^(?:yourself|themselves)$/.test(whom) ? (whom === "yourself" ? "your" : "their") : `${whom}'s`;
	const words = how === "does" && base ? act.base : act.label;
	return `when ${doer} ${/\byour\b/.test(words) ? words.replace(/\byour\b/, own) : words.replace(/\byou\b/, c.actPart ? `${own} ${c.actPart}` : whom)}`;
}

/** The popup's picks, said as the hypnotist ("I"). */
export const THEIR_STATE_PICKS = STATES.filter((s) => !/^(?:un)?worn:/.test(s.seen)).map((s) => s.base.replace(/\{p\}/g, "my"));
export const THEIR_WORN_PICKS = STATES.filter((s) => /^(?:un)?worn:/.test(s.seen)).map((s) => s.base.replace(/^are /, "am "));
export const THEIR_DEED_PICKS = DEEDS.map((a) => (/\byour\b/.test(a.base) ? a.base.replace(/\byour\b/, "anyone's") : a.base.replace(/\byou\b/, "anyone")));
