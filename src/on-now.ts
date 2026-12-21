// What is on her now, for her hypnotist's popup (v1.96.0, DW 2026-12-20: "if you click on the effects on
// someone at the top type the default release").
//
// Her side sends `onNow` with the session update it already sends: the ids of what holds her from the
// spoken path (carry.ts appliedSuggestions), a speech rule as "rule:<kind>:<word>", the mantra as
// "mantra", and the trance's own holds as "trance" and "trance-still" (v1.96.1). Ids only, never depth (rule 1). It is sent again when the list changes (session.ts heartbeat).
// The hypnotist's Suggestions tab shows each as a chip named for the effect; a click types its release.
// Something with no release in the popup (a moment, already over) gets no chip.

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
	/** What a click types after her name: its release. */
	phrase: string;
	/** The popup line that phrase belongs to, for the usual greying and status. */
	release: SuggestItem;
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
		} else if (id === "trance" || id === "trance-still") {
			// The trance's own holds (v1.96.1): wake her, or let her walk.
			const release = byId.get(id === "trance" ? "x-wake" : "x-walk");
			if (release) chip = { label: id === "trance" ? "in trance" : "held still", phrase: release.phrase, release };
		} else if (id === "mantra" || id.startsWith("mantra:")) {
			const release = bestRelease("x-mantra");
			if (release) chip = { label: "the mantra", phrase: release.phrase, release };
		} else {
			const what = byId.get(id);
			const release = bestRelease(id);
			if (what && release) chip = { label: shortLabel(what.label), phrase: release.phrase, release };
		}
		if (!chip || seen.has(chip.phrase)) continue;
		seen.add(chip.phrase);
		chips.push(chip);
	}
	return chips;
}
