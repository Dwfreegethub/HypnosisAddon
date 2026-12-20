// What she has on, or what it does to her, for the "worn" compulsions (v1.82.0; DW 2026-12-18, job17 item 13):
// "whenever you can't see, …", "when your gag comes off, …", "when you wear a collar, …", "when you wear
// anything tagged pet, …", "when you wear the leather collar, …".
//
// A STATE is one entry in WORN_STATES. Most read BC's own effects from what she wears, so a blindfold, a hood
// and a crafted mask all count as "can't see", and a hood with its eyes open does not. A few, like the collar,
// are a slot instead, where no effect tells the items apart. To add one: an entry here, and a sample in
// test/worn.mjs. Nothing else.
//
// Only real items count: ECHS's own effects (an imagined blindfold, "you cannot move") are not on any item, and
// add-on markers are skipped (ignored-items.ts). Two more ways name an item: a crafted item's tag, written
// "[echs:pet]" in its name or description ("tagged pet"), and an item's own name ("the leather collar").

import { isIgnoredItem } from "./ignored-items";

/** One thing she can have on. `on` and `off` are the clauses that ask for it, after "when"; `nouns` are what she
 * wears or what comes off ("a gag", "your gag comes off"). `says` puts it in words: {s} is "you" or "they",
 * {p} "your" or "their". */
export interface WornState {
	key: string;
	on: string[];
	off: string[];
	nouns?: string;
	says: { on: string; off: string };
	/** Is it so, from what she has on? */
	test: (items: any[]) => boolean;
}

const hasEffect = (item: any, effects: string[]): boolean => {
	try {
		if (typeof InventoryItemHasEffect === "function") return effects.some((e) => InventoryItemHasEffect(item, e, true));
	} catch {
		/* fall through */
	}
	const all = [...(item?.Property?.Effect ?? []), ...(item?.Asset?.Effect ?? [])];
	return effects.some((e) => all.includes(e));
};
const anyEffect = (effects: string[]) => (items: any[]) => items.some((i) => hasEffect(i, effects));
const inSlot = (slots: string[]) => (items: any[]) => items.some((i) => slots.includes(i?.Asset?.Group?.Name));

/** BC's gag effects (SpeechGagLevelLookup), read when the test runs so a new one counts. */
function gagEffects(): string[] {
	const table = (globalThis as any).SpeechGagLevelLookup;
	return table && typeof table === "object" ? Object.keys(table) : ["GagVeryLight", "GagEasy", "GagLight", "GagNormal", "GagMedium", "GagHeavy", "GagVeryHeavy", "GagTotal", "GagTotal2", "GagTotal3", "GagTotal4"];
}

/** The fastest a running toy she has on is set to: -1 off, 0 low, 1 medium, 2 high, 3 max (BC's Intensity). */
function toySpeed(items: any[]): number {
	let top = -1;
	for (const i of items) {
		const n = i?.Property?.Intensity;
		if (typeof n === "number" && hasEffect(i, ["Vibrating"]) && n > top) top = n;
	}
	return top;
}
/** Her arousal meter, 0 to 100 (BC's ArousalSettings.Progress); 0 when the meter is off. */
export function arousalNow(): number {
	const a = (globalThis as any).Player?.ArousalSettings;
	if (!a || a.Active === "Inactive") return 0;
	return typeof a.Progress === "number" ? a.Progress : 0;
}

const TOY = String.raw`your (?:vibrator|vibe|toy|egg|plug)`;
const BOUND = String.raw`(?:tied|bound|cuffed|restrained|locked|chained|tied up|bound up)`;
const FREED = String.raw`(?:free|freed|untied|unbound|released|uncuffed|unlocked)`;

