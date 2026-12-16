// Seeing illusions (v1.21.0, DW's ideas doc #7, "Lets try Illusions", 2026-11-26): she sees herself
// otherwise than she is, on her own screen only. Two kinds, one at a time (illusion.ts draws them):
//
//   strip  "Missy, you see yourself naked", "…topless", "…without your bra", "…in your underwear".
//          Her own view leaves those clothes off; everyone else sees her dressed.
//   bind   "Missy, you see yourself tied up", "your wrists are bound in rope", "your ankles are
//          cuffed", "you see yourself gagged". Her own view adds rope, cuffs, chains or tape that
//          are not there. DW: "Picture, Hypnotist can add hold and remind the tist that the illusion
//          does not restrict movement": it never holds her; the hypnotist is told so, and how to.
//
// This file is the pure half: the wording, the action id ("see:…") a trigger stores, and the words
// for the lists. What the bindings are called and drawn with is bindings.ts; the clothes, garments.ts.

import { NAMED_GARMENTS } from "./garments";
import {
	MATERIAL_WORDS, BOUND_VERBS, TIED_VERBS, materialNamed, materialOfVerb, ghostsFor, bindingNouns, bindingWord, endedBy,
	type Ghost, type Part,
} from "./bindings";

export type { Ghost };

export const SEE_PREFIX = "see:";

export type SeeIllusion = { kind: "strip"; slots: string[] | "all" } | { kind: "bind"; ghosts: Ghost[] };

// --- strip -------------------------------------------------------------------------------------

const TOP = ["ClothOuter", "Cloth", "ClothAccessory", "Suit", "Corset"];
const BOTTOM = ["ClothLower", "SuitLower"];
/** Words only an illusion takes; the rest are garments.ts's. */
const SEEN_ONLY: [RegExp, string[]][] = [
	[/^(?:underwear|lingerie)$/, ["Bra", "Panties", "Garters"]],
	[/^clothes on top$/, ["ClothOuter", "Cloth", "ClothAccessory"]],
	[/^suit$/, ["Suit", "SuitLower"]],
];

function garmentSlots(word: string): string[] | null {
	const w = word.replace(/-/g, " ");
	for (const [re, slots] of SEEN_ONLY) if (re.test(w)) return slots;
	const g = NAMED_GARMENTS.find((x) => new RegExp(`^(?:${x.words})$`).test(w));
	return g ? (g.unseen ?? g.slots) : null;
}

/** "you see yourself …", "you look … to yourself", "your reflection is …". */
const SEE_LEAD = /\byou (?:can |will |now |suddenly )?see yourself (?:as )?(.+)$/;
const LOOK_LEAD = /\byou (?:look|appear) (.+?) to yourself\b/;

function matchStrip(rest: string): SeeIllusion | null {
	if (/^(?:completely |totally |stark |entirely )?(?:naked|nude|undressed|bare|unclothed)\b/.test(rest)) return { kind: "strip", slots: "all" };
	if (/^(?:with nothing on|wearing nothing|without (?:any |your )?clothes)\b/.test(rest)) return { kind: "strip", slots: "all" };
	if (/^topless\b/.test(rest)) return { kind: "strip", slots: [...TOP, "Bra"] };
	if (/^bottomless\b/.test(rest)) return { kind: "strip", slots: [...BOTTOM, "Panties", "Garters"] };
	if (/^(?:in|wearing) (?:only |just |nothing but )?(?:your )?(?:underwear|lingerie)\b/.test(rest)) return { kind: "strip", slots: [...TOP, ...BOTTOM, "Gloves"] };
	const without = /^without (?:your |a |any )?(.+)$/.exec(rest);
	if (without) {
		const slots: string[] = [];
		for (const raw of without[1].split(/\s*(?:,|\band\b|\bor\b)\s*(?:your |a |any )?/)) {
			const word = raw.trim().replace(/\b(?:on|anymore|any more|now)$/, "").trim();
			if (!word) continue;
			const got = garmentSlots(word);
			if (!got) break; // the rest of the line is something else
			for (const s of got) if (!slots.includes(s)) slots.push(s);
		}
		if (slots.length) return { kind: "strip", slots };
	}
	return null;
}

// --- bind --------------------------------------------------------------------------------------

function partOf(word: string): Part | null {
	if (/^(?:wrists?|arms?|hands?|elbows?)$/.test(word)) return "arms";
	if (/^(?:legs?|knees?|thighs?)$/.test(word)) return "legs";
	if (/^(?:ankles?|feet|foot)$/.test(word)) return "feet";
	if (/^(?:body|chest|torso|breasts)$/.test(word)) return "torso";
	if (/^(?:mouth|lips)$/.test(word)) return "mouth";
	if (/^(?:eyes)$/.test(word)) return "eyes";
	return null;
}

const PART_WORDS = String.raw`(?:wrists?|arms?|hands?|elbows?|legs?|knees?|thighs?|ankles?|feet|body|chest|torso|mouth|eyes)`;

