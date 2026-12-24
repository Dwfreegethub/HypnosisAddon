// What can set off a compulsion: waking, someone arriving or speaking, something done to her, a time of
// day, and her own doing: coming into a room, an orgasm, a word she says (v1.76.0) (one table since v1.64.0). Each entry is the whole of one kind: the lines that ask for it, what is
// kept on the trigger and how a save is checked, its words, what sets it off, and its lines in the popup.
// trigger-words.ts, trigger-conditions.ts, trigger-record.ts, voice.ts, storage.ts and popup-triggers.ts
// read the table.
//
// A new kind is an entry here, what it asks for in `Asks`, its fields on Trigger (storage.ts), and a
// sample in test/compulsion-kinds.mjs. There are two sorts:
//   - set off by a PERSON (`person`): call fireEventCompulsions in voice.ts when it happens;
//   - set off by TIME (`state`): the 5 s poll in voice.ts asks, and nothing else is needed;
//   - set off by HER OWN DOING (`own`): call fireOwnCompulsions in voice.ts when she does it.
// Something she has on ("whenever you can't see") is a `state` kind too: a new thing to have on is an entry in
// worn-states.ts, not here.
// For a new thing done TO her, see compulsion-acts.ts instead: that is an act, not a kind.
//
// A leaf but for other leaves: storage.ts imports it.

import { compulsionAct, actMatches, compulsionActList, poseActList, COMPULSION_ACTS, COMPULSION_ACT_KEYS, DEFAULT_ACT_OBJECT } from "./compulsion-acts";
import { BODY_PARTS } from "./body-parts";
import { clockState, describeClock, nextSlot, parseClock, CLOCK_LATE_MS } from "./clock";
import { OPT_NUM, OPT_UNIT, spanMs } from "./trigger-options";
import { describeSpan } from "./words";
import { describeWorn, isWornKey, readWorn, wornNow, WORN_LIST } from "./worn-states";
import { isSeen, readTheirs, seenMatches, theirWords, THEIR_DEED_PICKS, THEIR_STATE_PICKS, THEIR_WORN_PICKS } from "./their-doings";
import type { Trigger } from "./storage";
import type { TriggerLine } from "./popup-triggers";

/** What a line asks for, per kind, before a name is looked up in the room. */
interface Asks {
	wake: { delayMs: number };
	clock: { minute: number };
	/** v1.94.0 (DW job18 item 6): "every 20 minutes, …"; `ms` 0 with `few` for "every few minutes" / "every so often". */
	often: { ms: number; few?: "few" | "often" };
	arrive: { who: string };
	/** v1.93.0 (DW job18 item 5): someone leaving the room (BC's ServerLeave or ServerDisconnect). */
	leave: { who: string };
	speak: { who: string };
	/** `part` (v1.68.2, DW job17 17b): "when anyone kisses your neck" waits for a kiss on the neck. */
	act: { who: string; act: string; part?: string };
	/** v1.76.0 (DW job17 item 6): her coming into a room, any ("") or one by name. */
	enter: { room: string };
	/** v1.76.0: her own orgasm, a real one (not resisted or ruined), as the "until you orgasm" cue. */
	orgasm: {};
	/** v1.76.0: a word (up to three) she says in chat or a whisper; never OOC, never a line said for her. */
	say: { word: string };
	/** v1.95.0 (DW job18 item 7): she logs in, or comes back to the keyboard after being away. */
	back: { how: "login" | "away" };
	/** v1.79.0 (DW job17 item 10): a gesture someone emotes, as kept ("snap ~ fingers", "ring the bell",
	 * "whistle"; "~" is the doer's own "my/their"). */
	/** v1.97.0 (DW job18 item 8): something SHE does with a BC activity: "whenever you kiss anyone",
	 * "… kiss Rei's neck", "… touch yourself". `whom` as said; "yourself" is herself. */
	does: { whom: string; act: string; part?: string; sometimes?: true };
	emote: { who: string; gesture: string };
	/** v1.102.0 (DW job18 item 15): something someone else does, or that happens to them (their-doings.ts). */
	theirs: { who: string; seen: string; other?: string; part?: string };
	/** v1.100.0 (DW job18 item 14): she struggles, any way there is (struggle-watch.ts). */
	struggle: {};
	/** v1.82.0 (DW job17 item 13): something she has on, worn-states.ts: a state ("blind"), "tag:pet" or
	 * "item:leather collar"; `off`: when it comes off. */
	worn: { worn: string; off: boolean };
}
export type CompulsionKind = keyof Asks;
/** The kinds she sets off herself, but for "does" (voice.ts noteOwnAct, which has its own limits). */
export type OwnKind = "enter" | "orgasm" | "struggle" | "say" | "back";
/** The kinds a person sets off. */
export type PersonKind = { [K in CompulsionKind]: Asks[K] extends { who: string } ? K : never }[CompulsionKind];

/** A condition line as read. `rest` is what follows the clause ("you will kneel"), lower-cased; "" when
 * the line ends there. `every`: it works every time without being told ("whenever …", "every day"). */
export type ParsedCondition = { [K in CompulsionKind]: { fireOn: K } & Asks[K] & { rest: string; every?: true; sometimes?: true; nthTime?: number } }[CompulsionKind];

/** What a compulsion waits for, as it is kept on the trigger (storage.ts says what each field is).
 * `gate`: a reaction, switched on by the word trigger with that key (v1.16.13). */
export type TriggerCondition = { fireOn: CompulsionKind } & Pick<Trigger, "delayMs" | "clockMinute" | "oftenMs" | "oftenFew" | "watchName" | "watchMember" | "act" | "actPart" | "sometimes" | "nthTime" | "roomName" | "sayWord" | "backHow" | "emote" | "worn" | "wornOff" | "gate" | "seen" | "otherName" | "otherMember">;

/** Where a clause was found in a line, and what it asks for. Null: the words are this kind's but make no
 * sense ("0 minutes after you wake"), so the line is no condition at all. */
interface Clause<K extends CompulsionKind> {
	index: number;
	length: number;
	asks: Asks[K] | null;
	every?: boolean;
}

/** How a condition is put in words. */
interface Teller {
	/** Who is being told: the hypnotist, about "they", or she herself. */
	subject: "they" | "you";
	/** The one it waits for: "anyone", "Rei", "you", "the one who set it". */
	who: string;
	/** That one is the hypnotist being told, so the verb goes with "you". */
	toDoer: boolean;
	/** Who that one does it to, for someone else's doing (v1.102.0). */
	other?: string;
}

interface KindDef<K extends CompulsionKind> {
	kind: K;
	/** Where it is kept on the trigger, and a saved value that is any good. Anything else is dropped on load. */
	fields: { [F in keyof Trigger]?: (value: any) => boolean };
	/** Every place a normalised line may ask for it, likeliest first. The caller leaves out a clause that
	 * follows a suggestion ("you feel nothing when I touch you"). */
	read: (text: string) => Generator<Clause<K>>;
	/** Common in chat: only read when nothing but her name comes before it. */
	startsLine?: true;
	/** The clause has the words that wake her in it, so a line that could not be kept must not go on to be
	 * read as "wake up". */
	soundsLikeWaking?: true;
	/** What is kept from what was asked. A person is looked up by the caller. */
	keep: (asks: Asks[K]) => Partial<TriggerCondition>;
	/** "5 minutes after they wake", "when Rei comes in". */
	says: (c: TriggerCondition, to: Teller) => string;
	/** The popup's lines for it. */
	popup: TriggerLine[];

