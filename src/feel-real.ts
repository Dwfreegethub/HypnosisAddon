// "The ropes feel real" (v1.22.0, DW 2026-11-26): "Can we look at the restrictions that the item
// applies and have a command something like they feel real to you", then "build they feel real and
// make that as the default message to remind the hypnotist that the bindings dont work by default".
//
// A bondage illusion (see.ts) is only a picture. This makes it hold: the imagined items' own BC
// effects (the asset's Effect plus the chosen option's Property.Effect, read off the ghost items
// illusion.ts built) are put on her through effects.ts, the same Emoticon carrier as "you cannot
// move", so BC enforces them as it would the real item: Block (no hands), BlockMouth and Gag* (gagged
// speech, garbled on her own client before it is sent), Blind* (BC's own blindness, capped by her own
// sensory settings), Slow, Prone, Cuffed*. Checked in live R134 Female3DCG.js: arm rope, cuffs, chains
// and tape carry Block + BlockWardrobe; BallGag BlockMouth + GagMedium; LeatherBlindfold BlindNormal.
//
// Each effect needs her permission for its kind, at its depth: body (Movement Restriction), speech
// (Speech Restriction), sight (Sight). What is left out is told to the hypnotist.
//
// Freeze and BlockWardrobe (v1.23.1, DW: Floor Shackles "Nothing they see can hold anyone"): ECHS also
// holds those for "you cannot move", the wardrobe block and the trance. So they are taken from an item
// only when nothing else holds them (ownedShared), and given back only if this put them on and nothing
// else wants them by then (setSharedHeldElsewhere, from voice.ts). Every effect in REAL_EFFECTS is this
// module's alone, so letting go takes them all off, and recovery treats any left over as orphans.

//
// Poses (v1.25.0, DW 2026-11-28: "Feel real.. Yes. position the body"): a real item's SetPose (the
// asset's, or its option's) puts her in that pose, as BC does for the real one: Floor Shackles
// spread her legs, an arm tie puts her arms behind her. Through poses.ts setSuggestedPose, so the
// room sees the pose, and only while her own real items allow it. Her own pose buttons can't take her
// out of it while it feels real (PoseCanChangeUnaidedStatus, as a real item's SetPose does); a spoken
// pose command still moves her. Letting go puts back only a pose still the one this set.
//
// Vibrators (v1.25.0, DW: "a illusion bondage that has vibrator I would feel the vibration if in the
// feel real mode"). A vibrator picked with a mode (popup-items.ts) is only a picture until it feels
// real; then BC's own arousal loop counts it as though worn: ActivityEggFactor (the intensity and
// her zone settings), ActivityProgressCharacter (which otherwise stops at "not egged"), and
// CharacterIsEdged for Deny and Edge. The changing modes (Random, Escalate, Tease, Deny, Edge) run
// BC's own VibratorModeUpdate on the imagined item, on the shadow character, with her arousal lent
// to it for the call; VibratorModePublish is skipped for the shadow so the room is never told a
// vibrator changed. Under Arousal & Orgasm, and her own BC arousal setting still decides.

import { log, warn } from "./log";
import { applyEffect, removeEffect, heldByUs } from "./effects";
import { setSuggestedPose, clearSuggestedPose, poseGroupOf, type PoseGroup } from "./poses";
import { ghostEffects, onSeeingDropped, currentSee, ghostItemList, illusionCharacter } from "./illusion";
import type { FeatureToggles } from "./storage";
import { REAL_EFFECTS, REAL_EFFECT_NAMES, SHARED_REAL_EFFECTS } from "./real-effects";
import { bindingNouns, type Ghost } from "./bindings";

export { REAL_EFFECTS, REAL_EFFECT_NAMES, SHARED_REAL_EFFECTS };

/** Freeze / BlockWardrobe this put on itself (v1.23.1), and so may take off. */
const ownedShared = new Set<string>();
/** Whether something else in ECHS still wants a shared effect when letting go: "you cannot move",
 * the wardrobe block, the trance. Set by voice.ts (which knows what was said) to keep this a leaf. */
