// Compelled activities: "touch your breasts" on herself, and "kiss me" / "fuck me" done to someone
// else, through BC's own ActivityRun.
// Split out of voice.ts (v1.29.7); it imports nothing from voice.ts directly, so voice.ts can never be half-loaded when it runs.

import { log } from "./log";
import { displayNameOf } from "./names";
import { heldByUs } from "./effects";
import { BODY_PARTS, beginCommandedActivity, endCommandedActivity } from "./selftouch";
import { getFeatures, FeatureToggles } from "./storage";
import { isSessionActiveWith } from "./session";
import { canCommand } from "./others";
import { depthRefusal } from "./depth";
import { lastingRefusal } from "./lasting";
import { tellPlayer } from "./notify";
import { showSee, clearSee, currentSee } from "./illusion";
import { matchSeeRelease, matchSeeIllusion, seeActionId, parseSeeId, seeLine, type SeeIllusion } from "./see";
import { matchFeelReal, makeReal, unmakeReal, isReal, bindingsShown, realReport, realTook, REAL_ACTION } from "./feel-real";
import { isCarrierOf, dropCarried, noteApplied, noteReleased, appliedSuggestions, carriedIds } from "./carry";
import { scheduleTimer, cancelTimer } from "./timers";
import { orderIndex, orderText } from "./order-line";
import { matchPhantomTouch, phantomActionId, feelPhantom } from "./phantom";
import { isRecording, recordAction } from "./trigger-record";
import { tellHypnotist } from "./trigger-notes";
import { isHardLimited, isActivityLimited, HARD_LIMIT_WORDS } from "./hard-limits";
import {
	pulse,
	noteLanded,
	normalize,
	NOT_HERS,
	isSelfReferential,
	mentionsAnyName,
	playerOwnNames,
	SAY_TIME_WORDS,
	TRIGGER_STEP_BASE_MS,
	TRIGGER_STEP_JITTER_MS,
} from "./voice-common";

// --- Compelled activities (v0.72.0) ------------------------------------------------------
// "Missy, touch your breasts" makes the SUBJECT perform a real BC activity on themselves — run
// through ActivityRun so it renders in the room exactly like she clicked it, and validated with
// ActivityAllowedForGroup so anything impossible while bound/chaste/out-of-reach simply is not
// offered. One standardized grammar: <verb> your <part>. Learn "touch your breasts" and
// "pinch your nipples", "lick your thighs", "spank your bottom" all follow.
//
// The verb picks the BC activity; "your <part>" picks the zone, reusing BODY_PARTS. First match
// wins, so the specific verbs sit above the catch-all Caress. Bare "touch yourself" is handled
// separately (a random spot). No held-item activities here — those want a "with the <toy>"
// extension later.
export type ActivityVerb = {
	activity: string;
	re: RegExp;
	/** Only as "<verb> your <part>", side by side (v1.16.5): shake, sway and bounce are patter too. */
	adjacent?: boolean;
	/** BC offers it only on herself, or only on someone else. */
	selfOnly?: boolean;
	othersOnly?: boolean;
	/** Only these part words. A verb with a list never claims an unknown part: it falls through. */
	parts?: string[];
	/** Where it lands on someone else when no part is named. Only when nothing follows the name
	 * ("grab me", "hug Rei"), so "grab me a drink" is left alone. */
	defaultPart?: string;
};
/** The mouth, for the hand over it. */
const MOUTH_WORDS = ["mouth", "lips"];
/** Where a strap-on goes (v1.16.17). BC's PenetrateSlow/Fast target ItemVulva, ItemButt, ItemMouth. */
const PENETRATE_WORDS = ["pussy", "vulva", "cunt", "ass", "butt", "bottom", "mouth"];
/** Said anywhere on a "fuck me" line, it is the fast one. */
const PENETRATE_FAST = /\b(?:hard|harder|rough|roughly|fast|faster)\b/;
/** Where Step lands (v1.34.0): R134 targets breast, butt, head, neck, nose, pelvis and torso. */
const STEP_WORDS = ["back", "breasts", "breast", "chest", "butt", "ass", "bottom", "head", "face", "hair", "neck", "nose", "hips", "belly", "stomach", "tummy", "waist", "ribs"];
/** A lap: BC's ItemLegs, for Sit and RestHead. */
const LAP_WORDS = ["lap", "thighs", "legs"];
/** Activities BC allows only on someone kneeling (R134 Prerequisite TargetKneeling). */
export const NEEDS_KNEELING = new Set(["Step", "Sit", "RestHead"]);
/** Of those, the ones that also need her feet (UseFeet, which is BC's CanWalk). */
const NEEDS_FEET = new Set(["Step", "Sit"]);
export const ACTIVITY_VERBS: ActivityVerb[] = [
	// v1.16.5 (DW 2026-11-22): BC's own movements. Wiggle is BC's self-only "wiggle" on most of the
	// body (R134 Female3DCG TargetSelf); "wiggle your hips", "shake your breasts", "sway your hips".
	{ activity: "Wiggle", re: /\b(?:wiggle|wriggle|shake|sway|jiggle|bounce|shimmy)\b/, adjacent: true, selfOnly: true },
	// A hand over the mouth: hers or someone else's. "hand gag Rei" needs no part; "cover" does.
	{ activity: "HandGag", re: /\bhand ?gag\b/, parts: MOUTH_WORDS, defaultPart: "mouth" },
	{ activity: "HandGag", re: /\b(?:cover|(?:put|clamp|press) your hand (?:over|on))\b/, parts: MOUTH_WORDS, adjacent: true },
	// BC's CollarGrab: the neck, and only on someone wearing a collar (BC's own check).
	{ activity: "CollarGrab", re: /\bgrab\b/, parts: ["collar"], defaultPart: "collar" },
	// Cuddle has no TargetSelf in BC: arms, or the nose for a nuzzle.
	{ activity: "Cuddle", re: /\b(?:cuddle|hug|snuggle)\b/, othersOnly: true, parts: ["arms", "shoulders"], defaultPart: "arms" },
	{ activity: "Cuddle", re: /\bnuzzle\b/, othersOnly: true, parts: ["nose"], defaultPart: "nose" },
	{ activity: "Kick", re: /\bkick\b/, othersOnly: true, defaultPart: "legs" },
	// v1.34.0 (DW): BC's Step, Sit and RestHead, done to someone KNEELING (see NEEDS_KNEELING). BC
	// has no TargetSelf for them. Every alternative is two words or more, so a bare "stand" or
	// "sit" never becomes an object verb (touch-others checks the single words).
	{ activity: "Step", re: /\b(?:step on|stand on|walk on|trample)\b/, othersOnly: true, parts: STEP_WORDS, defaultPart: "back" },
	{ activity: "Sit", re: /\b(?:sit on|sit in|sit down on|sit down in)\b/, othersOnly: true, parts: LAP_WORDS, defaultPart: "lap" },
	{
		activity: "RestHead",
		re: /\b(?:rest your head|lay your head|put your head|lean your head) (?:on|in|against)\b/,
		othersOnly: true,
		parts: [...LAP_WORDS, "breasts", "breast", "chest"],
		defaultPart: "lap",
	},
	// A polite kiss: hands, feet, lips. "kiss my hand" stays an ordinary kiss.
	{ activity: "PoliteKiss", re: /\b(?:peck|politely kiss)\b/, parts: ["hand", "hands", "feet", "toes", "lips", "mouth"], defaultPart: "hand" },
	// v1.16.17 (DW, from a player's suggestion): "Missy, fuck me", "fuck Rei's ass", "fuck me hard".
	// BC's PenetrateSlow, swapped for PenetrateFast when the line says hard/rough/fast (see
	// matchTargetedActivityCommand). R134 Female3DCG: Needs-PenetrateItem (a strap-on or other worn
	// item that allows it), the target's zone naked and empty, mouth open; no UseHands, so a worn
	// strap-on works while she is bound (a hand-held dildo needs her hands: Activity.js).
	{ activity: "PenetrateSlow", re: /\b(?:fuck|penetrate|screw|pound)\b/, othersOnly: true, parts: PENETRATE_WORDS, defaultPart: "pussy" },
	// v1.16.18 (DW): "Missy, suck my strap-on". BC's SuckPenetrateItem: on ItemVulva, needs the
	// TARGET's strap-on (TargetNeeds-PenetrateItem), her tongue (UseTongue: not gagged) and the zone
	// bare. v1.16.31 (DW): "suck my cock/dick/penis" too. BC's plain Suck never reaches a penis (R134
	// Suck targets ItemBoots/ItemHands/ItemNipples only), while a real penis allows PenetrateItem
	// (Female3DCG Pussy > Penis), so SuckPenetrateItem lands on it as it does on a strap-on.
	{ activity: "SuckPenetrateItem", re: /\bsuck(?: on)?\b/, othersOnly: true, parts: ["strap", "strapon", "dildo", "cock", "dick", "penis"] },
	{ activity: "Grope", re: /\b(?:grope|squeeze|fondle)\b/ },
	// v1.65.0: "cup your breasts", "grab your ass". With a list, so "grab me a drink" is left alone.
	{ activity: "Grope", re: /\b(?:grab|cup)\b/, parts: ["breasts", "breast", "tits", "boobs", "butt", "ass", "bottom", "bum"] },
	{ activity: "Pinch", re: /\bpinch\b/ },
	{ activity: "Spank", re: /\b(?:spank|smack)\b/ },
	{ activity: "Slap", re: /\bslap\b/ },
	{ activity: "Scratch", re: /\bscratch\b/ },
	{ activity: "Tickle", re: /\btickle\b/ },
	{ activity: "Pull", re: /\b(?:pull|tug)\b/ },
	{ activity: "Choke", re: /\bchoke\b/ },
	{ activity: "MassageHands", re: /\b(?:massage|knead)\b/ },
	{ activity: "Nibble", re: /\bnibble\b/ },
	{ activity: "Lick", re: /\blick\b/ },
	{ activity: "Kiss", re: /\bkiss\b/ },
	{ activity: "Suck", re: /\bsuck\b/ },
	{ activity: "Bite", re: /\bbite\b/ },
	{ activity: "Pet", re: /\bpet\b/ },
	{ activity: "MasturbateHand", re: /\b(?:finger|masturbate|pleasure|play with)\b/ },
	// The universal — Caress reaches almost every zone, so "touch your <anything>" lands.
	{ activity: "Caress", re: /\b(?:caress|stroke|touch|feel|rub)\b/ },
];
/** ACT_PARTS' words, longest first, so "clitoris" is not shadowed by "clit". Built once, after it. */
let actPartWordsSorted: string[] | null = null;
const actPartWords = (): string[] => (actPartWordsSorted ??= Object.keys(ACT_PARTS).sort((a, b) => b.length - a.length));