	// --- set off by a person ---
	/** A person sets it off, named or anyone. So it can be a reaction of a word, and its line is read whole
	 * (the name in it is not who is spoken to). */
	person?: true;
	/** Is this what it waits for? Absent: the kind says it all. For her own doing, `activity` is the room's
	 * name or the line she said. */
	matches?: (t: Trigger, activity: string, group?: string) => boolean;
	/** She can set it off herself. */
	byHerself?: (t: Trigger) => boolean;
	/** How long it rests after going off. */
	restMs?: number;

	// --- set off by her own doing ---
	/** She sets it off herself, no one else: voice.ts fireOwnCompulsions. */
	own?: true;

	// --- set off by time ---
	/** Asked every 5 seconds. "missed": its time went by while it could not go off. */
	state?: (t: Trigger, now: number) => "wait" | "due" | "missed";
	/** It is going off, or was missed: wait for the next time. */
	next?: (t: Trigger, now: number) => void;
	/** In her list: "due in 5 minutes", or "" when there is nothing to say. */
	left?: (t: Trigger, now: number) => string;
	/** It has just been planted. */
	begin?: (t: Trigger, now: number) => void;
	/** She has woken. True when that started its clock. */
	wake?: (t: Trigger, now: number) => boolean;
	/** The safeword takes it out of her (rule 2): nothing that waited for her to wake goes off after it. */
	endsWithSafeword?: true;
}
const kindOf = <K extends CompulsionKind>(def: KindDef<K>): KindDef<K> => def;

/** What each "worn" compulsion last saw her have on, and when it last went off (v1.82.0). Not saved: a reload
 * starts from what she has on then. */
const wornWas = new Map<string, boolean>();
const wornFiredAt = new Map<string, number>();
/** So a blindfold flicked on and off can't set it off over and over. */
const WORN_REST_MS = 15_000;

/** The longest "after you wake" an installer may ask for. */
const MAX_WAKE_DELAY_MS = 86_400_000;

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
// "Every 20 minutes, …" (v1.94.0, DW job18 item 6). DW: their number, never under 2 minutes; with no number
// a fresh pick each time. A stored due time, asked by the 5 s poll like the clock: not while she is under
// (it waits), and a time long gone by (offline, a long trance) is skipped, never made up in a burst.
export const OFTEN_MIN_MS = 2 * 60_000;
const OFTEN_MAX_MS = 7 * 86_400_000;
const OFTEN_RANGES = { few: [3, 5], often: [15, 30] } as const;
const COND_OFTEN_NUM = new RegExp(String.raw`\bevery ${OPT_NUM} ${OPT_UNIT}\b`);
const COND_OFTEN_ONE = /\bevery (minute|hour)\b/;
const COND_OFTEN_FEW = /\bevery (?:few|couple of|several) minutes\b/;
const COND_OFTEN_SO = /\b(?:every so often|(?:every )?now and (?:then|again)|from time to time|once in a while)\b/;
/** The wait before the next one, in ms. */
export function oftenWaitMs(t: { oftenMs?: number; oftenFew?: "few" | "often" }, rand: () => number = Math.random): number {
	if (t.oftenMs) return t.oftenMs;
	const [lo, hi] = OFTEN_RANGES[t.oftenFew ?? "few"];
	return Math.round((lo + rand() * (hi - lo)) * 60_000);
}
function oftenWords(c: { oftenMs?: number; oftenFew?: "few" | "often" }): string {
	if (c.oftenMs) return `every ${describeSpan(c.oftenMs)}`;
	return c.oftenFew === "often" ? "every so often" : "every few minutes";
}
const COND_WAKE_NOW = new RegExp(String.raw`\b${WAKE_LEAD} ${WAKE_VERB}\b`);
// She logs in, or comes back from being away (v1.95.0, DW job18 item 7).
const COND_LOGIN = new RegExp(String.raw`\b${COND_LEAD} you (?:log (?:in|on|back in|back on)|sign (?:in|on)|come online|get online|are online)\b`);
const COND_BACK = new RegExp(
	String.raw`\b${COND_LEAD} you (?:(?:come|get) back (?:to (?:the|your) (?:keyboard|computer|screen|desk)|from (?:being )?(?:away|afk))|are (?:back (?:at|to) (?:the|your) (?:keyboard|computer|screen|desk)|no longer (?:away|afk))|return to (?:the|your) (?:keyboard|computer|screen|desk))\b`,
);
// Who a person kind waits for (v1.93.0, DW job18 item 5): a name, "I", "anyone", or her owner or a lover
// ("your owner", "your lover"), which trigger-conditions.ts resolveWatch keeps as "@owner" / "@lover".
export const WHO = String.raw`(your (?:owner|lover)|[a-z]+)`;
const COND_ARRIVE = new RegExp(
	String.raw`\b${COND_LEAD} ${WHO} (?:comes? (?:in|back|here)|arrives?|enters?|walks? in|joins? us|shows? up|gets? here)\b`,
);
const COND_LEAVE = new RegExp(
	String.raw`\b${COND_LEAD} ${WHO} (?:leaves?(?: the room| us)?|walks? out|steps? out|goes away|is gone|has gone|logs? (?:off|out)|disconnects?)\b`,
);
const COND_SPEAK = new RegExp(
	String.raw`\b${COND_LEAD} ${WHO} (?:speaks?|talks?|says (?:anything|something)|speaks? to you|talks? to you)\b|\b(?:when|as soon as) you hear ${WHO} s voice\b`,
);

// "when anyone kisses you, ..." (v1.16.9): something done TO her with a BC activity. The verb list is
// compulsion-acts.ts's; the body part after "your" is kept (v1.68.2, partOf). "you" as the doer is no one.
// Clothing (v1.18.0) can also be said with no doer ("whenever you take your top off"): anyone.
// "Whenever Rei kneels, you will …" has no comma left by now: that "you" starts what she does (v1.102.0).
const NOT_NEXT = String.raw`(?<!\byou(?= (?:will|must|shall|should|are|cannot)\b))`;
const COND_ACTS = COMPULSION_ACTS.map((a) => ({
	key: a.key,
	re: new RegExp(String.raw`\b${COND_LEAD} (?!you\b)${WHO} ${a.phrase ?? `${a.verb} ${a.object ?? DEFAULT_ACT_OBJECT}`}\b${NOT_NEXT}`),
	anyone: a.anyonePhrase ? new RegExp(String.raw`\b${COND_LEAD} ${a.anyonePhrase}\b`) : null,
}));