let heldElsewhere: (effect: string) => boolean = () => false;
/** For a reload: which shared effects were this module's. */
export function ownedSharedList(): string[] {
	return [...ownedShared];
}
export function adoptOwnedShared(list: unknown): void {
	if (Array.isArray(list)) for (const e of list) if (typeof e === "string" && SHARED_REAL_EFFECTS[e]) ownedShared.add(e);
}
export function setSharedHeldElsewhere(fn: (effect: string) => boolean): void {
	heldElsewhere = fn;
}

/** Is "they feel real" on? */
let real = false;
export function isReal(): boolean {
	return real;
}

export type RealResult = {
	applied: string[];
	skipped: { key: keyof FeatureToggles; why: string }[];
	none: boolean;
	/** Poses it put her in (v1.25.0). */
	posed?: string[];
	/** Poses it could not, because her real items don't allow them. */
	unposed?: string[];
	/** A vibrator she now feels (v1.25.0). */
	vibe?: boolean;
	/** ...but her BC arousal isn't automatic, so nothing will climb. */
	vibeManual?: boolean;
};

/** The poses the imagined items set, by group (the last item wins a group). */
export function ghostPoses(): [PoseGroup, string][] {
	const out = new Map<PoseGroup, string>();
	for (const g of ghostItemList()) {
		for (const p of [...(Array.isArray(g?.Asset?.SetPose) ? g.Asset.SetPose : []), ...(Array.isArray(g?.Property?.SetPose) ? g.Property.SetPose : [])]) {
			const group = typeof p === "string" ? poseGroupOf(p) : null;
			if (group) out.set(group, p);
		}
	}
	return [...out];
}

/** Poses this put her in, so letting go undoes only those. */
const realPoses = new Map<PoseGroup, string>();

/** Put the imagined items' effects on her. `allowed(key)` answers null when she may have that kind,
 * or why not. Called again when more is added to the illusion while it is real. */
export function makeReal(allowed: (key: keyof FeatureToggles) => string | null): RealResult {
	const wanted = ghostEffects().filter((e) => REAL_EFFECTS[e] || SHARED_REAL_EFFECTS[e]);
	const applied: string[] = [];
	const skipped: RealResult["skipped"] = [];
	const verdict = new Map<keyof FeatureToggles, string | null>();
	const judge = (key: keyof FeatureToggles): string | null => {
		if (!verdict.has(key)) verdict.set(key, allowed(key));
		const why = verdict.get(key) ?? null;
		if (why && !skipped.some((s) => s.key === key)) skipped.push({ key, why });
		return why;
	};
	// Poses and vibrators first: `none` below counts them too.
	const poses = ghostPoses();
	const posed: string[] = [];
	const unposed: string[] = [];
	if (poses.length && !judge("postureControl")) {
		for (const [group, pose] of poses) {
			if (realPoses.get(group) === pose && currentPoses().includes(pose)) {
				posed.push(pose);
				continue;
			}
			if (setSuggestedPose(pose, group)) {
				realPoses.set(group, pose);
				posed.push(pose);
			} else unposed.push(pose);
		}
	}
	const vibes = ghostVibes();
	let vibe = false;
	if (vibes.length && !judge("arousalControl")) {
		vibeReal = true;
		vibe = true;
		startVibes();
	}
	const vibeManual = vibe && !arousalAutomatic();
	for (const e of wanted) {
		const key = REAL_EFFECTS[e] ?? SHARED_REAL_EFFECTS[e];
		if (judge(key)) continue;
		if (SHARED_REAL_EFFECTS[e]) {
			// Already held for something else: it stays that thing's, and holds her anyway.
			if (heldByUs(e)) applied.push(e);
			else if (applyEffect(e)) {
				ownedShared.add(e);
				applied.push(e);
			}
			continue;
		}
		if (heldByUs(e) || applyEffect(e)) applied.push(e);
	}
	// Only if it took: refused outright, she must not be held by the next thing added (v1.66.0).
	if (applied.length || posed.length || vibe) real = true;
	log(`feel real: ${applied.join(", ") || "nothing"}${posed.length ? `; posed ${posed.join(", ")}` : ""}${vibe ? "; vibrator" : ""}${skipped.length ? `; not ${skipped.map((s) => s.key).join(", ")}` : ""}`);
	return { applied, skipped, none: wanted.length === 0 && poses.length === 0 && vibes.length === 0, posed, unposed, vibe, vibeManual };
}

