// What is on her now, for her hypnotist's popup (v1.96.0, DW 2026-12-20: "if you click on the effects on
// someone at the top type the default release").
//
// Her side sends `onNow` with the session update it already sends: the ids of what holds her from the
// spoken path (carry.ts appliedSuggestions), a speech rule as "rule:<kind>:<word>", the mantra as
// "mantra", the trance as "trance", and every hold read live as "held:<name>" (held.ts; v1.96.2), the freeze as
// "trance-still" when the trance holds her. Ids only, never depth (rule 1). It is sent again when the list changes (session.ts heartbeat).
// The hypnotist's Suggestions tab shows each as a chip named for the effect; a click types its release.
// A moment gets no chip; a live hold nothing said lifts (screen fade) is shown, not clickable.

import type { SuggestItem } from "./popup-suggest";
import { SEE_PREFIX } from "./see";

export const MAX_ON_NOW = 40;
const MAX_ID = 60;

let source: () => string[] = () => [];

/** Her side: voice.ts hands over what is on her (it already reads the rules and the mantra). */
export function registerOnNow(fn: () => string[]): void {
	source = fn;
}

/** Her side: the list to send. */
export function onNowList(): string[] {
	try {
		return source().filter((id) => typeof id === "string" && id.length <= MAX_ID).slice(0, MAX_ON_NOW);
	} catch {
		return [];
	}
}

/** The hypnotist's side: what came in, or null from an older ECHS (then no row). */
export function readOnNow(raw: unknown): string[] | null {
	if (!Array.isArray(raw) || raw.length > MAX_ON_NOW) return null;
	return raw.every((x) => typeof x === "string" && x.length <= MAX_ID) ? (raw as string[]) : null;
}

export type OnNowChip = {
	/** What the chip says: the effect. */
	label: string;
	/** What a click types after her name: its release. Empty when nothing said lifts it (shown, not clickable). */
	phrase: string;
	/** The popup line that phrase belongs to, for the usual greying and status. Absent with no phrase. */
	release?: SuggestItem;
};

/** A hold read live on her side (held.ts heldNow, as "held:<name>"): its label, and the popup release that
 * lifts it, or null where nothing said does (it ends with the trance). v1.96.2. */
const HELD: Record<string, [string, string | null]> = {
	freeze: ["can't move", "movement-release"],
	wardrobe: ["can't change clothes", "clothing-release"],
	denial: ["orgasm denied", "orgasm-allow"],
	follow: ["must follow", "follow-release"],
	stay: ["can't leave the room", "stay-release"],
	anonymous: ["nobody has a name", "anonymous-release"],
	forget: ["will forget this trance", null],
	pet: ["pet speech", null],
	"must-say": ["words to say", "x-rule-off-all"],
	pose: ["posed", "stand"],
	"self-touch": ["self-touch blocked", "x-touch-release"],
	"touch-others": ["can't touch others", "touch-others-release"],
	silence: ["can't speak", "speech-release"],
	sight: ["can't see", "sight-release"],
	fade: ["screen faded", null],
	numb: ["numb to touch", "numb-release"],
	hearing: ["hears only one voice", "hear-release"],
	veiled: ["someone's words slip past", "words-veil-release"],
	illusion: ["clothes look unchanged", "illusion-release"],
	"untold-clothing": ["not told of clothing changes", "clothing-awareness-release"],
	"untold-bondage": ["not told of bondage", "bondage-awareness-release"],
	"untold-activity": ["not told of touches", "touch-release"],
};