// --- something she does to someone, or to herself (v1.97.0, DW job18 item 8) -------------------------
// "Whenever you kiss anyone", "when you spank Rei", "sometimes when you touch yourself". DW: "anyone" is never
// herself, and "yourself" is never anyone else. The same acts as "when anyone … you", but only what she can DO
// with an activity: no items, clothes or poses.
export const SELF_WATCH = "@self";
export const DOES_ACTS = COMPULSION_ACTS.filter((a) => !a.items && !a.clothes && !a.pose);
/** Her own activities that touch nothing (R134 Female3DCG, TargetSelf): no "touch yourself". */
const NO_TOUCH = /^(?:MoanGag\w*|ChewItem|SpitOutGag|Struggle\w*|Nod|Wiggle|SipItem|EatItem|Whisper)$/;
const PART_WORD = `(${Object.keys(BODY_PARTS).join("|")})`;
const DOES_LEAD = String.raw`\b(?:(sometimes|occasionally) )?${COND_LEAD} you (?:(sometimes|occasionally) )?`;
const WHOM = String.raw`(your (?:owner|lover)|(?!(?:your|yourself|my)\b)[a-z]+)(?: else)?`;
const STRAP_WORDS = String.raw`(?:strap ?on|strap|dildo|cock|dick|penis)`;
const COND_DOES = DOES_ACTS.map((a) => {
	const re = (tail: string) => new RegExp(`${DOES_LEAD}(?:${a.verb}) ${tail}\\b`);
	// "Suck Rei's strap-on" is that act and no other; "suck Rei" is the plain one after it on the list.
	const strap = a.key === "suck";
	return {
		key: a.key,
		self: strap ? null : re(String.raw`(?:yourself(?: on (?:the|your) ${PART_WORD})?|your (?:own )?${PART_WORD})`),
		mine: re(strap ? `my ${STRAP_WORDS}` : "my ([a-z]+)"),
		theirs: re(strap ? `${WHOM} s ${STRAP_WORDS}` : `${WHOM} s ([a-z]+)`),
		plain: strap ? null : re(String.raw`${WHOM}(?: on (?:the|their|his|her|my) ${PART_WORD})?`),
	};
});
/** What an act is without who it is done to: "kiss", "do anything to". */
const doing = (key: string | undefined) => (compulsionAct(key)?.base ?? "touch you").replace(/ you(?:r .*)?$/, "");
/** An act with who it is done to: "kiss anyone", "suck Rei's strap-on". */
const doingTo = (key: string, whom: string) =>
	key === "suck" ? `suck ${possessive(whom)} strap-on` : key === "pull" ? `pull ${possessive(whom)} hair` : `${doing(key)} ${whom}`;
const possessive = (whom: string) => (whom === "you" ? "your" : `${whom}'s`);
const isPart = (w: string | undefined): w is string => !!w && !!BODY_PARTS[w];

/** Did she do what this waits for? `groups`: where it landed, by BC's names for it. Who to is asked apart. */
export function doesMatches(t: Pick<Trigger, "act" | "actPart" | "watchName">, activity: string, groups: string[]): boolean {
	if (!actMatches(t.act, activity)) return false;
	if (t.watchName === SELF_WATCH && NO_TOUCH.test(activity)) return false;
	return !t.actPart || groups.some((g) => (BODY_PARTS[t.actPart!] ?? []).includes(g));
}
/** Could one act of hers be both of these? Who to is asked apart. */
export function doesOverlap(a: Pick<Trigger, "act" | "actPart">, b: Pick<Trigger, "act" | "actPart">): boolean {
	const A = compulsionAct(a.act)?.activities ?? [], B = compulsionAct(b.act)?.activities ?? [];
	if (A.length && B.length && !A.some((x) => B.includes(x))) return false;
	if (!a.actPart || !b.actPart) return true;
	return (BODY_PARTS[a.actPart] ?? []).some((g) => (BODY_PARTS[b.actPart!] ?? []).includes(g));
}

// --- her own doing (v1.76.0) ---------------------------------------------------------------------
// Read on the normalised line (no punctuation), so what a room or word is runs up to "you will …" or
// the end of the line: "whenever you enter the dungeon, you will kneel".
const UNTIL_REST = String.raw`(?= you (?:will|must|shall|are|feel|cannot|can|have|need|may|get|go|kneel|sink|drop)\b|$)`;
const ENTER_VERB = String.raw`you (?:enter|come into|walk into|go into|step into|get into|arrive in|join)`;
const COND_ENTER_ANY = new RegExp(String.raw`\b${COND_LEAD} ${ENTER_VERB} (?:(?:a|any|the|another|a new|every|each) (?:chat )?rooms?|rooms)\b(?! (?:called|named)\b)`);
const COND_ENTER_NAMED = new RegExp(String.raw`\b${COND_LEAD} ${ENTER_VERB} (?:the room |a room )?(?:called |named )?([a-z0-9][a-z0-9 ]*?)${UNTIL_REST}`);
const COND_ORGASM = new RegExp(
	String.raw`\b${COND_LEAD} you (?:cum|climax|orgasm|have (?:an |your )?(?:orgasm|climax)|come(?! (?:back|in|into|here|to|out|over|down|up|with|across|along|closer|near|and|online|on ?line)\b))\b`,
);
// Struggling (v1.100.0): the activities, the mini-game and the chat room one are all the same cue. "Struggle to
// speak" is not one of them, nor is getting out of bed.
const HER_BONDS = String.raw`(?:it|them|these|those|(?:your|the|my|these|those) (?:own )?(?:[a-z]+ )?(?:bonds?|bindings?|bondage|restraints?|ropes?|cuffs?|chains?|straps?|shackles?|manacles?|ties|knots|gag|collar|harness|corset|armbinder|straitjacket|belt|locks?|hood|blindfold|mask|mittens?|cage|stocks|cross|bed|frame|suit|box))`;
const COND_STRUGGLE = new RegExp(
	String.raw`\b${COND_LEAD} you (?:(?:start|begin|are|try) (?:to )?)?(?:` +
		[
			String.raw`struggl(?:e|ing) to (?:get|break|be) (?:free|loose|out(?: of ${HER_BONDS})?)`,
			String.raw`struggl(?:e|ing) to escape(?: ${HER_BONDS})?`,
			String.raw`(?:struggl(?:e|ing)(?! to\b)|thrash(?:ing)?(?: (?:around|about))?)(?: (?:against|in|with|out of|from|at) (?:me|${HER_BONDS}))?`,
			String.raw`(?:fight(?:ing)?(?: against)?|pull(?:ing)? (?:at|against)|test(?:ing)?|escap(?:e|ing)(?: from)?) ${HER_BONDS}`,
			String.raw`(?<=try to )(?:escape|(?:get|break|wriggle|slip) (?:free|loose|out(?: of ${HER_BONDS}|(?! of\b)))|remove ${HER_BONDS}|(?:take|get) ${HER_BONDS} off)`,
		].join("|") +
		String.raw`)\b`,
);
const COND_SAY = new RegExp(String.raw`\b${COND_LEAD} you (?:say|utter|use the words?|speak the words?) (?:the words? |the phrase )?([a-z0-9][a-z0-9 ]*?)${UNTIL_REST}`);
/** What a room or a word may not be: it names nothing ("when you join us", "whenever you say anything"). */
const NOT_A_NAME = /^(?:us|me|them|him|her|it|this|that|here|there|someone|anyone|something|anything|a word|words?|so|my name|nothing|you)$/;

