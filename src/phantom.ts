// Phantom touch (v1.19.0, DW 2026-11-26): "Missy, you feel a hand on your thigh", "you feel lips on
// your neck", "you feel hands all over you". She feels a touch nobody is giving her.
//
// DW: "I do want the touch to have the same effect as real touch would have and I am the only one
// that sees the touch." So it goes through BC's own ActivityEffect, exactly the call BC's "Arousal
// processing" handler makes for a real touch aimed at her (R134 ChatRoom.js, priority 210): her own
// liking for that activity and that zone, her fetishes, the zone's orgasm setting and the
// activity's expression all apply, as they would. Nothing is sent as an activity: a fake one in the
// room would read as someone really touching her. Her face can change, as with any touch, and the
// room sees a face change because BC syncs it.
//
// The room (DW's choice, "A reaction, no place", with "But room would not see it every time. Just
// some times"): now and then a short reaction that never says where, behind "Others see your
// reactions" (tellRoom). At most one in ROOM_CHANCE, and never two within ROOM_GAP_MS.
//
// Numbness wins: "you feel nothing when I touch you" covers touches she imagines too.
//
// Pure parsing up top (unit-tested); BC calls only in feelPhantom.

import { log } from "./log";
import { BODY_PARTS } from "./selftouch";
import { isNumb } from "./suppression";
import { tellPlayer, tellRoom, fillTokens } from "./notify";
import { plainParts } from "./order-line";
import { TOUCHES } from "./touches";

export type PhantomTouch = {
	/** A BC activity name: what it feels like, for her preferences. */
	activity: string;
	/** The body-part word as said ("thighs"), or "all" for all over her, or "" for unnamed. */
	part: string;
};

/** A trigger action: "feel:Caress:thighs", "feel:Kiss:", "feel:Caress:all". */
export const PHANTOM_PREFIX = "feel:";

// What touches her, from the touch table (touches.ts). The noun gives the activity unless a stronger verb on
// the line says otherwise: "a hand squeezes your breast", "fingers pinch your nipples".
const IMAGINED = TOUCHES.filter((t) => t.imagined).map((t) => ({ activity: t.activity, ...t.imagined! }));
const imagined = (activity: string) => IMAGINED.find((t) => t.activity === activity);
const nounIn = (text: string) => IMAGINED.find((t) => t.noun?.test(text))?.activity;
const verbIn = (text: string) => IMAGINED.find((t) => t.verb?.test(text));

// v1.46.0 (DW 2026-12-13): the kinds that need more than a noun and a verb.
// Fingers inside her (BC's MasturbateHand), being fucked (PenetrateSlow, or PenetrateFast when the
// line says so), a hand over her mouth (HandGag) and a hand on her throat (Choke).
const HAND = /\b(?:hand|hands|palm|palms|finger|fingers|fingertips|someone|somebody)\b/;
const FINGERS = /\b(?:finger|fingers|fingertips|fingering)\b/;
const INSIDE = /\b(?:inside|into|in) (?:you\b|your (?:pussy|cunt|vulva|crotch|ass|butt|bottom|bum|mouth|throat)\b)/;
const COCK = /\b(?:cock|cocks|dick|dicks|strap ?on|strapon|shaft)\b/;
// It has to be done to her (v1.65.0): "so fucking good" and "your heart pounding" were both read as being fucked.
const SEX = "pussy|cunt|vulva|crotch|ass|butt|bottom|bum|mouth|throat";
const FUCK = new RegExp(
	String.raw`(?<!\b(?:so|too|really|very|how|feel) )\b(?:fuck(?:s|ing|ed)?|penetrat(?:es?|ing|ed))\b(?= (?:you|your|yourself|in|into|inside|hard|deep|deeply|rough|roughly|fast|slow|slowly|by|from|again)\b|$)` +
		String.raw`|\b(?:thrust(?:s|ing)?|pound(?:s|ing)?)\b(?: (?:in|into|inside|deep|deeper|hard|harder|at))* (?:you\b|your (?:${SEX})\b)`,
);
const ENTER = /\b(?:enter|enters|entering|slide|slides|sliding|push|pushes|pushing|fill|fills|filling|stretch|stretches|stretching)\b/;
const HARD = /\b(?:hard|harder|fast|faster|rough|roughly|pound|pounds|pounding)\b/;
const OVER_MOUTH = /\b(?:over|covers?|covering|clamps?|clamping|muffles?|muffling) (?:your )?(?:mouth|lips)\b|\bcovers? your (?:mouth|lips)\b/;
const ON_THROAT = /\b(?:on|around|round|against) your throat\b|\b(?:around|round) your neck\b|\b(?:choke|chokes|choking|tighten|tightens|tightening|grip|grips|gripping|squeeze|squeezes|squeezing|wrap|wraps|wrapping|close|closes|closing)\b.*\byour (?:throat|neck)\b/;

