// Hard limits (v1.50.0, DW 2026-12-13): single acts she will never do, whatever else is set.
//
// DW's decisions:
//   - A list of single acts, HERS ALONE. Not her keyholders, not her BC owner, not the Extreme
//     template or its lock: nobody but her can add or take one off, and no setup resets them.
//   - The hypnotist is told only "they won't do that", never which list or why.
//   - A trigger planted before a limit still fires; it just skips the limited steps.
//   - Set in a window of its own, opened by a Hard limits button (Permissions tab), and offered at the
//     end of the first-time setup.
//
// Her permission tick boxes still switch whole features off; this is the finer line inside them
// ("Made to Act is fine, but never choke"). Toy mode never got past either.
//
// A leaf: storage and the touch table (touches.ts, whose entries name the limit that stops them). Every action id ECHS records or performs is checked here by its shape:
// suggestion ids, "act:<Activity>:<part>", "feel:<Activity>:<part>", "say:", "mustsay:", "pet:", "rule:",
// "see:naked", "trance-drop"; a command aimed at someone else by its BC activity name.

import { getHardLimitKeys, setHardLimitKeys } from "./storage";
import { limitedTouches } from "./touches";

export interface HardLimit {
	key: string;
	label: string;
	group: string;
	/** Suggestion ids, exact. */
	ids?: string[];
	/** Id prefixes ("say:"). */
	prefixes?: string[];
	/** BC activity names, in act:/feel: ids and commands aimed at others. */
	activities?: string[];
	/** Clothing slots that stay on when she is told to undress. */
	slots?: string[];
}

export const HARD_LIMITS: HardLimit[] = [
	// Touch and pain
	{ key: "choke", group: "Touch and pain", label: "Choking (a hand on the throat)", activities: limitedTouches("choke") },
	{ key: "handgag", group: "Touch and pain", label: "A hand over the mouth", activities: limitedTouches("handgag") },
	{ key: "slap", group: "Touch and pain", label: "Slapping", activities: limitedTouches("slap") },
	{ key: "spank", group: "Touch and pain", label: "Spanking", activities: limitedTouches("spank") },
	{ key: "bite", group: "Touch and pain", label: "Biting and nibbling", activities: limitedTouches("bite") },
	{ key: "pinch", group: "Touch and pain", label: "Pinching and scratching", activities: limitedTouches("pinch") },
	{ key: "trample", group: "Touch and pain", label: "Kicking, stepping or sitting on someone", activities: limitedTouches("trample") },
	// Sex
	{ key: "penetration", group: "Sex", label: "Penetration (fucking or being fucked)", activities: limitedTouches("penetration") },
	{ key: "fingering", group: "Sex", label: "Fingering", activities: limitedTouches("fingering") },
	{ key: "oral", group: "Sex", label: "Sucking a strap-on or cock", activities: limitedTouches("oral") },
	{ key: "lick", group: "Sex", label: "Licking", activities: limitedTouches("lick") },
	{ key: "suck", group: "Sex", label: "Sucking (nipples, fingers, toes)", activities: limitedTouches("suck") },
	{ key: "grope", group: "Sex", label: "Groping", activities: limitedTouches("grope") },
	{ key: "kiss", group: "Sex", label: "Kissing", activities: limitedTouches("kiss") },
	// Orgasm and arousal
	{ key: "cum", group: "Orgasm and arousal", label: "Being made to cum", ids: ["orgasm-force"] },
	{ key: "denial", group: "Orgasm and arousal", label: "Orgasm denial", ids: ["orgasm-deny"] },
	{ key: "arousal", group: "Orgasm and arousal", label: "Being made highly aroused", ids: ["arousal-high", "arousal-full"] },
	// Clothes and body
	{ key: "strip", group: "Clothes and body", label: "Being stripped (taking clothes off)", ids: ["undress", "undress-all"], prefixes: ["undress:"] },
	{ key: "panties", group: "Clothes and body", label: "My panties stay on", ids: ["undress:panties"], slots: ["Panties"] },
	{ key: "bra", group: "Clothes and body", label: "My bra stays on", ids: ["undress:bra"], slots: ["Bra"] },
	{ key: "see-naked", group: "Clothes and body", label: "Seeing myself naked (illusion)", ids: ["see:naked"] },
	{ key: "spread", group: "Clothes and body", label: "Spread poses (legs apart, kneeling spread)", ids: ["kneel-spread", "legs-spread"] },
	{ key: "all-fours", group: "Clothes and body", label: "On all fours", ids: ["all-fours"] },
	{ key: "tears", group: "Clothes and body", label: "Being made to cry", ids: ["tears"] },
	// Mind and senses
	{ key: "forget", group: "Mind and senses", label: "Forgetting the trance", ids: ["forget-all", "forget-this"] },
	{ key: "blind", group: "Mind and senses", label: "Blindness and darkness", ids: ["sight-blind", "sight-dark"] },
	{ key: "anonymous", group: "Mind and senses", label: "Not knowing who anyone is", ids: ["anonymous-block"] },
	{ key: "hearing", group: "Mind and senses", label: "Hearing only one voice", ids: ["hear-voice", "hear-name"] },
	{ key: "silence", group: "Mind and senses", label: "Being silenced", ids: ["speech-block", "words-veil"] },
	{ key: "pet", group: "Mind and senses", label: "Pet speech (meows, barks…)", prefixes: ["pet:"] },
	{ key: "speech-rules", group: "Mind and senses", label: "Speech rules (a word I must use, or must not say)", prefixes: ["rule:"] },
	{ key: "words", group: "Mind and senses", label: "Words put in my mouth (said for me, or that I must say)", prefixes: ["say:", "mustsay:"] },
	{ key: "drop", group: "Mind and senses", label: "Dropped into trance by a trigger", ids: ["trance-drop"] },
	// Movement
	{ key: "frozen", group: "Movement", label: "Being frozen in place", ids: ["movement-lock", "movement-block"] },
	{ key: "follow", group: "Movement", label: "Being made to follow (leash)", ids: ["follow-block"] },
	{ key: "stay", group: "Movement", label: "Being kept in the room", ids: ["stay-block"] },
];