function partsIn(text: string): Part[] {
	const parts: Part[] = [];
	for (const m of text.matchAll(new RegExp(String.raw`\b${PART_WORDS}\b`, "g"))) {
		const p = partOf(m[0]);
		if (p && !parts.includes(p)) parts.push(p);
	}
	return parts;
}

function matchBind(line: string, rest: string | null): SeeIllusion | null {
	const show = (ghosts: Ghost[]): SeeIllusion | null => (ghosts.length ? { kind: "bind", ghosts } : null);
	// "you see yourself tied up (in rope)", "…bound", "…cuffed", "…gagged", "…blindfolded".
	if (rest !== null) {
		const m = new RegExp(String.raw`^(?:all )?(${BOUND_VERBS}|gagged|blindfolded)(?: (?:in|with) (${MATERIAL_WORDS}))?(?: and (gagged|blindfolded))?\b`).exec(rest);
		if (m) {
			const face = (w: string | undefined): Part[] => (w === "gagged" ? ["mouth"] : w === "blindfolded" ? ["eyes"] : []);
			const byVerb = materialOfVerb(m[1]);
			return show(ghostsFor(materialNamed(m[2]) ?? byVerb, [...(byVerb.whole ?? face(m[1])), ...face(m[3])]));
		}
		// "you see yourself with your wrists tied", "…with rope on your ankles".
		const withParts = new RegExp(String.raw`^with ((?:your )?${PART_WORDS}(?:(?:,| and) (?:your )?${PART_WORDS})*) (${BOUND_VERBS})(?: (?:together|behind your back))?(?: (?:in|with) (${MATERIAL_WORDS}))?\b`).exec(rest);
		if (withParts) return show(ghostsFor(materialNamed(withParts[3]) ?? materialOfVerb(withParts[2]), partsIn(withParts[1])));
	}
	// "your wrists are bound in rope", "your ankles are cuffed", "your arms and legs are tied".
	const yours = new RegExp(String.raw`\byour (${PART_WORDS}(?:(?:,| and) (?:your )?${PART_WORDS})*) (?:are|is) (?:now |all )?(${BOUND_VERBS})(?: (?:together|tight|tightly|behind your back))?(?: (?:in|with) (${MATERIAL_WORDS}))?\b`).exec(line);
	if (yours) return show(ghostsFor(materialNamed(yours[3]) ?? materialOfVerb(yours[2]), partsIn(yours[1])));
	// "you see rope on your wrists", "you see cuffs around your ankles", "you see a gag in your mouth".
	const onYou = new RegExp(String.raw`\byou (?:can |now )?see (?:the |some )?(${MATERIAL_WORDS}) (?:on|around|over|in) (your ${PART_WORDS}(?:(?:,| and) (?:your )?${PART_WORDS})*)\b`).exec(line);
	if (onYou) return show(ghostsFor(materialNamed(onYou[1])!, partsIn(onYou[2])));
	// "you are tied up in rope", "you are bound with chains": only with the material, so "you are
	// bound to obey" stays what it was.
	const youAre = new RegExp(String.raw`\byou are (?:now )?${TIED_VERBS}(?: tightly| tight)? (?:in|with) (${MATERIAL_WORDS})\b`).exec(line);
	if (youAre) return show(ghostsFor(materialNamed(youAre[1])!, ["arms", "legs", "feet"]));
	return null;
}