/** Part words for activities: the self-touch dictionary plus two only the new verbs need (v1.16.5). */
export const ACT_PARTS: Record<string, string[]> = {
	...BODY_PARTS,
	hand: ["ItemHands"],
	fingers: ["ItemHands"],
	thumb: ["ItemHands"],
	collar: ["ItemNeck"],
	// A strap-on is worn over the vulva; BC's SuckPenetrateItem targets ItemVulva (v1.16.18).
	strap: ["ItemVulva"],
	strapon: ["ItemVulva"],
	dildo: ["ItemVulva"],
	// v1.34.0: only for the verbs that list them (LISTED_ONLY), so "rub my back" still falls
	// through to the suggestion table as it always has.
	back: ["ItemTorso"],
	lap: ["ItemLegs"],
};
/** Part words a verb reaches only by listing them in its own `parts`. */
const LISTED_ONLY = new Set(["back", "lap"]);
/** The part words a verb can take. */
function verbParts(v: ActivityVerb): string[] {
	const words = actPartWords();
	return v.parts ? words.filter((w) => v.parts!.includes(w)) : words.filter((w) => !LISTED_ONLY.has(w));
}
/** The zones a part word names, or none. */
export function partGroups(word: string | null | undefined): string[] {
	return word ? ACT_PARTS[word] ?? [] : [];
}
/** What the hypnotist and the trigger list call an activity. */
const ACT_WORD: Record<string, string> = {
	MasturbateHand: "finger",
	PenetrateSlow: "fuck",
	PenetrateFast: "fuck",
	SuckPenetrateItem: "suck",
	MassageHands: "massage",
	HandGag: "put a hand over",
	CollarGrab: "grab",
	PoliteKiss: "kiss",
	Cuddle: "cuddle",
	Step: "step on",
	Sit: "sit on",
	RestHead: "rest your head on",
};
export function activityWord(activity: string): string {
	return ACT_WORD[activity] ?? activity.toLowerCase();
}

/** Moves with no part to name (v1.16.5, DW 2026-11-22), each a real BC activity on herself; the
 * first that BC allows is done. The sounds are BC's gagged ones (Needs-GagItem): they need a gag
 * that makes them, and "moan" without one is left to the moan face. */
export type BareAct = { key: string; patterns: RegExp[]; tries: [string, string][]; gagged?: boolean; say: string };
const bareNot = (word: string, after = "") => new RegExp(String.raw`${NOT_HERS}\b(?:${word})\b${after}`);
export const BARE_ACTS: BareAct[] = [
	// Not "nod off", which is drifting to sleep.
	{ key: "nod", patterns: [bareNot("nod", String.raw`(?! off\b| out\b)`)], tries: [["Nod", "ItemHead"]], say: "you nod" },
	{
		key: "wiggle",
		patterns: [bareNot("wiggle|wriggle|shimmy"), /\bshake (?:it|that)\b/],
		tries: [["Wiggle", "ItemPelvis"], ["Wiggle", "ItemButt"]],
		say: "you wiggle your hips",
	},
	// Only while bound (BC's CantUseArms / CantUseFeet). Not "struggle to wake" or "the more you
	// struggle", which are patter: an order to struggle is said to her, not about her.
	{
		key: "struggle",
		patterns: [new RegExp(String.raw`${NOT_HERS}(?<!\byou )(?<!\bmore )\bstruggle\b(?! to\b)`), /\bfight (?:against )?(?:your|the) (?:bonds|ropes|restraints|cuffs|chains|straps)\b/],
		tries: [["StruggleArms", "ItemArms"], ["StruggleLegs", "ItemLegs"]],
		say: "you struggle against your bonds",
	},
	{ key: "moan", patterns: [bareNot("moan")], tries: [["MoanGag", "ItemMouth"]], gagged: true, say: "you moan into your gag" },
	{ key: "whimper", patterns: [bareNot("whimper|whine")], tries: [["MoanGagWhimper", "ItemMouth"]], gagged: true, say: "you whimper into your gag" },
	{ key: "groan", patterns: [bareNot("groan")], tries: [["MoanGagGroan", "ItemMouth"]], gagged: true, say: "you groan into your gag" },
	{ key: "giggle", patterns: [bareNot("giggle")], tries: [["MoanGagGiggle", "ItemMouth"]], gagged: true, say: "you giggle into your gag" },
	{ key: "growl", patterns: [bareNot("growl|grumble")], tries: [["MoanGagAngry", "ItemMouth"]], gagged: true, say: "you growl into your gag" },
	{
		key: "mumble",
		patterns: [bareNot("mumble"), /\btry to (?:talk|speak)\b/, /\b(?:talk|speak) (?:through|around|into) (?:your|the) gag\b/],
		tries: [["MoanGagTalk", "ItemMouth"]],
		gagged: true,
		say: "you try to talk through your gag",
	},
];