const BY_KEY = new Map(HARD_LIMITS.map((l) => [l.key, l]));

/** Her limits, as keys. */
export function getHardLimits(): string[] {
	return getHardLimitKeys().filter((k) => BY_KEY.has(k));
}

export function setHardLimit(key: string, on: boolean): void {
	if (!BY_KEY.has(key)) return;
	const set = new Set(getHardLimits());
	if (on) set.add(key);
	else set.delete(key);
	setHardLimitKeys(HARD_LIMITS.map((l) => l.key).filter((k) => set.has(k)));
}

function active(): HardLimit[] {
	const keys = new Set(getHardLimits());
	return keys.size ? HARD_LIMITS.filter((l) => keys.has(l.key)) : [];
}

/** The BC activity in an act:/feel: id, or null. */
function activityOf(id: string): string | null {
	if (/^act:genital\b/.test(id)) return "MasturbateHand";
	const m = /^(?:act|feel):([A-Za-z]+)/.exec(id);
	return m ? m[1] : null;
}

/** Is this action id one of her hard limits? */
export function isHardLimited(id: string): boolean {
	const limits = active();
	if (!limits.length) return false;
	const activity = activityOf(id);
	return limits.some(
		(l) =>
			l.ids?.includes(id) ||
			l.prefixes?.some((p) => id.startsWith(p)) ||
			(!!activity && !!l.activities?.includes(activity)),
	);
}

/** Is this BC activity (a command aimed at someone else, "kiss Rei") one of her limits? */
export function isActivityLimited(activity: string): boolean {
	return active().some((l) => l.activities?.includes(activity));
}

/** Clothing slots she keeps on. */
export function limitedSlots(): string[] {
	return active().flatMap((l) => l.slots ?? []);
}

/** What the hypnotist hears. Never which list or why (DW). */
export const HARD_LIMIT_WORDS = "They won't do that.";
