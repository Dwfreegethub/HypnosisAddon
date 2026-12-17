// Every touch ECHS knows, described once (v1.65.1). One entry per BC activity: the words that order it, what
// it is called, the hard limit that stops it, how it is imagined ("you feel lips on your neck"), and its
// chip in the popup's touch picker. voice-activities.ts, phantom.ts, popup-touch.ts and hard-limits.ts read it.
//
// A new touch is an entry here; its verb in OBJECT_VERBS (voice.ts), so "Missy, kiss Rei" is not cut at
// the name; a sample in test/touches.mjs; and a row in the wiki's Commanded-Activities. The names and the
// zones are BC's own (Female3DCG.js, ActivityFemale3DCG: Name, Target, TargetSelf).
//
// The order counts: in a line with two touches, the first entry that matches wins. Caress is the
// catch-all and stays last. Orders are read through order-line.ts. What happens TO her and sets off a
// compulsion is compulsion-acts.ts, which groups activities its own way. A leaf.

/** Words that order it: "<verb> your <part>", or aimed at someone. An entry may have several. */
export type OrderWords = {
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

/** How it is imagined (phantom.ts). */
export type Imagined = {
	/** What does it, when that alone says the touch: "lips on your neck". */
	noun?: RegExp;
	/** The verb that says it whatever touches her: "a hand pinches your nipple". */
	verb?: RegExp;
	/** The verb wins over any toucher, not only a hand: lips that suck, arms that hug. */
	strong?: boolean;
	/** The zones BC lets it land on, for the ones that can't go anywhere. */
	zones?: string[];
	/** What it becomes when named where it can't go. */
	otherwise?: string;
	/** Where it lands when no place is said. */
	part: string;
	/** "a hand on": before "your <part>", in a trigger's list. */
	words: string;
	/** Her private lines. Never says who: nobody is there. */
	lines: (part: string) => string[];
};

export type PickerChip = {
	/** Its place among the chips. */
	at: number;
	/** What the picker shows and types: "kiss". */
	word: string;
	/** The phantom wording before "your <part>", or none when a phantom can't say it. */
	phantom?: string;
	/** The areas the phantom wording reads right on, when not all (v1.46.0: fingers inside, sucked). */
	phantomAreas?: string[];
	/** Only these areas (Pull: the hair). */
	areas?: string[];
	/** A different BC activity on some areas of someone else: "suck my cock" is SuckPenetrateItem
	 * (v1.16.31). On herself it stays the plain one, which BC doesn't allow there (so it greys). */
	byArea?: Record<string, string>;
};

export type Touch = {
	/** BC's activity name. */
	activity: string;
	order?: OrderWords[];
	/** What the hypnotist and the trigger list call it, when not the activity's own name. */
	say?: string;
	/** The hard limit that stops it (hard-limits.ts). */
	limit?: string;
	imagined?: Imagined;
	picker?: PickerChip[];
	/** BC allows it only on someone kneeling (R134 Prerequisite TargetKneeling). */
	needsKneeling?: boolean;
	/** It needs her feet (UseFeet, which is BC's CanWalk). */
	needsFeet?: boolean;
};

/** The mouth, for the hand over it. */
const MOUTH_WORDS = ["mouth", "lips"];
/** Where a strap-on goes (v1.16.17). BC's PenetrateSlow/Fast target ItemVulva, ItemButt, ItemMouth. */
const PENETRATE_WORDS = ["pussy", "vulva", "cunt", "ass", "butt", "bottom", "mouth"];
const PENETRATE_ZONES = ["ItemButt", "ItemMouth", "ItemVulva"];
/** Where Step lands (v1.34.0): R134 targets breast, butt, head, neck, nose, pelvis and torso. */
const STEP_WORDS = ["back", "breasts", "breast", "chest", "butt", "ass", "bottom", "head", "face", "hair", "neck", "nose", "hips", "belly", "stomach", "tummy", "waist", "ribs"];
/** A lap: BC's ItemLegs, for Sit and RestHead. */
const LAP_WORDS = ["lap", "thighs", "legs"];
/** "nipples", "feet": more than one, so the line says "are". Not "ass". */
const PLURAL_PART = /[^s]s$|^feet$/;

export const TOUCHES: Touch[] = [
	// v1.16.5 (DW 2026-11-22): BC's own movements. Wiggle is BC's self-only "wiggle" on most of the
	// body (R134 Female3DCG TargetSelf); "wiggle your hips", "shake your breasts", "sway your hips".
	{ activity: "Wiggle", order: [{ re: /\b(?:wiggle|wriggle|shake|sway|jiggle|bounce|shimmy)\b/, adjacent: true, selfOnly: true }] },
	// A hand over the mouth: hers or someone else's. "hand gag Rei" needs no part; "cover" does.
	{
		activity: "HandGag",
		order: [
			{ re: /\bhand ?gag\b/, parts: MOUTH_WORDS, defaultPart: "mouth" },
			{ re: /\b(?:cover|(?:put|clamp|press) your hand (?:over|on))\b/, parts: MOUTH_WORDS, adjacent: true },
		],
		say: "put a hand over",
		limit: "handgag",
		imagined: {
			zones: ["ItemMouth"],
			part: "mouth",
			words: "a hand over",
			lines: () => [`A hand clamps over your mouth, firm, and stays there.`, `A palm presses over your lips, muffling you, from nowhere.`],
		},
	},
	// BC's CollarGrab: the neck, and only on someone wearing a collar (BC's own check).
	{ activity: "CollarGrab", order: [{ re: /\bgrab\b/, parts: ["collar"], defaultPart: "collar" }], say: "grab" },
	// Cuddle has no TargetSelf in BC: arms, or the nose for a nuzzle.
	{
		activity: "Cuddle",
		order: [
			{ re: /\b(?:cuddle|hug|snuggle)\b/, othersOnly: true, parts: ["arms", "shoulders"], defaultPart: "arms" },
			{ re: /\bnuzzle\b/, othersOnly: true, parts: ["nose"], defaultPart: "nose" },
		],
		imagined: {
			noun: /\b(?:arms)\b/,
			verb: /\b(?:hug|hugs|hugging|embrace|embraces|embracing|cuddle|cuddles|cuddling|nuzzle|nuzzles|nuzzling)\b/,
			strong: true,
			zones: ["ItemArms", "ItemNose"],
			otherwise: "Caress",
			part: "arms",
			words: "arms around",
			lines: () => [`Arms wrap around you and hold you close, and nobody is there.`, `You are held, warm and tight, by arms that aren't there.`],
		},
	},
	{ activity: "Kick", order: [{ re: /\bkick\b/, othersOnly: true, defaultPart: "legs" }], limit: "trample" },
	// v1.34.0 (DW): BC's Step, Sit and RestHead, done to someone KNEELING. BC has no TargetSelf for
	// them. Every alternative is two words or more, so a bare "stand" or "sit" never becomes an object
	// verb (touch-others checks the single words).
	{ activity: "Step", order: [{ re: /\b(?:step on|stand on|walk on|trample)\b/, othersOnly: true, parts: STEP_WORDS, defaultPart: "back" }], say: "step on", limit: "trample", needsKneeling: true, needsFeet: true },
	{ activity: "Sit", order: [{ re: /\b(?:sit on|sit in|sit down on|sit down in)\b/, othersOnly: true, parts: LAP_WORDS, defaultPart: "lap" }], say: "sit on", limit: "trample", needsKneeling: true, needsFeet: true },
	{
		activity: "RestHead",
		order: [{ re: /\b(?:rest your head|lay your head|put your head|lean your head) (?:on|in|against)\b/, othersOnly: true, parts: [...LAP_WORDS, "breasts", "breast", "chest"], defaultPart: "lap" }],
		say: "rest your head on",
		needsKneeling: true,
	},
	// A polite kiss: hands, feet, lips. "kiss my hand" stays an ordinary kiss.
	{ activity: "PoliteKiss", order: [{ re: /\b(?:peck|politely kiss)\b/, parts: ["hand", "hands", "feet", "toes", "lips", "mouth"], defaultPart: "hand" }], say: "kiss", limit: "kiss" },
	// v1.16.17 (DW, from a player's suggestion): "Missy, fuck me", "fuck Rei's ass", "fuck me hard".
	// BC's PenetrateSlow, swapped for PenetrateFast when the line says hard/rough/fast (see
	// matchTargetedActivityCommand). R134 Female3DCG: Needs-PenetrateItem (a strap-on or other worn
	// item that allows it), the target's zone naked and empty, mouth open; no UseHands, so a worn
	// strap-on works while she is bound (a hand-held dildo needs her hands: Activity.js).
	{
		activity: "PenetrateSlow",
		order: [{ re: /\b(?:fuck|penetrate|screw|pound)\b/, othersOnly: true, parts: PENETRATE_WORDS, defaultPart: "pussy" }],
		say: "fuck",
		limit: "penetration",
		imagined: {
			zones: PENETRATE_ZONES,
			part: "pussy",
			words: "a cock inside",
			lines: (p) => [`Something hard fills your ${p}, slow and deep, and nobody is there.`, `You are taken slowly, inch by inch, your ${p} filled by no one at all.`],
		},
	},
	{
		activity: "PenetrateFast",
		say: "fuck",
		limit: "penetration",
		imagined: {
			zones: PENETRATE_ZONES,
			part: "pussy",
			words: "a cock pounding",
			lines: (p) => [`You are fucked hard and fast, your ${p} filled again and again by no one you can see.`, `Something drives into your ${p}, rough and relentless, and nobody is there.`],
		},
	},
	// v1.16.18 (DW): "Missy, suck my strap-on". BC's SuckPenetrateItem: on ItemVulva, needs the
	// TARGET's strap-on (TargetNeeds-PenetrateItem), her tongue (UseTongue: not gagged) and the zone
	// bare. v1.16.31 (DW): "suck my cock/dick/penis" too. BC's plain Suck never reaches a penis (R134
	// Suck targets ItemBoots/ItemHands/ItemNipples only), while a real penis allows PenetrateItem
	// (Female3DCG Pussy > Penis), so SuckPenetrateItem lands on it as it does on a strap-on.
	{ activity: "SuckPenetrateItem", order: [{ re: /\bsuck(?: on)?\b/, othersOnly: true, parts: ["strap", "strapon", "dildo", "cock", "dick", "penis"] }], say: "suck", limit: "oral" },
	{
		activity: "Grope",
		order: [
			{ re: /\b(?:grope|squeeze|fondle)\b/ },
			// v1.65.0: "cup your breasts", "grab your ass". With a list, so "grab me a drink" is left alone.
			{ re: /\b(?:grab|cup)\b/, parts: ["breasts", "breast", "tits", "boobs", "butt", "ass", "bottom", "bum"] },
		],
		limit: "grope",
		imagined: {
			verb: /\b(?:grope|gropes|groping|squeeze|squeezes|squeezing|fondle|fondles|fondling|grab|grabs|grabbing|knead|kneads)\b/,
			part: "breasts",
			words: "a hand squeezing",
			lines: (p) => [`A hand squeezes your ${p}, greedy and sure.`],
		},
		picker: [{ at: 5, word: "grope", phantom: "a hand squeeze", phantomAreas: ["hair", "face", "ears", "nose", "lips", "shoulders", "arms", "hands", "breasts", "nipples", "belly", "waist", "hips", "butt", "pussy", "clit", "cock", "thighs", "legs", "feet", "toes"] }],
	},
	{
		activity: "Pinch",
		order: [{ re: /\bpinch\b/ }],
		limit: "pinch",
		imagined: {
			noun: /\b(?:pinch)\b/,
			verb: /\b(?:pinch|pinches|pinching|twist|twists|tweak|tweaks)\b/,
			part: "butt",
			words: "a pinch on",
			lines: (p) => [`Fingers pinch your ${p}, sharp and sudden.`],
		},
		picker: [{ at: 6, word: "pinch", phantom: "fingers pinch" }],
	},
	{
		activity: "Spank",
		order: [{ re: /\b(?:spank|smack)\b/ }],
		limit: "spank",
		imagined: {
			noun: /\b(?:spank|smack|swat)\b/,
			verb: /\b(?:spank|spanks|spanking|smack|smacks|swat|swats)\b/,
			part: "butt",
			words: "a spank on",
			lines: (p) => [`A sharp smack lands on your ${p}, and the sting blooms.`],
		},
		picker: [{ at: 7, word: "spank", phantom: "a hand spank" }],
	},
	{
		activity: "Slap",
		order: [{ re: /\bslap\b/ }],
		limit: "slap",
		imagined: {
			noun: /\b(?:slap)\b/,
			verb: /\b(?:slap|slaps|slapping)\b/,
			part: "butt",
			words: "a slap on",
			lines: (p) => [`A slap stings your ${p}.`],
		},
		picker: [{ at: 8, word: "slap", phantom: "a hand slap" }],
	},
	{
		activity: "Tickle",
		order: [{ re: /\btickle\b/ }],
		imagined: {
			verb: /\b(?:tickle|tickles|tickling)\b/,
			part: "ribs",
			words: "fingers tickling",
			lines: (p) => [`Fingers dance over your ${p}, tickling, and you can't squirm away from no one.`],
		},
		picker: [{ at: 9, word: "tickle", phantom: "fingers tickle" }],
	},
	{
		activity: "Scratch",
		order: [{ re: /\bscratch\b/ }],
		limit: "pinch",
		imagined: {
			noun: /\b(?:nails|scratch)\b/,
			verb: /\b(?:scratch|scratches|scratching|rake|rakes)\b/,
			part: "back",
			words: "nails on",
			lines: (p) => [`Nails drag slowly down your ${p}.`],
		},
		picker: [{ at: 12, word: "scratch", phantom: "nails scratch" }],
	},
	{
		activity: "Pull",
		order: [{ re: /\b(?:pull|tug)\b/ }],
		imagined: {
			verb: /\b(?:tug|tugs|tugging|pull|pulls|pulling|yank|yanks)\b(?=.*\bhair\b)/,
			strong: true,
			part: "hair",
			words: "a hand tugging",
			lines: () => [`A hand closes in your hair and tugs.`],
		},
		picker: [{ at: 15, word: "pull", phantom: "a hand tug", areas: ["hair"] }],
	},
	{
		activity: "Choke",
		order: [{ re: /\bchoke\b/ }],
		limit: "choke",
		imagined: {
			zones: ["ItemNeck", "ItemNose"],
			part: "throat",
			words: "a hand around",
			lines: () => [`A hand closes around your throat, firm, and squeezes just enough.`, `Fingers wrap your throat and hold it, and nobody is there.`],
		},
	},
	{
		activity: "Suck",
		order: [{ re: /\bsuck\b/ }],
		limit: "suck",
		imagined: {
			verb: /\b(?:suck|sucks|sucking|suckle|suckles|suckling)\b/,
			strong: true,
			zones: ["ItemBoots", "ItemHands", "ItemNipples"],
			otherwise: "Kiss",
			part: "nipples",
			words: "lips sucking",
			lines: (p) => [`Warm lips close around your ${p} and suck, slow and hungry.`, `Your ${p} ${PLURAL_PART.test(p) ? "are" : "is"} drawn into a hot mouth that isn't there, and sucked.`],
		},
		picker: [{ at: 16, word: "suck", phantom: "lips suck", phantomAreas: ["hands", "breasts", "nipples", "feet", "toes"], byArea: { cock: "SuckPenetrateItem" } }],
	},
	{
		activity: "Nibble",
		order: [{ re: /\bnibble\b/ }],
		limit: "bite",
		imagined: {
			verb: /\b(?:nibble|nibbles|nibbling)\b/,
			strong: true,
			zones: ["ItemArms", "ItemBoots", "ItemEars", "ItemFeet", "ItemHands", "ItemLegs", "ItemMouth", "ItemNeck", "ItemNipples", "ItemNose", "ItemPelvis", "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings"],
			otherwise: "Bite",
			part: "neck",
			words: "teeth nibbling",
			lines: (p) => [`Teeth nibble at your ${p}, teasing.`, `Little bites tease along your ${p}, from nowhere.`],
		},
		picker: [{ at: 11, word: "nibble", phantom: "teeth nibble", phantomAreas: ["ears", "nose", "lips", "neck", "shoulders", "arms", "hands", "breasts", "nipples", "belly", "waist", "hips", "pussy", "clit", "cock", "thighs", "legs", "feet", "toes"] }],
	},
	{
		activity: "MassageHands",
		order: [{ re: /\b(?:massage|knead)\b/ }],
		say: "massage",
		imagined: {
			verb: /\b(?:massage|massages|massaging)\b/,
			zones: ["ItemArms", "ItemBoots", "ItemButt", "ItemFeet", "ItemLegs", "ItemNeck", "ItemPelvis", "ItemTorso", "ItemTorso2"],
			otherwise: "Grope",
			part: "back",
			words: "hands massaging",
			lines: (p) => [`Strong hands knead your ${p}, slow and deep, and the tension melts.`, `Unseen hands work slowly into your ${p}.`],
		},
		picker: [{ at: 13, word: "massage", phantom: "hands massage", phantomAreas: ["neck", "shoulders", "arms", "belly", "waist", "hips", "butt", "thighs", "legs", "feet", "toes"] }],
	},
	{
		activity: "Kiss",
		order: [{ re: /\bkiss\b/ }],
		limit: "kiss",
		imagined: {
			noun: /\b(?:lips|kiss|kisses|mouth)\b/,
			verb: /\b(?:kiss|kisses|kissing)\b/,
			part: "neck",
			words: "lips on",
			lines: (p) => [`Soft lips press to your ${p}.`, `A slow kiss lands on your ${p}, from nowhere.`],
		},
		picker: [{ at: 3, word: "kiss", phantom: "lips on" }],
	},
	{
		activity: "Lick",
		order: [{ re: /\blick\b/ }],
		limit: "lick",
		imagined: {
			noun: /\b(?:tongue|lick|licks)\b/,
			verb: /\b(?:lick|licks|licking)\b/,
			part: "neck",
			words: "a tongue on",
			lines: (p) => [`A warm tongue drags slowly across your ${p}.`],
		},
		picker: [{ at: 4, word: "lick", phantom: "a tongue on" }],
	},
	{
		activity: "Bite",
		order: [{ re: /\bbite\b/ }],
		limit: "bite",
		imagined: {
			noun: /\b(?:teeth|bite|bites|nip)\b/,
			verb: /\b(?:bite|bites|biting)\b/,
			part: "neck",
			words: "teeth on",
			lines: (p) => [`Teeth graze your ${p}, just hard enough.`],
		},
		picker: [{ at: 10, word: "bite", phantom: "teeth on" }],
	},
	// After the rest: "pet, kiss your hand" is said to a pet.
	{
		activity: "Pet",
		order: [{ re: /\bpet\b/ }],
		imagined: {
			verb: /\b(?:pat|pats|patting|pet|pets|petting|headpat|headpats)\b/,
			zones: ["ItemHead", "ItemNose"],
			otherwise: "Caress",
			part: "head",
			words: "a hand patting",
			lines: () => [`A hand pats your head, gentle and approving.`, `Someone strokes your hair, slow and fond, like a good pet's.`],
		},
		picker: [{ at: 14, word: "pet", phantom: "a hand pat", phantomAreas: ["hair", "face"] }],
	},
	{
		activity: "MasturbateHand",
		order: [{ re: /\b(?:finger|masturbate|pleasure|play with)\b/ }],
		say: "finger",
		limit: "fingering",
		imagined: {
			zones: ["ItemBreast", "ItemButt", "ItemVulva", "ItemVulvaPiercings", "ItemMouth"],
			part: "pussy",
			words: "fingers inside",
			lines: (p) => [`Fingers slide slowly inside your ${p}, and nobody is there.`, `Unseen fingers push into your ${p}, curling, unhurried.`],
		},
		picker: [{ at: 17, word: "finger", phantom: "fingers inside", phantomAreas: ["butt", "pussy"] }],
	},
	// The universal — Caress reaches almost every zone, so "touch your <anything>" lands.
	{
		activity: "Caress",
		order: [{ re: /\b(?:caress|stroke|touch|feel|rub)\b/ }],
		imagined: {
			noun: /\b(?:hand|hands|palm|palms|finger|fingers|fingertips|touch(?! of\b)|touches|caress|caresses)\b/,
			part: "thighs",
			words: "a hand on",
			lines: (p) => [`A warm hand slides slowly along your ${p}.`, `Fingertips trace your ${p}, light as breath, and nobody is there.`, `Someone's palm rests on your ${p}, warm and certain.`],
		},
		picker: [
			{ at: 1, word: "touch", phantom: "a hand on" },
			{ at: 2, word: "caress", phantom: "fingers caress" },
		],
	},
];

/** The entry for a BC activity, or undefined (Nod, SipItem and the gagged sounds are not touches). */
export function touchOf(activity: string): Touch | undefined {
	return TOUCHES.find((t) => t.activity === activity);
}

/** The activities a hard limit stops. */
export function limitedTouches(limit: string): string[] {
	return TOUCHES.filter((t) => t.limit === limit).map((t) => t.activity);
}