export const WORN_STATES: WornState[] = [
	{
		key: "blind",
		on: [String.raw`you (?:are|get|have been) (?:blindfolded|hooded|blinded|blind)`, "you cannot see", "your eyes are covered"],
		off: ["you can see again", "you are no longer blind(?:folded)?", "your eyes are uncovered"],
		nouns: "(?:blindfold|hood)",
		says: { on: "{s} cannot see", off: "{s} can see again" },
		// Medium and up, so a see-through veil (BlindLight) does not count.
		test: anyEffect(["BlindNormal", "BlindHeavy", "BlindTotal"]),
	},
	{
		key: "deaf",
		on: [String.raw`you (?:are|get) (?:deafened|deaf)`, "you cannot hear", String.raw`your ears are (?:covered|plugged|blocked)`],
		off: ["you can hear again", "you are no longer deaf(?:ened)?"],
		nouns: String.raw`(?:earplugs?|ear plugs?|headphones|earmuffs)`,
		says: { on: "{s} cannot hear", off: "{s} can hear again" },
		test: anyEffect(["DeafNormal", "DeafHeavy", "DeafTotal"]),
	},
	{
		key: "gagged",
		on: [String.raw`you (?:are|get) gagged`, String.raw`your mouth is (?:gagged|filled|stuffed|taped|taped shut)`],
		off: [String.raw`you (?:are|get) ungagged`, "you are no longer gagged"],
		nouns: "gag",
		says: { on: "{s} are gagged", off: "{s} are ungagged" },
		test: (items) => anyEffect(gagEffects())(items),
	},
	{
		key: "hands",
		on: [String.raw`your (?:hands|arms|wrists) are ${BOUND}`, String.raw`you (?:are|get) (?:tied|bound) up`],
		off: [String.raw`your (?:hands|arms|wrists) are ${FREED}`, String.raw`you (?:are|get) (?:untied|unbound)`],
		nouns: String.raw`(?:mittens|armbinder|straitjacket|handcuffs|cuffs)`,
		says: { on: "{p} hands are bound", off: "{p} hands are free" },
		// BC's "can't use your hands" (Block): arms bound, mittens, a straitjacket.
		test: anyEffect(["Block"]),
	},
	{
		key: "legs",
		on: [String.raw`your (?:legs|ankles|feet) are ${BOUND}`, "you cannot walk"],
		off: [String.raw`your (?:legs|ankles|feet) are ${FREED}`, "you can walk again"],
		says: { on: "{s} cannot walk", off: "{s} can walk again" },
		// BC's CanWalk: Freeze, Tethered or Mounted.
		test: anyEffect(["Freeze", "Tethered", "Mounted"]),
	},
	{
		key: "leashed",
		on: [String.raw`you (?:are|get) (?:leashed|on a leash|put on a leash)`],
		off: [String.raw`you (?:are|get) (?:unleashed|off (?:the|your) leash|taken off (?:the|your) leash)`],
		nouns: "leash",
		says: { on: "{s} are on a leash", off: "{s} are off the leash" },
		test: (items) => anyEffect(["IsLeashed"])(items) || items.some((i) => i?.Asset?.Group?.Name === "ItemNeckRestraints" && hasEffect(i, ["Leash"])),
	},
	{
		key: "caged",
		on: [String.raw`you (?:are|get) (?:caged|boxed|enclosed|locked (?:in|inside) (?:a|the) (?:cage|box|crate))`, String.raw`you are in (?:a|the) (?:cage|box|crate)`],
		off: [String.raw`you (?:are|get) (?:let out|released) (?:of|from) (?:the|your|a) (?:cage|box|crate)`, String.raw`you (?:are|get) let out`],
		says: { on: "{s} are shut in a cage or box", off: "{s} are let out" },
		test: anyEffect(["Enclose", "OneWayEnclose"]),
	},
	{
		key: "chaste",
		on: [String.raw`you (?:are|get) (?:locked )?in chastity`],
		off: [String.raw`you (?:are|get) (?:out of|let out of|released from) chastity`],
		nouns: String.raw`chastity(?: belt| cage| bra)?`,
		says: { on: "{s} are in chastity", off: "{s} are out of chastity" },
		test: anyEffect(["Chaste", "BreastChaste"]),
	},
	{
		key: "plugged",
		on: [String.raw`you (?:are|get) plugged`],
		off: [String.raw`you (?:are|get) unplugged`],
		nouns: String.raw`(?:butt ?)?plug`,
		says: { on: "{s} are plugged", off: "{s} are unplugged" },
		test: anyEffect(["IsPlugged"]),
	},
	// Toy speed (v1.95.0, DW job18 item 7): from BC's own Intensity on a running toy. "High" counts high or max.
	{
		key: "vibe-max",
		on: [String.raw`${TOY} (?:is|goes|turns|gets turned|is turned|is set) (?:up )?(?:on |to )?(?:max|maximum|full|full power|the highest)`],
		off: [String.raw`${TOY} (?:is turned |turns |goes |comes )?down from (?:max|maximum|full)`],
		says: { on: "{p} toy is on max", off: "{p} toy comes down from max" },
		test: (items) => toySpeed(items) >= 3,
	},
	{
		key: "vibe-high",
		on: [String.raw`${TOY} (?:is|goes|turns|gets turned|is turned|is set) (?:up )?(?:on |to )?high`, String.raw`${TOY} (?:speeds|is turned) up`],
		off: [String.raw`${TOY} (?:slows down|is turned down|turns down|goes down)`],
		says: { on: "{p} toy is on high or more", off: "{p} toy slows down" },
		test: (items) => toySpeed(items) >= 2,
	},
	{
		key: "vibe",
		on: [String.raw`your (?:vibrator|vibe|toy|egg|plug) (?:is|turns|starts|comes|gets turned) (?:on|running|buzzing|vibrating)`, "you are vibrating"],
		off: [String.raw`your (?:vibrator|vibe|toy|egg|plug) (?:stops|turns off|is (?:off|turned off|switched off))`],
		says: { on: "{p} toy is running", off: "{p} toy stops" },
		test: anyEffect(["Vibrating"]),
	},
	// Her arousal (v1.95.0, DW job18 item 7): BC's arousal meter, when it rises past the level. "your arousal
	// reaches 50" is read below as "arousal:50".
	{
		key: "edge",
		on: [
			String.raw`you are (?:close to|near|at|on|right at) the edge`,
			String.raw`you are (?:about to|close to|near to|ready to) (?:cum|come|orgasm|climax)`,
			String.raw`you are close to (?:cumming|coming|orgasm|climax)`,
			"you are edging",
		],
		off: [String.raw`you are (?:no longer|not) (?:close to|near|at) the edge`],
		says: { on: "{s} are close to the edge", off: "{s} are no longer close to the edge" },
		test: () => arousalNow() >= 90,
	},
	{
		key: "very-aroused",
		on: [String.raw`you are (?:very|really|so|highly|extremely) (?:aroused|turned on|horny)`, String.raw`you get (?:very|really|so) (?:aroused|turned on|horny)`],
		off: [String.raw`you are no longer (?:very|so) (?:aroused|turned on|horny)`],
		says: { on: "{s} are very aroused", off: "{s} are no longer very aroused" },
		test: () => arousalNow() >= 70,
	},
	{
		key: "aroused",
		on: [String.raw`you (?:are|get|become) (?:aroused|turned on|horny)`],
		off: [String.raw`you are no longer (?:aroused|turned on|horny)`, String.raw`your arousal (?:fades|is gone|drains away)`],
		says: { on: "{s} are aroused", off: "{s} are no longer aroused" },
		test: () => arousalNow() >= 40,
	},
	{
		key: "collar",
		on: [String.raw`you (?:are|get) collared`],
		off: [String.raw`you (?:are|get) uncollared`],
		nouns: "collar",
		says: { on: "{s} wear a collar", off: "{p} collar comes off" },
		// A slot, not an effect: nothing in BC marks a collar.
		test: inSlot(["ItemNeck"]),
	},
];

