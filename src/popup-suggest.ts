// The ECHS popup's Suggestions tab (job4.md stage 3): what a hypnotist can SAY to someone under them,
// grouped the way a player thinks of it rather than by permission key.
//
// GENERATED from voice.ts's own table (suggestionHelp), the same list the help screen reads, so the
// popup cannot offer a wording the matcher no longer understands. The few things that are not in that
// table (waking, going deeper, the walking trance, touch) are listed here by hand, and test/popup.mjs
// runs every one of them through the real matchers with a name in front, so a reworded pattern fails
// the build instead of the player.
//
// Pure: no DOM, no BC globals. popup.ts draws it.

import { TOGGLES, type Toggle } from "./permissions";
import { suggestionHelp } from "./voice";

export type SuggestItem = {
	/** voice.ts id, or an "x-" id for the hand-listed ones. */
	id: string;
	/** What the list shows. */
	label: string;
	/** What gets typed after the name. A real, matching wording, never a display merge like "come/cum". */
	phrase: string;
	/** Gives something back rather than taking it. Never depth-gated (voice.ts). */
	release: boolean;
	/** The permission(s) it needs, as voice.ts names them; "" for always-allowed. For stage 4's greying. */
	permission: string;
	/** Other REAL wordings that also work (voice.ts examples, never display merges), one level down
	 * in the list (DW, 2026-11-21). Each is checked against the matchers in test/popup.mjs. */
	alternates: string[];
	/** Over the moment it lands: in a trigger it has no expiry timer (v1.16.11). Shown as such. */
	instant?: boolean;
	/** For a release, the ids it gives back, so it can be listed under them. */
	releaseOf?: string[];
};
export type SuggestCategory = { key: string; title: string; items: SuggestItem[] };

/** The order and names of the groups. */
export const CATEGORY_TITLES: [string, string][] = [
	["trance", "Trance"],
	["body", "Body & pose"],
	["face", "Face"],
	["moving", "Moving & following"],
	["senses", "Speech, sight & hearing"],
	["clothes", "Clothes"],
	["awareness", "Awareness"],
	["arousal", "Arousal"],
	["touch", "Touch"],
	["other", "Other"],
];

/** Where each permission goes. postureControl is split into body and face by id below. */
const BY_PERMISSION: Record<string, string | undefined> = Object.fromEntries(TOGGLES.map((t: Toggle) => [t.key, t.popup]));

/** Face expressions share postureControl with the poses; told apart by their ids. */
const FACE_ID = /^(tongue|mouth|lip|smile|grin|smirk|pout|moan|eyes|blush|face|frown|wince|brows?|drool|tears|feel|sense)\b/;

/** Groups whose lines are short enough to show as a grid of small buttons (v1.90.0, job17 item 17). */
export const TILE_GROUPS = new Set(["face", "body"]);

