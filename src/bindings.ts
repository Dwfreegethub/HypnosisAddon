// The bindings an illusion can show her, once (v1.66.0): what they are called, the BC item drawn on each
// part of her, and the words for the lists. see.ts (showing and ending them) and feel-real.ts ("the cuffs
// feel real") read this; the words used to be written out in four places, and "the shackles are gone"
// was in none. A leaf. A new material, word or item is an entry here.
//
// Asset names checked in live R134 Female3DCG.js / Female3DCGExtended.js (2026-11-26).

/** An item she sees. `record` is BC's TypeRecord (the item's options), for items picked with their
 * options; without it the item is drawn in its first option, or in SHOWN_OPTION's. */
export type Ghost = { group: string; asset: string; record?: Record<string, number> };
export type Part = "arms" | "legs" | "feet" | "torso" | "mouth" | "eyes";

interface BindingItem {
	group: string;
	asset: string;
	/** In the lists: "a gag". Absent: the material's. */
	called?: string;
	/** Drawn in this option, when BC's first one has no picture from the front. */
	option?: Record<string, number>;
}

export interface Material {
	called: string;
	/** Nouns for the thing on her, in a regex: "the … is gone", "the … feels real", "a … on your wrists". */
	things: string;
	/** Other words it is asked for by: "bound in leather". */
	also?: string;
	/** "you see yourself …", "your wrists are …". "up" may follow any of them. */
	verbs?: string;
	/** What a bare verb puts on: "you see yourself cuffed". */
	whole?: Part[];
	/** A part left out is drawn in rope; a mouth or eyes, in leather. */
	on: Partial<Record<Part, BindingItem>>;
}

const CLOTH: Material["on"] = {
	mouth: { group: "ItemMouth", asset: "ClothGag", called: "a cloth gag" },
	eyes: { group: "ItemHead", asset: "ClothBlindfold", called: "a cloth blindfold" },
};

const ROPE: Material = {
	called: "rope",
	things: "ropes?|cords?",
	also: "hemp",
	verbs: "tied|bound|trussed",
	whole: ["arms", "legs", "feet"],
	on: {
		// BC's first arm option, the wrist tie, has no picture from the front (a real one neither), so
		// "rope on your arms" showed nothing. Typed 1 is the Box Tie, same pose and effects (v1.56.3).
		arms: { group: "ItemArms", asset: "HempRope", option: { typed: 1 } },
		legs: { group: "ItemLegs", asset: "HempRope" },
		feet: { group: "ItemFeet", asset: "HempRope" },
		torso: { group: "ItemTorso", asset: "HempRopeHarness" },
		...CLOTH,
	},
};

const LEATHER: Material = {
	called: "leather",
	things: "straps|(?:ball )?gag|blindfold",
	also: "leather",
	on: {
		mouth: { group: "ItemMouth", asset: "BallGag", called: "a gag" },
		eyes: { group: "ItemHead", asset: "LeatherBlindfold", called: "a blindfold" },
	},
};

export const MATERIALS: Material[] = [
	ROPE,
	{
		called: "cuffs",
		things: "(?:metal |steel )?cuffs|handcuffs|shackles|irons",
		verbs: "cuffed|handcuffed|shackled",
		whole: ["arms", "feet"],
		on: {
			arms: { group: "ItemArms", asset: "MetalCuffs" },
			legs: { group: "ItemLegs", asset: "LeatherLegCuffs" },
			feet: { group: "ItemFeet", asset: "SteelAnkleCuffs" },
		},
	},
	{
		called: "chains",
		things: "chains?",
		verbs: "chained",
		whole: ["arms", "feet"],
		on: {
			arms: { group: "ItemArms", asset: "Chains", option: { typed: 1 } },
			legs: { group: "ItemLegs", asset: "Chains" },
			feet: { group: "ItemFeet", asset: "Chains" },
		},
	},
	{
		called: "tape",
		things: "(?:duct |duck )?tape",
		verbs: "taped",
		whole: ["arms", "legs", "feet"],
		on: {
			arms: { group: "ItemArms", asset: "DuctTape" },
			legs: { group: "ItemLegs", asset: "DuctTape" },
			feet: { group: "ItemFeet", asset: "DuctTape" },
			mouth: { group: "ItemMouth", asset: "DuctTape" },
			eyes: { group: "ItemHead", asset: "DuctTape" },
		},
	},
	LEATHER,
	{ called: "cloth", things: "scarf", also: "cloth|silk", on: CLOTH },
];

