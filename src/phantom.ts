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

export type PhantomTouch = {
	/** A BC activity name: what it feels like, for her preferences. */
	activity: string;
	/** The body-part word as said ("thighs"), or "all" for all over her, or "" for unnamed. */
	part: string;
};

/** A trigger action: "feel:Caress:thighs", "feel:Kiss:", "feel:Caress:all". */
export const PHANTOM_PREFIX = "feel:";

// What touches her. The noun gives the activity unless a stronger verb on the line says otherwise.
const NOUNS: [RegExp, string][] = [
	[/\b(?:arms)\b/, "Cuddle"],
	[/\b(?:lips|kiss|kisses|mouth)\b/, "Kiss"],
	[/\b(?:tongue|lick|licks)\b/, "Lick"],
	[/\b(?:teeth|bite|bites|nip)\b/, "Bite"],
	[/\b(?:spank|smack|swat)\b/, "Spank"],
	[/\b(?:slap)\b/, "Slap"],
	[/\b(?:pinch)\b/, "Pinch"],
	[/\b(?:nails|scratch)\b/, "Scratch"],
	[/\b(?:hand|hands|palm|palms|finger|fingers|fingertips|touch(?! of\b)|touches|caress|caresses)\b/, "Caress"],
];
// A verb that changes what a hand does: "a hand squeezes your breast", "fingers pinch your nipples".
const VERBS: [RegExp, string][] = [
	[/\b(?:grope|gropes|groping|squeeze|squeezes|squeezing|fondle|fondles|fondling|grab|grabs|grabbing|knead|kneads)\b/, "Grope"],
	[/\b(?:pinch|pinches|pinching|twist|twists|tweak|tweaks)\b/, "Pinch"],
	[/\b(?:spank|spanks|spanking|smack|smacks|swat|swats)\b/, "Spank"],
	[/\b(?:slap|slaps|slapping)\b/, "Slap"],
	[/\b(?:tickle|tickles|tickling)\b/, "Tickle"],
	[/\b(?:scratch|scratches|scratching|rake|rakes)\b/, "Scratch"],
	[/\b(?:tug|tugs|tugging|pull|pulls|pulling|yank|yanks)\b(?=.*\bhair\b)/, "Pull"],
	[/\b(?:suck|sucks|sucking|suckle|suckles|suckling)\b/, "Suck"],
	[/\b(?:nibble|nibbles|nibbling)\b/, "Nibble"],
	[/\b(?:hug|hugs|hugging|embrace|embraces|embracing|cuddle|cuddles|cuddling|nuzzle|nuzzles|nuzzling)\b/, "Cuddle"],
	[/\b(?:pat|pats|patting|pet|pets|petting|headpat|headpats)\b/, "Pet"],
	[/\b(?:massage|massages|massaging)\b/, "MassageHands"],
	[/\b(?:kiss|kisses|kissing)\b/, "Kiss"],
	[/\b(?:lick|licks|licking)\b/, "Lick"],
	[/\b(?:bite|bites|biting)\b/, "Bite"],
];
/** A verb that wins over any toucher, not only a hand: lips that suck, teeth that nibble, arms that hug. */
const STRONG_VERBS = new Set(["Pull", "Suck", "Nibble", "Cuddle"]);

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

// The zones BC lets each of the newer kinds land on (R134 ActivityFemale3DCG, Target). A touch named
// somewhere its kind can't go becomes the nearest kind that can (FALLBACK), so her preferences are
// asked about something BC knows.
const TARGETS: Record<string, string[]> = {
	MasturbateHand: ["ItemBreast", "ItemButt", "ItemVulva", "ItemVulvaPiercings", "ItemMouth"],
	PenetrateSlow: ["ItemButt", "ItemMouth", "ItemVulva"],
	PenetrateFast: ["ItemButt", "ItemMouth", "ItemVulva"],
	Suck: ["ItemBoots", "ItemHands", "ItemNipples"],
	Cuddle: ["ItemArms", "ItemNose"],
	HandGag: ["ItemMouth"],
	Choke: ["ItemNeck", "ItemNose"],
	Pet: ["ItemHead", "ItemNose"],
	MassageHands: ["ItemArms", "ItemBoots", "ItemButt", "ItemFeet", "ItemLegs", "ItemNeck", "ItemPelvis", "ItemTorso", "ItemTorso2"],
	Nibble: ["ItemArms", "ItemBoots", "ItemEars", "ItemFeet", "ItemHands", "ItemLegs", "ItemMouth", "ItemNeck", "ItemNipples", "ItemNose", "ItemPelvis", "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings"],
};
const FALLBACK: Record<string, string> = { Suck: "Kiss", Nibble: "Bite", MassageHands: "Grope", Pet: "Caress", Cuddle: "Caress" };

/** Every zone a part word can mean. */
function partZones(word: string): string[] {
	return BODY_PARTS[word] ?? (EXTRA_ZONES[word] ? [EXTRA_ZONES[word]] : []);
}