/** Letters, digits and single spaces, lower case: "Missy's" is "missys". */
export const wordKey = (s: string) => String(s ?? "").toLowerCase().replace(/[‘’ʼ']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/** A room's name as compared, with no "the" in front: "The Dungeon" is "dungeon". */
export const roomKey = (s: string) => wordKey(s).replace(/^the /, "");
/** Is `word` in what she said, whole ("no" is not in "know"), a plural or possessive allowed? */
export function saidWord(line: string, word: string): boolean {
	const key = wordKey(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return !!key && new RegExp(`(?:^| )${key}(?:e?s)?(?= |$)`).test(wordKey(line));
}
/** "dungeon" reads "Dungeon". */
const titled = (s: string) => s.replace(/(^|\s)([a-z])/g, (_m, sp: string, ch: string) => sp + ch.toUpperCase());
const MAX_OWN_WORDS = 40;

// --- a gesture someone emotes (v1.79.0; DW job17 item 10: "*snaps her fingers*") ------------------------
// DW: any gesture the hypnotist names. "whenever I snap my fingers", "when anyone rings the bell", "when Rei
// whistles". Read after every other kind (the table's last), so arriving, speaking and touches keep their
// lines. The gesture is a verb and what follows "my/their/the/a" (one word), or one of the single gestures.
// It fires on an emote (or *words in stars* in a chat line) with the same words in the same order:
// "snaps her fingers loudly" has "snap … finger" in it.
const NOT_GESTURE = String.raw`(?:says?|tells?|calls?|uses?|enters?|joins?|leaves?|is|are|was|were|has|have|had|gives?|puts?|takes?|gets?|wears?|wants?|needs?|sees?|hears?|does|do|did|makes?|lets?|loses?|changes?|comes?|goes?|speaks?|talks?|asks?|orders?|tries|try|says)`;
const COND_EMOTE_OBJ = new RegExp(String.raw`\b${COND_LEAD} (?!you\b)${WHO} (?!${NOT_GESTURE}\b)([a-z]+) (my|his|her|their|the|a|an) ([a-z]+)\b`);
const BARE_GESTURES = String.raw`(?:snaps?|claps?|whistles?|winks?|nods?|giggles?|laughs?|smiles?|grins?|smirks?|sighs?|purrs?|growls?|hums?|bows?|curtsies|curtsys?|curtseys?|waves?|points?|shush(?:es)?|coughs?|clicks?|chuckles?|blows? a kiss)`;
const COND_EMOTE_BARE = new RegExp(String.raw`\b${COND_LEAD} (?!you\b)${WHO} (${BARE_GESTURES})\b`);
const EMOTE_FILLER = /^(?:my|his|her|their|your|its|the|a|an|our)$/;

/** A word as compared: "snaps" "snap", "touches" "touch", "fingers" "finger", "curtsies" "curtsy". */
export function gestureStem(w: string): string {
	if (/[^aeiou]ies$/.test(w)) return w.slice(0, -3) + "y";
	if (/(?:sh|ch|x|z|ss)es$/.test(w)) return w.slice(0, -2);
	if (w.length > 3 && /[^su]s$/.test(w)) return w.slice(0, -1);
	return w;
}
/** The words compared, in order, with "my/their/the" left out. */
export const gestureWords = (text: string) => wordKey(text).split(" ").filter((w) => w && w !== "~" && !EMOTE_FILLER.test(w)).map(gestureStem);
/** A gesture as kept, from what was said: the verb's base, "~" for the doer's own. */
function keptGesture(verb: string, det = "", obj = ""): string {
	const base = gestureStem(verb);
	if (!obj) return base;
	return `${base} ${/^(?:my|his|her|their)$/.test(det) ? "~" : det} ${obj}`;
}
/** "snap" "snaps", "touch" "touches", "curtsy" "curtsies". */
const third = (v: string) => (/[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : /(?:sh|ch|x|z|s)$/.test(v) ? `${v}es` : `${v}s`);
/** Does an emote's text have the gesture's words in it, in order? */
export function emoteMatches(gesture: string, text: string): boolean {
	const want = gestureWords(gesture);
	if (!want.length) return false;
	let i = 0;
	for (const w of gestureWords(text)) if (w === want[i] && ++i === want.length) return true;
	return false;
}
/** What in a line is emoted: an emote whole, or the *words in stars* of a chat line. "" for none. */
export function emotedText(type: string, text: string): string {
	if (type === "Emote") return String(text ?? "").replace(/^\*+|\*+$/g, "");
	if (type !== "Chat" && type !== "Whisper") return "";
	return [...String(text ?? "").matchAll(/\*([^*]+)\*?/g)].map((m) => m[1]).join(" ");
}

/** The body part a touch names ("kisses your neck" -> "neck"), for a touch with the plain object only:
 * an item, a garment, a pose, or an act with its own object ("pulls your hair") says it already. */
function partOf(key: string, said: string): { part?: string } {
	const a = COMPULSION_ACTS.find((x) => x.key === key);
	// "pulls your hair": the part is the act's own words, not one said on top.
	if (!a || a.items || a.clothes || a.pose || a.object || /\byour\b/.test(a.label)) return {};
	const part = /\byour ([a-z]+)$/.exec(said.trim())?.[1];
	return part && BODY_PARTS[part] ? { part } : {};
}

function* clause<K extends CompulsionKind>(re: RegExp, text: string, asks: (m: RegExpExecArray) => Asks[K] | null, always = false): Generator<Clause<K>> {
	const m = re.exec(text);
	if (m) yield { index: m.index, length: m[0].length, asks: asks(m), every: always || EVERY_LEAD.test(m[0]) };
}

const isPositive = (v: unknown) => typeof v === "number" && v > 0;
const WATCHED = { watchName: (v: unknown) => typeof v === "string", watchMember: (v: unknown) => typeof v === "number" };
/** `words` is what an act entry says: one that comes up in the popup with a list to pick from. */
const pick = (from: typeof COMPULSION_ACTS, lead: string, words = (a: (typeof COMPULSION_ACTS)[number]) => a.label) =>
	from.map((a) => ({ label: words(a), phrase: `${lead} ${words(a)}, ` }));

/** Tried in this order, and shown in it in the popup. */
export const COMPULSION_KINDS: KindDef<any>[] = [
	kindOf({
		kind: "wake",
		fields: { delayMs: (v) => typeof v === "number" && v >= 0, dueAt: isPositive },
		*read(text) {
			yield* clause<"wake">(COND_WAKE_DELAY, text, (m) => {
				const delayMs = spanMs(m);
				return delayMs ? { delayMs } : null;
			});
			yield* clause<"wake">(COND_WAKE_NOW, text, () => ({ delayMs: 0 }));
		},
		soundsLikeWaking: true,
		keep: ({ delayMs }) => ({ delayMs: Math.min(delayMs, MAX_WAKE_DELAY_MS) }),
		says: (c, { subject }) => (c.delayMs ? `${describeSpan(c.delayMs)} after ${subject} wake` : `the moment ${subject} wake`),
		popup: [
			{ id: "after-wake", label: "five minutes after you wake, …", phrase: "five minutes after you wake, ", finish: "what they will do", sample: "five minutes after you wake, you will kneel" },
			{ id: "on-wake", label: "when you open your eyes, …", phrase: "when you open your eyes, ", finish: "what they will do", sample: "when you open your eyes, you will kneel" },
		],
		// A stored time, not a timer, so it outlives the page and the trance, and runs on while she is
		// logged out (DW, 2026-09-25).
		wake: (t, now) => {
			if (t.dueAt) return false;
			t.dueAt = now + (t.delayMs ?? 0);
			return true;
		},
		state: (t, now) => (t.dueAt && t.dueAt <= now ? "due" : "wait"),
		// An every-time one goes back to waiting for the next wake; a one-time one is used up by firing.
		next: (t) => {
			if (!t.oneShot) delete t.dueAt;
		},
		left: (t, now) => (!t.dueAt ? "" : t.dueAt > now ? `due in ${describeSpan(t.dueAt - now)}` : "due now"),
		endsWithSafeword: true,
	}),
	// A time of day on her clock (v1.49.0, clock.ts): "at 9pm, kneel", "every day at 9pm, kneel".
	kindOf({
		kind: "clock",
		fields: { clockMinute: (v) => Number.isInteger(v) && v >= 0 && v < 1440, clockFrom: isPositive },
		*read(text) {
			const c = parseClock(text);
			if (c) yield { index: c.index, length: c.length, asks: { minute: c.minute }, every: c.every };
		},
		startsLine: true,
		keep: ({ minute }) => ({ clockMinute: minute }),
		says: (c, { subject }) => `at ${describeClock(c.clockMinute ?? 0)}${subject === "they" ? " their time" : ""}`,
		popup: [
			{ id: "clock", label: "at 9pm, … (their own clock; \"every day at 9pm\" repeats)", phrase: "at 9pm, ", finish: "what they will do, at that time on their clock", sample: "at 9pm, you will kneel" },
		],
		begin: (t, now) => {
			t.clockFrom = now;
		},
		// DW: up to an hour late, else skipped that day. A one-time one is then used up, an every-day one
		// waits for tomorrow.
		state: (t, now) => {
			if (t.clockMinute === undefined) return "wait";
			const { kind } = clockState(t.clockMinute, t.clockFrom ?? t.installedAt, now);
			return kind === "fire" ? "due" : kind;
		},
		next: (t, now) => {
			t.clockFrom = clockState(t.clockMinute!, t.clockFrom ?? t.installedAt, now).slot;
		},
		left: (t, now) => {
			if (t.clockMinute === undefined) return "";
			const left = nextSlot(t.clockMinute, Math.max(t.clockFrom ?? 0, now - CLOCK_LATE_MS)) - now;
			return left > 0 ? `next in ${describeSpan(left)}` : "due now";
		},
	}),
	kindOf({
		kind: "often",
		fields: {
			oftenMs: (v) => typeof v === "number" && v >= OFTEN_MIN_MS && v <= OFTEN_MAX_MS,
			oftenFew: (v) => v === "few" || v === "often",
			oftenNext: isPositive,
		},
		*read(text) {
			yield* clause<"often">(COND_OFTEN_NUM, text, (m) => {
				const ms = spanMs(m);
				return ms ? { ms: Math.max(OFTEN_MIN_MS, Math.min(OFTEN_MAX_MS, ms)) } : null;
			}, true);
			yield* clause<"often">(COND_OFTEN_ONE, text, (m) => ({ ms: m[1] === "hour" ? 3_600_000 : OFTEN_MIN_MS }), true);
			yield* clause<"often">(COND_OFTEN_FEW, text, () => ({ ms: 0, few: "few" }), true);
			yield* clause<"often">(COND_OFTEN_SO, text, () => ({ ms: 0, few: "often" }), true);
		},
		startsLine: true,
		keep: ({ ms, few }) => (ms ? { oftenMs: ms } : { oftenFew: few ?? "few" }),
		says: (c) => oftenWords(c),
		popup: [
			{ id: "often", label: "every 20 minutes, … (repeats; never under 2 minutes)", phrase: "every 20 minutes, ", finish: "what they will do. \"Every few minutes\" or \"every so often\" picks a fresh wait each time", sample: "every 20 minutes, you will kneel" },
		],
		begin: (t, now) => {
			t.oftenNext = now + oftenWaitMs(t);
		},
		// Due when its time comes; skipped, not made up, once it is later than one more wait.
		state: (t, now) => {
			if (!t.oftenNext) return "wait";
			if (now < t.oftenNext) return "wait";
			const longest = t.oftenMs ?? OFTEN_RANGES[t.oftenFew ?? "few"][1] * 60_000;
			return now - t.oftenNext > Math.max(longest, 10 * 60_000) ? "missed" : "due";
		},
		next: (t, now) => {
			t.oftenNext = now + oftenWaitMs(t);
		},
		left: (t, now) => (!t.oftenNext ? "" : t.oftenNext > now ? `next in ${describeSpan(t.oftenNext - now)}` : "due now"),
	}),
	// Her own doing (v1.76.0, DW job17 item 6): she sets these off herself, so no one's name is in them.
	// Before "arrive", whose "when you come in" names no one.
	kindOf({
		kind: "enter",
		fields: { roomName: (v) => typeof v === "string" && !!v && v.length <= MAX_OWN_WORDS },
		*read(text) {
			yield* clause<"enter">(COND_ENTER_ANY, text, () => ({ room: "" }));
			yield* clause<"enter">(COND_ENTER_NAMED, text, (m) => {
				const room = roomKey(m[1]);
				return room && room.length <= MAX_OWN_WORDS && !NOT_A_NAME.test(room) ? { room } : null;
			});
		},
		keep: ({ room }) => (room ? { roomName: room } : {}),
		says: (c, { subject }) => `when ${subject} enter ${c.roomName ? `the room "${titled(c.roomName)}"` : "a room"}`,
		popup: [
			{
				id: "enter",
				label: "whenever you enter a room, … (or name one: \"whenever you enter the Dungeon, …\")",
				phrase: "whenever you enter a room, ",
				finish: "what they will do. Name a room in place of \"a room\" if you like. Not when they reconnect to the room they were in",
				sample: "whenever you enter a room, you will kneel",
			},
		],
		own: true,
		matches: (t, room) => !t.roomName || roomKey(room) === t.roomName,
	}),
	kindOf({
		kind: "orgasm",
		fields: {},
		read: (text) => clause<"orgasm">(COND_ORGASM, text, () => ({})),
		keep: () => ({}),
		says: (_c, { subject }) => `when ${subject} orgasm`,
		popup: [
			{
				id: "orgasm",
				label: "whenever you orgasm, … (a real one, not resisted or ruined)",
				phrase: "whenever you orgasm, ",
				finish: "what they will do",
				sample: "whenever you orgasm, you will kneel",
			},
		],
		own: true,
		// So "whenever you orgasm, cum for me" can't run on and on.
		restMs: 60_000,
	}),
	kindOf({
		kind: "struggle",
		fields: {},
		read: (text) => clause<"struggle">(COND_STRUGGLE, text, () => ({})),
		keep: () => ({}),
		says: (_c, { subject }) => `when ${subject} struggle`,
		popup: [
			{
				id: "struggle",
				label: "whenever you struggle, … (or thrash, or try to get something off)",
				phrase: "whenever you struggle, ",
				finish: "what they will do. Any way of struggling counts, lock picking too; not taking off what they simply can. About every 30 seconds while they keep at it",
				sample: "whenever you struggle, you will kneel",
			},
		],
		own: true,
		restMs: 15_000,
	}),
	kindOf({
		kind: "say",
		fields: { sayWord: (v) => typeof v === "string" && !!wordKey(v) && v.length <= MAX_OWN_WORDS },
		read: (text) =>
			clause<"say">(COND_SAY, text, (m) => {
				const word = wordKey(m[1].replace(/ (?:to (?:me|anyone|someone|them)|aloud|out loud|again)$/, ""));
				return word && word.length <= MAX_OWN_WORDS && word.split(" ").length <= 3 && !NOT_A_NAME.test(word) ? { word } : null;
			}),
		keep: ({ word }) => ({ sayWord: word }),
		says: (c, { subject }) => `when ${subject} say "${c.sayWord}"`,
		popup: [
			{
				id: "say",
				label: "whenever you say …, … (a word, or up to three; in chat or a whisper, never OOC)",
				phrase: "whenever you say ",
				finish: "the word, then what they will do",
				sample: "whenever you say no, you will kneel",
			},
		],
		own: true,
		matches: (t, line) => !!t.sayWord && saidWord(line, t.sayWord),
		restMs: 15_000,
	}),
	kindOf({
		kind: "back",
		fields: { backHow: (v) => v === "login" || v === "away" },
		*read(text) {
			yield* clause<"back">(COND_LOGIN, text, () => ({ how: "login" }));
			yield* clause<"back">(COND_BACK, text, () => ({ how: "away" }));
		},
		keep: ({ how }) => ({ backHow: how }),
		says: (c, { subject }) => (c.backHow === "login" ? `when ${subject} log in` : `when ${subject} come back to the keyboard`),
		popup: [
			{ id: "login", label: "whenever you log in, … (after 5 minutes or more offline)", phrase: "whenever you log in, ", finish: "what they will do, in the first room they are in", sample: "whenever you log in, you will kneel" },
			{ id: "back-away", label: "when you come back to the keyboard, … (after 10 minutes away)", phrase: "when you come back to the keyboard, ", finish: "what they will do", sample: "when you come back to the keyboard, you will kneel" },
		],
		own: true,
		matches: (t, how) => t.backHow === how,
	}),
	kindOf({
		kind: "arrive",
		fields: WATCHED,
		read: (text) => clause<"arrive">(COND_ARRIVE, text, (m) => ({ who: m[1] })),
		keep: () => ({}),
		says: (_c, { who }) => `when ${who} comes in`,
		popup: [{ id: "arrive", label: "when … comes in, …", phrase: "when ", finish: "who (a name, anyone, your owner), then comes in, then what they will do", sample: "when Rei comes in, you will kneel" }],
		person: true,
	}),
	kindOf({
		kind: "leave",
		fields: WATCHED,
		read: (text) => clause<"leave">(COND_LEAVE, text, (m) => ({ who: m[1] })),
		keep: () => ({}),
		says: (_c, { who, toDoer }) => `when ${who} ${toDoer ? "leave" : "leaves"}`,
		popup: [{ id: "leave", label: "when … leaves, …", phrase: "when ", finish: "who (a name, anyone, your owner), then leaves, then what they will do", sample: "when your owner leaves, you will kneel" }],
		person: true,
	}),
	kindOf({
		kind: "speak",
		fields: WATCHED,
		read: (text) => clause<"speak">(COND_SPEAK, text, (m) => ({ who: m[1] ?? m[2] })),
		keep: () => ({}),
		says: (_c, { who }) => `when ${who} speaks`,
		popup: [{ id: "speak", label: "when I speak, …", phrase: "when I speak, ", finish: "what they will do", sample: "when I speak, you will kneel" }],
		person: true,
	}),
	kindOf({
		kind: "act",
		fields: { ...WATCHED, act: (v) => COMPULSION_ACT_KEYS.includes(v), actPart: (v) => typeof v === "string" && !!BODY_PARTS[v] },
		*read(text) {
			for (const a of COND_ACTS) {
				yield* clause<"act">(a.re, text, (m) => ({ who: m[1], act: a.key, ...partOf(a.key, m[0]) }));
				if (a.anyone) yield* clause<"act">(a.anyone, text, () => ({ who: "anyone", act: a.key }));
			}
		},
		keep: ({ act, part }) => ({ act, ...(part ? { actPart: part } : {}) }),
		says: (c, { who, subject, toDoer }) => {
			const act = compulsionAct(c.act);
			// A pose (v1.19.7) by anyone reads as hers: "when you kneel", "when they kneel".
			if (act?.pose && c.watchName === "*") {
				return `when ${subject === "they" ? act.pose.self.replace(/\byou\b/g, "they").replace(/\byour\b/g, "their") : act.pose.self}`;
			}
			let words = act ? (toDoer ? act.base : act.label) : "does something to you";
			if (c.actPart) words = words.replace(/\byou$/, `your ${c.actPart}`);
			return `when ${who} ${subject === "they" ? words.replace(/\byou\b/, "them").replace(/\byour\b/, "their") : words}`;
		},
		popup: [
			{
				id: "act",
				label: "when anyone … you, … (pick what they do)",
				phrase: "when anyone kisses you, ",
				finish: "what they will do. Change \"anyone\" to a name or \"I\" if you like",
				sample: "when anyone kisses you, you will kneel",
				choices: pick(COMPULSION_ACTS.filter((a) => !a.items && !a.clothes && !a.pose), "when anyone"),
			},
			{
				id: "act-sometimes",
				label: "sometimes when anyone … you, … (about 1 time in 3)",
				phrase: "sometimes when anyone kisses you, ",
				finish: "what they will do. \"Sometimes\" goes in front of any of the others here too",
				sample: "sometimes when anyone kisses you, you will kneel",
				choices: pick(COMPULSION_ACTS.filter((a) => !a.items && !a.clothes && !a.pose), "sometimes when anyone"),
			},
			{
				id: "act-count",
				label: "every third time anyone … you, … (it counts)",
				phrase: "every third time anyone kisses you, ",
				finish: "what they will do. Any number: every other time, every 5th time. \"The third time …\" does it once",
				sample: "every third time anyone kisses you, you will kneel",
				choices: pick(COMPULSION_ACTS.filter((a) => !a.items && !a.clothes && !a.pose), "every third time anyone"),
			},
			// The items on a line of their own (v1.16.22, DW: "I don't see them in the window"; they
			// were at the end of the list above).
			{
				id: "item",
				label: "whenever anyone puts an item on you, … (pick the item: gag, rope, chastity…)",
				phrase: "whenever anyone gags you, ",
				finish: "what they will do. Add \"this trigger holds while you wear it\" to keep it on until the item comes off",
				sample: "whenever anyone gags you, you will kneel",
				choices: pick(COMPULSION_ACTS.filter((a) => a.items), "whenever anyone"),
			},
			// Clothing (v1.18.0, DW): anyone counts, them included, unless a name is said instead.
			{
				id: "clothes",
				label: "whenever anyone undresses you, … (pick the garment, off or on)",
				phrase: "whenever anyone undresses you, ",
				finish: "what they will do. Anyone includes them. Add \"this trigger holds while you are undressed\" to keep it on until the garment goes back on",
				sample: "whenever anyone undresses you, you will kneel",
				// Off before on, and "undresses you" / "dresses you" first in each (the table lists them
				// after the single garments, so those match first).
				choices: pick(
					COMPULSION_ACTS.filter((a) => a.clothes)
						.sort((x, y) => Number(x.clothes!.dir === "on") - Number(y.clothes!.dir === "on") || Number(x.clothes!.slots.length > 0) - Number(y.clothes!.slots.length > 0)),
					"whenever anyone",
				),
			},
			// Poses (v1.19.7, DW): whoever moves them, them included; never ECHS.
			{
				id: "pose",
				label: "whenever you kneel, … (pick the pose: kneel, stand, arms…)",
				phrase: "whenever you kneel, ",
				finish: `what they will do. Whoever moves them counts, them included; ECHS's own posing never does. Poses: ${poseActList()}`,
				sample: "whenever you kneel, you will kneel",
				choices: pick(COMPULSION_ACTS.filter((a) => a.pose), "whenever", (a) => a.pose!.self),
			},
		],
		person: true,
		// A part named at planting (v1.68.2) must be where it landed. Planted before: any part, as then (DW).
		matches: (t, activity, group) => actMatches(t.act, activity) && (!t.actPart || (!!group && (BODY_PARTS[t.actPart] ?? []).includes(group))),
		// For anyone, her own clothing, items and poses count (v1.18.0 and v1.19.4, DW: who took it off
		// doesn't matter unless the hypnotist names someone; "work if someone self binds themself").
		byHerself: (t) => {
			const act = compulsionAct(t.act);
			return t.watchName === "*" && !!(act?.clothes || act?.items || act?.pose);
		},
		// v1.16.9: so one that answers a kiss with a kiss can't ping-pong between two clients, nor a run of
		// clicks fire it ten times.
		restMs: 15_000,
	}),
	// Something she does (v1.97.0). After "act": "whenever you pull your top off" is the clothes coming off.
	kindOf({
		kind: "does",
		fields: { ...WATCHED, act: (v) => COMPULSION_ACT_KEYS.includes(v), actPart: (v) => typeof v === "string" && !!BODY_PARTS[v] },
		*read(text) {
			for (const a of COND_DOES) {
				for (const how of ["self", "mine", "theirs", "plain"] as const) {
					const m = a[how]?.exec(text);
					if (!m) continue;
					const sometimes = !!(m[1] || m[2]);
					const whom = how === "self" ? "yourself" : how === "mine" ? "me" : m[3];
					const part = how === "self" ? (m[3] ?? m[4]) : how === "mine" ? m[3] : m[4];
					// "Touch yourself" is any touch at all; "caress yourself" is what it says.
					const act = how === "self" && a.key === "touch" && !part && /\btouch(?:es)? yourself\b/.test(m[0]) ? "any" : a.key;
					yield {
						index: m.index,
						length: m[0].length,
						asks: { whom, act, ...(isPart(part) ? { part } : {}), ...(sometimes ? { sometimes: true as const } : {}) },
						every: sometimes || EVERY_LEAD.test(m[0]),
					};
				}
			}
		},
		// "I love it when you kiss me" is talk.
		startsLine: true,
		keep: ({ act, part }) => ({ act, ...(part ? { actPart: part } : {}) }),
		says: (c, { subject, who }) => {
			const own = subject === "they" ? "their" : "your";
			const act = c.act ?? "any";
			const what =
				c.watchName === SELF_WATCH
					? c.actPart
						? `${act === "any" ? "touch" : doing(act)} ${own} ${c.actPart}`
						: `${act === "any" ? "touch" : doing(act)} ${subject === "they" ? "themselves" : "yourself"}`
					: c.actPart
						? `${doing(act)} ${possessive(who)} ${c.actPart}`
						: act === "pull" ? `pull ${who}` : doingTo(act, who);
			return `when ${subject} ${what}`;
		},
		popup: [
			{
				id: "does",
				label: "whenever you … anyone, … (pick what they do to someone)",
				phrase: "whenever you kiss anyone, ",
				finish: "what they will do. Change \"anyone\" to a name or \"me\" if you like. Only what they do themselves counts, never what ECHS makes them do",
				sample: "whenever you kiss anyone, you will kneel",
				choices: DOES_ACTS.map((a) => ({ label: doingTo(a.key, "anyone"), phrase: `whenever you ${doingTo(a.key, "anyone")}, ` })),
			},
			{
				id: "does-sometimes",
				label: "sometimes when you … anyone, … (about 1 time in 3)",
				phrase: "sometimes when you kiss anyone, ",
				finish: "what they will do. Two \"sometimes\" and one \"whenever\" may wait for the same thing",
				sample: "sometimes when you kiss anyone, you will kneel",
				choices: DOES_ACTS.map((a) => ({ label: doingTo(a.key, "anyone"), phrase: `sometimes when you ${doingTo(a.key, "anyone")}, ` })),
			},
			{
				id: "does-self",
				label: "whenever you … yourself, … (pick what they do to themselves)",
				phrase: "whenever you touch yourself, ",
				finish: "what they will do. Or a body part: \"whenever you touch your breasts\"",
				sample: "whenever you touch yourself, you will kneel",
				choices: ["touch yourself", "spank yourself", "slap yourself", "pinch yourself", "tickle yourself", "grope yourself", "kiss yourself", "lick yourself", "bite yourself", "pull your hair"].map((w) => ({ label: w, phrase: `whenever you ${w}, ` })),
			},
		],
		own: true,
		// A run of clicks is one go, and one roll of the dice.
		restMs: 15_000,
	}),
	// Something she has on, or that comes off (v1.82.0, worn-states.ts; DW job17 item 13). Asked every 5 s, as
	// the clock is: it goes off when the thing changes to what it waits for, from anyone, her own hands too.
	kindOf({
		kind: "worn",
		fields: { worn: isWornKey, wornOff: (v) => v === true },
		*read(text) {
			for (const c of readWorn(text, COND_LEAD, UNTIL_REST)) {
				yield { index: c.index, length: c.length, asks: { worn: c.worn, off: c.off }, every: EVERY_LEAD.test(text.slice(c.index)) || undefined };
			}
		},
		keep: ({ worn, off }) => ({ worn, ...(off ? { wornOff: true } : {}) }),
		says: (c, { subject }) => `when ${describeWorn(c.worn ?? "", !!c.wornOff, subject)}`,
		popup: [
			{
				id: "wear",
				label: "whenever you can't see, … (or gagged, a collar, \"anything tagged pet\", \"the leather collar\"…)",
				phrase: "whenever you cannot see, ",
				finish: `what they will do. Or: ${WORN_LIST}; "anything tagged pet" (a crafted item with [echs:pet] in its name or description); "the leather collar" (an item by name)`,
				sample: "whenever you cannot see, you will kneel",
			},
			{
				id: "wear-off",
				label: "when your gag comes off, … (or your collar, your blindfold…)",
				phrase: "when your gag comes off, ",
				finish: "what they will do",
				sample: "when your gag comes off, you will kneel",
			},
		],
		begin: (t) => {
			wornWas.set(t.key, wornNow(t.worn ?? ""));
		},
		state: (t, now) => {
			const is = wornNow(t.worn ?? "");
			const was = wornWas.get(t.key);
			// After a reload: what she has on now is where it starts, so nothing goes off at login.
			if (was === undefined) wornWas.set(t.key, is);
			if (was === undefined || is === was) return "wait";
			if (is === !t.wornOff) return now - (wornFiredAt.get(t.key) ?? 0) < WORN_REST_MS ? "wait" : "due";
			wornWas.set(t.key, is);
			return "wait";
		},
		next: (t, now) => {
			wornWas.set(t.key, wornNow(t.worn ?? ""));
			wornFiredAt.set(t.key, now);
		},
	}),
	// What someone else does (v1.102.0). After "act" (done to her) and "does" (done by her).
	kindOf({
		kind: "theirs",
		fields: {
			...WATCHED,
			seen: isSeen,
			otherName: (v) => typeof v === "string" && !!v,
			otherMember: (v) => typeof v === "number",
			actPart: (v) => typeof v === "string" && !!BODY_PARTS[v],
		},
		*read(text) {
			for (const c of readTheirs(text, COND_LEAD)) yield { ...c, every: EVERY_LEAD.test(text.slice(c.index)) || undefined };
		},
		// "I love it when Rei kneels" is talk.
		startsLine: true,
		keep: ({ seen, part }) => ({ seen, ...(part ? { actPart: part } : {}) }),
		says: (c, { who, toDoer, other }) => theirWords(c, who, toDoer, other ?? "anyone"),
		popup: [
			{
				id: "theirs",
				label: "whenever I kneel, … (or someone you name: a pose, undressing, an orgasm)",
				phrase: "whenever I kneel, ",
				finish: "what they will do. Change \"I\" to a name or \"your owner\" (\"whenever Rei kneels\"). It has to be someone in particular. At most once a minute",
				sample: "whenever I kneel, you will kneel",
				choices: THEIR_STATE_PICKS.map((w) => ({ label: `I ${w}`, phrase: `whenever I ${w}, ` })),
			},
			{
				id: "theirs-worn",
				label: "whenever I am gagged, … (or someone you name: tied up, collared, blindfolded…)",
				phrase: "whenever I am gagged, ",
				finish: "what they will do. Change \"I am\" to someone: \"whenever Rei is gagged\"",
				sample: "whenever I am gagged, you will kneel",
				choices: THEIR_WORN_PICKS.map((w) => ({ label: `I ${w}`, phrase: `whenever I ${w}, ` })),
			},
			{
				id: "theirs-does",
				label: "whenever I kiss anyone, … (or someone you name, and what they do)",
				phrase: "whenever I kiss anyone, ",
				finish: "what they will do. Any names: \"whenever Rei kisses Zed\", \"whenever anyone spanks Rei\". One of the two has to be someone in particular",
				sample: "whenever I kiss anyone, you will kneel",
				choices: THEIR_DEED_PICKS.map((w) => ({ label: `I ${w}`, phrase: `whenever I ${w}, ` })),
			},
		],
		person: true,
		matches: (t, event, group) => seenMatches(t.seen, t.actPart, event, group),
		// A long rest (DW): other people do things all the time.
		restMs: 60_000,
	}),
	kindOf({
		kind: "emote",
		fields: { ...WATCHED, emote: (v) => typeof v === "string" && gestureWords(v).length > 0 && v.length <= 60 },
		*read(text) {
			yield* clause<"emote">(COND_EMOTE_OBJ, text, (m) => ({ who: m[1], gesture: keptGesture(m[2], m[3], m[4]) }));
			yield* clause<"emote">(COND_EMOTE_BARE, text, (m) => {
				const words = m[2].split(" ");
				return { who: m[1], gesture: keptGesture(words[0], words[1] ?? "", words[2] ?? "") };
			});
		},
		keep: ({ gesture }) => ({ emote: gesture }),
		says: (c, { who, toDoer }) => {
			const [verb, ...rest] = String(c.emote ?? "").split(" ");
			const obj = rest.join(" ").replace("~", toDoer ? "your" : "their");
			return `when ${who} ${toDoer ? verb : third(verb)}${obj ? ` ${obj}` : ""}`;
		},
		popup: [
			{
				id: "emote",
				label: "whenever I snap my fingers, … (an emote: any gesture)",
				phrase: "whenever I snap my fingers, ",
				finish: "what they will do. Any gesture: clap my hands, ring the bell, whistle, wink… Change \"I\" to a name or \"anyone\" if you like",
				sample: "whenever I snap my fingers, you will kneel",
			},
		],
		person: true,
		matches: (t, text) => !!t.emote && emoteMatches(t.emote, text),
		restMs: 15_000,
	}),
];

/** The entry for a kind, or undefined for a word trigger. */
export function compulsionKind(kind: CompulsionKind | undefined): KindDef<any> | undefined {
	return COMPULSION_KINDS.find((k) => k.kind === kind);
}

/** "Every 99th time" is the most it counts to. */
export const MAX_NTH = 99;
/** How often a "sometimes" one goes off. */
const SOMETIMES_CHANCE = 1 / 3;

/** What it waits for has happened: does it go off this time (v1.98.0, DW job18 item 9)? One roll for a
 * "sometimes"; one more on the count for "every third time". Asked once per event, after its rest, so
 * hammering is no way to force either. The caller saves when it keeps a count (nthTime). */
export function comesUp(t: Trigger): boolean {
	if (t.nthTime) {
		const n = (t.nthCount ?? 0) + 1;
		if (n < t.nthTime) {
			t.nthCount = n;
			return false;
		}
		delete t.nthCount;
	}
	return !t.sometimes || Math.random() < SOMETIMES_CHANCE;
}

/** A saved trigger, with whatever its kind can't use dropped. */
export function cleanCompulsion(t: Trigger): void {
	if (t.fireOn !== undefined && !compulsionKind(t.fireOn)) delete t.fireOn;
	if (t.sometimes !== undefined && (t.sometimes !== true || !t.fireOn)) delete t.sometimes;
	if (t.nthTime !== undefined && !(t.fireOn && Number.isInteger(t.nthTime) && t.nthTime >= 2 && t.nthTime <= MAX_NTH)) delete t.nthTime;
	if (t.nthCount !== undefined && !(t.nthTime && Number.isInteger(t.nthCount) && t.nthCount > 0 && t.nthCount < t.nthTime)) delete t.nthCount;
	for (const { fields } of COMPULSION_KINDS) {
		for (const [field, ok] of Object.entries(fields) as [keyof Trigger, (value: unknown) => boolean][]) {
			if (t[field] !== undefined && !ok(t[field])) delete t[field];
		}
	}
}

/** The popup's lines for starting one, and what "when anyone …" can be. */
export const COMPULSION_STARTS: { hint: string; lines: TriggerLine[] } = {
	hint: `Then the suggestion, then remember trigger. Once, unless you say it works every time (or start with "whenever"). Any of them can start with "sometimes" (about 1 time in 3), or count: "every third time anyone kisses you". "When anyone …" can be: ${compulsionActList()}. Or a name instead of anyone.`,
	lines: COMPULSION_KINDS.flatMap((k) => k.popup),
};
