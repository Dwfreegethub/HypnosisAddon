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