// A positive command never contains a negation; if one is present this is a block/stop, which
// the body-part handler (run earlier) owns. Guards against "do not touch your breasts" being
// read as a command to do it.
const COMMAND_NEGATION = /\b(?:not|never|cannot|can ?not|dont|do ?not|wont|will ?not|no longer|stop)\b/;
/** Bare self-pleasure with no part named — the obvious intent is the genitals. */
const GENITAL_SELF = /\b(?:finger|masturbate|pleasure|play with) yourself\b/;
/** Bare generic self-touch — too vague, so it wanders (see handleActivityCommand). */
const VAGUE_SELF = /\b(?:touch|feel|caress|stroke|rub|please) yourself\b/;
/** "Choke yourself" names no part but can only mean one (v1.56.2). Not "choke yourself on ...". */
const CHOKE_SELF = /\bchoke yourself\b(?! on\b)/;
/** Verbs that need a part, said with "yourself" instead, and a part BC lets her do each to on
 * herself (R134 TargetSelf), for the hint. Not pull: "pull yourself together" is patter. */
const PARTLESS_SELF: [RegExp, string][] = [
	[/\b(grope|squeeze|fondle) yourself\b/, "breasts"],
	[/\b(pinch) yourself\b/, "nipples"],
	[/\b(spank|smack) yourself\b/, "butt"],
	[/\b(slap) yourself\b/, "face"],
	[/\b(scratch|massage|knead|nibble|lick|kiss|bite) yourself\b/, "arms"],
	[/\b(tickle) yourself\b/, "feet"],
	[/\b(suck) yourself\b/, "nipples"],
	[/\b(pet) yourself\b/, "head"],
];
/** "Take a sip" (v1.13.5; a player's report, DW 2026-11-21): she sips the drink in her hand. BC's
 * own SipItem, on her own mouth, with herself as actor, exactly as if she clicked it (R134
 * Female3DCG.js: Target ItemMouth, TargetSelf, Prerequisite TargetCanUseTongue + Needs-SipItem +
 * UseHands, so BC refuses it when she holds nothing sippable, her hands are bound or her mouth is
 * blocked). Under Made to Act, as touching herself is. A crafted ECHS drink doses her the usual way
 * (drugs.ts reads her own handheld on SipItem), within her own drink settings. */
const SIP_SELF = [
	/\b(?:take|have) (?:a |another )?(?:sip|drink|swallow)\b/,
	/\bsip (?:your|from your|it|that|some)\b/,
	/\bdrink (?:up|your|some|from your)\b/,
	// Nothing more after it: "drink it in" is patter.
	/\bdrink (?:it|that)(?: (?:all|up|down|now|for me|slowly|please|drink|\w+ times|twice))*(?=$| and\b)/,
];

export type ActivityCommand = (
	| { kind: "genital" }
	| { kind: "vague" }
	| { kind: "sip" }
	| { kind: "part"; activity: string; word: string }
	| { kind: "bare"; key: string }
) & {
	/** "touch your breasts three times" (v0.92.0). Present only when more than once. */
	times?: number;
};

/** The most a touch may repeat — the same cap as a mantra. */
export const MAX_TOUCH_TIMES = 5;
/** "three times", "3 times", "twice", "thrice" anywhere in the line. Read from the RAW line:
 * normalize() strips digits, so "3 times" would otherwise arrive as "times". */
const REPEAT_RAW = /\b(one|two|three|four|five|\d+)\s+times?\b|\b(twice|thrice)\b/i;

/** How many times a line asks for, 1 when it does not say. Capped at MAX_TOUCH_TIMES. */
export function repeatCount(raw: string): number {
	const m = REPEAT_RAW.exec(raw);
	if (!m) return 1;
	const word = (m[1] ?? m[2]).toLowerCase();
	const n = /^\d+$/.test(word) ? Number(word) : SAY_TIME_WORDS[word] ?? 1;
	return Math.max(1, Math.min(MAX_TOUCH_TIMES, n));
}

/** Parse a compelled-activity command. Pure — no BC calls — so the grammar is unit-testable. */
export function matchActivityCommand(content: string): ActivityCommand | null {
	const text = orderText(content);
	if (!text || isSelfReferential(text) || COMMAND_NEGATION.test(text)) return null;
	const told = (re: RegExp) => orderIndex(text, re) >= 0;
	const times = repeatCount(content);
	const withTimes = <T extends object>(cmd: T): T & { times?: number } => (times > 1 ? { ...cmd, times } : cmd);
	if (SIP_SELF.some(told)) return withTimes({ kind: "sip" as const });
	if (told(GENITAL_SELF)) return withTimes({ kind: "genital" as const });
	if (told(VAGUE_SELF)) return withTimes({ kind: "vague" as const });
	if (told(CHOKE_SELF)) return withTimes({ kind: "part" as const, activity: "Choke", word: "neck" });
	for (const v of ACTIVITY_VERBS) {
		if (v.othersOnly) continue;
		const at = orderIndex(text, v.re);
		if (at < 0) continue;
		// The first part named after the verb. "With your hands" is what she does it with.
		const rest = text.slice(at).replace(/\bwith (?:both )?your (?:hands?|fingers?|fingertips|tongue|lips|mouth|teeth|nails)\b/g, " ");
		const part = `your (${verbParts(v).join("|")})\\b`;
		const m = new RegExp(v.adjacent ? `^${v.re.source} ${part}` : `\\b${part}`).exec(rest);
		if (m) return withTimes({ kind: "part" as const, activity: v.activity, word: m[m.length - 1] });
	}
	const b = BARE_ACTS.find((a) => a.patterns.some(told));
	if (b) return withTimes({ kind: "bare" as const, key: b.key });
	return null;
}

/** The trigger-action id for a compelled-activity command — so "touch your breasts" can be
 * RECORDED into a trigger and replayed later, exactly as a body-part block records "touch:breasts".
 * The `act:` prefix keeps it distinct from those blocks; performActivityAction() reads it back. */
function activityActionId(cmd: ActivityCommand): string {
	// A repeat rides IN the id ("act:Caress:breasts*3"), so three touches take one of a trigger's
	// eight action slots, the way "say:3:..." does for a mantra (DW, 2026-09-26).
	const times = cmd.times && cmd.times > 1 ? `*${cmd.times}` : "";
	if (cmd.kind === "vague") return `act:vague${times}`;
	if (cmd.kind === "genital") return `act:genital${times}`;
	if (cmd.kind === "sip") return `act:sip${times}`;
	if (cmd.kind === "bare") return `act:bare:${cmd.key}${times}`;
	return `act:${cmd.activity}:${cmd.word}${times}`;
}

/** An `act:` id split into the touch itself and how many times. Ids planted before v0.92.0 have
 * no `*N` and read as once. */
export function parseActId(id: string): { base: string; times: number } {
	const star = id.lastIndexOf("*");
	if (star < 0) return { base: id, times: 1 };
	const n = Number(id.slice(star + 1));
	return { base: id.slice(0, star), times: Number.isInteger(n) && n > 1 ? Math.min(n, MAX_TOUCH_TIMES) : 1 };
}

// Where a bare "touch yourself" may wander. The commonplace zones; the pick is filtered to what
// is actually reachable right now, so a bound subject's hands go somewhere they still can.
const VAGUE_ZONES = [
	"ItemBreast", "ItemButt", "ItemArms", "ItemLegs", "ItemTorso",
	"ItemNeck", "ItemHead", "ItemPelvis", "ItemHands", "ItemFeet", "ItemNipples",
];

