// The suggestion table (split out of voice.ts, v1.55.0): every fixed suggestion a hypnotist can
// say, with its patterns, the permission and depth gates, and the apply helpers their run() uses.
// Also matchSuggestion (text in, id out), the body-part commands and the help list.
//
// voice.ts keeps the dispatcher: who said it, the name gate, the queue, landCommand, triggers. It
// imports from here; this file must never import voice.ts (the same rule as trigger-actions.ts).

import {
	normalize,
	bare,
	NOT_HERS,
	isSelfReferential,
	mentionsAnyName,
	playerOwnNames,
	withoutQuestions,
	lineHeardAt,
} from "./voice-common";
import { applyEffect, removeEffect, heldByUs, setSpeechBlocked, setSight, getSight, type SightLevel } from "./effects";
import { setSuggestedPose, clearSuggestedPose, poseGroupOf, isHeldFully, setHoldFully } from "./poses";
import { setSuppressed, setNumb, setHearing, hearingMode, resetOthersFade, setVeiled } from "./suppression";
import { BODY_PARTS, setOthersTouchBlocked } from "./selftouch";
import {
	getFeatures,
	FeatureToggles,
} from "./storage";
import {
	currentHypnotistId,
	isHypnotized,
	tranceStartedAt,
} from "./session";
import { applyFollow, releaseFollow } from "./follow";
import { applyStay, releaseStay } from "./stay";
import { applyAnonymous, releaseAnonymous } from "./anonymous";
import { startForget } from "./forget";
import { describeAction } from "./trigger-actions";
// Kept on voice.ts's surface: the tests and older callers read it from here.
export { describeAction };
import { depthAllows, depthRefusal, requiredDepth, tierOf, tierLabel } from "./depth";
import { lastingRefusal } from "./lasting";
import { setFace, clearFace, FaceGroup } from "./face";
import { FlavorKey } from "./flavor";
import { tellPlayer } from "./notify";
import { setArousalLevel, forceOrgasm, setOrgasmDenied, orgasmDeniedByUs, ArousalLevel } from "./arousal";
import { freezeAppearance, clearIllusion, outfitIllusionRunning, illusionHeldBy } from "./illusion";
import { SEE_PREFIX } from "./see";
import { undress, NAMED_GARMENTS, type UndressResult } from "./undress";
import { orderIndex, orderText } from "./order-line";
import {
	dropCarried,
	noteReleased,
	appliedSuggestions,
	carriedIds,
} from "./carry";
import { tellHypnotist } from "./trigger-notes";

// --- The pattern library -------------------------------------------------------------

export interface Suggestion {
	/** Doubles as the flavor-text key — the two lists are deliberately kept in step. */
	id: FlavorKey;
	/** Which permission(s) the subject must have granted. With several, ANY one grants the
	 * suggestion — "you notice nothing" is worth saying if even one category is permitted,
	 * and run() then applies only the categories actually allowed. */
	permission: keyof FeatureToggles | (keyof FeatureToggles)[];
	/** Undoes a restriction rather than applying one. Still needs a live trance like
	 * everything else — releases briefly skipped that, which turned out to be too broad:
	 * it left ordinary hypnosis wording working on someone who wasn't under. What it does
	 * skip is the permission check, since a revoked permission must never leave an
	 * already-applied effect stuck on. */
	release?: boolean;
	/** Which restriction this release undoes. Lets a carried suggestion be let go by name
	 * when the ordinary release wording is spoken, and is what makes a release reachable at
	 * all outside a trance — see the carried-release exception in handleSpokenLine. */
	releaseOf?: FlavorKey | FlavorKey[];
	/** Reverses this suggestion. Used when a trigger is released by name — the release
	 * has to undo exactly what that trigger applied, not everything of that kind. */
	undo?: () => void;
	/** A one-off event, not a hold (v1.16.11; a player's suggestion, DW 2026-11-22): done the moment
	 * it lands, nothing to let go of. In a trigger it arms no expiry timer, so a trigger made only of
	 * these is over when it fires (a one-time one gone at once), and never "holding" her. Releases
	 * count as instant too. Like a compel or a "say". */
	instant?: boolean;
	/** Wordings that land, for the help screen. Kept beside the patterns rather than in
	 * help.ts on purpose: a duplicated source of truth always eventually drifts, which is
	 * the same lesson the generated /echs summary already learned. Every entry must have
	 * at least one, and it must be a phrase the patterns above actually match. */
	examples: string[];
	/** OPTIONAL display override for the help screen. `examples` are the real, test-checked
	 * phrasings; when one wording has an obvious slang twin — "come" / "cum" — listing both as
	 * separate examples reads as clutter, so this shows the merged "come/cum" form instead
	 * while `examples` keeps a matching entry for each spelling. Falls back to `examples`. */
	displayExamples?: string[];
	// NO trustThreshold any more. Depth is the gate as of v0.50.0, and it is looked up from
	// the suggestion's PERMISSION rather than stored here — so a player who raises the tier
	// for "clothing illusion" moves the button, the spoken phrase and the trigger action all
	// at once, instead of three places drifting apart.
	patterns: RegExp[];
	/** Wordings that VETO this entry even when a pattern matches, so the line carries on down
	 * the table to whatever it really is. For verbs that also turn up as the object of another
	 * suggestion — "you will not notice when I strip you" contains "strip", and is not an
	 * order to strip. */
	unless?: RegExp[];
	/** Something she does, so only when SHE is told to do it: not "I strip you", not "do not strip"
	 * (order-line.ts, v1.65.0). */
	order?: true;
	/** Returns a flavor key to report something OTHER than the usual outcome — used by the
	 * arousal suggestions, which can match and be permitted and still not land (the
	 * player's meter is off, or a chastity item refused the orgasm). Returning nothing
	 * means "it worked", and the suggestion's own id is used, as before.
	 *
	 * `speaker` is who said it, or who fired the trigger that carries it (v0.93.0): "you hear only
	 * my voice" has to know whose voice. Absent when a carried suggestion is re-applied. */
	run: (speaker?: number) => FlavorKey | void;
}

/** Arousal suggestions can match, be permitted, and still not land — the player's own BC
 * arousal meter may be switched off entirely. Reported as a plain out-of-fiction line
 * rather than as atmosphere, so the hypnotist and the subject both learn the same thing. */
function applyArousal(level: ArousalLevel): FlavorKey | void {
	if (!setArousalLevel(level)) return "arousal-unavailable";
}

/** "You cannot cum until I allow you to cum": a negated orgasm, then a condition naming when it
 * ends. Vetoes orgasm-allow, whose phrases turn up inside that condition. */
const ORGASM_DENIED_UNTIL =
	/\b(?:cannot|will not|may not|must not|not allowed|not permitted|forbidden|do not|never|no)\b.*\b(?:come|cum|orgasm|climax|finish|coming|cumming)\b.*\b(?:until|unless|till|before)\b/;

/** A line about NOTICING being undressed is an awareness suggestion, not an order to undress.
 *
 * The undress pair sits before every awareness entry in the table (it has to come after
 * clothing-block, and awareness comes later still), and its bare /strip/ and /undress/ read
 * the whole line. So "Missy, you won't notice when I strip you" stripped her and never set
 * awareness at all, and "…when I undress you" took a garment off. That was "strip wipes
 * awareness" on DW's 2026-09-22 list. Vetoing on "notice" lets the line carry on down to
 * clothing-awareness-block, or to the broad awareness-block for "you notice nothing when I
 * strip you". */
const UNDRESS_IS_THE_OBJECT = [/\bnotic(e|es|ed|ing)\b/, /\bunnoticed\b/];

/** Undressing can match, be permitted, and still not happen — bound hands, a lock that is not
 * ours, or nothing left to take off. Each gets its own line rather than silence. */
function applyUndress(count: number, garment?: (typeof NAMED_GARMENTS)[number]): FlavorKey | void {
	// A command to undress is involuntary — the hypnotist's, not the subject's own choice — so
	// it overrides OUR hypnotic freeze ("you cannot move") the same way a commanded touch or a
	// forced orgasm does (DW, 2026-09-13: command always wins). We lift only the Freeze WE
	// applied and rebuild BC's effect cache; undress() then re-reads CanChangeOwnClothes, so a
	// REAL restraint (bound hands, a real freeze, a locked outfit) still refuses on its own —
	// the lift can only ever clear our own obstacle, never someone else's. Restored afterward:
	// the command pierced the freeze for this act, it did not lift it.
	//
	// Note it is NOT enough to skip undress()'s "frozen" line: our Freeze also makes BC's
	// CanChangeOwnClothes() answer false, which the "locked" branch would then blame. Actually
	// lifting the effect and re-reading is the only way to tell our freeze from a real lock.
	const liftedOwnFreeze = heldByUs("Freeze");
	const wasHeldFully = isHeldFully();
	if (liftedOwnFreeze) {
		removeEffect("Freeze");
		if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
	}
	try {
		const result: UndressResult = undress(count, garment?.slots);
		if (result.refusal === "already bare") return garment ? "undress-missing" : "undress-bare";
		// "frozen" now means a real freeze we could not lift — still its own line rather than
		// "somebody else's lock", the same distinction selftouch-frozen draws.
		if (result.refusal === "frozen") return "undress-frozen";
		if (result.refusal) return "undress-blocked";
		// The flavor is deliberately generic about WHICH garment. Naming it would read better
		// ("your skirt comes off") and garmentWord() exists for it — but it needs a built line
		// like announceBodyPartApplied rather than a fixed one, so it is a follow-up, not a gap.
		return garment?.id ?? (count === 1 ? "undress" : "undress-all");
	} finally {
		if (liftedOwnFreeze) {
			applyEffect("Freeze");
			setHoldFully(wasHeldFully);
			if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
		}
	}
}

function applyForcedOrgasm(): FlavorKey | void {
	// A forced orgasm is a COMMAND — the hypnotist tipping her over, not her own choice — so it
	// overrides OUR standing denial ("you cannot cum") the same way a commanded touch overrides
	// the self-touch block (DW, 2026-09-12: command always wins). We lift only the DenialMode WE
	// applied; a REAL chastity/edging item is a separate appearance item, survives the cache
	// rebuild below, and still bails ActivityOrgasmPrepare — so "physical always wins" holds.
	//
	// The denial is a standing restriction on her OWN volition, so it goes straight back: this
	// one act pierced it, it did not repeal it. Both halves go through setOrgasmDenied so the
	// in-memory flag denial.ts's hook trusts moves with the carrier (v0.84.1); a bare removeEffect
	// here would leave the flag set and the hook would stop the very orgasm being commanded.
	// setOrgasmDenied's apply/remove rebuild the cached C.Effect that ActivityOrgasmPrepare reads.
	const liftedOwnDenial = orgasmDeniedByUs();
	if (liftedOwnDenial) setOrgasmDenied(false);
	try {
		const result = forceOrgasm();
		if (result === "unavailable") return "arousal-unavailable";
		// "denied" now means a REAL item held it — ours is already lifted. Still not spelled out
		// to the subject: she shouldn't be told which of a belt, an edge, or a lock stopped her.
		if (result === "denied") return "orgasm-refused";
		// "already" means one is running; the ordinary flavor still reads correctly.
	} finally {
		if (liftedOwnDenial) setOrgasmDenied(true);
	}
}

/** The consent half alone: is this switched on at all?
 *
 * Split out from the depth check because a TRIGGER needs exactly this and not that. A trigger
 * fires outside a trance, where depth is zero by definition — so re-checking depth when it
 * goes off would disarm every trigger ever planted, permanently. Depth is a property of the
 * induction that planted it and is checked once, then; permission is re-checked every single
 * time it fires, so revoking one disarms that action of every trigger already out there. */
export function permissionReason(suggestion: Suggestion, features: FeatureToggles): string | null {
	if (suggestion.release) return null; // a revoked permission must never strand an effect
	if (!features.hypnoEnabled) return "hypnoEnabled is off";
	if (!permitted(suggestion, features)) return `${suggestion.permission} isn't granted`;
	return null;
}

/** Why this suggestion cannot run for this speaker, or null if it can. Returns a reason
 * string rather than a boolean so the log can say which gate stopped it — the same
 * "a silent rejection is a bug in its own right" rule the rest of this file follows. */