/** Not in voice.ts's table. Each is checked against the real matcher in test/popup.mjs. */
export const EXTRA_ITEMS: { cat: string; item: SuggestItem }[] = [
	{ cat: "trance", item: { id: "x-deeper", label: "sink deeper", phrase: "sink deeper", release: false, permission: "", alternates: ["deeper and deeper", "drift deeper"] } },
	// v1.88.0 (DW): counting down deeper, then "five", "four"... "one" typed, no name needed; and the depth check.
	{ cat: "trance", item: { id: "x-deeper-count", label: "as I count down from five you will sink deeper (then say five, four... one; once every 10 minutes)", phrase: "as I count down from five you will sink deeper", release: false, permission: "", alternates: ["I will count you down from ten"] } },
	{ cat: "trance", item: { id: "x-depth-ask", label: "how deep are you? (they answer aloud)", phrase: "how deep are you?", release: false, permission: "", alternates: ["how far under are you?"] } },
	{ cat: "trance", item: { id: "x-walk", label: "walk with me (stay under, on your feet)", phrase: "walk with me", release: false, permission: "", alternates: [] } },
	{ cat: "trance", item: { id: "x-still", label: "be still (back to the full trance)", phrase: "be still", release: false, permission: "", alternates: [] } },
	// v1.19.2 (DW): carrying a suggestion past waking was typed-only until now.
	// Orders that end on their own (v1.68.0): "for" or "until" after any order.
	{ cat: "trance", item: { id: "x-for", label: "kneel for 10 minutes (after any order: it ends when the time is up)", phrase: "kneel for 10 minutes", release: false, permission: "", alternates: ["you cannot speak for 5 minutes", "kneel for 10 minutes or until I say free"] } },
	{ cat: "trance", item: { id: "x-until", label: "kneel until I snap my fingers (after any order: it ends on the cue)", phrase: "kneel until I snap my fingers", release: false, permission: "", alternates: ["kneel until I say free", "you cannot speak until you orgasm", "kneel until anyone comes in", "kneel until I kiss your neck", "kneel until you strip", "kneel until Rei snaps their fingers"] } },
	{ cat: "trance", item: { id: "x-carry", label: "that will stay with you (the last suggestion lasts after they wake)", phrase: "that will stay with you", release: false, permission: "", alternates: ["you will keep that"] } },
	{ cat: "trance", item: { id: "x-carry-all", label: "all of this will stay with you (everything from this trance)", phrase: "all of this will stay with you", release: false, permission: "", alternates: ["you will keep everything", "everything I told you stays"] } },
	{ cat: "trance", item: { id: "x-carry-none", label: "nothing stays with you (take back what was going to stay)", phrase: "nothing stays with you", release: true, permission: "", alternates: ["that will not stay with you", "forget what I told you"] } },
	// v1.69.0 (DW): release all, a clean slate, still under.
	{ cat: "trance", item: { id: "x-release-all", label: "everything I said is gone (a clean slate, still under)", phrase: "everything I said is gone", release: true, permission: "", alternates: ["let go of everything I told you", "all my suggestions are gone", "clean slate"] } },
	// v1.48.0 (DW): waking on a count. Then "one", "two"... typed by the hypnotist, no name needed.
	{ cat: "trance", item: { id: "x-wake-count", label: "on the count of five you will wake up (then say one, two... five)", phrase: "on the count of five you will wake up", release: true, permission: "", alternates: ["as I count to three you will wake up"] } },
	{ cat: "trance", item: { id: "x-wake", label: "wake up", phrase: "wake up", release: true, permission: "", alternates: ["you are awake", "come back to me"] } },
	{ cat: "touch", item: { id: "x-touch-block", label: "you cannot touch yourself", phrase: "you cannot touch yourself", release: false, permission: "selfTouchControl", alternates: ["you cannot touch your breasts"] } },
	{ cat: "touch", item: { id: "x-touch-release", label: "you can touch yourself", phrase: "you can touch yourself", release: true, permission: "selfTouchControl", alternates: [], releaseOf: ["x-touch-block"] } },
	{ cat: "touch", item: { id: "x-touch-self", instant: true, label: "touch yourself", phrase: "touch yourself", release: false, permission: "compelActivity", alternates: ["touch your breasts", "pinch your nipples"] } },
	{ cat: "touch", item: { id: "x-sip", instant: true, label: "take a sip (of the drink in their hand)", phrase: "take a sip", release: false, permission: "compelActivity", alternates: ["sip your drink", "drink up"] } },
	{ cat: "touch", item: { id: "x-kiss-me", instant: true, label: "kiss me", phrase: "kiss me", release: false, permission: "compelActivity", alternates: ["pinch my nipples"] } },
	// v1.16.5: BC's own movements and gagged sounds, under Made to Act like the touches.
	{ cat: "body", item: { id: "x-wiggle", instant: true, label: "wiggle your hips", phrase: "wiggle your hips", release: false, permission: "compelActivity", alternates: ["shake your breasts", "sway your hips", "wiggle"] } },
	{ cat: "body", item: { id: "x-nod", instant: true, label: "nod", phrase: "nod", release: false, permission: "compelActivity", alternates: ["nod your head"] } },
	{ cat: "body", item: { id: "x-struggle", instant: true, label: "struggle (while tied)", phrase: "struggle", release: false, permission: "compelActivity", alternates: ["fight your bonds"] } },
	// v1.16.23: the strap-on commands (v1.16.17/18) in the window too (DW: "where are the fuck with dildo options").
	{ cat: "touch", item: { id: "x-fuck-me", instant: true, label: "fuck me (her strap-on, a dildo in hand, or a dildo gag)", phrase: "fuck me", release: false, permission: "compelActivity", alternates: ["fuck me hard", "fuck me with your dildo", "fuck me with your strap-on", "fuck me with your dildo gag", "fuck my ass", "fuck my mouth"] } },
	{ cat: "touch", item: { id: "x-suck-strapon", instant: true, label: "suck my strap-on (the one you wear)", phrase: "suck my strap-on", release: false, permission: "compelActivity", alternates: ["suck my dildo", "suck my cock"] } },
	{ cat: "touch", item: { id: "x-hug-me", instant: true, label: "hug me", phrase: "hug me", release: false, permission: "compelActivity", alternates: ["nuzzle me", "kick me", "grab my collar", "cover my mouth", "peck my hand", "sit on my lap", "rest your head on my lap", "step on me"] } },
	{ cat: "touch", item: { id: "x-cover-mouth", instant: true, label: "cover your mouth", phrase: "cover your mouth", release: false, permission: "compelActivity", alternates: ["grab your collar"] } },
	// v1.19.0: a phantom touch, felt only by them, under Arousal & Orgasm.
	{ cat: "touch", item: { id: "x-phantom", instant: true, label: "you feel a hand on your thigh (a touch only they feel)", phrase: "you feel a hand on your thigh", release: false, permission: "arousalControl", alternates: ["you feel lips on your neck", "you feel hands all over you", "you feel a hand squeeze your breasts", "you feel a hand spank your butt"] } },
	// v1.21.0: the seeing illusions, on her own screen only, under Illusions.
	{ cat: "clothes", item: { id: "x-see-naked", label: "you see yourself naked (only they see it)", phrase: "you see yourself naked", release: false, permission: "illusionControl", alternates: ["you see yourself topless", "you see yourself without your bra", "you see yourself in your underwear"] } },
	{ cat: "clothes", item: { id: "x-see-tied", label: "you see yourself tied up (only they see it; holds once you say it feels real)", phrase: "you see yourself tied up", release: false, permission: "illusionControl", alternates: ["your wrists are bound in rope", "your ankles are cuffed", "you see yourself gagged", "you see yourself blindfolded"] } },
	// v1.22.0: the imagined bindings hold (their items' own restrictions, under her permissions).
	{ cat: "clothes", item: { id: "x-see-real", label: "the ropes feel real (what they see tied holds them)", phrase: "the ropes feel real", release: false, permission: "illusionControl", alternates: ["they feel real", "the cuffs feel real", "the gag feels real"] } },
	// v1.75.0 (DW, job17 item 7): speech rules. A line without the word, or with the banned one, is held back.
	{ cat: "senses", item: { id: "x-rule-must", label: "call me Mistress (every line must have the word)", phrase: "call me Mistress", release: false, permission: "speechRestriction", alternates: ["you will always call me my lady", "you must always say please", "every sentence must include the word sir"] } },
	{ cat: "senses", item: { id: "x-rule-ban", label: "never say no (that word won't come out)", phrase: "never say no", release: false, permission: "speechRestriction", alternates: ["you cannot say the word stop", "the word please is forbidden"] } },
	// One release a rule (v1.95.6, DW 2026-12-20: "nothing in the window to clear the call me Mistress"): the
	// Mistress one was only an other wording of "you can say no again".
	{ cat: "senses", item: { id: "x-rule-off-must", label: "you don't have to call me Mistress anymore (that rule off)", phrase: "you don't have to call me Mistress anymore", release: true, permission: "speechRestriction", alternates: ["you no longer need to say please", "you may call me whatever you like"], releaseOf: ["x-rule-must"] } },
	{ cat: "senses", item: { id: "x-rule-off", label: "you can say no again (that rule off)", phrase: "you can say no again", release: true, permission: "speechRestriction", alternates: ["you may say stop again"], releaseOf: ["x-rule-ban"] } },
	{ cat: "senses", item: { id: "x-rule-off-all", label: "you may speak freely (every speech rule off)", phrase: "you may speak freely", release: true, permission: "speechRestriction", alternates: [], releaseOf: ["x-rule-must", "x-rule-ban"] } },
	{ cat: "senses", item: { id: "x-mantra", label: "every few minutes you will say: I love to obey (a mantra, said for them; one at a time)", phrase: "every few minutes you will say: I love to obey", release: false, permission: "forcedSpeech", alternates: ["every 5 minutes you will say: I am a good pet", "your mantra is: obey and sink"] } },
	{ cat: "senses", item: { id: "x-mantra-off", label: "you can stop saying it (the mantra ends)", phrase: "you can stop saying it", release: true, permission: "forcedSpeech", alternates: ["no more mantra"], releaseOf: ["x-mantra"] } },
	{ cat: "senses", item: { id: "x-gag-moan", instant: true, label: "moan into your gag (while gagged)", phrase: "moan", release: false, permission: "compelActivity", alternates: ["whimper", "groan", "giggle", "growl", "mumble"] } },
];