/** The zone a touch lands on: the first of the part's zones its kind can take. */
export function phantomZoneFor(t: PhantomTouch): string | null {
	const zones = partZones(t.part || DEFAULT_PART[t.activity] || "");
	const allowed = TARGETS[t.activity];
	return (allowed ? zones.find((z) => allowed.includes(z)) : undefined) ?? zones[0] ?? null;
}

/** A touch named where its kind can't go becomes the nearest kind that can. */
function fit(t: PhantomTouch): PhantomTouch {
	if (t.activity === "Cuddle") return { activity: t.part === "all" || !t.part || t.part === "arms" ? "Cuddle" : "Caress", part: t.part === "arms" ? "" : t.part };
	const allowed = TARGETS[t.activity];
	if (!allowed || t.part === "all" || !t.part) return t;
	const zones = partZones(t.part);
	if (!zones.length || zones.some((z) => allowed.includes(z))) return t;
	// Sucked or nibbled between her legs is licked there.
	if ((t.activity === "Suck" || t.activity === "Nibble") && (zones.includes("ItemVulva") || zones.includes("ItemVulvaPiercings"))) return { activity: "Lick", part: t.part };
	if (t.activity === "MassageHands" && !zones.includes("ItemBreast")) return { activity: "Caress", part: t.part };
	return { activity: FALLBACK[t.activity] ?? "Caress", part: t.part };
}
/** "you feel …", "you suddenly feel …", "you can feel …", "you will feel …". */
const LEAD = /\byou (?:can |will |suddenly |slowly |begin to |start to |now )?feel (.+)$/;
const NEGATED = /\b(?:not|never|nothing|no|nobody|cannot|stop)\b/;
const PLACE = /\b(?:on|against|over|along|across|between|around|up|down|in|inside|at|under|through|behind) (?:the (?:back|side|nape|small|top|front|inside|tip|curve) of )?(?:you|your)\b/;
const STROKE = /\b(?:strokes?|stroking|brush(?:es)?|slides?|runs?|traces?|rubs?|caress(?:es)?|massages?|brushing|sliding|running|tracing|rubbing|caressing|touching)\b/;
const ALL_OVER = /\b(?:all over (?:you|your body)|everywhere|all of you)\b/;

/** Where an unnamed touch lands, by activity: BC zone and the word she is told. */
const DEFAULT_PART: Record<string, string> = {
	Caress: "thighs", Kiss: "neck", Lick: "neck", Bite: "neck", Spank: "butt", Slap: "butt",
	Pinch: "butt", Scratch: "back", Tickle: "ribs", Grope: "breasts", Pull: "hair",
	MasturbateHand: "pussy", PenetrateSlow: "pussy", PenetrateFast: "pussy", Suck: "nipples", Cuddle: "arms",
	HandGag: "mouth", Choke: "throat", Pet: "head", MassageHands: "back", Nibble: "neck",
};
/** "back" isn't a BODY_PARTS word (nothing blocks touching it); BC's nearest zone. */
const EXTRA_ZONES: Record<string, string> = { back: "ItemTorso", thigh: "ItemLegs", hand: "ItemHands", arm: "ItemArms", foot: "ItemBoots", hip: "ItemPelvis", shoulder: "ItemArms", cheek: "ItemHead", cheeks: "ItemHead", skin: "ItemTorso", body: "ItemTorso", fingers: "ItemHands", finger: "ItemHands", shoulders: "ItemArms", hips: "ItemPelvis" };
/** Where "all over you" lands, one after another. */
const ALL_ZONES = ["ItemNeck", "ItemArms", "ItemTorso", "ItemLegs", "ItemBreast", "ItemButt"];

/** The zone a part word means, or null. */
export function phantomZone(word: string): string | null {
	return BODY_PARTS[word]?.[0] ?? EXTRA_ZONES[word] ?? null;
}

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
		const n = NOUNS.find(([re]) => re.test(toucherOnly));
		if (!n) return null;
		const v = VERBS.find(([re]) => re.test(rest));
		return fit({ activity: v && (n[1] === "Caress" || STRONG_VERBS.has(v[1])) ? v[1] : n[1], part: "crotch" });
	}
	// "you feel your hands go heavy" is about her own body; "you feel warm" names nothing touching.
	if (/^your\b/.test(rest)) return null;
	// What touches her is read without the part: "a hand on your lips" is a hand, not a kiss.
	const toucher = rest.replace(/\byour [a-z]+\b/g, " ");
	const noun = NOUNS.find(([re]) => re.test(toucher));
	const verb = VERBS.find(([re]) => re.test(rest));
	// Someone, something or "me" touches her only by doing it (v1.65.0): "something warm spreading all
	// over you" and "someone behind you" are no touch.
	const doer = /\b(?:someone|somebody|something|me)\b/.test(toucher) && (!!verb || STROKE.test(rest));
	const kind = noun?.[1] ?? (doer ? "Caress" : null);
	if (!kind) return null;
	// "my fingers in your mind": patter.
	if (/\byour (?:mind|thoughts?|soul|brain|heart|memory|memories|dreams?|will|breath|subconscious|name)\b/.test(rest)) return null;
	// It has to reach her: a place ("on your thigh", "all over you") or something done to her ("a
	// hand squeezes …", "fingers stroke …"). So "you can feel my hands" stays the numbness release,
	// and "you feel someone watching you" is nothing.
	if (!PLACE.test(rest) && !ALL_OVER.test(rest) && !verb && !STROKE.test(rest)) return null;
	const activity = verb && (kind === "Caress" || STRONG_VERBS.has(verb[1])) ? verb[1] : kind;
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