export function blockedReason(suggestion: Suggestion, features: FeatureToggles, sender: number): string | null {
	const permission = permissionReason(suggestion, features);
	if (permission) return permission;
	if (suggestion.release) return null;
	// Who, for the illusion (lasting.ts): said before depth, so nobody tries to take her deeper for it.
	for (const key of permissionKeys(suggestion)) {
		const notTheirs = lastingRefusal(key, sender);
		if (notTheirs) return `isn't yours to give, and ${notTheirs}`;
	}
	// DEPTH, not trust. Trust decided how deep this induction could go; the feature asks only
	// whether they got there. See depth.ts — and note the check is per PERMISSION rather than
	// per suggestion, so "you notice nothing" answers to whichever of its three categories is
	// actually granted rather than to a single tier of its own.
	return depthReason(suggestion, features);
}

/** Why the subject is not deep enough for this suggestion, or null.
 *
 * With several permissions, the SHALLOWEST granted one wins — matching what run() does, which
 * applies only the categories actually permitted. Blocking "you notice nothing" at the
 * deepest of its three tiers would refuse a line that would have done something. */
function depthReason(suggestion: Suggestion, features: FeatureToggles): string | null {
	const keys = permissionKeys(suggestion).filter((k) => features[k]);
	if (!keys.length) return null; // the permission check above already refused this
	if (keys.some((k) => depthAllows(k))) return null;
	return depthRefusal(keys[0]);
}

/** Which of a multi-permission suggestion's categories will actually take, and why each of
 * the rest will not. One helper, used both by the broad line's run() and by the report the
 * hypnotist gets afterwards, so the two cannot drift apart.
 *
 * Checks DEPTH per category as well as permission. depthReason() above passes the line if
 * ANY permitted category is deep enough — correctly, because refusing the whole line would
 * refuse something that would have done something — but run() then applied every permitted
 * category whatever its own tier said. With the three awareness gates left at their Drifting
 * default that was invisible; with one raised on the Depth tab it silently over-applied. */
export function reachableCategories(
	keys: (keyof FeatureToggles)[],
	features: FeatureToggles,
): { applied: (keyof FeatureToggles)[]; skipped: { key: keyof FeatureToggles; why: string }[] } {
	const applied: (keyof FeatureToggles)[] = [];
	const skipped: { key: keyof FeatureToggles; why: string }[] = [];
	for (const key of keys) {
		if (!features[key]) skipped.push({ key, why: "not permitted" });
		else if (!depthAllows(key)) skipped.push({ key, why: depthRefusal(key) ?? "too shallow" });
		else applied.push(key);
	}
	return { applied, skipped };
}

/** How a permission key reads in a line to the hypnotist. */
export const CATEGORY_WORDS: Partial<Record<keyof FeatureToggles, string>> = {
	suppressClothing: "clothing",
	suppressBondage: "bondage",
	suppressActivities: "touches",
};

/** A suggestion's permission keys, always as a list (some answer to several). */
function permissionKeys(suggestion: Suggestion): (keyof FeatureToggles)[] {
	return Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission];
}

function permitted(suggestion: Suggestion, features: FeatureToggles): boolean {
	return permissionKeys(suggestion).some((k) => features[k]);
}

// ORDER MATTERS: releases are listed before their matching restrictions, because a release
// phrase usually contains the same verb ("you can move again" vs "you cannot move") and the
// first match wins.

/** What a release lets go of, as a list — "stand" undoes every leg pose, not only kneeling. */
export function releasesOf(suggestion: Suggestion): FlavorKey[] {
	const of = suggestion.releaseOf;
	return of === undefined ? [] : Array.isArray(of) ? of : [of];
}

// --- Poses -----------------------------------------------------------------------------
// The brief of 2026-09-23 (DW): the whole BC stance and arm catalogue, not just kneel/stand.
// All ride the one Posture Control tick at the same depth (DW's call), and all act on the
// subject only. Legs and arms are separate groups, so setting one never undoes the other —
// see POSE_GROUPS in effects.ts, where the BC names live and are marked unconfirmed.

/** Posed but did not take is its own outcome (rule 5): bondage, or a name BC does not know. */
function applyPose(pose: string): FlavorKey | void {
	if (!setSuggestedPose(pose)) return "pose-blocked";
}

function poseSuggestion(id: FlavorKey, pose: string, examples: string[], patterns: RegExp[], unless?: RegExp[]): Suggestion {
	return {
		id,
		examples,
		permission: "postureControl",
		patterns,
		unless,
		run: () => applyPose(pose),
		// Undo only while it is still this pose: a trigger's kneel must not also undo a spread said since.
		undo: () => clearSuggestedPose(poseGroupOf(pose) ?? "stance", pose),
	};
}

/** The two hearing modes (v0.93.0). Not carried by "that will stay with you": a carried re-apply has
 * no speaker, and "only my voice" means nothing without one. */
export const HEARING_IDS: FlavorKey[] = ["hear-voice", "hear-name", "words-veil"];
/** Forgetting is not a hold: nothing to carry, nothing for a wake to undo (it folds AT the wake). */
export const FORGET_IDS: FlavorKey[] = ["forget-this", "forget-all"];

/** "You will forget (all of) this". Only in a trance: a trigger that carries it, fired while she is
 * awake, has no trance to forget, and the hypnotist is told it did not land. */
function forgetFrom(speaker: number | undefined, all: boolean): FlavorKey | void {
	if (speaker == null || !isHypnotized()) return "effect-failed";
	startForget(speaker, all ? tranceStartedAt() : lineHeardAt());
	tellHypnotist(
		speaker,
		all
			? "[forget] When they wake, this whole trance so far, and what follows, will be a gap for them. \"You remember everything now\" gives it back."
			: "[forget] From here on, until they wake, will be a gap for them. \"You remember everything now\" gives it back.",
	);
}

/** Sight (v0.93.0): BC's own blindness level, which her settings may cap lower (rule 5: said). */
function applySight(level: SightLevel): FlavorKey | void {
	const got = setSight(level);
	if (got <= 0) {
		setSight(0);
		return "effect-failed";
	}
	if (got < level) return "sight-capped";
}

// Not noticing clothes keeps the old outfit on her own screen (v1.53.3, DW 2026-12-13: a player's
// report, the new outfit showed only when her arms went up). It is the illusion's lie, so it needs
// what the illusion needs: Illusions allowed, deep enough for it (60), and someone she lets use it. Without that her
// screen shows what she really wears, and only the chat lines about it are hidden. An illusion
// already running (frozen, or a seeing one) is left alone: that line decides what she sees.
// Who froze it is kept by illusion.ts (illusionHeldBy), so the illusion line taking it over, or
// the trance ending, needs nothing from here.
/** What the last hold did, for reportOutfit: "held", or why her screen still shows the change.
 * v1.53.4 (DW 2026-12-13, testing with a player: "it did not complain to either of us"). */
let lastOutfitResult: { held: true } | { held: false; why: string; hers: string } | null = null;
/** Who is saying the line that holds it. Null from a trigger, whose planter was asked at planting. */
let outfitSpeaker: number | null = null;
function holdOutfitForNotice(): void {
	if (outfitIllusionRunning()) {
		lastOutfitResult = { held: true };
		return;
	}
	// The same permission + depth gate (and words) as the awareness categories.
	const [skip] = reachableCategories(["illusionControl"], getFeatures()).skipped;
	if (skip) {
		const hers = skip.why === "not permitted" ? "Illusions is off in your ECHS permissions" : `you are not deep enough for Illusions (${skip.why})`;
		lastOutfitResult = { held: false, why: `Illusions ${skip.why}`, hers };
		return;
	}
	if (outfitSpeaker !== null && lastingRefusal("illusionControl", outfitSpeaker)) {
		lastOutfitResult = {
			held: false,
			why: 'Illusions are not for you under their "Lasting effects are for" setting',
			hers: 'they are not one of the people your "Lasting effects are for" setting names',
		};
		return;
	}
	lastOutfitResult = freezeAppearance("notice")
		? { held: true }
		: { held: false, why: "could not draw it", hers: "it could not be drawn" };
}
/** landCommand clears the last hold's result before a suggestion runs (trigger paths run() too). */
export function clearOutfitResult(sender: number): void {
	lastOutfitResult = null;
	outfitSpeaker = sender;
}
/** Rule 5: tell both of them whether her own screen keeps the outfit, as the categories are told. */
export function reportOutfit(sender: number): void {
	outfitSpeaker = null;
	const r = lastOutfitResult;
	if (!r) return;
	if (r.held) {
		tellHypnotist(sender, "[suggestion] Their own screen keeps the outfit they had: changes to their clothes don't show to them.");
		return;
	}
	tellHypnotist(sender, `[suggestion] Their own screen still shows changes to their clothes (${r.why}). Only the messages about them are hidden.`);
	tellPlayer(`Your own screen will still show changes to your clothes: ${r.hers}. Only the messages about them are hidden.`);
}
/** Undo holdOutfitForNotice, and only that: an illusion said in its own words stays. */
function letOutfitGoForNotice(): void {
	if (illusionHeldBy() === "notice") clearIllusion();
}

function sightSuggestion(id: FlavorKey, level: SightLevel, examples: string[], patterns: RegExp[]): Suggestion {
	return {
		id,
		examples,
		permission: "sightControl",
		patterns,
		run: () => applySight(level),
		// Only while it is still this level: a trigger's dimming must not undo a blindness said since.
		undo: () => {
			if (getSight() === level) setSight(0);
		},
	};
}

const SIGHT_IDS: FlavorKey[] = ["sight-dim", "sight-dark", "sight-blind"];

/** A pose word said NOT to do (v1.29.3, a player's report): "kneel for me. you don't have to stand for a
 * while" stood her up, since stand is read before kneel and the negation was not seen. Put in front of
 * stand/rise/get up/kneel: "do not stand", "you do not have to stand", "you are not to stand", "you are not
 * allowed to stand", "never kneel", "no need to stand", "cannot stand". Only the words straight before the
 * verb, so "do not kneel, stand up" still stands her. */
const NOT_POSE = String.raw`(?<!\b(?:not|never|cannot)(?: (?:have|need|want|allowed|permitted|going|supposed|required))?(?: to)? )(?<!\bno need to )`;
const notPose = (verb: string): RegExp => new RegExp(`${NOT_POSE}(?<!\\bi )(?<!\\bwe )\\b${verb}\\b`);

const STANCE_IDS: FlavorKey[] = ["kneel", "kneel-spread", "legs-spread", "legs-closed", "all-fours", "lie-down"];
const ARM_IDS: FlavorKey[] = ["hands-behind", "arms-behind", "elbows-behind", "arms-up", "arms-out"];

/** Ordered: each entry is checked before the broader one it overlaps. "Stand with your legs
 * apart" is a stance, not "stand"; "kneel spread" is not a plain kneel. So this whole block
 * sits above stand and kneel. */
const POSE_SUGGESTIONS: Suggestion[] = [
	poseSuggestion("kneel-spread", "KneelingSpread", ["kneel spread", "spread your knees"], [
		/\bkneel (?:with your knees )?(?:spread|apart)\b/,
		/\bspread your knees\b/,
		/\bknees (?:apart|spread|wide)\b/,
	]),
	poseSuggestion("legs-spread", "Spread", ["spread your legs", "stand with your legs apart"], [
		/\b(?:spread|part) your legs\b/,
		/\b(?:legs|feet) (?:apart|wide)\b/,
	]),
	poseSuggestion("legs-closed", "LegsClosed", ["legs closed", "feet together"], [
		/\b(?:legs|feet) (?:closed|together)\b/,
		/\bclose your legs\b/,
	]),
	poseSuggestion("all-fours", "AllFours", ["on all fours", "get on your hands and knees"], [
		/\bon all fours\b/,
		/\bon your hands and knees\b/,
	]),
	poseSuggestion("lie-down", "Hogtied", ["lie down", "down on your stomach"], [
		/(?<!\bi )(?<!\bwe )\b(?:lie|lay) down\b/,
		/\bon your (?:stomach|belly|front)\b/,
	]),
	// Arms. Names per DW's verified reference (docs/bc-pose-reference.md): BC has no crossed-arms
	// pose and no surrender pose, so "cross your arms" is not offered and "surrender" raises the
	// arms over the head, its closest pose.
	poseSuggestion("hands-behind", "BackCuffs", ["hands behind your back", "clasp your hands behind your back"], [
		/\bhands behind your back\b/,
	]),
	poseSuggestion("arms-behind", "BackBoxTie", ["arms behind your back", "box your arms"], [
		/\barms behind your back\b/,
		/\bbox your arms\b/,
	]),
	poseSuggestion("elbows-behind", "BackElbowTouch", ["elbows behind your back"], [
		/\belbows (?:behind your back|together)\b/,
	]),
	poseSuggestion("arms-up", "OverTheHead", ["put your hands up", "raise your arms", "hands above your head", "surrender", "hands where I can see them"], [
		/\b(?:hands|arms) up\b/,
		/\braise your (?:arms|hands)\b/,
		/\b(?:hands|arms) (?:above|over) your head\b/,
		// Bare "surrender" is also ordinary hypnosis patter ("surrender to my voice"). Kept on
		// DW's call, 2026-09-23, with the conflict noted in the wiki rather than guarded here.
		/(?<!\bi )(?<!\bwe )\bsurrender\b/,
		/\bwhere i can see them\b/,
	]),
	poseSuggestion("arms-out", "Yoked", ["hold your arms out", "yoke your arms"], [
		/\b(?:hold|put|stretch) your arms out\b/,
		/\byoke your arms\b/,
	]),
	{
		id: "arms-relax",
		examples: ["relax your arms", "arms at your sides"],
		release: true,
		releaseOf: ARM_IDS,
		permission: "postureControl",
		// "Relax your arms" is induction patter too; kept on DW's call, 2026-09-23. Like "stand",
		// it clears any arm pose, including one the subject chose themselves.
		patterns: [
			/\brelax your arms\b/,
			/\b(?:arms|hands) (?:at|by) your sides?\b/,
			/\b(?:lower|drop) your (?:arms|hands)\b/,
			/\b(?:arms|hands) down\b/,
		],
		run: () => (setSuggestedPose(null, "arms") ? undefined : "pose-blocked"),
	},
];