/** Where an inside touch goes: her pussy unless the line names her ass or mouth. */
function insidePart(rest: string): string {
	if (/\byour (?:ass|butt|bottom|bum)\b/.test(rest)) return "ass";
	if (/\byour (?:mouth|throat|lips)\b/.test(rest)) return "mouth";
	return "pussy";
}

/** The v1.46.0 kinds, read from the clause before anything else. */
function matchSpecial(rest: string): PhantomTouch | null {
	// "you feel your heart …" is her own body, unless it is where she is taken.
	if (new RegExp(`^your (?!(?:${SEX})\\b)`).test(rest)) return null;
	const toucher = rest.replace(/\byour [a-z]+\b/g, " ");
	if (FUCK.test(rest) || (COCK.test(toucher) && (INSIDE.test(rest) || ENTER.test(rest)))) {
		return { activity: HARD.test(rest) ? "PenetrateFast" : "PenetrateSlow", part: insidePart(rest) };
	}
	if (FINGERS.test(toucher) && (INSIDE.test(rest) || /\bfinger(?:s|ing)? you\b/.test(rest) || /\bfingering\b/.test(rest))) {
		return { activity: "MasturbateHand", part: insidePart(rest) };
	}
	if (HAND.test(toucher) && OVER_MOUTH.test(rest)) return { activity: "HandGag", part: "mouth" };
	if (HAND.test(toucher) && ON_THROAT.test(rest)) return { activity: "Choke", part: "throat" };
	return null;
}

// A touch named somewhere its kind can't go becomes the nearest kind that can (`otherwise`), so her
// preferences are asked about something BC knows.

/** Every zone a part word can mean. */
function partZones(word: string): string[] {
	return BODY_PARTS[word] ?? (EXTRA_ZONES[word] ? [EXTRA_ZONES[word]] : []);
}

/** The zone a touch lands on: the first of the part's zones its kind can take. */
export function phantomZoneFor(t: PhantomTouch): string | null {
	const zones = partZones(t.part || imagined(t.activity)?.part || "");
	const allowed = imagined(t.activity)?.zones;
	return (allowed ? zones.find((z) => allowed.includes(z)) : undefined) ?? zones[0] ?? null;
}

/** A touch named where its kind can't go becomes the nearest kind that can. */
function fit(t: PhantomTouch): PhantomTouch {
	if (t.activity === "Cuddle") return { activity: t.part === "all" || !t.part || t.part === "arms" ? "Cuddle" : "Caress", part: t.part === "arms" ? "" : t.part };
	const allowed = imagined(t.activity)?.zones;
	if (!allowed || t.part === "all" || !t.part) return t;
	const zones = partZones(t.part);
	if (!zones.length || zones.some((z) => allowed.includes(z))) return t;
	// Sucked or nibbled between her legs is licked there.
	if ((t.activity === "Suck" || t.activity === "Nibble") && (zones.includes("ItemVulva") || zones.includes("ItemVulvaPiercings"))) return { activity: "Lick", part: t.part };
	if (t.activity === "MassageHands" && !zones.includes("ItemBreast")) return { activity: "Caress", part: t.part };
	return { activity: imagined(t.activity)?.otherwise ?? "Caress", part: t.part };
}
/** "you feel …", "you suddenly feel …", "you can feel …", "you will feel …". */
const LEAD = /\byou (?:can |will |suddenly |slowly |begin to |start to |now )?feel (.+)$/;
const NEGATED = /\b(?:not|never|nothing|no|nobody|cannot|stop)\b/;
const PLACE = /\b(?:on|against|over|along|across|between|around|up|down|in|inside|at|under|through|behind) (?:the (?:back|side|nape|small|top|front|inside|tip|curve) of )?(?:you|your)\b/;
const STROKE = /\b(?:strokes?|stroking|brush(?:es)?|slides?|runs?|traces?|rubs?|caress(?:es)?|massages?|brushing|sliding|running|tracing|rubbing|caressing|touching)\b/;
const ALL_OVER = /\b(?:all over (?:you|your body)|everywhere|all of you)\b/;