const VERB_WORDS: Record<string, string> = {
	Caress: "a hand on", Kiss: "lips on", Lick: "a tongue on", Bite: "teeth on", Spank: "a spank on", Slap: "a slap on",
	Pinch: "a pinch on", Scratch: "nails on", Tickle: "fingers tickling", Grope: "a hand squeezing", Pull: "a tug on",
	MasturbateHand: "fingers inside", PenetrateSlow: "a cock inside", PenetrateFast: "a cock pounding", Suck: "lips sucking",
	HandGag: "a hand over", Choke: "a hand around", Pet: "a hand patting", MassageHands: "hands massaging", Nibble: "teeth nibbling",
};

/** How a trigger's list reads it: "you feel a hand on your thighs". */
export function describePhantom(t: PhantomTouch): string {
	if (t.activity === "Cuddle") return "you feel arms around you";
	if (t.part === "all") return t.activity === "Caress" ? "you feel hands all over you" : `you feel ${VERB_WORDS[t.activity] ?? "a touch on"} you, all over`;
	return `you feel ${VERB_WORDS[t.activity] ?? "a touch on"} your ${t.part || DEFAULT_PART[t.activity] || "skin"}`;
}

/** "nipples", "feet": more than one, so the line says "are". Not "ass". */
const PLURAL_PART = /[^s]s$|^feet$/;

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
	const p = t.part || DEFAULT_PART[t.activity] || "skin";
	const lines: Record<string, string[]> = {
		Caress: [`A warm hand slides slowly along your ${p}.`, `Fingertips trace your ${p}, light as breath, and nobody is there.`, `Someone's palm rests on your ${p}, warm and certain.`],
		Kiss: [`Soft lips press to your ${p}.`, `A slow kiss lands on your ${p}, from nowhere.`],
		Lick: [`A warm tongue drags slowly across your ${p}.`],
		Bite: [`Teeth graze your ${p}, just hard enough.`],
		Spank: [`A sharp smack lands on your ${p}, and the sting blooms.`],
		Slap: [`A slap stings your ${p}.`],
		Pinch: [`Fingers pinch your ${p}, sharp and sudden.`],
		Scratch: [`Nails drag slowly down your ${p}.`],
		Tickle: [`Fingers dance over your ${p}, tickling, and you can't squirm away from no one.`],
		Grope: [`A hand squeezes your ${p}, greedy and sure.`],
		Pull: [`A hand closes in your hair and tugs.`],
		MasturbateHand: [`Fingers slide slowly inside your ${p}, and nobody is there.`, `Unseen fingers push into your ${p}, curling, unhurried.`],
		PenetrateSlow: [`Something hard fills your ${p}, slow and deep, and nobody is there.`, `You are taken slowly, inch by inch, your ${p} filled by no one at all.`],
		PenetrateFast: [`You are fucked hard and fast, your ${p} filled again and again by no one you can see.`, `Something drives into your ${p}, rough and relentless, and nobody is there.`],
		Suck: [`Warm lips close around your ${p} and suck, slow and hungry.`, `Your ${p} ${PLURAL_PART.test(p) ? "are" : "is"} drawn into a hot mouth that isn't there, and sucked.`],
		Cuddle: [`Arms wrap around you and hold you close, and nobody is there.`, `You are held, warm and tight, by arms that aren't there.`],
		HandGag: [`A hand clamps over your mouth, firm, and stays there.`, `A palm presses over your lips, muffling you, from nowhere.`],
		Choke: [`A hand closes around your throat, firm, and squeezes just enough.`, `Fingers wrap your throat and hold it, and nobody is there.`],
		Pet: [`A hand pats your head, gentle and approving.`, `Someone strokes your hair, slow and fond, like a good pet's.`],
		MassageHands: [`Strong hands knead your ${p}, slow and deep, and the tension melts.`, `Unseen hands work slowly into your ${p}.`],
		Nibble: [`Teeth nibble at your ${p}, teasing.`, `Little bites tease along your ${p}, from nowhere.`],
	};
	return pick(lines[t.activity] ?? lines.Caress, rnd);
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
	const allowed = TARGETS[t.activity];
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