// --- Her face (v1.11.0) ----------------------------------------------------------------
// DW 2026-11-11: open and close the eyes, open the mouth, the tongue out, "and other suggestions",
// as spoken suggestions and trigger actions. BC's own facial expressions; see face.ts for the names,
// for what is saved and put back, and why it lasts until "relax your face" or waking. Posture
// Control, like the poses: a face is the body doing what it is told.

/** A face that BC did not take is its own outcome (rule 5). */
function applyFace(group: FaceGroup, expression: string): FlavorKey | void {
	if (!setFace(group, expression)) return "face-blocked";
}

/** How long a face that is a moment, not a look, stays on (v1.95.6): a moan. */
export const MOMENT_FACE_MS = 5_000;

function faceSuggestion(id: FlavorKey, group: FaceGroup, expression: string, examples: string[], patterns: RegExp[], unless?: RegExp[], momentMs?: number): Suggestion {
	return {
		id,
		examples,
		permission: "postureControl",
		patterns,
		unless,
		run: () => {
			const blocked = applyFace(group, expression);
			// A moan is a moment (DW 2026-12-20: it left her mouth open in the moan). Her mouth goes back
			// once it is over, only if it still shows the moan: a smile said since stays.
			if (!blocked && momentMs) setTimeout(() => clearFace(group, expression), momentMs);
			return blocked;
		},
		// Only while it is still this face: a trigger's smile must not undo a pout said since.
		undo: () => {
			clearFace(group, expression);
		},
	};
}

const EYE_FACE_IDS: FlavorKey[] = ["eyes-closed", "eyes-wide", "eyes-dazed", "eyes-hearts"];
const MOUTH_FACE_IDS: FlavorKey[] = ["mouth-open", "mouth-parted", "tongue-out", "tongue-hang", "lip-bite", "smile", "grin", "smirk", "pout", "moan", "frown", "mouth-sad", "wince"];
/** Eyebrows and fluids (v1.16.5). */
const BROW_FACE_IDS: FlavorKey[] = ["brows-raised", "brow-raise", "brows-furrow"];
const FLUID_FACE_IDS: FlavorKey[] = ["drool", "tears"];

// --- Feelings (v1.89.0, DW 2026-12-20, job17 item 16) --------------------------------------------
// "Missy, you feel happy" (giggly, shy, proud, obedient). DW: a face (several parts at once), a line
// for her and one for the room; it lasts like a face, until "relax your face", another feeling, "the
// feeling fades" or waking. Same permission as faces. A new feeling first lets go of the parts of the
// last one it does not set itself, so shy eyes do not stay on a proud face.
//
// Sensations (v1.91.0, DW 2026-12-20, job18 item 1): "you feel warm" (cold, heavy, tingly) work the
// same way, with a small face each (DW chose the face too), and share the feeling's place: a new
// sensation or feeling replaces the last one. Their own wordings ("a warmth spreads through you",
// "your arms are heavy", "your skin tingles") are in `more`. "You feel a little warm" stays arousal's:
// that table is checked first.
type FeelingFace = [FaceGroup, string];
const BODY = String.raw`(?:arms|legs|limbs|body|head|hands|feet|eyelids|eyes|whole body)`;
const FEELINGS: { id: FlavorKey; words: string; faces: FeelingFace[]; examples: string[]; more?: RegExp[] }[] = [
	{ id: "feel-happy", words: "happy|cheerful|joyful", faces: [["Mouth", "Happy"], ["Eyebrows", "Soft"], ["Blush", "Low"]], examples: ["you feel happy", "you are so happy"] },
	{ id: "feel-giggly", words: "giggly|bubbly|silly", faces: [["Mouth", "Laughing"], ["Eyebrows", "Raised"], ["Blush", "Medium"]], examples: ["you feel giggly", "you feel silly"] },
	{ id: "feel-shy", words: "shy|bashful|timid", faces: [["Eyes", "Shy"], ["Blush", "High"], ["Eyebrows", "Soft"]], examples: ["you feel shy", "you are bashful"] },
	{ id: "feel-proud", words: "proud", faces: [["Mouth", "Smirk"], ["Eyebrows", "Raised"]], examples: ["you feel proud", "you are proud of yourself"] },
	{ id: "feel-obedient", words: "obedient|docile|compliant|eager to obey", faces: [["Eyes", "Daydream"], ["Mouth", "HalfOpen"], ["Eyebrows", "Soft"]], examples: ["you feel obedient", "you are docile"] },
	{
		id: "sense-warm", words: "warm|warmer|toasty", faces: [["Blush", "Low"], ["Eyebrows", "Soft"]], examples: ["you feel warm", "a warmth spreads through you"],
		more: [
			/\ba (?:soft |gentle |pleasant |lovely |deep )?warmth (?:spreads|flows|fills|washes|seeps|blooms|pours|creeps)\b/,
			/\b(?:warmth|heat) (?:spreads|flows|washes|seeps|pours) (?:through|over|into|across) you\b/,
		],
	},
	{
		id: "sense-cold", words: "cold|colder|chilly|chilled|freezing", faces: [["Mouth", "Frown"], ["Eyebrows", "Raised"]], examples: ["you feel cold", "a chill runs down your spine"],
		more: [
			/\ba (?:sudden |cold |little )?(?:chill|shiver) (?:runs|goes|creeps|races|spreads|ripples) (?:down|up|through|over|across)\b/,
			/\byou (?:shiver|start to shiver|begin to shiver)\b/,
		],
	},
	{
		id: "sense-heavy", words: "heavy|heavier|leaden|weighed down", faces: [["Eyes", "Dazed"], ["Mouth", "HalfOpen"]], examples: ["you feel heavy", "your arms are heavy"],
		more: [new RegExp(String.raw`\byour ${BODY} (?:(?:is|are|feel|feels|grow|grows|get|gets|become|becomes) )?(?:(?:getting|growing|becoming|feeling) )?(?:so |very |too |really |more and more |heavier and )?heav(?:y|ier)\b`)],
	},
	{
		id: "sense-tingly", words: "tingly|tingling|tingles", faces: [["Eyes", "Surprised"], ["Blush", "Low"]], examples: ["you feel tingly", "your skin tingles"],
		more: [
			new RegExp(String.raw`\byour (?:skin|${BODY.slice(3, -1)}) (?:tingles|tingle|is tingling|are tingling|starts to tingle|start to tingle)\b`),
			/\ba (?:soft |faint |little |sweet )?tingl(?:e|ing) (?:runs|spreads|goes|creeps|races|ripples|dances)\b/,
			/\byou tingle\b/,
		],
	},
];
const FEELING_IDS: FlavorKey[] = FEELINGS.map((f) => f.id);
/** The feeling she is showing now, while its face is ours. Not saved: after a reload the face itself
 * is still put back by "relax your face" or waking (face.ts saves it). */
let feelingNow: FlavorKey | null = null;
function feelingFaces(id: FlavorKey | null): FeelingFace[] {
	return FEELINGS.find((f) => f.id === id)?.faces ?? [];
}
function letGoOfFeeling(keep: FeelingFace[] = []): void {
	for (const [group, expression] of feelingFaces(feelingNow)) if (!keep.some(([g]) => g === group)) clearFace(group, expression);
	feelingNow = null;
}
/** "you feel happy", "you're so shy", "you are feeling giggly", "be proud", "feel obedient". */
function feelingPattern(words: string): RegExp {
	const how = String.raw`(?:so |very |all |a little |a bit |really |suddenly |quite |completely |deeply |utterly |wonderfully |terribly )?`;
	return new RegExp(String.raw`(?:\byou (?:feel|are|re|will feel|will be|become|get|grow|start to feel)(?: feeling)?|${NOT_HERS}\b(?:feel|be|feeling)) ${how}(?:${words})\b`);
}
const FEELING_SUGGESTIONS: Suggestion[] = [
	...FEELINGS.map(
		(f): Suggestion => ({
			id: f.id,
			examples: f.examples,
			permission: "postureControl",
			patterns: [feelingPattern(f.words), ...(f.more ?? [])],
			unless: [/\b(?:do not|don t|dont|never|not|no longer|stop)\b/],
			run: () => {
				letGoOfFeeling(f.faces);
				let any = false;
				for (const [group, expression] of f.faces) if (setFace(group, expression)) any = true;
				if (!any) return "face-blocked";
				feelingNow = f.id;
			},
			undo: () => {
				if (feelingNow === f.id) letGoOfFeeling();
				else for (const [group, expression] of f.faces) clearFace(group, expression);
			},
		}),
	),
	{
		id: "feel-release",
		examples: ["the feeling fades", "you feel like yourself again"],
		release: true,
		releaseOf: FEELING_IDS,
		permission: "postureControl",
		patterns: [
			/\b(?:the|that|this|your) (?:feeling|mood) (?:fades|passes|goes|is gone|leaves you|ebbs away)\b/,
			/\byou feel (?:like )?(?:yourself|normal) again\b/,
			/\byou are (?:no longer|not) (?:happy|giggly|shy|proud|obedient|bashful|docile|silly|warm|cold|chilly|heavy|tingly)\b/,
			// Sensations (v1.91.0).
			/\bthe (?:warmth|heat|chill|cold|heaviness|weight|tingl(?:e|ing)) (?:fades|passes|goes|is gone|leaves you|ebbs away|lifts|drains away|stops)\b/,
			/\byou (?:feel|are) light again\b/,
			/\byour (?:skin|arms|legs|limbs|body|head|eyelids) (?:feel|feels|is|are) (?:light|normal) again\b/,
		],
		run: () => {
			for (const id of FEELING_IDS) for (const [group, expression] of feelingFaces(id)) clearFace(group, expression);
			feelingNow = null;
		},
	},
];

/** Every face command, applied or released. None is carried by "that will stay with you": DW
 * wants a face to last until it is relaxed or she wakes. Feelings too (v1.89.0). */
export const FACE_IDS: FlavorKey[] = [...EYE_FACE_IDS, ...MOUTH_FACE_IDS, ...BROW_FACE_IDS, ...FLUID_FACE_IDS, ...FEELING_IDS, "blush", "eyes-open", "mouth-close", "face-dry", "face-relax", "feel-release"];

/** "Do not close your eyes", "don't smile": the negation is not the command. */
const NEGATED = /\b(?:do not|don t|dont|never|cannot|can t|will not|won t|not)\b/;