/** Let go of everything it holds her with, but for these. */
function letGo(keepEffects: string[] = [], keepPoses: [PoseGroup, string][] = [], keepVibe = false): boolean {
	let any = false;
	if (vibeReal && !keepVibe) {
		vibeReal = false;
		stopVibes();
		any = true;
	}
	for (const [group, pose] of [...realPoses]) {
		if (keepPoses.some(([g, p]) => g === group && p === pose)) continue;
		realPoses.delete(group);
		// Only while it is still the pose this set: a kneel said since is the hypnotist's.
		if (currentPoses().includes(pose)) clearSuggestedPose(group, pose);
		any = true;
	}
	for (const e of REAL_EFFECT_NAMES) if (!keepEffects.includes(e) && removeEffect(e)) any = true;
	for (const e of [...ownedShared]) {
		if (keepEffects.includes(e)) continue;
		ownedShared.delete(e);
		if (heldElsewhere(e)) continue;
		if (removeEffect(e)) any = true;
	}
	return any;
}

/** Back to a picture: every effect this put on comes off. */
export function unmakeReal(): boolean {
	const was = real;
	real = false;
	const any = letGo();
	if (any) log("feel real: let go");
	return was || any;
}

/** She unticked a permission: whatever "they feel real" holds her with under it lets go, and the rest
 * stays (v1.62.1: her hands stayed cuffed with Movement off). */
export function dropRealFor(key: keyof FeatureToggles): void {
	if (key === "arousalControl" && vibeReal) {
		vibeReal = false;
		stopVibes();
	}
	// The poses themselves go with clearSuggestedPose, which unticking Posture calls.
	if (key === "postureControl") realPoses.clear();
	for (const e of REAL_EFFECT_NAMES) if (REAL_EFFECTS[e] === key && heldByUs(e)) removeEffect(e);
	for (const e of [...ownedShared]) {
		if (SHARED_REAL_EFFECTS[e] !== key) continue;
		ownedShared.delete(e);
		removeEffect(e);
	}
}

/** Is a bondage illusion running, for "they feel real" to act on? */
export function bindingsShown(): boolean {
	return currentSee("bind") !== null;
}

// The picture going (released, replaced, the safeword) takes the hold with it; part of it going, or
// being swapped, what that part held her with (v1.66.0: ankle cuffs in place of floor shackles left her
// frozen). What a new item adds is makeReal's, which asks her permissions.
onSeeingDropped((still) => {
	if (still) {
		if (real) letGo(ghostEffects(), ghostPoses(), ghostVibes().length > 0);
		return;
	}
	if (real || ownedShared.size || REAL_EFFECT_NAMES.some((e) => heldByUs(e))) unmakeReal();
});

// --- poses and vibrators (v1.25.0) -----------------------------------------------------------------

function currentPoses(): string[] {
	const p = Player?.ActivePose;
	if (Array.isArray(p)) return p.filter((x: unknown): x is string => typeof x === "string");
	return typeof p === "string" && p ? [p] : [];
}

/** Is a vibrator among the imagined items felt right now? */
let vibeReal = false;
let vibeTimer: ReturnType<typeof setInterval> | null = null;
/** BC's per-item "persistent data" for the changing modes (VibratorModeScriptDraw keeps its own). */
const vibeData = new WeakMap<object, { Mode?: string; ChangeTime?: number; LastChange?: number }>();

const itemEffects = (item: any): string[] => [
	...(Array.isArray(item?.Asset?.Effect) ? item.Asset.Effect : []),
	...(Array.isArray(item?.Property?.Effect) ? item.Property.Effect : []),
];