/** "you wear a …" and its kin, and "your … comes off". */
const WEAR = String.raw`you (?:wear|are wearing|have on|put on|are put in|get put in|are in)`;
/** For an item's name, not "are in": "when you are in the dungeon" is no item. */
const WEAR_NAMED = String.raw`you (?:wear|are wearing|have on|put on)`;
const ARTICLE = String.raw`(?:a|an|your|the|any|some)`;
const COMES_OFF = String.raw`(?:comes? off|is (?:taken off|removed)|are (?:taken off|removed)|gets? (?:taken off|removed))`;
const OFF_WEAR = String.raw`you (?:take off|remove|are no longer wearing|no longer wear|stop wearing)`;
const TAGGED = String.raw`(?:anything|something|an item|any item|the item|your item|items?) tagged ([a-z0-9]+)`;
/** Words after "you wear the" that are no item. */
const NOT_AN_ITEM = /^(?:nothing|anything|something|it|this|that|them|clothes|clothing|everything|what i|whatever|more|less)$|^(?:same|right|wrong)\b/;

/** What "worn" keeps: a state's key, "tag:pet", or "item:leather collar". */
export function wornKey(kind: "state" | "tag" | "item", what: string): string {
	return kind === "state" ? what : `${kind}:${what}`;
}

/** Is a kept key any good? */
export function isWornKey(v: unknown): boolean {
	if (typeof v !== "string" || !v || v.length > 60) return false;
	const level = /^arousal:(\d{1,3})$/.exec(v);
	if (level) return Number(level[1]) >= 1 && Number(level[1]) <= 100;
	const m = /^(tag|item):([a-z0-9 ]+)$/.exec(v);
	return m ? !!m[2].trim() : WORN_STATES.some((w) => w.key === v);
}