const FACE_SUGGESTIONS: Suggestion[] = [
	// The full tongue first: "let your tongue hang out" also says "tongue out".
	faceSuggestion("tongue-hang", "Mouth", "Ahegao", ["let your tongue hang out", "tongue all the way out"], [
		/\btongue (?:all the way|hanging|lolling) out\b/,
		/\b(?:let )?your tongue (?:hang|loll|lolls|hangs)(?: out)?\b/,
		/\bahegao\b/,
		/\b(?:roll your eyes back|your eyes roll back)\b/,
	], [NEGATED]),
	faceSuggestion("tongue-out", "Mouth", "TonguePinch", ["stick out your tongue", "tongue out", "show me your tongue"], [
		/\b(?:stick|put|poke) (?:out your tongue|your tongue out)\b/,
		/\btongue out\b/,
		/\bshow me your tongue\b/,
	], [NEGATED]),
	faceSuggestion("mouth-open", "Mouth", "Open", ["open your mouth", "mouth open", "open wide"], [
		/\bopen your mouth\b/,
		/\b(?:keep )?your mouth open\b/,
		/\bmouth open\b/,
		/(?<!\bi )(?<!\bwe )\bopen wide\b/,
		/\bsay a+h+\b/,
	], [NEGATED]),
	faceSuggestion("mouth-parted", "Mouth", "HalfOpen", ["part your lips", "your lips part"], [
		/\bpart your lips\b/,
		/\byour lips (?:part|fall open|drift open|come apart)\b/,
	], [NEGATED]),
	faceSuggestion("lip-bite", "Mouth", "LipBite", ["bite your lip"], [
		/\bbite (?:on )?your (?:bottom |lower )?lip\b/,
	], [NEGATED]),
	faceSuggestion("smile", "Mouth", "Happy", ["smile", "smile for me"], [bare("smile")], [NEGATED]),
	faceSuggestion("grin", "Mouth", "Grin", ["grin"], [bare("grin")], [NEGATED]),
	faceSuggestion("smirk", "Mouth", "Smirk", ["smirk"], [bare("smirk")], [NEGATED]),
	faceSuggestion("pout", "Mouth", "Pout", ["pout", "pout for me"], [bare("pout")], [NEGATED]),
	faceSuggestion("moan", "Mouth", "Moan", ["moan for me"], [
		/\bmoan (?:for me|for us|softly|quietly|for them)\b/,
	], [NEGATED], MOMENT_FACE_MS),
	// v1.16.5 (DW 2026-11-22): the rest of BC's mouth, eyebrows and fluids worth asking for.
	faceSuggestion("frown", "Mouth", "Frown", ["frown"], [bare("frown")], [NEGATED]),
	faceSuggestion("mouth-sad", "Mouth", "Sad", ["look sad", "you feel sad"], [
		/\b(?:look|feel|you are|you re) (?:so |very )?sad\b/,
	], [NEGATED]),
	faceSuggestion("wince", "Mouth", "Pained", ["wince"], [bare("wince")], [NEGATED]),
	{
		id: "mouth-close",
		examples: ["close your mouth", "tongue back in"],
		release: true,
		releaseOf: MOUTH_FACE_IDS,
		permission: "postureControl",
		patterns: [
			/\b(?:close|shut) your mouth\b/,
			/\bmouth (?:closed|shut)\b/,
			/\b(?:put your )?tongue (?:back )?(?:in|away)\b/,
			/\bput your tongue away\b/,
		],
		run: () => {
			clearFace("Mouth");
		},
	},
	// Eyes. Closed before open: "you cannot open your eyes" is a closing.
	faceSuggestion("eyes-closed", "Eyes", "Closed", ["close your eyes", "your eyes close", "you cannot open your eyes"], [
		/(?<!\b(?:not|never|don t|dont) )\b(?:close|shut) your eyes\b/,
		/\b(?:let )?your eyes (?:close|closing|fall closed|drift closed|flutter closed|shut)\b/,
		/\beyes closed\b/,
		/\byou (?:cannot|can t) open your eyes\b/,
	], [/\b(?:do not|don t|dont|never) (?:close|shut) your eyes\b/]),
	faceSuggestion("eyes-wide", "Eyes", "Surprised", ["eyes wide", "widen your eyes"], [
		/\beyes (?:go |open )?wide\b/,
		/\bwiden your eyes\b/,
	], [NEGATED]),
	faceSuggestion("eyes-dazed", "Eyes", "Dazed", ["your eyes glaze over", "your eyes go blank"], [
		/\byour eyes (?:glaze|go glassy|go blank|go empty|unfocus|lose focus)/,
		/\b(?:blank|empty|glassy) eyes\b/,
	]),
	faceSuggestion("eyes-hearts", "Eyes", "Heart", ["hearts in your eyes"], [/\bhearts? in your eyes\b/], [NEGATED]),
	{
		id: "eyes-open",
		examples: ["open your eyes", "eyes open"],
		release: true,
		releaseOf: EYE_FACE_IDS,
		permission: "postureControl",
		// "You open your eyes" after a wake condition plants a trigger, and wake itself is checked
		// before this table, so neither reaches here.
		patterns: [/\bopen your eyes\b/, /\beyes open\b/],
		run: () => {
			clearFace("Eyes");
		},
	},
	// Eyebrows (v1.16.5). One raised before both: "raise an eyebrow" is not "raise your eyebrows".
	faceSuggestion("brow-raise", "Eyebrows", "OneRaised", ["raise an eyebrow", "raise one eyebrow"], [
		/\braise (?:an|one|a single) eyebrow\b/,
		/\barch (?:an|one|your) eyebrow\b/,
	], [NEGATED]),
	faceSuggestion("brows-raised", "Eyebrows", "Raised", ["raise your eyebrows", "eyebrows up"], [
		/\braise your (?:eye)?brows\b/,
		/\b(?:eye)?brows up\b/,
	], [NEGATED]),
	faceSuggestion("brows-furrow", "Eyebrows", "Lowered", ["furrow your brow", "knit your brows"], [
		/\b(?:furrow|knit|lower) your (?:eye)?brows?\b/,
	], [NEGATED]),
	// Fluids (v1.16.5). Not "cry out", which is a sound.
	faceSuggestion("drool", "Fluids", "DroolMedium", ["drool", "drool for me"], [
		bare("drool"),
		/\b(?:let yourself|start to|begin to) drool\b/,
	], [NEGATED]),
	faceSuggestion("tears", "Fluids", "TearsMedium", ["cry", "cry for me", "tears roll down your cheeks"], [
		/(?<!\b(?:i|we|a|your|my|her|his|their|the) )\bcry\b(?! out\b)/,
		/\btears (?:roll|run|spill|stream|well up)\b/,
		/\byour eyes (?:water|fill with tears|well up)\b/,
	], [NEGATED]),
	{
		id: "face-dry",
		examples: ["dry your eyes", "wipe your mouth"],
		release: true,
		releaseOf: FLUID_FACE_IDS,
		permission: "postureControl",
		patterns: [
			/\b(?:dry|wipe) your (?:eyes|tears|face|mouth|chin)\b/,
			/\bstop (?:crying|drooling)\b/,
		],
		run: () => {
			clearFace("Fluids");
		},
	},
	faceSuggestion("blush", "Blush", "High", ["blush", "your cheeks burn"], [
		bare("blush"),
		/\byour (?:cheeks|face) (?:burn|burns|flush|flushes|go red|goes red|turn red|turns red|turn pink|turns pink|grow warm|grows warm)\b/,
	], [NEGATED]),
	{
		id: "face-relax",
		examples: ["relax your face", "your face relaxes"],
		release: true,
		releaseOf: FACE_IDS.filter((f) => f !== "eyes-open" && f !== "mouth-close" && f !== "face-dry" && f !== "face-relax" && f !== "feel-release"),
		permission: "postureControl",
		patterns: [
			/\brelax your (?:face|expression)\b/,
			/\byour (?:face|expression) (?:relaxes|softens|goes slack|goes soft|smooths out)\b/,
		],
		run: () => {
			clearFace();
			feelingNow = null;
		},
	},
];