/** The illusion this line asks for, or null. `content` is the lowercased line (her name may be in it). */
export function matchSeeIllusion(content: string): SeeIllusion | null {
	const line = content.toLowerCase().replace(/[.!?]+$/, "").trim();
	// Not the releases: "you see yourself as you are", "…dressed", "…untied".
	if (/\byou (?:can |will |now )?see yourself (?:again|as you (?:really |actually )?are|properly|clearly|dressed|untied|free|unbound)\b/.test(line)) return null;
	if (/\b(?:not|never|don't|do not|cannot|can't|won't)\b[^,]*\bsee\b/.test(line)) return null;
	const lead = SEE_LEAD.exec(line);
	const rest = lead ? lead[1].trim() : null;
	if (rest !== null) {
		const s = matchStrip(rest);
		if (s) return s;
	}
	const look = LOOK_LEAD.exec(line);
	if (look) {
		const s = matchStrip(look[1].trim());
		if (s) return s;
	}
	return matchBind(line, rest);
}

/** Ending one kind only (v1.22.1): "the ropes are gone" (bind), "you see yourself dressed" (strip).
 * The words that end both ("you can see yourself again", "look at yourself") are the table's. */
export function matchSeeRelease(content: string): "strip" | "bind" | null {
	const line = content.toLowerCase();
	if (/\byou (?:can |now )?see yourself (?:untied|unbound|free|ungagged)\b/.test(line)) return "bind";
	if (/\byou (?:see|notice|realise|realize) (?:that )?you are (?:not tied|untied|not bound|unbound|free)\b/.test(line)) return "bind";
	if (/\byou (?:can |now )?see yourself (?:dressed|clothed)(?: again)?\b/.test(line)) return "strip";
	if (/\byou (?:see|notice|realise|realize) (?:that )?you are (?:not naked|dressed|clothed)\b/.test(line)) return "strip";
	if (/\byour clothes are back\b/.test(line)) return "strip";
	return null;
}

/** "the ropes are gone", "your gag is gone", "the armbinder falls away": which of the items she is
 * `shown` that ends (v1.66.0: a gag or a blindfold goes alone; ropes, cuffs and the like take it all). */
export function matchGone(content: string, shown: Ghost[]): Ghost[] {
	const m = new RegExp(String.raw`\b(?:the|your|those|these|that|all the) (${bindingNouns(shown)}) (?:(?:is|are) (?:all )?gone|falls? (?:away|off)|fades? away|vanish(?:es)?|disappears?)\b`).exec(content.toLowerCase());
	return m ? endedBy(m[1], shown) : [];
}

/** A trigger action: "see:naked", "see:off:Bra+Panties", "see:bound:ItemArms/HempRope+ItemFeet/HempRope". */
export function seeActionId(s: SeeIllusion): string {
	if (s.kind === "strip") return s.slots === "all" ? `${SEE_PREFIX}naked` : `${SEE_PREFIX}off:${s.slots.join("+")}`;
	const rec = (g: Ghost) => (g.record && Object.keys(g.record).length ? `~${Object.entries(g.record).map(([k, v]) => `${k}=${v}`).join(",")}` : "");
	return `${SEE_PREFIX}bound:${s.ghosts.map((g) => `${g.group}/${g.asset}${rec(g)}`).join("+")}`;
}

export function parseSeeId(id: string): SeeIllusion | null {
	if (!id.startsWith(SEE_PREFIX)) return null;
	const body = id.slice(SEE_PREFIX.length);
	if (body === "naked") return { kind: "strip", slots: "all" };
	if (body.startsWith("off:")) {
		const slots = body.slice(4).split("+").filter((s) => /^\w+$/.test(s));
		return slots.length ? { kind: "strip", slots } : null;
	}
	if (body.startsWith("bound:")) {
		const ghosts = body
			.slice(6)
			.split("+")
			.map((p): Ghost | null => {
				const [main, rec] = p.split("~");
				const [group, asset] = main.split("/");
				if (!group || !asset || !/^Item\w+$/.test(group) || !/^\w+$/.test(asset)) return null;
				const record: Record<string, number> = {};
				for (const kv of (rec ?? "").split(",")) {
					const m = /^(\w+)=(\d{1,3})$/.exec(kv);
					if (m) record[m[1]] = Number(m[2]);
				}
				return Object.keys(record).length ? { group, asset, record } : { group, asset };
			})
			.filter((g): g is Ghost => !!g);
		return ghosts.length ? { kind: "bind", ghosts } : null;
	}
	return null;
}

const SLOT_WORDS: Record<string, string> = {
	ClothOuter: "jacket", Cloth: "top", ClothAccessory: "top", Suit: "bodysuit", Corset: "corset", ClothLower: "skirt", SuitLower: "leggings",
	Bra: "bra", Panties: "panties", Garters: "garters", Shoes: "shoes", Socks: "socks", SocksLeft: "socks", SocksRight: "socks", Gloves: "gloves",
};
const GROUP_WORDS: Record<string, string> = { ItemArms: "arms", ItemLegs: "legs", ItemFeet: "ankles", ItemTorso: "body", ItemMouth: "mouth", ItemHead: "eyes", ItemHands: "hands" };

/** For the lists: "you see yourself naked", "you see yourself without your bra", "you see rope on your arms and ankles". */
export function describeSee(s: SeeIllusion): string {
	if (s.kind === "strip") {
		if (s.slots === "all") return "you see yourself naked";
		const words = [...new Set(s.slots.map((x) => SLOT_WORDS[x] ?? x))];
		return `you see yourself without your ${words.join(", ")}`;
	}
	const byAsset = new Map<string, string[]>();
	for (const g of s.ghosts) {
		const w = bindingWord(g);
		byAsset.set(w, [...(byAsset.get(w) ?? []), GROUP_WORDS[g.group] ?? g.group.replace(/^Item/, "").toLowerCase()]);
	}
	return `you see ${[...byAsset].map(([w, parts]) => `${w} on your ${parts.join(" and ")}`).join(", ")}`;
}

/** What she reads as it takes hold. */
export function seeLine(s: SeeIllusion): string {
	if (s.kind === "strip") return s.slots === "all" ? "You glance down at yourself, and there is nothing on you at all." : `You glance down: ${describeSee(s).replace(/^you see yourself /, "you're ")}.`;
	return `You look down and ${describeSee(s).replace(/^you see /, "see ")}, holding you.`;
}