/** A random reachable zone for a bare "touch yourself", or null if nothing is within reach —
 * filtered to where BC currently allows a Caress, so a bound subject's hands go somewhere they
 * still can. Shared by the live command and a fired trigger. */
function pickVagueZone(): string | null {
	const reachable = VAGUE_ZONES.filter((g) => {
		try {
			return (ActivityAllowedForGroup(Player, g) || []).some((a: any) => a?.Activity?.Name === "Caress");
		} catch {
			return false;
		}
	});
	return reachable.length ? reachable[Math.floor(Math.random() * reachable.length)] : null;
}

/** Perform `activityName` on the first of `groupNames` where BC currently allows it, as a
 * COMMANDED (involuntary) activity — the self-touch block stands aside, the physical filters do
 * not. Returns the group it landed on, or null if none were possible.
 *
 * `target` is who it lands ON (v0.84.0); the actor is always us. ActivityAllowedForGroup is
 * asked about THEIR zone, so BC reads their own synced arousal settings and our own reach,
 * hands and mouth — the same answer BC would give if the subject clicked them herself. We add
 * nothing to it and take nothing away. */
function runCommandedActivity(activityName: string, groupNames: string[], target: any = Player, tool?: PenetrateTool): string | null {
	const family = target?.AssetFamily ?? Player?.AssetFamily ?? "Female3DCG";
	for (const groupName of groupNames) {
		let allowed: any[] = [];
		try {
			allowed = ActivityAllowedForGroup(target, groupName) || [];
		} catch {
			allowed = [];
		}
		const matching = allowed.filter((a) => a?.Activity?.Name === activityName && (!a?.Item || itemIsTool(a.Item, tool)));
		// Nothing named: toys first, the penis last (stable sort keeps BC's order otherwise).
		const itemActivity = tool ? matching[0] : [...matching].sort((x, y) => toolRank(x?.Item) - toolRank(y?.Item))[0];
		if (!itemActivity) continue;
		const groupObj = typeof AssetGroupGet === "function" ? AssetGroupGet(family, groupName) : null;
		if (!groupObj) continue;
		try {
			beginCommandedActivity();
			ActivityRun(Player, target, groupObj, itemActivity);
		} finally {
			endCommandedActivity();
		}
		return groupName;
	}
	return null;
}

/** Replay a compelled-activity trigger action (an `act:` id from activityActionId). Returns
 * whether it landed. Used only by a FIRING trigger — the live command path builds its own cmd
 * and reports to the hypnotist; here there is no hypnotist to nudge, so a vague one just wanders
 * silently. The caller (fireTrigger) has already checked the permission and the freeze. */
export function performActivityAction(fullId: string): boolean {
	const id = parseActId(fullId).base;
	if (id === "act:vague") {
		const zone = pickVagueZone();
		return zone ? runCommandedActivity("Caress", [zone]) != null : false;
	}
	if (id === "act:genital") return runCommandedActivity("MasturbateHand", ["ItemVulva"]) != null;
	if (id === "act:sip") return runCommandedActivity("SipItem", ["ItemMouth"]) != null;
	if (id.startsWith("act:bare:")) return runBareAct(id.slice("act:bare:".length));
	const [, activity, word] = id.split(":");
	const groups = partGroups(word);
	return activity && groups.length ? runCommandedActivity(activity, groups) != null : false;
}

/** Does BC allow this move on her now (bound, gagged and so on are BC's to say)? */
function bareActPossible(act: BareAct): boolean {
	return act.tries.some(([activity, group]) => {
		try {
			return (ActivityAllowedForGroup(Player, group) || []).some((a: any) => a?.Activity?.Name === activity);
		} catch {
			return false;
		}
	});
}

/** Do one of the bare moves: the first of its tries that BC allows. */
function runBareAct(key: string): boolean {
	const act = BARE_ACTS.find((a) => a.key === key);
	if (!act) return false;
	return act.tries.some(([activity, group]) => runCommandedActivity(activity, [group]) != null);
}

/** What the hypnotist is told once a bondage illusion lands (DW: "remind the tist that the illusion
 * does not restrict movement"). */
export function bindReminder(name: string): string {
	return `[suggestion] Only they see it, and it doesn't hold them: they can still move and use their hands, and the room sees them free. To make it hold, say "${name}, the ropes feel real".`;
}

/** Her permissions and depth, for "the ropes feel real" said aloud: null, or why not. */
function realAllowedNow(key: keyof FeatureToggles): string | null {
	if (!getFeatures()[key]) return "not enabled";
	return depthRefusal(key);
}

/** "Missy, the ropes feel real" / "…are not real" (v1.22.0, feel-real.ts). Returns true when the
 * line was one. A bare "it feels real" is only taken while she sees bindings, or while planting. */