export const SUGGESTIONS: Suggestion[] = [
	// Arousal goes FIRST. Its patterns are the most specific in the table (every one names
	// arousal, an orgasm, or the edge), so it can't shadow anything below it — while the
	// reverse is not true: "you are stuck at the edge" would otherwise be eaten by
	// movement-block's "stuck", and "you cannot stand it" by the posture entry.
	{
		id: "arousal-none",
		instant: true,
		examples: ["you are not aroused", "your arousal fades", "you feel no desire"],
		permission: "arousalControl",
		patterns: [
			/\byou are (?:not|no longer) (?:\w+ ){0,2}(?:aroused|turned on|excited|horny|needy)\b/,
			/\byour (?:arousal|excitement|need|desire|heat|wanting) (?:is gone|fades|drains away|goes away|disappears|leaves you)\b/,
			/\byou feel no (?:arousal|desire|need|excitement)\b/,
			/\byou (?:do not|will not) (?:want|need) (?:it|anything|me)\b/,
		],
		run: () => applyArousal("none"),
	},
	{
		id: "arousal-light",
		instant: true,
		examples: ["you are lightly aroused", "you feel a little warm"],
		permission: "arousalControl",
		patterns: [
			/\byou are (?:only |just )?(?:lightly|slightly|mildly|barely|a little|a bit) (?:aroused|turned on|excited|warm|horny)\b/,
			/\byou feel (?:a little|a bit|slightly|lightly) (?:aroused|warm|excited|horny)\b/,
			/\byou are (?:just )?(?:starting|beginning) to (?:feel it|get (?:warm|aroused|excited))\b/,
			/\ba (?:little|small|faint) (?:warmth|heat) (?:builds|starts|begins|settles)\b/,
		],
		run: () => applyArousal("light"),
	},
	{
		id: "arousal-high",
		instant: true,
		examples: ["you are very aroused", "you are desperate", "you need it badly"],
		permission: "arousalControl",
		patterns: [
			/\byou are (?:\w+ )?(?:very|highly|deeply|so|extremely|badly|terribly|painfully) (?:aroused|turned on|excited|horny|needy)\b/,
			/\byou (?:are|feel) (?:\w+ )?(?:aching|burning|desperate|needy)\b/,
			/\byou (?:want|need) (?:it|this|me|to come|to cum) (?:badly|so much|desperately|now)\b/,
			/\byour (?:arousal|need|heat|desire) (?:climbs|builds|floods you|takes over)\b/,
		],
		run: () => applyArousal("high"),
	},
	{
		id: "arousal-full",
		instant: true,
		examples: ["you are right on the edge", "you are so close"],
		permission: "arousalControl",
		patterns: [
			/\byou are (?:fully|completely|totally|utterly) (?:aroused|turned on)\b/,
			/\byou are (?:\w+ ){0,2}(?:on|at) the (?:very )?(?:edge|brink)\b/,
			/\byou are (?:so close|almost there|about to (?:come|cum|burst))\b/,
			/\byou are (?:\w+ )?edged\b/,
		],
		run: () => applyArousal("full"),
	},
	// allow before deny before force, and all three before anything else, because they
	// overlap: "you cannot come now" contains "come now", and "you may come now" contains
	// both. First match wins, so the most restrictive reading has to be listed first.
	{
		id: "orgasm-allow",
		examples: ["you may come now", "you may cum now", "you are allowed to orgasm"],
		displayExamples: ["you may come/cum now", "you are allowed to orgasm"],
		release: true,
		releaseOf: "orgasm-deny",
		permission: "arousalControl",
		patterns: [
			/\byou (?:can|may) (?:come|cum|orgasm|climax|finish) (?:again|now|freely|whenever|if|when)\b/,
			/\byou are (?:allowed|free|permitted) to (?:come|cum|orgasm|climax|finish)\b/,
			/\bi (?:allow|permit) you to (?:come|cum|orgasm|climax|finish)\b/,
			/\byour orgasm is (?:allowed|yours)\b/,
			/\byou are no longer denied\b/,
		],
		// A denial that names its own end — "you cannot cum until I allow you to cum" — holds a
		// permission phrase inside its condition. Listed first, allow read that half and LIFTED
		// the denial the line was laying down. A negated orgasm before an until/unless clause is
		// a denial, so the line carries on down to orgasm-deny.
		unless: [ORGASM_DENIED_UNTIL],
		run: () => setOrgasmDenied(false),
	},
	{
		id: "orgasm-deny",
		examples: ["you cannot come", "you cannot cum", "you are forbidden to come"],
		displayExamples: ["you cannot come/cum", "you are forbidden to come"],
		permission: "arousalControl",
		patterns: [
			/\byou (?:cannot|will not|may not|must not|are not to) (?:come|cum|orgasm|climax|finish)\b/,
			/\byou are (?:not allowed|not permitted|forbidden) to (?:come|cum|orgasm|climax|finish)\b/,
			/\byou are (?:forbidden|not allowed|not permitted) from (?:coming|cumming|orgasming|climaxing|finishing)\b/,
			/\b(?:do not|you will not) (?:you )?dare (?:to )?(?:come|cum|orgasm|climax|finish)\b/,
			/\byou will (?:not be able|be unable) to (?:come|cum|orgasm|climax|finish)\b/,
			/\byou have forgotten how to (?:come|cum|orgasm|climax)\b/,
			/\byour orgasm is denied\b/,
			/\byou are denied\b/,
			/\bno (?:coming|cumming|orgasms?)\b/,
			/\b(?:do not|never) (?:come|cum|orgasm|climax)\b/,
		],
		run: () => setOrgasmDenied(true),
		undo: () => setOrgasmDenied(false),
	},
	{
		id: "orgasm-force",
		instant: true,
		examples: ["come for me", "cum for me", "you will come now"],
		displayExamples: ["come/cum for me", "you will come now"],
		permission: "arousalControl",
		patterns: [
			/\b(?:come|cum) for me\b/,
			/\b(?:come|cum|orgasm) now\b/,
			/\byou (?:will|are going to) (?:come|cum|orgasm|climax|finish) (?:now|for me)\b/,
			/\byou (?:come|cum|orgasm) (?:now|for me)\b/,
			/\bgo over (?:the edge )?(?:now|for me)\b/,
		],
		// No undo: an orgasm is an event, not a state, so there is nothing for a trigger
		// release to take back.
		run: () => applyForcedOrgasm(),
	},
	// The clothing illusion. Listed here, before the awareness entries, because the two
	// overlap: "you do not notice what you are wearing" also matches awareness-block's
	// "you do not notice what", and the more specific reading has to win.
	{
		id: "illusion-release",
		examples: [
			"look at yourself",
			"you can see yourself again",
			"you notice your clothes",
			"you notice you are naked",
		],
		release: true,
		releaseOf: "illusion-block",
		permission: "illusionControl",
		patterns: [
			/\byou (?:can|may) (?:see|tell) (?:what|how) you are (?:wearing|dressed)\b/,
			/\byou (?:can|may) see yourself (?:again|properly|clearly)\b/,
			/\byou (?:see|notice) yourself as you (?:really |actually )?are\b/,
			// "again" was mandatory on the next one and a qualifier was mandatory on the
			// last, so "you notice your clothes" and a bare "look at yourself" — two of the
			// most natural ways to say this — matched nothing at all.
			/\byou (?:notice|see|feel) your (?:clothes|clothing|outfit)\b/,
			/\byou (?:can|may) tell what you have on\b/,
			/\blook (?:down )?at yourself\b/,
			/\byou (?:notice|see|realise|realize) (?:that )?you are (?:naked|undressed|bare|dressed)\b/,
			/\byou (?:notice|see) what (?:you are wearing|is missing)\b/,
			// The seeing illusions' own releases ("the ropes are gone", "you see yourself dressed") are
			// handleSeeRelease's (v1.22.1): each ends its own kind only.
		],
		run: () => clearIllusion(),
	},
	{
		id: "illusion-block",
		examples: ["you cannot tell what you are wearing", "your clothes look the same to you"],
		permission: "illusionControl",
		// Gated like every suggestion by its permission and depth tier (see blockedReason); the
		// arousal floor must never reach a feature that lies to someone about their own state.
		patterns: [
			/\byou cannot (?:tell|see|remember) (?:what|how) you are (?:wearing|dressed)\b/,
			/\byou (?:do not|will not|cannot) notice (?:what|how) you are (?:wearing|dressed)\b/,
			/\byou (?:do not|will not|cannot) notice your (?:clothes|clothing|outfit)\b/,
			/\byou (?:cannot|do not) (?:tell|see) what you have on\b/,
			/\byour (?:clothes|clothing|outfit) (?:look|looks|stay|stays) the same to you\b/,
			/\byou look the same to yourself\b/,
			/\bnothing about you (?:changes|has changed)\b/,
			/\byou (?:do not|cannot) see yourself change\b/,
			/\byou will (?:not be able|be unable) to (?:tell|see) (?:what|how) you are (?:wearing|dressed)\b/,
		],
		run: () => {
			// It replaces the seeing illusions (v1.22.1): they are no longer what was said, or carried.
			for (const a of [...appliedSuggestions(), ...carriedIds()]) {
				if (!a.startsWith(SEE_PREFIX)) continue;
				noteReleased(a);
				dropCarried(a);
			}
			// The illusion line owns the frozen outfit now: "you notice your clothes again" leaves it.
			freezeAppearance();
		},
		// Only the frozen outfit: a seeing illusion said since took its place, and is not this one's to end.
		undo: () => {
			if (illusionHeldBy() === "line") clearIllusion();
		},
	},
	{
		id: "movement-release",
		examples: ["you can move again", "your body is your own"],
		release: true,
		releaseOf: ["movement-block", "movement-lock"],
		permission: "movementRestriction",
		patterns: [
			/\byou (can|may) move\b/,
			/\byou are (free|able|allowed) to move\b/,
			/\byou are no longer (frozen|paralyzed|rooted|immobile|still)\b/,
			/\byou (can|may) move (again|now|freely)\b/,
			/\bmove (again|freely)\b/,
			/\byour body is your own\b/,
		],
		run: () => { removeEffect("Freeze"); },
	},
	// The full hold (v1.12.0, DW 2026-11-14): no one else can move her either. Above movement-block,
	// whose "you are frozen" would otherwise take "you are frozen solid". The same permission: it is
	// the same stillness, held harder.
	{
		id: "movement-lock",
		examples: ["no one can move you", "you cannot be moved", "you are frozen solid", "you are a statue"],
		permission: "movementRestriction",
		patterns: [
			/\b(?:no one|nobody)(?: else)? (?:can|could|will|is able to|will be able to) (?:\w+ )?move you\b/,
			/\byou cannot (?:\w+ )?be moved\b/,
			/\byou (?:will|ll) not be moved\b/,
			/\byou (?:are|will be|ll be) (?:\w+ )?frozen solid\b/,
			/\byou (?:are|will be|ll be) (?:a|like a) statue\b/,
		],
		run: () => {
			if (!applyEffect("Freeze")) return "effect-failed";
			setHoldFully(true);
		},
		// Only while it is still the full hold: a plain "you cannot move" said since keeps its own.
		undo: () => {
			if (isHeldFully()) removeEffect("Freeze");
		},
	},
	{
		id: "movement-block",
		examples: ["you cannot move", "stay still", "you are frozen", "you will be frozen"],
		permission: "movementRestriction",
		patterns: [
			// The optional (\w+ ) throughout lets one adverb slip in without needing a
			// separate pattern for it — "you are completely frozen", "you cannot even move".
			/\byou cannot (\w+ )?move\b/,
			/\byou are (unable|not able) to move\b/,
			/\byou are (\w+ )?(frozen|paralyzed|rooted|immobile|stuck)\b/,
			/\b(do not|never) move\b/,
			/\b(stay|hold|remain) (still|frozen|put)\b/,
			/\b(stay|remain) where you are\b/,
			/\byour body (will not|does not|cannot) (move|respond|obey)\b/,
			/\byou (cannot|will not) move (a muscle|an inch|at all)\b/,
			// Future phrasing, natural when building a trigger: "when I say sleepy time,
			// you will not be able to move". Same effect either way — the tense is for the
			// hypnotist's benefit, not a different mechanic.
			/\byou will (not be able|be unable) to move\b/,
			/\byou will not move\b/,
			// v0.92.6 (DW): "you will be frozen", the future of "you are frozen", and "you'll be
			// frozen" ("you'll" is not expanded by normalize, so it arrives as "you ll"). Not "you
			// will not / never / no longer be frozen", which say the opposite.
			/\byou (will|ll) (?!not\b|never\b|no\b)(\w+ )?be (\w+ )?(frozen|paralyzed|rooted|immobile|stuck)\b/,
		],
		// Returns a failure key when BC does not report the freeze afterwards (rule 5): the hypnotist is
		// told it did not land, and the room is not told of a stillness that is not there.
		// Said after the full hold, it eases it back to the ordinary one (v1.12.0): others may move her.
		run: () => {
			if (!applyEffect("Freeze")) return "effect-failed";
			setHoldFully(false);
		},
		// Not while a full hold said since is on: that one ends by its own undo or a release.
		undo: () => {
			if (!isHeldFully()) removeEffect("Freeze");
		},
	},
	// Touching others (v1.44.0, DW 2026-12-11): her own hands on anyone else, activities and items,
	// beside "you cannot touch yourself" and under the same permission. The hypnotist's commanded
	// touches ("kiss Rei") still land, as they do through the self-touch block. See selftouch.ts.
	{
		id: "touch-others-release",
		examples: ["you can touch others again", "you may touch anyone"],
		release: true,
		releaseOf: "touch-others-block",
		permission: "selfTouchControl",
		patterns: [
			/\byou (?:can|may) (?:now )?touch (?:anyone|anybody|others|other people|anyone else|people|someone else)(?: again)?\b/,
			/\byou (?:are|will be) (?:free|allowed|able) to touch (?:anyone|anybody|others|other people|anyone else|people)(?: again)?\b/,
		],
		run: () => { setOthersTouchBlocked(false); },
	},
	{
		id: "touch-others-block",
		examples: ["you cannot touch others", "you will not touch anyone", "keep your hands to yourself"],
		permission: "selfTouchControl",
		patterns: [
			/\byou (?:cannot|can not|will not|must not|may not|are not allowed to|are not able to|are unable to|will not be able to|will be unable to) (?:\w+ )?touch (?:anyone|anybody|others|other people|anyone else|someone else|another person|people)\b/,
			/\b(?:do not|never) touch (?:anyone|anybody|others|other people|anyone else)\b/,
			/\bkeep your hands (?:to yourself|off (?:everyone|everybody|others|other people))\b/,
		],
		run: () => { setOthersTouchBlocked(true); },
		undo: () => { setOthersTouchBlocked(false); },
	},
	// Stay in the room (v1.36.0, DW): she cannot walk out of this room. Its room words come before
	// follow's, so "you can leave the room" ends only this; follow's plain "you can leave" / "you may
	// go" end both (DW). See stay.ts. Every block wording names the room or "leave": a bare "stay" is
	// the freeze's and walking trance's word, and "you cannot leave my side" is follow's.
	{
		id: "stay-release",
		examples: ["you can leave the room", "you are free to leave this room"],
		release: true,
		releaseOf: "stay-block",
		permission: "stayControl",
		patterns: [
			/\byou (?:can|may) (?:now )?leave (?:this|the) room\b/,
			/\byou are (?:free|allowed|able) to leave (?:this|the) room\b/,
			/\byou (?:do not|no longer) (?:have|need) to (?:stay|remain) (?:in|inside) (?:this|the) room\b/,
			/\bthis room (?:no longer|does not) (?:holds?|keeps?) you\b/,
		],
		run: () => { releaseStay(); },
	},
	{
		id: "stay-block",
		examples: ["you cannot leave this room", "you will stay in this room", "you can't leave"],
		permission: "stayControl",
		patterns: [
			/\byou (?:cannot|will not|must not|may not|are not allowed to|are not able to|are unable to|will not be able to|will be unable to) (?:\w+ )?leave(?: (?:this|the) room| here)?\b(?! (?:my side|me|it|that|your)\b)/,
			/\b(?:do not|never) (?:even )?(?:try to )?leave (?:this|the) room\b/,
			/\byou (?:will|must|are going to) (?:stay|remain) (?:in|inside|within) (?:this|the) room\b/,
			/\b(?:stay|remain) (?:in|inside|within) (?:this|the) room\b/,
			/\byou (?:are|will be) (?:stuck|trapped|kept|held) (?:in|inside) (?:this|the) room\b/,
			/\bthis room (?:holds|keeps) you\b/,
		],
		// Only in a room: there is nothing to hold her in otherwise (rule 5, the hypnotist is told).
		run: () => {
			if (!applyStay()) return "effect-failed";
		},
		undo: () => releaseStay(),
	},
	// Anonymous (v1.37.0, DW): "you don't know who anyone is". Everyone else in the room is
	// "Someone" on her screen. See anonymous.ts. Release first, as everywhere.
	{
		id: "anonymous-release",
		examples: ["you know who everyone is again", "you recognize everyone again"],
		release: true,
		releaseOf: "anonymous-block",
		permission: "anonymousControl",
		patterns: [
			/\byou (?:know|remember|can tell|can see) who (?:everyone|everybody|anyone|anybody|people) (?:is|are)(?: again| now)\b/,
			/\byou (?:recognize|recognise|know) (?:everyone|everybody|everyone here|people) again\b/,
			/\byou remember (?:everyone s|everybody s|all the|their) names again\b/,
			/\b(?:names|faces) (?:come|comes) back to you\b/,
		],
		run: () => { releaseAnonymous(); },
	},
	{
		id: "anonymous-block",
		examples: ["you do not know who anyone is", "everyone is just someone to you", "you don't recognize anyone"],
		permission: "anonymousControl",
		patterns: [
			/\byou (?:do not|will not|cannot|can no longer|no longer) (?:know|tell|remember|recall|see) who (?:anyone|anybody|everyone|everybody|people|they) (?:is|are)\b/,
			/\byou (?:do not|will not|cannot|can no longer|no longer) (?:recognize|recognise) (?:anyone|anybody|people|a single face)\b/,
			/\b(?:everyone|everybody) (?:here |in this room |in the room )?is (?:just |only |simply )?(?:someone|a stranger|strangers)(?: to you)?\b/,
			/\b(?:nobody|no one) (?:here |in this room |in the room )?has a name(?: to you| for you)?\b/,
			/\byou (?:do not|will not|cannot|can no longer|no longer) (?:know|remember|recall) (?:anyone s|anybody s|their|any) names?\b/,
		],
		run: () => { applyAnonymous(); },
		undo: () => releaseAnonymous(),
	},
	// "You will forget this" (v1.39.0, DW): when she wakes, that stretch of her chat folds into one
	// gap line. "All of this" reaches back to the start of the trance. See forget.ts. The release,
	// "you remember everything now", is its own handler (handleRemember): it has to work after she
	// wakes, from the one who said it, which the table's trance gate would refuse.
	{
		id: "forget-all",
		examples: ["you will forget all of this", "you will remember nothing", "you won't remember any of this"],
		permission: "forgetControl",
		patterns: [
			/\byou (?:will|ll|are going to) forget (?:all of (?:this|it)|everything|all (?:this|that happened|that happens)|this whole (?:trance|session|time))\b/,
			/\byou (?:will|ll) remember nothing\b/,
			/\byou (?:will not|won t|are not going to) remember (?:any of (?:this|it)|anything)\b/,
		],
		run: (speaker) => forgetFrom(speaker, true),
	},
	{
		id: "forget-this",
		examples: ["you will forget this", "you will forget what happens next", "you won't remember this"],
		permission: "forgetControl",
		patterns: [
			/\byou (?:will|ll|are going to) forget (?:this|what happens (?:next|now|from now on)|what comes next|what i do next|what happens here)\b/,
			/\byou (?:will not|won t|are not going to) remember (?:this|what happens (?:next|now))\b/,
		],
		run: (speaker) => forgetFrom(speaker, false),
	},
	// Follow / leash. Release listed first, as everywhere: "you may leave" must win over the
	// block's verbs before the block gets a look. Deliberately no "come with me" — that would
	// collide with the orgasm "come" family, which is listed earlier and would swallow it.
	// Since v1.36.0 its plain words end the stay-in-the-room hold too (DW), so either permission
	// reaches it and its lines speak of either.
	{
		id: "follow-release",
		examples: ["you can leave", "stop following me", "you don't have to follow me", "you are free to go"],
		release: true,
		releaseOf: ["follow-block", "stay-block"],
		permission: ["followControl", "stayControl"],
		patterns: [
			/\byou (?:can|may) (?:leave|go)(?: now| freely)?\b/,
			/\byou are (?:free|allowed) to (?:leave|go|wander|walk away)\b/,
			/\byou (?:can|may) (?:walk away|wander off|go your own way)\b/,
			/\byou (?:do not|don't) (?:have|need) to (?:follow|stay)(?: me| close| near)?\b/,
			// "Stop following me" and its kin (v1.1.1, DW). "Don't follow me" contains "follow me",
			// which is why the release has to stay listed before the block.
			/\b(?:stop|quit|cease) following(?: me)?\b/,
			/\b(?:do not|don't) follow me\b/,
			/\bno (?:more|longer) following(?: me)?\b/,
			/\byou no longer (?:have to|need to) (?:follow|stay near me|stay close)\b/,
			/\bstay (?:wherever|where) you (?:like|want|please)\b/,
		],
		run: () => {
			releaseFollow();
			releaseStay();
		},
	},
	{
		id: "follow-block",
		examples: ["follow me", "stay close to me", "you cannot leave my side"],
		permission: "followControl",
		patterns: [
			/\bfollow me\b/,
			/\byou (?:will|must) follow(?: me)?\b/,
			/\byou follow (?:me|wherever i go)\b/,
			/\bstay (?:close|near)\b/,
			/\bstay (?:at|by) my (?:side|heel)\b/,
			/\byou (?:cannot|can't|will not|won't) (?:leave|walk away from) (?:my side|me)\b/,
			/\byou (?:belong|stay) (?:at|by) my (?:side|heel|feet)\b/,
			/\bheel\b/,
		],
		// Follows whoever said it: the hypnotist in a session, or a trigger's speaker. A follow that
		// could never lead anyone (leashing off in her settings, or in this room) does not land.
		run: (speaker) => {
			const leader = typeof speaker === "number" ? speaker : currentHypnotistId();
			const why = applyFollow(leader);
			if (!why) return undefined;
			if (leader != null) tellHypnotist(leader, `[follow] They can't be led between rooms: ${why}.`);
			return "follow-unavailable";
		},
		undo: () => releaseFollow(),
	},
	{
		id: "clothing-release",
		examples: ["you can change your clothes"],
		release: true,
		releaseOf: "clothing-block",
		permission: "clothingRestriction",
		patterns: [
			/\byou (can|may) (change|remove|touch|adjust) your (clothes|clothing|outfit)\b/,
			/\byou are (free|able|allowed) to (change|dress|undress)\b/,
			/\byou (can|may) (dress|undress)\b/,
			/\byour (clothes|clothing|outfit) are yours again\b/,
		],
		run: () => { removeEffect("BlockWardrobe"); },
	},
	{
		id: "clothing-block",
		examples: ["you cannot change your clothes", "leave your clothes alone"],
		permission: "clothingRestriction",
		patterns: [
			/\byou cannot (change|remove|take off|touch|adjust) your (clothes|clothing|outfit)\b/,
			/\byou cannot (dress|undress|strip|get dressed|get undressed)\b/,
			/\byou are (unable|not able) to (change|remove) your (clothes|clothing|outfit)\b/,
			/\byour (clothes|clothing|outfit) (stay|stays|will stay|must stay|are staying)\b/,
			/\b(do not|never) (touch|change|remove|adjust) your (clothes|clothing|outfit)\b/,
			/\bleave your (clothes|clothing|outfit) alone\b/,
			/\byou have forgotten how to (dress|undress|change)\b/,
			/\byou will (not be able|be unable) to (change|remove|touch) your (clothes|clothing|outfit)\b/,
		],
		run: () => (applyEffect("BlockWardrobe") ? undefined : "effect-failed"),
		undo: () => removeEffect("BlockWardrobe"),
	},
	// Taking clothes OFF, as opposed to clothing-block above, which is being unable to change
	// them. ORDER IS LOAD-BEARING: these sit AFTER clothing-block so that "you cannot undress"
	// and "you cannot strip" are read as restrictions rather than as instructions. First match
	// wins, and the negated forms have to get there first.
	//
	// "all-at-once" is listed first because "take everything off" contains "take", and the
	// single-garment patterns must not eat it. Same first-match-wins rule as releases.
	{
		id: "undress-all",
		instant: true,
		examples: ["take everything off", "strip", "take your clothes off"],
		order: true,
		permission: "undressControl",
		patterns: [
			/\btake (everything|it all) off\b/,
			/\b(?:take|pull) off (everything|(?:all )?(?:of )?your (?:clothes|clothing))\b/,
			/\b(?:take|pull) (?:all )?(?:of )?your (?:clothes|clothing) off\b/,
			/\bslip out of (?:all )?your (?:clothes|clothing)\b/,
			/\bget (?:undressed|naked)\b/,
			/\b(strip|undress) (completely|entirely|all the way)\b/,
			/\byou are (getting|going) completely undressed\b/,
			/\bremove (everything|(?:all )?(?:of )?your (?:clothes|clothing))\b/,
			/\bnothing stays on\b/,
			// Bare, and safe to be bare: the name gate already requires the line to address
			// the subject, so "comic strip" only fires if somebody says "Missy, comic strip".
			/\bstrip\b(?! (?:you|me|him|her|them|us)\b)/,
		],
		unless: UNDRESS_IS_THE_OBJECT,
		run: () => applyUndress(Infinity),
	},
	{
		id: "undress",
		instant: true,
		examples: ["take something off", "undress"],
		order: true,
		permission: "undressControl",
		patterns: [
			/\btake (something|a piece|one thing|another|it) off\b/,
			/\btake off (something|a piece|one thing|another)\b/,
			/\b(you )?(start|begin) (to )?undress(ing)?\b/,
			/\byou (want|need) to undress\b/,
			/\bundress (for me|yourself|now)\b/,
			/\bundress\b(?! (?:you|me|him|her|them|us)\b)/,
			/\bremove (a|one) (piece|garment|item)\b/,
		],
		unless: UNDRESS_IS_THE_OBJECT,
		run: () => applyUndress(1),
	},
	// One garment by name (v1.65.0). After "take everything off".
	...NAMED_GARMENTS.map(
		(g): Suggestion => ({
			id: g.id,
			instant: true,
			examples: [`take your ${g.say} off`],
			order: true,
			permission: "undressControl",
			patterns: [
				new RegExp(String.raw`\b(?:take|pull|slip|peel) your (?:\w+ )?(?:${g.words}) off\b`),
				new RegExp(String.raw`\b(?:(?:take|pull|slip|peel) off|remove|slip out of) your (?:\w+ )?(?:${g.words})\b`),
			],
			unless: UNDRESS_IS_THE_OBJECT,
			run: () => applyUndress(Infinity, g),
		}),
	),
	// PER-CATEGORY awareness, and they sit BEFORE the broad pair below because the broad
	// block's /you (do not|will not) notice/ has no right-hand anchor and would take "you will
	// not notice your clothing" first — which is exactly what happened in play: the line
	// meant for clothing took every permitted category and reported the broad thing. Touch
	// already had its own pair (touch-block / touch-release, further down); clothing and
	// bondage did not, so the only way to reach either alone was to have unticked the others.
	//
	// Releases before blocks, as everywhere: "you notice your clothes again" contains
	// "notice your clothes".
	//
	// AND THE CLOTHING PAIR MUST NOT SOUND LIKE THE ILLUSION. "You will not notice your
	// clothing" is an illusion-block pattern — listed above, on purpose, because "notice" there
	// reads as perception and the more specific feature wins. That is the line DW said in play
	// at Drifting, and it was refused for depth by the illusion, not ignored by awareness. So
	// every phrasing here names the CHANGE or the ACT — being undressed, clothes changing —
	// rather than the clothes themselves, and the suite pins the illusion's claim on the other
	// wording so nobody "fixes" the collision by moving it.
	{
		id: "clothing-awareness-release",
		examples: ["you notice being undressed again", "clothing changes register again"],
		release: true,
		releaseOf: "clothing-awareness-block",
		permission: "suppressClothing",
		patterns: [
			/\byou notice (being|when you are) (dressed|undressed|redressed|changed|stripped) again\b/,
			/\byou notice changes to your (clothes|clothing|outfit)( again)?\b/,
			/\b(clothing|clothes|outfit) changes (register|reach you)( again)?\b/,
		],
		run: () => {
			setSuppressed("clothing", false);
			letOutfitGoForNotice();
		},
	},
	{
		id: "clothing-awareness-block",
		examples: ["you will not notice being undressed", "changes to your clothes go unnoticed"],
		permission: "suppressClothing",
		patterns: [
			/\byou (do not|will not|cannot) notice (being|when you are) (dressed|undressed|redressed|changed|stripped)\b/,
			/\byou (do not|will not|cannot) notice changes to your (clothes|clothing|outfit)\b/,
			/\byou (do not|will not|cannot) notice (anyone|someone|people|me) (changing|dressing|undressing|stripping) you\b/,
			// "...when I strip you" — the phrasing the undress entries used to take, and strip her.
			/\byou (do not|will not|cannot) notice (when|while|as|if) (i|we|they|he|she|someone|anyone|people) (strip|strips|undress|undresses|change|changes|dress|dresses) you\b/,
			/\b(clothing|clothes|outfit) changes go unnoticed\b/,
			/\bchanges to your (clothes|clothing|outfit) go unnoticed\b/,
		],
		run: () => {
			setSuppressed("clothing", true);
			holdOutfitForNotice();
		},
		undo: () => {
			setSuppressed("clothing", false);
			letOutfitGoForNotice();
		},
	},
	{
		id: "bondage-awareness-release",
		examples: ["you notice the ropes again"],
		release: true,
		releaseOf: "bondage-awareness-block",
		permission: "suppressBondage",
		patterns: [
			/\byou notice (the |your |any )?(ropes|restraints|bondage|bindings|cuffs) again\b/,
			/\byou (notice|feel) being (tied|bound|restrained) again\b/,
		],
		run: () => setSuppressed("bondage", false),
	},
	{
		id: "bondage-awareness-block",
		examples: ["you will not notice the ropes", "you do not notice being tied"],
		permission: "suppressBondage",
		patterns: [
			/\byou (do not|will not|cannot) notice (the |your |any )?(ropes|restraints|bondage|bindings|cuffs)\b/,
			/\byou (do not|will not|cannot) notice being (tied|bound|restrained)\b/,
		],
		run: () => setSuppressed("bondage", true),
		undo: () => setSuppressed("bondage", false),
	},
	{
		// The broad one: clothing, bondage and touch together. Each category is still
		// applied only if separately permitted — saying it doesn't override a box the
		// subject left unchecked.
		id: "awareness-release",
		examples: ["you notice everything again"],
		release: true,
		releaseOf: "awareness-block",
		permission: ["suppressClothing", "suppressBondage", "suppressActivities"],
		patterns: [
			/\byou notice (everything|things|them|it) again\b/,
			/\byou (notice|feel) what (happens|is happening|is done) to you\b/,
			// "awake" deliberately NOT here — "you are awake again" should end the trance,
			// not merely restore awareness of clothing changes. It belongs to wake.
			/\byou are aware (again|to it)\b/,
			// "You can notice" / "you may notice" needs an object that means awareness coming
			// BACK. It used to be bare, and ordinary patter starts that way far more often than a
			// release does: "you may notice a warmth spreading" matched here and silently lifted
			// clothing, bondage and touch hiding, the illusion and numbness, mid-scene, with
			// nothing said to the hypnotist. That was the "inconsistent suppression" and the
			// "awareness cancels the illusion" of DW's 2026-09-22 list, one cause for both.
			/\byou (can|may) notice (again|everything|things|it all)\b/,
			/\byou (can|may) notice (what|anything that) (happens|is happening|is done) to you\b/,
		],
		run: () => {
			setSuppressed("clothing", false);
			setSuppressed("bondage", false);
			setSuppressed("activity", false);
			// The broad release undoes MORE than the broad block applies, deliberately.
			// "You notice nothing" never switches the illusion on — that takes its own line —
			// but "you notice everything again" is the everything-back phrase, and a subject
			// told they notice everything who still cannot see that their clothes are gone
			// has been told something untrue.
			//
			// Same principle that already lets releases skip the permission check: handing
			// something back should always be easier than taking it away.
			clearIllusion();
			// And numbness, for the same reason: "you notice everything again" said to
			// someone who still cannot feel being touched is the same untruth.
			setNumb(false);
		},
	},
	{
		id: "awareness-block",
		examples: ["you notice nothing", "you are unaware"],
		permission: ["suppressClothing", "suppressBondage", "suppressActivities"],
		patterns: [
			/\byou notice nothing\b/,
			/\byou (do not|will not) notice\b/,
			/\byou (cannot|do not) notice (anything|what)\b/,
			/\bnothing (that happens|done) to you (matters|registers)\b/,
			/\byou are (unaware|oblivious)\b/,
		],
		run: () => {
			// Per-category permission AND depth, not the any-of gate above — see
			// reachableCategories for why depth is checked here a second time.
			const { applied } = reachableCategories(
				["suppressClothing", "suppressBondage", "suppressActivities"],
				getFeatures(),
			);
			if (applied.includes("suppressClothing")) {
				setSuppressed("clothing", true);
				holdOutfitForNotice();
			}
			if (applied.includes("suppressBondage")) setSuppressed("bondage", true);
			if (applied.includes("suppressActivities")) setSuppressed("activity", true);
		},
	},
	// The touch pair and the numbness pair below say different things and were one entry
	// until v0.39.0. "Ignore my touches" is about ATTENTION — it reaches you, you do not
	// attend to it, and your arousal still climbs with no visible cause, which is the good
	// half of the mechanic. "You cannot feel my touch" is about SENSATION, and bundling the
	// two made it a lie: the subject was told she felt nothing while her own arousal meter
	// told her otherwise. Same class of bug as the illusion surviving "you notice
	// everything again" in v0.38.2 — a suggestion the subject can directly observe to be
	// false.
	//
	// Numbness sits under arousalControl rather than suppressActivities, per DW. Consenting
	// to "you may hide when I am touched" is not consenting to "my body may be made not to
	// respond", and the two are worth being asked separately.
	{
		id: "touch-release",
		examples: ["you notice my touches again", "you register my touch"],
		release: true,
		releaseOf: "touch-block",
		permission: "suppressActivities",
		// "You can notice my touch" used to be left out, because awareness-release's bare
		// /you (can|may) notice/ took it first. That pattern was narrowed in v0.82.0 (it was
		// also taking ordinary patter), so the obvious phrasing lives here now.
		patterns: [
			/\byou (can|may) (notice|register) (my|his|her|their) (touch|touches)\b/,
			/\byou notice (my|his|her|their) (touch|touches) again\b/,
			/\byou (notice|register) (my|his|her|their) (touch|touches)\b/,
			/\byou (will |)stop ignoring (my|his|her|their) (touch|touches)\b/,
		],
		run: () => setSuppressed("activity", false),
	},
	{
		id: "touch-block",
		examples: ["you will ignore my touches"],
		permission: "suppressActivities",
		patterns: [
			/\byou (will |)ignore (my|his|her|their) (touch|touches)\b/,
			/\bignore (my|his|her|their) (touch|touches)\b/,
		],
		run: () => setSuppressed("activity", true),
		undo: () => setSuppressed("activity", false),
	},
	{
		id: "numb-release",
		examples: ["you can feel my touch again", "you can feel again"],
		release: true,
		releaseOf: "numb-block",
		permission: "arousalControl",
		patterns: [
			/\byou (can|may) feel (my|his|her|their) (touch|touches|hands)\b/,
			/\byou feel (my|his|her|their) (touch|touches) again\b/,
			/\byou (can|may) feel (me|it|again|things again|everything again)\b/,
			/\byour (skin|body) (responds|reacts|works|feels)( again)?\b/,
			/\byou are not numb\b/,
			/\btouch reaches you again\b/,
		],
		// Generous, like every release: this also lifts the message-hiding above. Being told
		// you can feel someone's touch again while the touches are still being hidden from
		// you leaves the subject in a state the words deny — and handing something back is
		// always allowed to undo more than taking it away applies.
		run: () => {
			setNumb(false);
			setSuppressed("activity", false);
		},
	},
	{
		id: "numb-block",
		examples: ["you cannot feel my touch", "you feel nothing when I touch you"],
		permission: "arousalControl",
		patterns: [
			/\byou (cannot|do not) feel (my|his|her|their) (touch|touches|hands)\b/,
			/\b(my|his|her|their) (touch|touches) (do not|does not) reach you\b/,
			/\byou (cannot|do not) feel (me|my hands|anything|it)\b/,
			/\byou feel nothing\b/,
			/\byou (are|go) numb\b/,
			/\byour (skin|body) (cannot|does not) feel\b/,
			/\btouch (cannot|does not) reach you\b/,
		],
		run: () => setNumb(true),
		undo: () => setNumb(false),
	},
	{
		id: "speech-release",
		examples: ["you can speak again", "your voice is back"],
		release: true,
		releaseOf: "speech-block",
		permission: "speechRestriction",
		patterns: [
			/\byou (can|may) (speak|talk)\b/,
			/\byou are (free|able|allowed) to (speak|talk)\b/,
			/\byour voice (is back|returns|is yours)\b/,
			/\b(speak|talk) (again|freely)\b/,
			/\byou have your voice back\b/,
		],
		run: () => setSpeechBlocked(false),
	},
	{
		id: "speech-block",
		examples: ["you cannot speak", "stay silent", "not a word"],
		permission: "speechRestriction",
		patterns: [
			/\byou cannot (\w+ )?(speak|talk)\b/,
			/\byou are (unable|not able) to (speak|talk)\b/,
			/\b(do not|never) (speak|talk)\b/,
			/\byou have (no voice|lost your voice)\b/,
			/\byour voice is gone\b/,
			/\b(stay|remain|be) (silent|quiet)\b/,
			/\bnot a (word|sound)\b/,
			/\byou have forgotten how to (speak|talk)\b/,
			/\byou will (not be able|be unable) to (speak|talk)\b/,
			/\byou will not (speak|talk)\b/,
			/(?<!\bi )(?<!\bwe )\bsilence\b/,
		],
		run: () => setSpeechBlocked(true),
		undo: () => setSpeechBlocked(false),
	},
	// Words that slip past her (v1.24.0, DW): what this hypnotist says to her lands, but she only
	// sees that something was murmured. Release first. Not carried past waking (HEARING_IDS).
	{
		id: "words-veil-release",
		examples: ["you can understand my words again", "my words are clear to you again"],
		release: true,
		releaseOf: ["words-veil"],
		permission: "hearingControl",
		patterns: [
			/\byou (?:can|may|will) (?:hear|understand|follow|catch|read) my words (?:again|clearly)\b/,
			/\bmy words (?:are|come) clear (?:to you )?again\b/,
			/\byou (?:can|may|will) (?:know|understand) what i (?:say|said|tell you) again\b/,
		],
		run: () => setVeiled(null),
	},
	{
		id: "words-veil",
		examples: ["my words slip past you", "you will obey without knowing what I said"],
		permission: "hearingControl",
		patterns: [
			/\bmy words (?:will )?(?:slip|go|pass|slide|drift) (?:past|by|through|over) you\b/,
			/\byou (?:will )?(?:obey|follow|react|do as i say|do what i say)(?: me| my words)? without (?:knowing|hearing|understanding|catching) (?:what i (?:say|said|tell you)|my words|them|why)\b/,
			/\bmy words (?:are|will be) (?:a blur|a murmur|muffled|just a murmur) to you\b/,
			/\byou (?:will )?(?:not|never) (?:catch|understand) (?:my words|what i (?:say|tell you))\b/,
		],
		// Locked to whoever said it, or fired the trigger carrying it, as "only my voice" is.
		run: (speaker) => {
			if (typeof speaker !== "number") return "effect-failed";
			setVeiled(speaker);
		},
		undo: () => setVeiled(null),
	},
	// Hearing only one voice (v0.93.0, DW). Release first, as everywhere. The block's wordings all
	// say "only" or "nothing but", so "you can hear everyone again" cannot be read as one of them.
	{
		id: "hear-release",
		examples: ["you can hear everyone again", "your hearing comes back"],
		release: true,
		releaseOf: HEARING_IDS,
		permission: "hearingControl",
		patterns: [
			/\byou (?:can|may|will) hear (?:everyone|everybody|everything|the (?:whole )?room|them all|all of them|others|other people)(?: again)?\b/,
			/\byou (?:can|may) hear (?:again|normally)\b/,
			/\byour hearing (?:is back|comes back|returns|is yours)\b/,
			/\blisten to (?:everyone|everybody|the room) again\b/,
		],
		run: () => {
			setHearing(null);
			setVeiled(null);
		},
	},
	{
		id: "hear-voice",
		examples: ["you hear only my voice", "you will only hear me"],
		permission: "hearingControl",
		patterns: [
			/\byou (?:will |can |)(?:only hear|hear only|hear nothing but|hear no one but|hear nobody but) (?:my voice|me)\b/,
			/\bmy voice is (?:the only (?:one|voice|thing|sound)|all) you (?:can |will |)hear\b/,
			/\bonly my voice (?:reaches you|matters|gets through)\b/,
			/\byou (?:will |)(?:listen only|only listen) to (?:me|my voice)\b/,
		],
		// Locked to whoever said it, or to whoever FIRED the trigger carrying it (DW). With nobody
		// behind it (a carried re-apply) there is no voice to keep, so it does not land (rule 5).
		run: (speaker) => {
			if (typeof speaker !== "number") return "effect-failed";
			setHearing({ kind: "voice", member: speaker });
			resetOthersFade();
		},
		undo: () => {
			if (hearingMode()?.kind === "voice") setHearing(null);
		},
	},
	{
		id: "hear-name",
		examples: ["you only hear what is said to you", "you only hear your name"],
		permission: "hearingControl",
		patterns: [
			/\byou (?:will |can |)(?:only hear|hear only) (?:what is|what s|whats|things|words|what gets) (?:said|meant|directed|spoken|aimed) (?:to|at|for) you\b/,
			/\byou (?:will |can |)(?:only hear|hear only) (?:your (?:own )?name|(?:lines|voices|words|people) (?:that|who) (?:say|use|call) your name)\b/,
			/\bonly your name (?:reaches you|gets through|cuts through)\b/,
		],
		run: () => {
			setHearing({ kind: "name" });
			resetOthersFade();
		},
		undo: () => {
			if (hearingMode()?.kind === "name") setHearing(null);
		},
	},
	// Sight (v0.93.0, DW). Release first. Then darkest to lightest, so "fading to black" is blindness
	// before "fading" can read as dimming. The illusion's "you cannot see what you are wearing" sits
	// earlier in the table and wins, as the first match always does.
	{
		id: "sight-release",
		examples: ["you can see again", "your vision clears"],
		release: true,
		releaseOf: SIGHT_IDS,
		permission: "sightControl",
		patterns: [
			/\byou (?:can|may) see (?:again|clearly|normally)\b/,
			/\byour (?:vision|sight|eyesight) (?:clears|is clearing|returns|comes back|is back|is yours)\b/,
			/\bthe (?:light|world|room) (?:comes back|returns)\b/,
		],
		run: () => {
			setSight(0);
		},
	},
	sightSuggestion("sight-blind", 3, ["you cannot see", "everything goes black", "everything is fading to black"], [
		/\byou cannot (?:\w+ )?see(?! (?:what|how|yourself|your (?:clothes|clothing|outfit)))\b/,
		/\byou are (?:\w+ )?blind\b/,
		/\byou will (?:be (?:\w+ )?blind|not be able to see|be unable to see)\b/,
		/\b(?:everything|the (?:world|room)|your (?:vision|sight)) (?:is |)(?:going|goes|fading|fades|turning|turns) (?:to |)black\b/,
		/\b(?:everything|the (?:world|room)) (?:is |)(?:completely |totally |)(?:black|dark) now\b/,
		/\bdarkness takes your (?:sight|vision|eyes)\b/,
	]),
	sightSuggestion("sight-dark", 2, ["you can barely see", "everything is going dark"], [
		/\byou can (?:barely|hardly|scarcely) see\b/,
		/\b(?:everything|the (?:world|room)|your (?:vision|sight)) (?:is |)(?:going|goes|growing|grows|getting|gets|turning|turns) (?:very |so |)dark\b/,
		/\bthe dark(?:ness|) closes in\b/,
	]),
	sightSuggestion("sight-dim", 1, ["your vision is dimming", "the room grows dim"], [
		/\byour (?:vision|sight|eyesight) (?:is |)(?:dimming|dims|growing dim|grows dim|going dim|goes dim|blurring|blurs|fading|fades|softening|softens)\b/,
		/\b(?:everything|the (?:world|room|light)) (?:is |)(?:dimming|dims|growing dim|grows dim|going dim|goes dim|fading|fades)\b/,
	]),
	...POSE_SUGGESTIONS,
	...FEELING_SUGGESTIONS,
	...FACE_SUGGESTIONS,
	{
		id: "stand",
		examples: ["stand", "get up", "on your feet"],
		release: true,
		releaseOf: STANCE_IDS,
		permission: "postureControl",
		// Bare "stand" and "rise" are matched now that a suggestion also has to name the
		// subject — that gate does most of the false-positive work, so these no longer have
		// to be excluded wholesale. The narrow guards that remain cover what the name gate
		// doesn't: "I can't stand it, Missy" (normalised to "cannot stand") and the
		// hypnotist narrating themselves ("I stand beside you, Missy").
		patterns: [
			notPose("stand"),
			notPose("rise"),
			/(?<!\bto )(?<!\bi )(?<!\bwe )(?<!\b(?:not|never)(?: (?:have|need))? )\bget up\b/,
			/\b(get|rise) to your feet\b/,
			/\bon your feet\b/,
		],
		// Clears the legs only now: "stand" no longer drops arms held behind the back.
		run: () => (setSuggestedPose(null, "stance") ? undefined : "pose-blocked"),
	},
	{
		id: "kneel",
		examples: ["kneel", "on your knees"],
		permission: "postureControl",
		// Guarded so the hypnotist narrating their own action ("I kneel beside you") doesn't
		// put the subject on the floor. "I want you to kneel" still lands — the guard is on
		// the pronoun immediately before the verb, not anywhere in the line.
		patterns: [
			notPose("kneel"),
			/\b(get|down|drop) on your knees\b/,
			/\bon your knees\b/,
			/\bdrop to your knees\b/,
		],
		run: () => applyPose("Kneel"),
		undo: () => clearSuggestedPose("stance", "Kneel"),
	},
];

/** The pure half of this module: text in, suggestion id out. Split from handleSpokenLine
 * so the pattern library can be exercised directly against a phrase list without needing a
 * live session, a chat room, or the BC globals. Deliberately does NOT apply the name gate —
 * /echs match stays useful for checking a phrasing on its own. */
export function matchSuggestion(content: string): FlavorKey | null {
	const text = normalize(withoutQuestions(content));
	if (!text || isSelfReferential(text)) return null;
	for (const suggestion of SUGGESTIONS) {
		if (suggestion.unless?.some((p) => p.test(text))) continue;
		const ordered = suggestion.order ? orderText(content) : "";
		if (suggestion.patterns.some((p) => (suggestion.order ? orderIndex(ordered, p, true) >= 0 : p.test(text)))) return suggestion.id;
	}
	return null;
}

// --- Body-part commands --------------------------------------------------------------
// "You cannot touch your breasts" needs to capture WHICH part, so it can't be a fixed entry
// in SUGGESTIONS. Checked before that table, and deliberately falls through when the
// captured word isn't a known body part — which is what keeps "you cannot touch your
// clothes" reaching the clothing suggestion instead of being swallowed here.

interface BodyPartCommand {
	/** The word as spoken, reused in the flavor text. */
	word: string;
	groups: string[];
	block: boolean;
	/** "yourself" rather than a named part. */
	all: boolean;
}

const PART_BLOCK = [
	/\byou (?:cannot|will not|do not) touch your ([a-z]+)\b/,
	// Future phrasing, the natural way to say it while building a trigger. Without this,
	// "you will not be able to touch your breasts" matched nothing at all and looked like
	// the command had simply been ignored.
	/\byou will (?:not be able|be unable) to touch your ([a-z]+)\b/,
	/\b(?:do not|never) touch your ([a-z]+)\b/,
	/\bstop touching your ([a-z]+)\b/,
	/\b(?:keep|take|get) your (?:hands|fingers) (?:off|away from|off of) your ([a-z]+)\b/,
];
const PART_RELEASE = [
	/\byou (?:can|may) touch your ([a-z]+)\b/,
	/\byour ([a-z]+) (?:are|is) yours again\b/,
];
const SELF_BLOCK = [
	/\byou (?:cannot|will not|do not) touch yourself\b/,
	/\byou will (?:not be able|be unable) to touch yourself\b/,
	/\b(?:do not|never) touch yourself\b/,
	/\bstop touching yourself\b/,
	/\b(?:keep|take|get) your (?:hands|fingers) (?:off|away from|off of) yourself\b/,
];
const SELF_RELEASE = [/\byou (?:can|may) touch yourself\b/];

export function matchBodyPartCommand(content: string): BodyPartCommand | null {
	// The cheering out first, so "don't stop touching yourself" is no stop (v1.65.0).
	const text = orderText(content);
	if (!text || isSelfReferential(text)) return null;

	for (const re of SELF_RELEASE) if (re.test(text)) return { word: "yourself", groups: [], block: false, all: true };
	for (const re of SELF_BLOCK) if (re.test(text)) return { word: "yourself", groups: [], block: true, all: true };

	// Release before block, same reason as the main table: the phrasings overlap.
	for (const [patterns, block] of [
		[PART_RELEASE, false],
		[PART_BLOCK, true],
	] as [RegExp[], boolean][]) {
		for (const re of patterns) {
			const m = re.exec(text);
			const word = m?.[1];
			const groups = word ? BODY_PARTS[word] : undefined;
			// Unknown word (e.g. "clothes") — not a body part, let the main table have it.
			if (word && groups) return { word, groups, block, all: false };
		}
	}
	return null;
}

export interface SuggestionHelp {
	id: string;
	permission: string;
	examples: string[];
	/** What the help screen should SHOW — the merged slang form where one exists, otherwise the
	 * same as `examples`. The test still checks `examples`, so display can read however it likes. */
	display: string[];
	release: boolean;
	/** Over the moment it lands; in a trigger, no expiry timer (v1.16.11). Never set on a release. */
	instant: boolean;
	/** For a release, the ids it gives back. The ECHS popup lists it under them. */
	releaseOf: string[];
	/** The tier this needs, as a label. Looked up from the permission rather than stored on
	 * the suggestion, so the help screen and the gate cannot disagree. */
	depthTier?: string;
}

/** The tier a suggestion needs, for the help screen. Releases are deliberately blank: a
 * release is never depth-gated, because handing something back must always be easier than
 * taking it away. */
function tierLabelFor(permission: keyof FeatureToggles | (keyof FeatureToggles)[]): string | undefined {
	const keys = Array.isArray(permission) ? permission : [permission];
	const tiers = keys.map((k) => requiredDepth(k));
	const shallowest = Math.min(...tiers);
	return Number.isFinite(shallowest) ? tierLabel(tierOf(shallowest)) : undefined;
}

/** The pattern library as the help screen sees it. Table order is already grouped by
 * feature, and each release sits next to the restriction it undoes, so the list needs no
 * sorting — it reads the way it was written. */
export function suggestionHelp(): SuggestionHelp[] {
	// The named garments as one line (v1.65.0), the rest of them its other wordings.
	const garments = SUGGESTIONS.filter((s) => s.id.startsWith("undress:"));
	const shown = SUGGESTIONS.filter((s) => !garments.includes(s) || s === garments[0]).map((s) =>
		s === garments[0] ? { ...s, examples: garments.flatMap((g) => g.examples), displayExamples: [`${s.examples[0]} (or your ${NAMED_GARMENTS.slice(1).map((g) => g.say).join(", ")})`] } : s,
	);
	return shown.map((s) => ({
		id: s.id,
		permission: Array.isArray(s.permission) ? s.permission.join(" / ") : String(s.permission),
		examples: s.examples,
		display: s.displayExamples ?? s.examples,
		release: !!s.release,
		instant: !!s.instant && !s.release,
		releaseOf: s.releaseOf === undefined ? [] : Array.isArray(s.releaseOf) ? [...s.releaseOf] : [s.releaseOf],
		depthTier: s.release ? undefined : tierLabelFor(s.permission),
	}));
}

/** Human-readable verdict on a phrase for /echs match — reports the pattern result and
 * the name gate separately, since a phrase can match perfectly and still be ignored. */
export function describeMatch(content: string): string {
	const id = matchSuggestion(content);
	if (!id) return "no match";
	return mentionsAnyName(content, playerOwnNames())
		? `${id} — would fire`
		: `${id} — but your name isn't in the line, so it would be ignored`;
}

/** Which permission a suggestion is actually running under right now — the shallowest one
 * granted, matching what depthReason() does for spoken lines and what run() itself does. */
export function keyFor(suggestion: Suggestion, features: FeatureToggles): keyof FeatureToggles {
	const keys = permissionKeys(suggestion);
	return keys.find((k) => features[k]) ?? keys[0];
}