/** The imagined vibrators: BC marks every vibrating item, on or off, "Egged". */
export function ghostVibes(): any[] {
	return ghostItemList().filter((i) => itemEffects(i).includes("Egged"));
}

export function vibeFelt(): boolean {
	return real && vibeReal && ghostVibes().length > 0;
}

function arousalAutomatic(): boolean {
	const a = Player?.ArousalSettings?.Active;
	return a === "Hybrid" || a === "Automatic";
}

const zoneOf = (item: any): string => item?.Asset?.ArousalZone ?? item?.Asset?.Group?.Name;

/** BC's ActivityEggFactor over the imagined vibrators: the highest intensity plus her zone setting,
 * none where she has the zone off, and none past 95 where the zone can't take her to orgasm. */
export function ghostEggFactor(C: any): number {
	let factor = -1;
	if (typeof PreferenceGetZoneFactor !== "function") return factor;
	for (const item of ghostVibes()) {
		if (!itemEffects(item).includes("Egged")) continue;
		const intensity = item?.Property?.Intensity;
		if (!Number.isInteger(intensity) || intensity < 0) continue;
		const zone = zoneOf(item);
		const zoneFactor = PreferenceGetZoneFactor(C, zone) - 2;
		if (zoneFactor < 0) continue;
		if ((C?.ArousalSettings?.Progress ?? 0) >= 95 && typeof PreferenceGetZoneOrgasm === "function" && !PreferenceGetZoneOrgasm(C, zone)) continue;
		factor = Math.max(factor, intensity + zoneFactor);
	}
	return factor;
}

/** BC's CharacterIsEdged with the imagined vibrators counted: edged when every vibrating item on a
 * zone that allows orgasm (real or imagined) is edging her. */
export function edgedWithGhosts(C: any): boolean {
	if (typeof AssetGroup === "undefined" || !Array.isArray(AssetGroup) || typeof PreferenceGetArousalZone !== "function") return false;
	const zones: string[] = [];
	for (const g of AssetGroup) {
		if (!g?.IsItem?.() || g.ArousalZoneID == null) continue;
		const z = PreferenceGetArousalZone(C, g.Name);
		if (z && z.Orgasm && z.Factor > 0) zones.push(z.Name);
	}
	const vibrating = (i: any) =>
		Array.isArray(i?.Property?.Effect) && i.Property.Effect.includes("Vibrating") && typeof i.Property.Intensity === "number" && i.Property.Intensity >= 0;
	const list = [...(Array.isArray(C?.Appearance) ? C.Appearance : []), ...ghostVibes()].filter((i) => zones.includes(zoneOf(i)) && vibrating(i));
	return list.length > 0 && list.every((i) => i.Property.Effect.includes("Edged"));
}

/** The changing modes, as BC's VibratorModeScriptDraw runs them for a worn one. */
export function tickVibes(now: number = Date.now()): void {
	if (!vibeFelt()) return stopVibes();
	if (!publishGuarded || typeof VibratorModeUpdate === "undefined" || typeof VibratorModeDataLookup === "undefined") return;
	const shadow = illusionCharacter();
	if (!shadow) return;
	for (const item of ghostVibes()) {
		const mode = item?.Property?.Mode;
		const update = typeof mode === "string" ? VibratorModeUpdate?.[mode] : undefined;
		const data = VibratorModeDataLookup?.[`${item?.Asset?.Group?.Name}${item?.Asset?.Name}`];
		if (!update || !data) continue;
		let pd = vibeData.get(item);
		if (!pd) vibeData.set(item, (pd = {}));
		const changed = pd.Mode !== mode;
		if (changed || typeof pd.ChangeTime !== "number") pd.ChangeTime = now + 60_000;
		if (changed || typeof pd.LastChange !== "number") pd.LastChange = now;
		if (changed) pd.Mode = mode;
		if (now <= pd.ChangeTime) continue;
		// Tease and Deny read the wearer's arousal off the character they are given. The shadow has no
		// arousal of its own (which is what keeps BC's arousal loop off it), so hers is lent for the call.
		const own = shadow.ArousalSettings;
		shadow.ArousalSettings = { Progress: Player?.ArousalSettings?.Progress ?? 0 };
		try {
			update(data, shadow, item, pd);
		} catch (err) {
			warn("imagined vibrator update failed:", err);
		} finally {
			shadow.ArousalSettings = own;
		}
		pd.Mode = mode;
	}
}