export function handleFeelReal(sender: number, content: string): boolean {
	const kind = matchFeelReal(content);
	if (!kind) return false;
	const generic = !/\b(?:ropes?|cuffs|handcuffs|chains?|tape|gag|blindfold|bonds|bindings|restraints|knots)\b/.test(content.toLowerCase());
	if (generic && !bindingsShown() && !isRecording() && !isReal()) return false;
	if (!canCommand(sender, "feel-real")) {
		log(`heard "feel real" from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) return true;
	if (!getFeatures().hypnoEnabled) return true;
	if (kind === "unreal") {
		if (unmakeReal()) {
			tellPlayer("The bindings are only a picture again. Nothing holds you.");
			noteReleased(REAL_ACTION);
			dropCarried(REAL_ACTION);
			noteLanded(sender);
		} else tellHypnotist(sender, "[suggestion] Nothing to let go: the bindings weren't holding them.");
		return true;
	}
	const recorded = recordAction(REAL_ACTION);
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	if (!bindingsShown()) {
		tellHypnotist(sender, '[suggestion] Nothing to make real: they don\'t see any bindings right now. Show them first ("you see yourself tied up").');
		return true;
	}
	const r = makeReal(realAllowedNow);
	tellHypnotist(sender, realReport(r));
	if (realTook(r)) {
		tellPlayer("The bindings stop being a picture. They hold you.");
		noteApplied(REAL_ACTION);
		noteLanded(sender);
	}
	return true;
}

/** Which kind a see: action id is: a strip, a bind, or "the ropes feel real" (with the binds). */
function seeKindOf(id: string): "strip" | "bind" | null {
	if (id === REAL_ACTION) return "bind";
	return parseSeeId(id)?.kind ?? null;
}

/** After an illusion changes: what was said for that kind is now the one id that draws it all, so
 * "all of this stays with you" keeps one entry per kind, not every step that built it (v1.22.1). */
function trackSee(kind: "strip" | "bind"): void {
	for (const a of appliedSuggestions()) if (a !== REAL_ACTION && seeKindOf(a) === kind) noteReleased(a);
	const cur = currentSee(kind);
	if (cur) noteApplied(seeActionId(cur));
}

/** "Missy, the ropes are gone" / "you see yourself dressed" (v1.22.1): ends that kind only, the
 * other keeps running. Not taken when that kind isn't showing, so "you see you are dressed" still
 * reaches the frozen-outfit illusion's release in the table. */
export function handleSeeRelease(sender: number, content: string): boolean {
	const kind = matchSeeRelease(content);
	if (!kind || !currentSee(kind)) return false;
	const carriedKind = carriedIds().some((c) => seeKindOf(c) === kind);
	if (!canCommand(sender, "illusion") && !(isCarrierOf(sender) && carriedKind)) {
		log(`heard an illusion release from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) return true;
	clearSee(kind);
	for (const a of [...appliedSuggestions(), ...carriedIds()]) {
		if (seeKindOf(a) !== kind) continue;
		noteReleased(a);
		dropCarried(a);
	}
	tellPlayer(kind === "bind" ? "You look again, and there is nothing on you holding you at all." : "You look down, and your clothes are there after all.");
	noteLanded(sender);
	return true;
}

/** "Missy, you see yourself naked", "your wrists are bound in rope" (v1.21.0, see.ts): her own view
 * changes, nobody else's. Under "Illusions", at its depth, from someone she lets use lasting effects. */
export function handleSeeIllusion(sender: number, content: string): boolean {
	const see: SeeIllusion | null = matchSeeIllusion(content);
	if (!see) return false;
	if (!canCommand(sender, "illusion")) {
		log(`heard an illusion from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard an illusion from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	landSee(sender, see);
	return true;
}

/** An illusion from the hypnotist's bondage picker (v1.23.0, popup-items.ts): the exact item and
 * options, sent privately when the line they typed went out. The same checks as a spoken one. One
 * item, an Item slot, an asset her own client knows. */
export function handlePickedItem(sender: number, message: any): void {
	const see = typeof message?.id === "string" ? parseSeeId(message.id) : null;
	if (!see || see.kind !== "bind" || see.ghosts.length !== 1) {
		log(`see-item from ${sender}: not one item`);
		return;
	}
	const g = see.ghosts[0];
	const asset = typeof AssetGet === "function" ? AssetGet(Player?.AssetFamily ?? "Female3DCG", g.group, g.asset) : null;
	if (!asset || asset?.Group?.Category !== "Item") {
		tellHypnotist(sender, `[suggestion] Their client doesn't know that item (${g.group}/${g.asset}).`);
		return;
	}
	if (!canCommand(sender, "picked-item")) {
		log(`see-item from ${sender} but no active session with them`);
		return;
	}
	// Ahead of a compulsion line (v1.35.0): kept for that line, not shown now.
	if (message?.compulsion === true) {
		heldPick = { sender, see, at: Date.now() };
		log(`see-item from ${sender} held for the compulsion line that follows`);
		return;
	}
	landSee(sender, see);
}

/** A picked item sent ahead of the compulsion line it finishes (v1.35.0), until that line is read. */
let heldPick: { sender: number; see: SeeIllusion; at: number } | null = null;
/** How long a held pick waits for its line. The two are sent back to back. */
export const HELD_PICK_MS = 30_000;
/** The words the picker types: "you see a Leather Armbinder on you" (popup-items.ts pickLine). */
const PICK_LINE = /\byou see (?:an? )?.+ on you\b/;

/** The rest of a compulsion line just read: if it carries the picker's words and this sender's item
 * is held, record that item into the open compulsion, with the checks an illusion always has.
 * Returns whether it was used. */
export function recordHeldPick(sender: number, rest: string, now: number = Date.now()): boolean {
	const held = heldPick;
	if (!held || held.sender !== sender) return false;
	if (now - held.at > HELD_PICK_MS) {
		heldPick = null;
		return false;
	}
	if (!PICK_LINE.test(normalize(rest))) return false;
	heldPick = null;
	landSee(sender, held.see);
	return true;
}

/** Lands an illusion: permission, recording, depth, then drawn, with what the hypnotist is told. */
function landSee(sender: number, see: SeeIllusion): void {
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.illusionControl) {
		tellHypnotist(sender, '[suggestion] Refused — they have not enabled "Illusions".');
		return;
	}
	const id = seeActionId(see);
	const recorded = recordAction(id);
	if (recorded) {
		tellPlayer(recorded);
		return;
	}
	if (isHardLimited(id)) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return;
	}
	const notTheirs = lastingRefusal("illusionControl", sender);
	if (notTheirs) {
		tellHypnotist(sender, `[suggestion] Refused — they don't let you give them illusions: ${notTheirs}.`);
		return;
	}
	const refusal = depthRefusal("illusionControl");
	if (refusal) {
		tellHypnotist(sender, `[suggestion] Refused — an illusion ${refusal}.`);
		return;
	}
	const result = showSee(see);
	if (!result) {
		tellHypnotist(sender, "[suggestion] It didn't take: their client couldn't draw it.");
		return;
	}
	tellPlayer(seeLine(see));
	trackSee(see.kind);
	if (result === "replaced") {
		noteReleased("illusion-block");
		dropCarried("illusion-block");
	}
	noteLanded(sender);
	if (result === "replaced") tellHypnotist(sender, "[suggestion] It replaces the frozen-outfit illusion they had.");
	if (see.kind === "bind") {
		// Already real (v1.22.0): what was just added holds too. Otherwise the reminder that it doesn't.
		if (isReal()) tellHypnotist(sender, realReport(makeReal(realAllowedNow)));
		else tellHypnotist(sender, bindReminder(displayNameOf(Player) || "Missy"));
	}
	return;
}

/** "Missy, you feel a hand on your thigh" (v1.19.0): a touch nobody gives her, felt as a real one
 * (phantom.ts). Under "Arousal & Orgasm", at its depth, as the arousal suggestions are. Returns true
 * when the line was one. */