/** Nouns for whatever is on her, the material unsaid. */
const ANY_BINDING = "bonds|bindings|restraints|knots";
const wordsOf = (m: Material) => [m.things, m.also].filter(Boolean).join("|");
const THINGS = [...MATERIALS.map((m) => m.things), ANY_BINDING].join("|");
const whole = (source: string) => new RegExp(`^(?:${source})$`);

/** Every material word, with or without "a". */
export const MATERIAL_WORDS = `(?:a )?(?:${MATERIALS.map(wordsOf).join("|")})`;
/** Every verb that ties, "up" allowed. */
export const BOUND_VERBS = `(?:${MATERIALS.flatMap((m) => m.verbs ?? []).join("|")})(?: up)?`;
/** The verbs that don't say with what. */
export const TIED_VERBS = `(?:${ROPE.verbs})(?: up)?`;

export function materialNamed(word: string | undefined): Material | null {
	const w = (word ?? "").replace(/^a /, "");
	return w ? (MATERIALS.find((m) => whole(wordsOf(m)).test(w)) ?? null) : null;
}

/** The material a verb means: "chained" is chains, "tied" is rope, "gagged" is leather. */
export function materialOfVerb(verb: string): Material {
	if (verb === "gagged" || verb === "blindfolded") return LEATHER;
	const v = verb.replace(/ up$/, "");
	return MATERIALS.find((m) => m.verbs && whole(m.verbs).test(v)) ?? ROPE;
}

/** The items for those parts of her, in that material. */
export function ghostsFor(material: Material, parts: Part[]): Ghost[] {
	const out: Ghost[] = [];
	for (const p of parts) {
		const item = material.on[p] ?? (p === "mouth" || p === "eyes" ? LEATHER : ROPE).on[p];
		if (item && !out.some((o) => o.group === item.group)) out.push({ group: item.group, asset: item.asset });
	}
	return out;
}

const ITEMS = MATERIALS.flatMap((m) => Object.values(m.on).map((i) => ({ ...i, called: i.called ?? m.called })));

/** Read when it is drawn, not stored in the id, so triggers planted before show it too. */
export const SHOWN_OPTION: Record<string, Record<string, number>> = Object.fromEntries(
	ITEMS.flatMap((i) => (i.option ? [[`${i.group}/${i.asset}`, i.option]] : [])),
);

/** BC's own name for an item, or "". */
function bcName(g: Ghost): string {
	try {
		const a = typeof AssetGet === "function" ? AssetGet((typeof Player !== "undefined" && Player?.AssetFamily) || "Female3DCG", g.group, g.asset) : null;
		return typeof a?.Description === "string" && !a.Description.startsWith("MISSING") ? a.Description : "";
	} catch {
		return ""; // no BC here (the suites' pure checks)
	}
}

/** For the lists. A picked item (v1.23.0) by BC's own name for it; the spoken ones by their plain word. */
export function bindingWord(g: Ghost): string {
	const plain = ITEMS.find((i) => i.asset === g.asset)?.called;
	if (plain && !g.record) return plain;
	return bcName(g) || plain || g.asset.replace(/([a-z])([A-Z])/g, "$1 $2");
}

/** What a picked item may be called: "leather armbinder", "armbinder". */
function namesOf(g: Ghost): string[] {
	const name = bcName(g).toLowerCase().trim();
	return name ? [...new Set([name, name.split(/\s+/).pop()!])].filter((n) => n.length > 2) : [];
}

/** A regex source for anything that may name a binding on her: the words above, and the names of what
 * she is `shown` now. */
export function bindingNouns(shown: Ghost[] = []): string {
	const names = shown.flatMap(namesOf).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
	return `(?:${[...names, THINGS].join("|")})`;
}

/** Which of the items `shown` does this noun end? A gag, a blindfold or a picked item by its own name:
 * that one. Any other word for bindings: all of them. Empty: none of hers. */
export function endedBy(noun: string, shown: Ghost[]): Ghost[] {
	const n = noun.toLowerCase();
	if (/\bgag$/.test(n)) return shown.filter((g) => g.group.startsWith("ItemMouth"));
	if (/\bblindfold$/.test(n)) return shown.filter((g) => g.group === "ItemHead");
	if (whole(THINGS).test(n)) return shown;
	return shown.filter((g) => namesOf(g).includes(n));
}