function startVibes(): void {
	if (vibeTimer) return;
	vibeTimer = setInterval(() => tickVibes(), 1000);
}

function stopVibes(): void {
	if (vibeTimer) clearInterval(vibeTimer);
	vibeTimer = null;
}

/** Set once the VibratorModePublish guard is in: without it a mode change would be told to the room. */
let publishGuarded = false;

/** The BC hooks (main.ts). */
export function installFeelRealHooks(modApi: { hookFunction: (name: string, priority: number, hook: (args: any[], next: (a: any[]) => any) => any) => unknown }): void {
	const isHer = (C: any) => C === Player || !!C?.IsPlayer?.();
	try {
		// Never tell the room about the imagined one.
		modApi.hookFunction("VibratorModePublish", 1000, (args, next) => {
			const shadow = illusionCharacter();
			if (shadow && args[1] === shadow) return undefined;
			return next(args);
		});
		publishGuarded = true;
		modApi.hookFunction("ActivityEggFactor", 0, (args, next) => {
			const r = next(args);
			if (!vibeFelt() || !isHer(args[0])) return r;
			return Math.max(typeof r === "number" ? r : -1, ghostEggFactor(args[0]));
		});
		// BC stops here when nothing real is vibrating ("if (!C.IsEgged()) return"): for the imagined one,
		// the rest of BC's own step, after it, only when BC itself would have reached that point.
		modApi.hookFunction("ActivityProgressCharacter", 0, (args, next) => {
			const C = args[0];
			if (!vibeFelt() || !isHer(C) || C?.IsEgged?.()) return next(args);
			const s = C?.ArousalSettings ?? {};
			const reaches =
				!((s.OrgasmTimer ?? 0) > 0) &&
				(typeof PreferenceArousalAtLeast !== "function" || PreferenceArousalAtLeast(C, "Hybrid")) &&
				(s.ProgressTimer ?? 0) === 0;
			const r = next(args);
			if (reaches && typeof ActivityApplyEggFactor === "function" && typeof ActivityEggFactor === "function") {
				let factor = ActivityEggFactor(C);
				if (factor >= 0 && typeof ActivityFetishFactor === "function") {
					const fetish = ActivityFetishFactor(C);
					if (fetish > 0) factor += Math.ceil(fetish / 3);
					if (fetish < 0) factor += Math.floor(fetish / 3);
				}
				ActivityApplyEggFactor(C, factor);
			}
			return r;
		});
		modApi.hookFunction("CharacterIsEdged", 0, (args, next) => {
			if (!vibeFelt() || !isHer(args[0])) return next(args);
			return edgedWithGhosts(args[0]);
		});
		// A real item's SetPose can't be undone from her own pose buttons; nor can this one's.
		modApi.hookFunction("PoseCanChangeUnaidedStatus", 10, (args, next) => {
			const [C, pose] = args;
			if (!real || !realPoses.size || !isHer(C) || typeof pose !== "string") return next(args);
			const group = poseGroupOf(pose);
			const held = group ? realPoses.get(group) : undefined;
			if (held && held !== pose && currentPoses().includes(held)) return typeof PoseChangeStatus !== "undefined" ? PoseChangeStatus.NEVER : 0;
			return next(args);
		});
	} catch (err) {
		warn("feel-real hooks failed:", err);
	}
}

// --- wording -------------------------------------------------------------------------------------