/** "back" isn't a BODY_PARTS word (nothing blocks touching it); BC's nearest zone. */
const EXTRA_ZONES: Record<string, string> = { back: "ItemTorso", thigh: "ItemLegs", hand: "ItemHands", arm: "ItemArms", foot: "ItemBoots", hip: "ItemPelvis", shoulder: "ItemArms", cheek: "ItemHead", cheeks: "ItemHead", skin: "ItemTorso", body: "ItemTorso", fingers: "ItemHands", finger: "ItemHands", shoulders: "ItemArms", hips: "ItemPelvis" };
/** Where "all over you" lands, one after another. */
const ALL_ZONES = ["ItemNeck", "ItemArms", "ItemTorso", "ItemLegs", "ItemBreast", "ItemButt"];

/** The zone a part word means, or null. */
export function phantomZone(word: string): string | null {
	return BODY_PARTS[word]?.[0] ?? EXTRA_ZONES[word] ?? null;
}

/** What touches her, and what it does: a verb wins over a hand, a strong one over anything. */
const withVerb = (noun: string, verb: ReturnType<typeof verbIn>): string => (verb && (noun === "Caress" || verb.strong) ? verb.activity : noun);

/** Read a phantom touch from a line, or null. Normalised text: lower case, punctuation spaced. */
export function matchPhantomTouch(content: string): PhantomTouch | null {
	const text = content
		.toLowerCase()
		.replace(/[‘’ʼ']/g, "")
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	const m = LEAD.exec(text);
	if (!m) return null;
	// Only its own clause: "… a hand between your legs and you cannot speak" is still a touch (v1.19.5).
	const rest = plainParts(m[1]).split(/\s(?:and|then|but|while|as)\s(?=you\b|your\b)/)[0];
	if (NEGATED.test(rest)) return null;
	const special = matchSpecial(rest);
	if (special) return special;
	// "between your legs / thighs" is the crotch, not the legs (v1.19.5).
	if (/\bbetween your (?:legs|thighs)\b/.test(rest)) {
		const toucherOnly = rest.replace(/\bbetween your (?:legs|thighs)\b/, " ");
		const n = nounIn(toucherOnly);
		if (!n) return null;
		return fit({ activity: withVerb(n, verbIn(rest)), part: "crotch" });
	}
	// "you feel your hands go heavy" is about her own body; "you feel warm" names nothing touching.
	if (/^your\b/.test(rest)) return null;
	// What touches her is read without the part: "a hand on your lips" is a hand, not a kiss.
	const toucher = rest.replace(/\byour [a-z]+\b/g, " ");
	const noun = nounIn(toucher);
	const verb = verbIn(rest);
	// Someone, something or "me" touches her only by doing it (v1.65.0): "something warm spreading all
	// over you" and "someone behind you" are no touch.
	const doer = /\b(?:someone|somebody|something|me)\b/.test(toucher) && (!!verb || STROKE.test(rest));
	const kind = noun ?? (doer ? "Caress" : null);
	if (!kind) return null;
	// "my fingers in your mind": patter.
	if (/\byour (?:mind|thoughts?|soul|brain|heart|memory|memories|dreams?|will|breath|subconscious|name)\b/.test(rest)) return null;
	// It has to reach her: a place ("on your thigh", "all over you") or something done to her ("a
	// hand squeezes …", "fingers stroke …"). So "you can feel my hands" stays the numbness release,
	// and "you feel someone watching you" is nothing.
	if (!PLACE.test(rest) && !ALL_OVER.test(rest) && !verb && !STROKE.test(rest)) return null;
	const activity = withVerb(kind, verb);
	if (ALL_OVER.test(rest)) return fit({ activity, part: "all" });
	const words = /\byour ([a-z]+)\b/g;
	let w: RegExpExecArray | null;
	while ((w = words.exec(rest))) {
		const word = w[1];
		if (phantomZone(word)) return fit({ activity, part: word });
		if (phantomZone(`${word}s`)) return fit({ activity, part: `${word}s` });
	}
	return fit({ activity, part: "" });
}

export function phantomActionId(t: PhantomTouch): string {
	return `${PHANTOM_PREFIX}${t.activity}:${t.part}`;
}

export function parsePhantomId(id: string): PhantomTouch | null {
	if (!id.startsWith(PHANTOM_PREFIX)) return null;
	const [activity, part = ""] = id.slice(PHANTOM_PREFIX.length).split(":");
	return activity ? { activity, part } : null;
}

/** How a trigger's list reads it: "you feel a hand on your thighs". */
export function describePhantom(t: PhantomTouch): string {
	if (t.activity === "Cuddle") return "you feel arms around you";
	if (t.part === "all") return t.activity === "Caress" ? "you feel hands all over you" : `you feel ${imagined(t.activity)?.words ?? "a touch on"} you, all over`;
	return `you feel ${imagined(t.activity)?.words ?? "a touch on"} your ${t.part || imagined(t.activity)?.part || "skin"}`;
}

const pick = <T>(list: T[], rnd: () => number): T => list[Math.floor(rnd() * list.length) % list.length];

/** Her private line. Never says who: nobody is there. */
export function phantomLine(t: PhantomTouch, rnd: () => number = Math.random): string {
	if (t.part === "all") {
		return pick(
			[
				"Hands are everywhere at once: your neck, your waist, your thighs, and nobody is there.",
				"Unseen hands roam all over you, slow and sure, as if they own you.",
				"You are touched all over, everywhere at once, by no one at all.",
			],
			rnd,
		);
	}
	const p = t.part || imagined(t.activity)?.part || "skin";
	return pick((imagined(t.activity) ?? imagined("Caress")!).lines(p), rnd);
}

const ROOM_LINES = [
	"{name} shivers, though nobody is touching {them}.",
	"{name} squirms and bites {their} lip.",
	"{name} gasps softly at nothing.",
	"{name} shifts, as if someone had brushed against {them}.",
];
export const ROOM_CHANCE = 3;
export const ROOM_GAP_MS = 3 * 60_000;
let lastRoomAt = -Infinity;

/** For the tests. */
export function resetPhantomRoom(): void {
	lastRoomAt = -Infinity;
}

export type PhantomResult = "felt" | "numb" | "no-arousal";

/** She feels it. "numb": numbness took it; "no-arousal": felt, but her BC arousal is off. */
export function feelPhantom(t: PhantomTouch, rnd: () => number = Math.random, now: number = Date.now()): PhantomResult {
	if (isNumb()) {
		tellPlayer("Something reaches for you and lands on nothing at all.");
		log(`phantom ${t.activity}:${t.part}: numb`);
		return "numb";
	}
	tellPlayer(phantomLine(t, rnd));
	const allowed = imagined(t.activity)?.zones;
	const allZones = allowed ? (ALL_ZONES.filter((z) => allowed.includes(z)).length ? ALL_ZONES.filter((z) => allowed.includes(z)) : [allowed[0]]) : ALL_ZONES;
	const zones = t.part === "all" ? allZones : [phantomZoneFor(t) ?? "ItemTorso"];
	const active = Player?.ArousalSettings?.Active;
	const arousal = (active === "Hybrid" || active === "Automatic") && typeof ActivityEffect === "function";
	if (arousal) {
		// The call BC makes for a real touch on her, with her as the source: no one else is there.
		for (const zone of t.part === "all" ? [pick(zones, rnd), pick(zones, rnd), pick(zones, rnd)] : zones) {
			try {
				ActivityEffect(Player, Player, t.activity, zone, 1);
			} catch (err) {
				log(`phantom ActivityEffect failed on ${zone}:`, err);
			}
		}
	}
	if (now - lastRoomAt >= ROOM_GAP_MS && Math.floor(rnd() * ROOM_CHANCE) === 0) {
		lastRoomAt = now;
		tellRoom(fillTokens(pick(ROOM_LINES, rnd)));
	}
	log(`phantom ${t.activity}:${t.part}${arousal ? "" : " (no arousal)"}`);
	return arousal ? "felt" : "no-arousal";
}