function categoryFor(id: string, permission: string): string {
	const first = permission.split(" / ")[0];
	if (first === "postureControl" && FACE_ID.test(id)) return "face";
	return BY_PERMISSION[first] ?? "other";
}

/** Every suggestion, grouped and in order. Empty groups are left out. */
export function suggestCategories(): SuggestCategory[] {
	const buckets = new Map<string, SuggestItem[]>(CATEGORY_TITLES.map(([k]) => [k, []]));
	for (const x of EXTRA_ITEMS.filter((e) => e.cat === "trance")) buckets.get("trance")!.push(x.item);
	for (const s of suggestionHelp()) {
		buckets.get(categoryFor(s.id, s.permission))!.push({
			id: s.id,
			label: s.display[0] ?? s.examples[0],
			phrase: s.examples[0],
			release: s.release,
			instant: s.instant || undefined,
			permission: s.permission,
			alternates: s.examples.slice(1),
			releaseOf: s.releaseOf,
		});
	}
	for (const x of EXTRA_ITEMS.filter((e) => e.cat !== "trance")) buckets.get(x.cat)!.push(x.item);
	return CATEGORY_TITLES.map(([key, title]) => ({ key, title, items: ordered(key, buckets.get(key)!) })).filter((c) => c.items.length > 0);
}