export interface WornClause {
	index: number;
	length: number;
	worn: string;
	off: boolean;
}

/** One way to ask for something she has on: a pattern's source and what it asks for. */
export interface WornPattern {
	src: string;
	worn: (m: RegExpExecArray) => string | null;
	off: boolean;
}

/** Every way a clause can ask for something she has on, likeliest first. `lead` is what starts one ("when");
 * `rest` is what must follow an item's name. Capture groups in `lead` would move the item's, so it has none.
 * Shared with trigger-moment.ts (v1.87.0), whose lead is "this trigger only works while". */
export function wornPatterns(lead: string, rest: string): WornPattern[] {
	const out: WornPattern[] = [];
	const add = (src: string, worn: (m: RegExpExecArray) => string | null, off: boolean) => out.push({ src, worn, off });
	for (const s of WORN_STATES) {
		add(String.raw`\b${lead} (?:${s.on.join("|")})\b`, () => s.key, false);
		add(String.raw`\b${lead} (?:${s.off.join("|")})\b`, () => s.key, true);
		if (s.nouns) {
			add(String.raw`\b${lead} ${WEAR} ${ARTICLE} ${s.nouns}\b`, () => s.key, false);
			add(String.raw`\b${lead} (?:your|the|her) ${s.nouns}s? ${COMES_OFF}`, () => s.key, true);
			add(String.raw`\b${lead} ${OFF_WEAR} ${ARTICLE} ${s.nouns}\b`, () => s.key, true);
		}
	}
	// "your arousal reaches 50" (v1.95.0): the meter passing a number.
	const level = (m: RegExpExecArray) => {
		const n = Number(m[1]);
		return n >= 1 && n <= 100 ? `arousal:${n}` : null;
	};
	add(String.raw`\b${lead} your arousal (?:reaches|hits|passes|gets to|goes (?:over|above|past)|is (?:at|over|above)|climbs (?:to|past|over)) (\d{1,3})(?: ?%| percent)?`, level, false);
	add(String.raw`\b${lead} your arousal (?:drops|falls|goes) (?:below|under) (\d{1,3})(?: ?%| percent)?`, level, true);
	add(String.raw`\b${lead} ${WEAR} ${TAGGED}\b`, (m) => wornKey("tag", m[1]), false);
	add(String.raw`\b${lead} ${TAGGED} ${COMES_OFF}`, (m) => wornKey("tag", m[1]), true);
	const named = (m: RegExpExecArray) => {
		const name = m[1].trim();
		return name && name.length <= 40 && name.split(" ").length <= 4 && !NOT_AN_ITEM.test(name) ? wornKey("item", name) : null;
	};
	add(String.raw`\b${lead} ${WEAR_NAMED} (?:the|your|a|an) ([a-z0-9][a-z0-9 ]*?)${rest}`, named, false);
	add(String.raw`\b${lead} (?:your|the) ([a-z0-9][a-z0-9 ]*?) ${COMES_OFF}`, named, true);
	add(String.raw`\b${lead} ${OFF_WEAR} (?:the|your) ([a-z0-9][a-z0-9 ]*?)${rest}`, named, true);
	return out;
}