/** A chip's label: the popup's own label, cut at the first bracket ("call me Mistress (every …)"). */
function shortLabel(label: string): string {
	return label.replace(/\s*\(.*$/, "").trim() || label;
}

/** The chips for what is on her, in her order, one per release (two things one release lifts share it). */
export function onNowChips(ids: string[], items: SuggestItem[]): OnNowChip[] {
	const byId = new Map(items.map((i) => [i.id, i] as [string, SuggestItem]));
	const releasesOf = (id: string) => items.filter((i) => i.release && i.releaseOf?.includes(id));
	// The release that names it alone first: "you can say no again" before "you may speak freely".
	const bestRelease = (id: string) => releasesOf(id).sort((a, b) => (a.releaseOf!.length || 0) - (b.releaseOf!.length || 0))[0];
	const chips: OnNowChip[] = [];
	const seen = new Set<string>();
	for (const id of ids) {
		let chip: OnNowChip | null = null;
		const rule = /^rule:(must|ban):(.+)$/.exec(id);
		if (rule) {
			const [, kind, word] = rule;
			const release = bestRelease(kind === "must" ? "x-rule-must" : "x-rule-ban");
			if (release)
				chip = kind === "must"
					? { label: `must say "${word}"`, phrase: `you don't have to say ${word} anymore`, release }
					: { label: `can't say "${word}"`, phrase: `you can say ${word} again`, release };
		} else if (id === "trance") {
			const release = byId.get("x-wake");
			if (release) chip = { label: "in trance", phrase: release.phrase, release };
		} else if (/^(?:trance-still|held:freeze)(?:\+full)?$/.test(id)) {
			// The trance's freeze lets go with "walk with me"; one from a suggestion with "you can move again" (v1.96.2).
			const release = byId.get(id.startsWith("trance") ? "x-walk" : "movement-release");
			const full = id.endsWith("+full") ? ", no one else can move them" : "";
			if (release) chip = { label: `can't move${full}`, phrase: release.phrase, release };
		} else if (id.startsWith("held:")) {
			const known = HELD[id.slice(5)];
			if (known) {
				const release = known[1] ? byId.get(known[1]) : undefined;
				chip = release ? { label: known[0], phrase: release.phrase, release } : { label: known[0], phrase: "" };
			}
		} else if (id === "mantra" || id.startsWith("mantra:")) {
			const release = bestRelease("x-mantra");
			if (release) chip = { label: "the mantra", phrase: release.phrase, release };
		} else {
			const what = byId.get(id);
			const release = bestRelease(id);
			if (what && release) chip = { label: shortLabel(what.label), phrase: release.phrase, release };
		}
		if (!chip || seen.has(chip.phrase || chip.label)) continue;
		seen.add(chip.phrase || chip.label);
		chips.push(chip);
	}
	return chips;
}

// --- her own list (v1.98.2, DW 2026-12-24, job18 item 12): "On you now" on her Me tab ------------------
//
// DW: "No secret effects. If player was not able to hear the effect it doesn't show up. Add a note saying
// there are hidden effects." So two things are left off: what is secret by nature (she is not to notice it),
// and what was said while she could not catch the words (veiled, or heavily deafened). Only that something
// is hidden is told. `/echs effects`, asked for by her, still lists everything.

/** Secret by nature: the clothes she sees, what she doesn't notice, forgetting, words slipping past. */
const SECRET = new Set([
	"illusion-block", "held:illusion", "clothing-awareness-block", "held:untold-clothing", "bondage-awareness-block", "held:untold-bondage",
	"awareness-block", "touch-block", "held:untold-activity", "words-veil", "held:veiled", "forget-this", "held:forget",
]);
const isSecret = (id: string): boolean => SECRET.has(id) || id.startsWith(SEE_PREFIX);

/** What she did not catch, by the line that did it: what one line put on is told or hidden together. */
let unheard = new Map<string, number>();
let lines = 0;
/** Is the line landing now one she could not catch? */
let missing = false;
/** Marked by a landing inside another (a waiting command flushed by a new line). */
let settled = new Set<string>();
let nested = 0;

/** The freeze changes its name while it holds (the trance's, a suggestion's, a full one). */
const keyOf = (id: string): string => (/^(?:trance-still|held:freeze)/.test(id) ? "held:freeze" : id);
const keysNow = (): string[] => onNowList().map(keyOf);

/** Is what is landing now something she did not catch? Asked by whatever makes it wait. */
export function lineMissed(): boolean {
	return missing;
}

/** Run what a line does to her. `missed`: she could not catch the line. `said`: what it applied, by id. */
export function landing(missed: boolean, fn: () => void, said: () => string[] = () => []): void {
	const was = missing;
	const watch = missed || unheard.size > 0 || nested > 0;
	const before = new Set(watch ? keysNow() : []);
	missing = missed;
	nested++;
	try {
		fn();
	} finally {
		missing = was;
		nested--;
		if (watch) {
			const now = keysNow();
			const fresh = now.filter((k) => !before.has(k) && !settled.has(k));
			if (missed) {
				lines++;
				for (const k of fresh) unheard.set(k, lines);
			} else {
				for (const k of fresh) unheard.delete(k);
				// Said again so that she caught it: all that line did is known now.
				const told = new Set(said().map((id) => unheard.get(id)).filter((n) => n !== undefined));
				for (const [k, n] of [...unheard]) if (told.has(n)) unheard.delete(k);
			}
			for (const k of [...unheard.keys()]) if (!now.includes(k)) unheard.delete(k);
			if (nested) for (const k of fresh) settled.add(k);
		}
		if (!nested) settled = new Set();
	}
}

/** For the reconnect save, and back from it. */
export function unheardSnapshot(): [string, number][] {
	return [...unheard];
}
export function restoreUnheard(saved: unknown): void {
	const ok = Array.isArray(saved) ? saved.filter((e) => Array.isArray(e) && typeof e[0] === "string" && Number.isInteger(e[1])).slice(0, MAX_ON_NOW) : [];
	unheard = new Map(ok as [string, number][]);
	lines = Math.max(0, ...unheard.values());
}

/** A label as she would read it. */
const HER_LABELS: Record<string, string> = {
	"follow-block": "must follow", "hear-voice": "hears only one voice", "hear-name": "hears only what is said to you",
	"numb-block": "numb to touch", "anonymous-block": "nobody has a name",
};

/** What she is told is on her, and whether something is kept from her. */
export function onYouNow(items: SuggestItem[], ids: string[] = onNowList()): { labels: string[]; hidden: boolean } {
	const now = ids.map(keyOf);
	const open = ids.filter((id) => id !== "trance" && !isSecret(id) && !unheard.has(keyOf(id)));
	const labels = onNowChips(open, items).map((c) => c.label.replace(/\bthem\b/g, "you").replace(/ for me$/, ""));
	for (const [id, label] of Object.entries(HER_LABELS)) {
		if (!open.includes(id)) continue;
		const theirs = onNowChips([id], items)[0]?.label;
		const at = labels.indexOf(theirs ?? "");
		if (at >= 0) labels[at] = label;
	}
	return { labels: [...new Set(labels)], hidden: ids.some(isSecret) || now.some((k) => unheard.has(k)) };
}