// --- What a trigger can hold (v1.16.27) -----------------------------------------------------------
// When the chat box holds the start of a compulsion ("Sena, when anyone kisses you, "), the
// Suggestions tab adds a click to that line instead of replacing it, and greys what a trigger
// cannot hold (DW, 2026-11-24, after the UI lab review). The list is what voice.ts actually refuses
// inside a recording, found by planting every wording in the harness; test/popup-finish.mjs plants
// them all again, so this list and voice.ts cannot drift apart.

/** Changes the trance itself, which a trigger cannot hold (voice.ts: "A trigger cannot hold a
 * deepening"; walk, still and wake are session moves, not actions). */
const TRANCE_MOVES = new Set(["x-deeper", "x-deeper-count", "x-depth-ask", "x-walk", "x-still", "x-wake", "x-wake-count"]);
/** Aimed at the hypnotist ("kiss me"): voice.ts "a trigger can't aim at a person yet". */
const AIMED_AT_YOU = new Set(["x-kiss-me", "x-fuck-me", "x-suck-strapon", "x-hug-me"]);
/** Single wordings a recording reads differently: a bare "moan" is not kept.
 * The other wordings of the same lines work. */
const WORDINGS_NOT_KEPT = new Set(["moan"]);

/** Why this wording can't be one of a trigger's actions, or null if it can. */
export function notInTrigger(it: SuggestItem, phrase: string = it.phrase): string | null {
	if (TRANCE_MOVES.has(it.id)) return 'A trigger can\'t hold a trance move (deeper, walk, wake). Try "…you will drop into trance" instead.';
	if (it.id.startsWith("x-carry") || it.id === "x-release-all") return "That's about this trance, so a trigger can't hold it. A trigger already lasts.";
	if (AIMED_AT_YOU.has(it.id)) return "A trigger can't aim at a person yet, only at them.";
	if (it.id.startsWith("x-rule-off") && !/speak freely/i.test(phrase)) return "That lets a speech rule go now, so a trigger can't hold it.";
	if (it.id === "x-mantra-off") return "That lets a mantra go now, so a trigger can't hold it.";
	if (WORDINGS_NOT_KEPT.has(phrase.toLowerCase())) return "This wording isn't kept in a trigger. Use another wording of it.";
	return null;
}