/** Every "when …" clause asking for something she has on, likeliest first. */
export function* readWorn(text: string, lead: string, rest: string): Generator<WornClause> {
	for (const p of wornPatterns(lead, rest)) {
		const m = new RegExp(p.src).exec(text);
		if (!m) continue;
		const w = p.worn(m);
		if (w) yield { index: m.index, length: m[0].length, worn: w, off: p.off };
	}
}

/** "{s} cannot see" for a kept key. */
export function describeWorn(worn: string, off: boolean, subject: "you" | "they"): string {
	const p = subject === "you" ? "your" : "their";
	const state = WORN_STATES.find((w) => w.key === worn);
	if (state) return (off ? state.says.off : state.says.on).replace("{s}", subject).replace("{p}", p);
	const [kind, what] = [worn.slice(0, worn.indexOf(":")), worn.slice(worn.indexOf(":") + 1)];
	if (kind === "arousal") return off ? `${p} arousal drops below ${what}%` : `${p} arousal reaches ${what}%`;
	if (kind === "tag") return off ? `something tagged "${what}" comes off` : `${subject} wear something tagged "${what}"`;
	return off ? `"${what}" comes off ${subject === "you" ? "you" : "them"}` : `${subject} wear "${what}"`;
}

const words = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const holds = (haystack: unknown, needle: string) => ` ${words(haystack)} `.includes(` ${needle} `);

/** The items she has on that count: not an add-on's marker. */
export function wornItems(): any[] {
	const all = Array.isArray(Player?.Appearance) ? Player.Appearance : [];
	return all.filter((i: any) => i?.Asset && !isIgnoredItem(String(i.Asset.Group?.Name ?? ""), i.Asset));
}

/** Is she wearing it now? */
export function wornNow(worn: string, items: any[] = wornItems()): boolean {
	const state = WORN_STATES.find((w) => w.key === worn);
	if (state) return state.test(items);
	const at = worn.indexOf(":");
	const kind = worn.slice(0, at), what = worn.slice(at + 1);
	if (kind === "arousal") return arousalNow() >= Number(what);
	if (kind === "tag") {
		const tag = `[echs:${what}]`;
		return items.some((i) => [i?.Craft?.Name, i?.Craft?.Description].some((t) => String(t ?? "").toLowerCase().replace(/\s+/g, "").includes(tag.replace(/\s+/g, ""))));
	}
	if (kind === "item") return items.some((i) => [i?.Craft?.Name, i?.Asset?.Description, i?.Asset?.Name].some((t) => holds(t, what)));
	return false;
}

/** For the popup and help: "can't see, gagged, …". */
export const WORN_LIST = WORN_STATES.map((w) => w.says.on.replace("{s} ", "").replace("{p} ", "")).join(", ");