const REALLY = "(?:completely |very |all too |suddenly |now )?real";
/** "does it feel real?", "do the ropes feel real to you": asked, not told. */
const ASKED = /\b(?:do|does|did)(?: not|n['’]?t)? (?:the|your|these|those|they|it|this|that|all)\b.*\bfeel\b/;

/** What she is shown on her now. */
function shownNow(): Ghost[] {
	const see = currentSee("bind");
	return see?.kind === "bind" ? see.ghosts : [];
}

/** "real" (make it hold), "unreal" (back to a picture), or null. The bindings may be named by any word in
 * bindings.ts, or by what BC calls an item she is shown. */
export function matchFeelReal(line: string): "real" | "unreal" | null {
	const l = line.toLowerCase();
	if (!/\b(?:real|feel|picture|your head|illusion)\b/.test(l) || ASKED.test(l)) return null;
	const things = bindingNouns(shownNow());
	const said = (source: string) => new RegExp(source).test(l);
	if (
		said(String.raw`\b(?:${things}|they|it) (?:are|is|feels?) (?:not|no longer) real\b`) ||
		said(String.raw`\b(?:${things}|they|it) (?:do|does)(?: not|n['’]?t) feel real\b`) ||
		said(String.raw`\b${things} (?:are|is) (?:only|just) (?:a picture|in your head|an illusion)\b`)
	)
		return "unreal";
	if (
		said(String.raw`\b${things}(?: on you)? (?:feels?|are|is|become|becomes) ${REALLY}\b`) ||
		said(String.raw`\b(?:they|it|this|that|all of it) (?:feels?|are|is|becomes?) ${REALLY}\b`) ||
		said(String.raw`\byou (?:can )?feel (?:the |your )${things}\b(?! (?:loosen|go|fall|slip))`)
	)
		return "real";
	return null;
}

/** Does the line say outright that a binding is real (or not)? "They feel real" and "you feel the ropes"
 * are only about an illusion while she is seeing one. */
export function namesRealBinding(line: string): boolean {
	const l = line.toLowerCase();
	return /\breal\b/.test(l) && new RegExp(String.raw`\b${bindingNouns(shownNow())}\b`).test(l);
}

export const REAL_ACTION = "see:real";

const KIND_WORDS: Partial<Record<keyof FeatureToggles, string>> = { movementRestriction: "holds their body", speechRestriction: "gags them", sightControl: "blinds them", clothingRestriction: "keeps them out of their wardrobe" };
const KIND_PERMISSION: Partial<Record<keyof FeatureToggles, string>> = { movementRestriction: "Movement Restriction", speechRestriction: "Speech Restriction", sightControl: "Sight", clothingRestriction: "Clothing Restriction", arousalControl: "Arousal & Orgasm", postureControl: "Posture Control" };
const prettyPose = (p: string) => p.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();

/** What the hypnotist is told. */
export function realReport(r: RealResult): string {
	if (r.none) return "[suggestion] Nothing they see can hold anyone: no restriction to make real.";
	const kinds = [...new Set(r.applied.map((e) => REAL_EFFECTS[e] ?? SHARED_REAL_EFFECTS[e]))];
	const did = kinds.map((k) => KIND_WORDS[k]).filter(Boolean) as string[];
	if (r.posed?.length) did.push(`poses them (${r.posed.map(prettyPose).join(", ")})`);
	if (r.vibe) did.push(r.vibeManual ? "makes them feel the vibrator (but their arousal meter isn't automatic, so it won't climb)" : "makes them feel the vibrator");
	const not = r.skipped.map((s) => `${KIND_PERMISSION[s.key] ?? s.key}: ${s.why}`);
	if (r.unposed?.length) not.push(`their own items don't allow ${r.unposed.map(prettyPose).join(", ")}`);
	if (!did.length) return `[suggestion] It can't hold them: ${not.join("; ")}.`;
	return `[suggestion] It feels real to them now: it ${did.join(", ")}.${not.length ? ` Not the rest (${not.join("; ")}).` : ""} "the ropes are gone" or their safeword ends it.`;
}

/** Did "feel real" take hold in any way? */
export function realTook(r: RealResult): boolean {
	return r.applied.length > 0 || !!r.posed?.length || !!r.vibe;
}