/** Kneel first in Body & pose: it is the one asked for most. */
const LEADS: Record<string, string[]> = { body: ["kneel"] };

/** Each release goes BELOW what it gives back (DW, 2026-11-21): "can't see, barely see, dim,
 * ↺ see again", never the release first. voice.ts records what each release undoes (releaseOf), so
 * it goes straight after the last of those; one that names none (wake up) goes at the end. */
export function ordered(key: string, items: SuggestItem[]): SuggestItem[] {
	const lead = LEADS[key] ?? [];
	const base = [...items.filter((i) => lead.includes(i.id)), ...items.filter((i) => !lead.includes(i.id))];
	const out = base.filter((i) => !i.release);
	for (const r of base.filter((i) => i.release)) {
		const undoes = new Set(r.releaseOf ?? []);
		let at = -1;
		out.forEach((it, n) => {
			if (undoes.has(it.id)) at = n;
		});
		if (at < 0) {
			out.push(r);
			continue;
		}
		// After any release already placed there, so two releases of one thing keep table order.
		while (at + 1 < out.length && out[at + 1].release) at++;
		out.splice(at + 1, 0, r);
	}
	return out;
}

// --- Find (v1.67.0, job17 item 1, DW 2026-12-17) ----------------------------------------------------
// The Suggestions tab's search. Every word typed must be in a line's label, its wording or one of its
// other wordings, as on the settings screen's Permissions search (menu-groups.ts). A group whose own
// title matches shows whole. Lines that don't match are hidden, not highlighted: the popup is small.

export type FoundItem = { item: SuggestItem; /** The other wording that matched, when the line's own words don't. */ alt?: string };
export type FoundCategory = { cat: SuggestCategory; items: FoundItem[]; /** Its title matched: the whole group. */ whole: boolean };

/** The words of a search, lower case. None: no search. */
export function findWords(query: string): string[] {
	return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/** The groups with something matching `query`, each with its matching lines. Empty for no words. */
export function findSuggestions(cats: SuggestCategory[], query: string): FoundCategory[] {
	const words = findWords(query);
	if (!words.length) return [];
	const has = (text: string) => {
		const t = text.toLowerCase();
		return words.every((w) => t.includes(w));
	};
	const out: FoundCategory[] = [];
	for (const cat of cats) {
		if (has(cat.title)) {
			out.push({ cat, items: cat.items.map((item) => ({ item })), whole: true });
			continue;
		}
		const items: FoundItem[] = [];
		for (const item of cat.items) {
			if (!has([item.label, item.phrase, ...item.alternates].join(" "))) continue;
			const alt = has(`${item.label} ${item.phrase}`) ? undefined : item.alternates.find(has);
			items.push(alt ? { item, alt } : { item });
		}
		if (items.length) out.push({ cat, items, whole: false });
	}
	return out;
}

/** What a click types: the subject's name, then the wording. Their name is what makes it theirs
 * (voice.ts name gate); a whisper would not need it, but the player decides that, not us. */
export function suggestionText(subjectName: string, phrase: string): string {
	return `${subjectName}, ${phrase}`;
}