export function handlePhantomTouch(sender: number, content: string): boolean {
	const touch = matchPhantomTouch(content);
	if (!touch) return false;
	if (!canCommand(sender, "phantom")) {
		log(`heard a phantom touch from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard a phantom touch from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.arousalControl) {
		tellHypnotist(sender, '[suggestion] Refused — they have not enabled "Arousal & Orgasm".');
		return true;
	}
	const recorded = recordAction(phantomActionId(touch));
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	if (isHardLimited(phantomActionId(touch))) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	const refusal = depthRefusal("arousalControl");
	if (refusal) {
		tellHypnotist(sender, `[suggestion] Refused — a phantom touch ${refusal}.`);
		return true;
	}
	const result = feelPhantom(touch);
	if (result === "numb") tellHypnotist(sender, "[suggestion] It lands on nothing: they're numb to touch right now.");
	else {
		if (result === "no-arousal") tellHypnotist(sender, "[suggestion] They feel it, but their arousal meter is off in BC, so it doesn't arouse them.");
		noteLanded(sender);
	}
	return true;
}

/** "Spank yourself" with no part named: the same command with one, to suggest, or null. Pure. */
export function partlessSelfTouch(content: string): string | null {
	const text = orderText(content);
	if (!text || isSelfReferential(text) || COMMAND_NEGATION.test(text) || matchActivityCommand(content)) return null;
	for (const [re, part] of PARTLESS_SELF) {
		const m = orderIndex(text, re) >= 0 ? re.exec(text) : null;
		if (m) return `${m[1]} your ${part}`;
	}
	return null;
}

/** "Missy, spank yourself" does nothing without a part; tell the hypnotist so (v1.56.2, rule 5).
 * Asked last, once nothing else has claimed the line. */
export function hintNameAPart(sender: number, content: string): void {
	const example = partlessSelfTouch(content);
	if (!example || !canCommand(sender, "activity") || !mentionsAnyName(content, playerOwnNames())) return;
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.compelActivity) {
		tellHypnotist(sender, '[command] Refused — they have not enabled "Made to act".');
		return;
	}
	tellHypnotist(sender, `[command] Nothing happened: say which part, like "${displayNameOf(Player) || "Missy"}, ${example}".`);
}

/** Returns true if the line was a compelled-activity command and has been dealt with. */
export function handleActivityCommand(sender: number, content: string): boolean {
	const cmd = matchActivityCommand(content);
	if (!cmd) return false;
	// "Moan" with no gag in her mouth is the moan face, as it was before v1.16.5.
	if (cmd.kind === "bare" && cmd.key === "moan") {
		const act = BARE_ACTS.find((a) => a.key === "moan");
		if (act && !bareActPossible(act)) return false;
	}
	if (!canCommand(sender, "activity")) {
		log(`heard an activity command from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard an activity command from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.compelActivity) {
		tellHypnotist(sender, '[command] Refused — they have not enabled "Made to act".');
		return true;
	}
	// Recordable into a trigger, captured not performed, while one is being built — the same
	// reason handleBodyPartLine records before it acts. Without this, "touch your breasts" said
	// during trigger setup fired the touch instead of joining the trigger (DW, 2026-09-13). After
	// the permission check (so recording needs "Made to act" like firing does) and before the
	// perform-time gates below, which are about doing it NOW, not planting it.
	const recorded = recordAction(activityActionId(cmd));
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	if (isHardLimited(activityActionId(cmd))) {
		tellHypnotist(sender, `[command] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	const refusal = depthRefusal("compelActivity");
	if (refusal) {
		tellHypnotist(sender, `[command] Refused — ${refusal}.`);
		return true;
	}
	// Command always wins over OUR OWN spoken restrictions (DW, 2026-09-12). "You cannot move"
	// is a hypnotic freeze WE applied, and a commanded touch is involuntary — the hypnotist is
	// driving her hand — so it pierces our freeze exactly as it pierces the self-touch block.
	// A REAL restraint that freezes her (a heavy item) is physical and still stops her:
	// heldByUs tells our freeze from a real one (v0.100.4: our record, not the shared item), and BC's ActivityAllowedForGroup filters
	// real bondage/chastity regardless of this check.
	if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
		tellHypnotist(sender, "[command] Refused — a restraint has them frozen; they cannot move to.");
		return true;
	}

	if (cmd.kind === "vague") {
		if (runVagueTouch(sender)) repeatTouch(sender, cmd.times, () => {
			const pick = pickVagueZone();
			return pick ? runCommandedActivity("Caress", [pick]) != null : false;
		});
		return true;
	}
	if (cmd.kind === "bare") {
		const act = BARE_ACTS.find((a) => a.key === cmd.key)!;
		if (!runBareAct(cmd.key)) {
			const why =
				act.gagged ? "BC only makes that sound through a gag, and they aren't wearing one that does"
				: cmd.key === "struggle" ? "there is nothing tying their arms or legs to struggle against"
				: "something holding them won't let them";
			tellHypnotist(sender, `[command] It won't land right now: ${why}.`);
			return true;
		}
		tellPlayer("Your body does it without waiting for you to decide.");
		noteLanded(sender);
		repeatTouch(sender, cmd.times, () => runBareAct(cmd.key));
		return true;
	}
	if (cmd.kind === "sip") {
		if (!runCommandedActivity("SipItem", ["ItemMouth"])) {
			tellHypnotist(sender, "[command] They can't take a sip right now: nothing to drink in their hand, their hands bound, or their mouth blocked.");
			return true;
		}
		tellPlayer("You lift your drink and sip before you've thought about it.");
		noteLanded(sender);
		repeatTouch(sender, cmd.times, () => runCommandedActivity("SipItem", ["ItemMouth"]) != null);
		return true;
	}
	const activity = cmd.kind === "genital" ? "MasturbateHand" : cmd.activity;
	const groups = cmd.kind === "genital" ? ["ItemVulva"] : partGroups(cmd.word);
	const landed = runCommandedActivity(activity, groups);
	if (!landed) {
		tellHypnotist(sender, `[command] "${activityWord(activity)}" won't land there right now — bound, out of reach, or not somewhere it works.`);
		return true;
	}
	tellPlayer("Your body does it without waiting for you to decide.");
	noteLanded(sender);
	repeatTouch(sender, cmd.times, () => runCommandedActivity(activity, groups) != null);
	return true;
}

/** The rest of "… three times" (v0.92.0): each further touch on its own paced tick, the same
 * rhythm as a trigger's steps, so it reads as three touches and not one pasted three times.
 * Each tick re-asks everything the first one did — still under with this hypnotist, "Made to act"
 * still granted, no real restraint freezing her — since any of it can change in between, and a
 * safeword clears the pending ticks with every other timer. The hypnotist is told if one stops.
 * `allowed` is what a touch on someone else asks besides (v1.65.0). */
function repeatTouch(sender: number, times: number | undefined, touch: () => boolean, allowed: () => boolean = () => true): void {
	let left = (times ?? 1) - 1;
	if (left <= 0) return;
	const tick = () => {
		if (!canCommand(sender, "activity") || !allowed() || !getFeatures().compelActivity || (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze"))) {
			log(`repeated touch stopped with ${left} to go — no longer allowed`);
			return;
		}
		if (!touch()) {
			tellHypnotist(sender, `[command] Stopped after fewer touches than asked — it would not land again.`);
			return;
		}
		left--;
		if (left > 0) scheduleTimer("compel-repeat", TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick);
	};
	scheduleTimer("compel-repeat", TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick);
}

/** "You cannot touch your breasts", "stop touching yourself": the touches still to come are off too
 * (v1.65.0). A command given after it still lands, as always. */
export function stopRepeatedTouch(): void {
	cancelTimer("compel-repeat");
}

/** Bare "touch yourself" — too generic, so the hands go somewhere at random, and the hypnotist
 * is quietly told it was vague (DW's call: it still happens, and it teaches specificity). Returns whether it did. */
function runVagueTouch(sender: number): boolean {
	const pick = pickVagueZone();
	if (!pick) {
		tellHypnotist(sender, "[command] Too vague — and nothing is within reach right now anyway.");
		return false;
	}
	if (!runCommandedActivity("Caress", [pick])) return false;
	tellHypnotist(sender, "[command] Too vague — their hands wander on their own. Name a part to steer them.");
	tellPlayer("Your hands move on their own, with no place in mind.");
	noteLanded(sender);
	return true;
}

// --- Commanded activities on OTHERS (v0.84.0) ---------------------------------------------
// "Missy, kiss Rei" · "Missy, pinch Rei's nipples" · "Missy, kiss me". The same verbs as the
// self grammar, aimed at somebody in the room. DW's calls, 2026-09-23:
//   - Names are EXACT: a room member's Name or Nickname, whole. No prefix, no fuzzy. A near
//     miss here would perform an intimate act on someone who was never named.
//   - "me" / "my" is whoever spoke the line — the hypnotist, by member number.
//   - No part named: a few verbs have one obvious spot (DEFAULT_PART). The rest ask.
//   - Aiming at the hypnotist rides on "Made to act". Anyone else also needs the subject's
//     "Made to touch others" (compelTouchOthers), off by default.
//   - The TARGET's consent is BC's: ActivityAllowedForGroup asked about their zone, which reads
//     their own synced settings, plus BC's item permission. We never widen it.
//   - Refusals: the hypnotist hears why when it is THEIR OWN body; for anyone else only "did
//     not land", so the command cannot be used to read a stranger's settings.
//   - Not recordable into a trigger yet (a separate piece of work).

/** Where a verb lands when no part is named. Only verbs with one obvious spot; the rest ask
 * rather than choose a place on somebody else's body. */
const DEFAULT_PART: Record<string, string> = { Kiss: "lips", Spank: "bottom", Pet: "head" };

export interface TargetedActivityCommand {
	activity: string;
	/** "me" for whoever spoke; otherwise the roster name as normalize() spells it. */
	target: string;
	/** The spoken part word, or null when none was named. */
	word: string | null;
	/** A part was named but is not one we know ("Rei's cheek"). Refused rather than read as no
	 * part at all, which would have sent the default — a kiss on the lips — somewhere else. */
	unknownPart?: string;
	/** What to penetrate with, when the line says (v1.16.23): "with your dildo". */
	tool?: PenetrateTool;
	/** "kiss me three times" (v1.65.0). Present only when more than once. */
	times?: number;
}

/** What she can penetrate with (v1.16.23). R134 Female3DCG, AllowActivity "PenetrateItem": strap-ons
 * (ItemPelvis StraponPanties, ItemDevices StrapOnSmooth/Studs, ItemVulva DoubleEndDildo), a dildo in
 * hand (ItemHandheld LargeDildo/SmallDildo: BC wants her hands free for those), the DildoGag
 * (ItemMouth), a penis (Pussy), and a few oddities (a horn, tentacles) that only "anything" picks. */
export type PenetrateTool = "strap" | "dildo" | "gag" | "cock";
const TOOL_WORDS: [RegExp, PenetrateTool][] = [
	[/\bwith (?:your|her|the|that|a) (?:dildo )?gag\b/, "gag"],
	[/\bwith (?:your|her|the|that|a) strap ?on\b|\bwith (?:your|her|the|that|a) strapon\b/, "strap"],
	[/\bwith (?:your|her|the|that|a) (?:dildo|toy)\b/, "dildo"],
	[/\bwith (?:your|her|the|that|a) (?:cock|dick|penis)\b/, "cock"],
];
const TOOL_GROUPS: Record<PenetrateTool, (g: string) => boolean> = {
	strap: (g) => g === "ItemPelvis" || g === "ItemDevices" || g === "ItemVulva",
	dildo: (g) => g === "ItemHandheld",
	gag: (g) => g.startsWith("ItemMouth"),
	cock: (g) => g === "Pussy",
};
const TOOL_NAME: Record<PenetrateTool, string> = { strap: "a strap-on", dildo: "a dildo in hand", gag: "a dildo gag", cock: "a cock" };
/** With nothing named, which to use first (v1.16.24, DW: "if someone put a dildo gag on someone they
 * want it to be used... only use the penis if requested"): toys before the body, the gag first.
 * Lower is sooner; an activity with no item ranks with the toys and keeps BC's order. */
function toolRank(item: any): number {
	if (!item) return 3;
	const g = String(item?.Asset?.Group?.Name ?? "");
	if (TOOL_GROUPS.gag(g)) return 0;
	if (TOOL_GROUPS.strap(g)) return 1;
	if (TOOL_GROUPS.dildo(g)) return 2;
	if (TOOL_GROUPS.cock(g)) return 9;
	return 3;
}

/** Does this BC item (from an ItemActivity or her appearance) count as `tool`? No tool: anything. */
function itemIsTool(item: any, tool?: PenetrateTool): boolean {
	return !tool || TOOL_GROUPS[tool](String(item?.Asset?.Group?.Name ?? ""));
}

/** Parse "<verb> <Name>[’s <part>]", "<verb> <Name> on the <part>", "<verb> me [on my <part>]"
 * and "<verb> my <part>". `roster` is every name that may be aimed at — this is pure, so the
 * grammar is testable without a room. Longest name first, so "Rei Chan" is not read as "Rei". */
export function matchTargetedActivityCommand(content: string, roster: string[]): TargetedActivityCommand | null {
	const raw = matchTargetedRaw(content, roster);
	if (!raw) return null;
	const times = repeatCount(content);
	const cmd = times > 1 ? { ...raw, times } : raw;
	// "fuck me hard" (v1.16.17, DW): slow by default, fast when the line says so.
	if (!cmd.activity.startsWith("Penetrate")) return cmd;
	const text = normalize(content);
	const tool = TOOL_WORDS.find(([re]) => re.test(text))?.[1];
	const fast = PENETRATE_FAST.test(text);
	return { ...cmd, ...(fast ? { activity: "PenetrateFast" } : {}), ...(tool ? { tool } : {}) };
}

function matchTargetedRaw(content: string, roster: string[]): TargetedActivityCommand | null {
	// The count is read apart (repeatCount), so "hug me twice" is "hug me".
	const text = orderText(content).replace(/ (?:(?:one|two|three|four|five|\d+) times?|twice|thrice)\b/g, "");
	if (!text || isSelfReferential(text) || COMMAND_NEGATION.test(text)) return null;
	const names = [...new Set(roster.map((n) => normalize(String(n ?? ""))).filter((n) => n && n !== "me" && n !== "my"))]
		.sort((a, b) => b.length - a.length);
	for (const v of ACTIVITY_VERBS) {
		if (v.selfOnly) continue;
		const part = `(${verbParts(v).join("|")})`;
		const hit = (rest: string, lead: string): { word: string | null; unknownPart?: string } | null => {
			// normalize() turns "Rei's" into "rei s", so the possessive is a bare "s" token.
			const m =
				new RegExp(`^${lead}(?: s)? ${part}\\b`).exec(rest) ??
				new RegExp(`^${lead} (?:on|by|in) (?:the|her|his|their|my) ${part}\\b`).exec(rest);
			if (m) return { word: m[1] };
			// A verb with its own short list never claims a part it doesn't know (v1.16.5).
			if (!v.parts) {
				const other = new RegExp(`^${lead}(?: s| on (?:the|her|his|their|my)) ([a-z]+)`).exec(rest);
				if (other) return { word: null, unknownPart: other[1] };
			}
			// A default only when nothing else follows the name: "grab me", not "grab me a drink".
			if (v.defaultPart) {
				// "fuck me hard with your strap on" (v1.16.17): adverbs either side of a "with your <thing>".
				const adv = "(?: (?:now|please|gently|softly|tight|tightly|close|closer|again|hard|harder|rough|roughly|slowly|slow|fast|faster|deep|deeply|for me|for us))*";
				return new RegExp(`^${lead}${adv}(?: with (?:your|her|his|their|the|that|a) [a-z]+(?: on| gag)?)?${adv}$`).test(rest)
					? { word: v.defaultPart }
					: null;
			}
			if (v.parts) return null;
			return new RegExp(`^${lead}\\b`).test(rest) ? { word: null } : null;
		};
		const at = orderIndex(text, v.re);
		const m = at < 0 ? null : new RegExp(`^${v.re.source} (.+)$`).exec(text.slice(at));
		// "feel my voice", "feel my hands on you" is ordinary patter, not an order to caress
		// the hypnotist — and a match here pre-empts every suggestion after it. So "feel" is
		// a self-only verb; touch, caress, stroke and rub still aim.
		if (!m || /^feel\b/.test(m[0])) continue;
		const rest = m[m.length - 1];
		// Only a KNOWN part after "my": "rub my back" falls through to the suggestion table
		// untouched rather than being claimed and refused.
		const mine = new RegExp(`^my ${part}\\b`).exec(rest);
		if (mine) return { activity: v.activity, target: "me", word: mine[1] };
		const me = hit(rest, "me");
		if (me) return { activity: v.activity, target: "me", ...me };
		for (const n of names) {
			const got = hit(rest, n);
			if (got) return { activity: v.activity, target: n, ...got };
		}
	}
	return null;
}

/** Everyone in the room but us, off BC's own roster on OUR client. */
function roomOthers(): any[] {
	const roster = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
	return (roster as any[]).filter((c) => c?.MemberNumber && c.MemberNumber !== Player?.MemberNumber);
}

const namesOf = (c: any): string[] => [c?.Name, c?.Nickname].filter((n) => typeof n === "string" && n.trim());

/** BC's item permission — may WE use items on them. Only an explicit false blocks, so a BC
 * that lacks the function, or answers something unexpected, leaves the decision to
 * ActivityAllowedForGroup rather than silently switching the feature off.
 *
 * UNVERIFIED against BC source (unreachable from where this was written): that
 * ServerChatRoomGetAllowItem(source, target) exists with this shape, and whether BC itself
 * gates ACTIVITIES on item permission at all. Honouring it can only refuse more, never less,
 * which is the side DW asked to err on ("any limitations will stop me"). */
function itemPermissionBlocks(target: any): boolean {
	try {
		if (typeof ServerChatRoomGetAllowItem === "function") return ServerChatRoomGetAllowItem(Player, target) === false;
	} catch {
		/* fall through to the synced flag */
	}
	return target?.AllowItem === false;
}

/** Why a touch on the HYPNOTIST's own body did not land, in terms of their own settings. Only
 * ever called for the hypnotist — never for a third party (see the header above). Names a cause
 * only where one is positively identified; otherwise lists where to look, rather than guess. */
function ownRefusalReason(hyp: any, word: string, groups: string[]): string {
	if (itemPermissionBlocks(hyp))
		return "your BC item permissions don't let them use items on you. Whitelist them, or lower your item permission";
	if (hyp?.ArousalSettings?.Active === "Inactive")
		return "your BC arousal preference is set to Inactive, which turns activities on you off";
	if (typeof PreferenceGetArousalZone === "function") {
		try {
			const closed = groups.every((g) => (PreferenceGetArousalZone(hyp, g)?.Factor ?? 1) <= 0);
			if (closed) return `your BC arousal zones have your ${word} set to no`;
		} catch {
			/* fall through to the general answer */
		}
	}
	return (
		"something blocks it in BC — your arousal settings for that activity or zone, or they " +
		"cannot reach (gagged, hands bound, too far away)"
	);
}

/** Is she wearing something BC lets her penetrate with (a strap-on)? R134 Character.js
 * CharacterItemsForActivity(C, "PenetrateItem"): a worn item whose AllowActivity has it. */
function wearsPenetrateItem(tool?: PenetrateTool): boolean {
	try {
		if (typeof CharacterItemsForActivity === "function") return CharacterItemsForActivity(Player, "PenetrateItem").some((i: any) => itemIsTool(i, tool));
	} catch {
		/* fall through */
	}
	return (Player?.Appearance ?? []).some(
		(i: any) => [...(i?.Property?.AllowActivity ?? []), ...(i?.Asset?.AllowActivity ?? [])].includes("PenetrateItem") && itemIsTool(i, tool),
	);
}

/** Returns true if the line was an activity command aimed at someone else, and has been dealt
 * with. Runs before the self grammar; a line with "your <part>" never matches here. */
export function handleTargetedActivityCommand(sender: number, content: string): boolean {
	const roster = roomOthers();
	const cmd = matchTargetedActivityCommand(content, roster.flatMap(namesOf));
	if (!cmd) return false;
	if (!canCommand(sender, "touch-other")) {
		log(`heard a targeted activity command from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard a targeted activity command from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.compelActivity) {
		tellHypnotist(sender, '[command] Refused — they have not enabled "Made to act".');
		return true;
	}
	let target: any;
	if (cmd.target === "me") {
		target = roster.find((c) => c.MemberNumber === sender);
	} else {
		const hits = roster.filter((c) => namesOf(c).some((n) => normalize(n) === cmd.target));
		if (hits.length > 1) {
			tellHypnotist(sender, `[command] Refused — more than one person here answers to "${cmd.target}". I won't guess which.`);
			return true;
		}
		target = hits[0];
	}
	if (!target) {
		tellHypnotist(sender, "[command] Refused — I can't find who that's aimed at in the room.");
		return true;
	}
	// "Kiss me" from someone she was opened to (v1.32.0) is touching someone else: only her
	// hypnotist is spared "Made to touch others".
	const onHypnotist = target.MemberNumber === sender;
	const verb = activityWord(cmd.activity);
	if (!(onHypnotist && isSessionActiveWith(sender)) && !f.compelTouchOthers) {
		tellHypnotist(sender, '[command] Refused — they have not enabled "Made to touch others".');
		return true;
	}
	if (isRecording()) {
		tellHypnotist(sender, "[command] Not recorded — a trigger can't aim at a person yet, only at themselves.");
		return true;
	}
	if (isActivityLimited(cmd.activity) || (cmd.activity === "PenetrateSlow" && isActivityLimited("PenetrateFast"))) {
		tellHypnotist(sender, `[command] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	const refusal = depthRefusal("compelActivity");
	if (refusal) {
		tellHypnotist(sender, `[command] Refused — ${refusal}.`);
		return true;
	}
	// Same rule as the self grammar: OUR freeze yields to a command, a real restraint does not.
	if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
		tellHypnotist(sender, "[command] Refused — a restraint has them frozen; they cannot move to.");
		return true;
	}
	if (cmd.unknownPart) {
		tellHypnotist(sender, `[command] I don't know "${cmd.unknownPart}" as a body part, so nothing happened.`);
		return true;
	}
	const word = cmd.word ?? DEFAULT_PART[cmd.activity] ?? null;
	if (!word) {
		const who = onHypnotist ? "my" : `${cmd.target}'s`;
		tellHypnotist(sender, `[command] Name a part — "${verb}" has no obvious spot. For example: "${verb} ${who} arms".`);
		return true;
	}
	const groups = partGroups(word);
	const landed = itemPermissionBlocks(target) ? null : runCommandedActivity(cmd.activity, groups, target, cmd.tool);
	if (!landed) {
		// Her own state, so said whoever it was aimed at (v1.16.17, DW: no strap-on, declined).
		if (cmd.activity.startsWith("Penetrate") && !wearsPenetrateItem(cmd.tool)) {
			tellHypnotist(
				sender,
				cmd.tool
					? `[command] Refused — they don't have ${TOOL_NAME[cmd.tool]} to do that with.`
					: "[command] Refused — they have nothing to do that with: no strap-on, dildo in hand or dildo gag.",
			);
			return true;
		}
		if (onHypnotist && cmd.activity === "SuckPenetrateItem") {
			tellHypnotist(sender, `[command] "suck" didn't land on you — you need a strap-on on or a penis, nothing over it, and their mouth free (not gagged), and your BC settings have to allow it there.`);
			return true;
		}
		if (onHypnotist && cmd.activity.startsWith("Penetrate")) {
			tellHypnotist(sender, `[command] "${verb}" didn't land on you — your ${word} has to be bare and empty (no clothing, belt or toy in the way, and an open mouth for a mouth), and your BC settings have to allow it there. A dildo in hand needs their hands free; a dildo gag needs nothing else over their mouth.`);
			return true;
		}
		// Kneeling is a pose everyone in the room can see, so naming it tells nobody's settings.
		if (NEEDS_KNEELING.has(cmd.activity) && typeof target.IsKneeling === "function" && !target.IsKneeling()) {
			tellHypnotist(sender, `[command] "${verb}" didn't land — ${onHypnotist ? "you have" : `${displayNameOf(target)} has`} to be kneeling first.`);
			return true;
		}
		if (NEEDS_FEET.has(cmd.activity) && typeof Player?.CanWalk === "function" && !Player.CanWalk()) {
			tellHypnotist(sender, `[command] "${verb}" didn't land — their legs are bound, so they can't get up to do it.`);
			return true;
		}
		if (onHypnotist) tellHypnotist(sender, `[command] "${verb}" didn't land on you — ${ownRefusalReason(target, word, groups)}.`);
		else tellHypnotist(sender, `[command] "${verb}" didn't land.`);
		return true;
	}
	log(`commanded ${cmd.activity} on ${target.MemberNumber}'s ${landed}`);
	tellPlayer("Your body moves to them without waiting for you to decide.");
	pulse();
	const member = target.MemberNumber;
	repeatTouch(
		sender,
		cmd.times,
		() => {
			const there = roomOthers().find((c) => c.MemberNumber === member);
			return !!there && !itemPermissionBlocks(there) && runCommandedActivity(cmd.activity, groups, there, cmd.tool) != null;
		},
		() => (member === sender && isSessionActiveWith(sender)) || !!getFeatures().compelTouchOthers,
	);
	return true;
}
