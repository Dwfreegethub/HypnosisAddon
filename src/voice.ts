import { log, warn, isTestingMode, isUnitTestBundle } from "./log";
import { nameOrNumber, roomCharacter, escapeRegExp } from "./names";
import {
	pulse,
	noteLanded,
	normalize,
	bare,
	isSelfReferential,
	mentionsAnyName,
	playerOwnNames,
	SAY_TIME_WORDS,
	TRIGGER_STEP_BASE_MS,
	TRIGGER_STEP_JITTER_MS,
} from "./voice-common";
export { unstutter, stripOOC, mentionsAnyName, playerOwnNames, asAddressed } from "./voice-common";
import {
	activityWord,
	BARE_ACTS,
	matchActivityCommand,
	parseActId,
	performActivityAction,
	handleFeelReal,
	handleSeeRelease,
	handleSeeIllusion,
	handlePickedItem,
	handlePhantomTouch,
	handleActivityCommand,
	handleTargetedActivityCommand,
	recordHeldPick,
} from "./voice-activities";
export {
	type ActivityVerb,
	ACTIVITY_VERBS,
	ACT_PARTS,
	partGroups,
	activityWord,
	type BareAct,
	BARE_ACTS,
	type ActivityCommand,
	MAX_TOUCH_TIMES,
	repeatCount,
	matchActivityCommand,
	parseActId,
	bindReminder,
	handlePickedItem,
	type TargetedActivityCommand,
	type PenetrateTool,
	matchTargetedActivityCommand,
} from "./voice-activities";
import {
	COMPULSION_ACTS,
	DEFAULT_ACT_OBJECT,
	itemEvent,
	lockEvent,
	KIND_CHASTE,
	KIND_VIBE,
	kindEvent,
	eventSlot,
	compulsionAct,
} from "./compulsion-acts";
import { registerPlantedSource, registerPlantedDescriber, MAX_PLANTED_ENTRIES, ORDINALS } from "./planted";
import { handleProbe, tryClaim, parseTakeover, type ClaimKind } from "./discovery";
import { canCommand, handleOpenLine, handleHandLine, isOtherVoice } from "./others";
import { currentPoseStates } from "./pose-states";
import { onTeardown, onWakeKeep, onWake, onTotalStop } from "./teardown";
import { splitChainLine, takeHold, takeKeep, describeWait, isBigPlanter } from "./chain";
import {
	applyEffect,
	removeEffect,
	heldByUs,
	setSuggestedPose,
	clearSuggestedPose,
	poseGroupOf,
	setSpeechBlocked,
	isWalkingTrance,
	withForcedSpeech,
	setSight,
	getSight,
	isHeldFully,
	setHoldFully,
	type SightLevel,
} from "./effects";
import { setSuppressed, setNumb, setHearing, hearingMode, hearsLine, resetOthersFade, setVeiled } from "./suppression";
import { BODY_PARTS, setBodyPartBlocked, setAllSelfTouchBlocked, setOthersTouchBlocked } from "./selftouch";
import {
	getFeatures,
	getTriggerDuration,
	getDropMode,
	getTriggerView,
	getTriggerRemoval,
	listTriggers,
	saveTrigger,
	updateTriggers,
	forgetTrigger,
	accessLevelOf,
	FeatureToggles,
	PlantedEntry,
	Trigger,
} from "./storage";
import {
	isSessionActiveWith,
	hasLiveSessionWith,
	wakeByHypnotist,
	enterWalkingTrance,
	leaveWalkingTrance,
	currentHypnotistId,
	saveForReconnect,
	isSessionLive,
	isHypnotized,
	tranceStartedAt,
	dropIntoTrance,
	tryDeepen,
	isCountingUp,
	startCountUp,
	countUpStep,
	registerStruggleReporter,
	StruggleOutcome,
	groupNameFrom,
} from "./session";
import { groupAddress, isGroupMetaLine } from "./group-words";
import { applyFollow, releaseFollow } from "./follow";
import { applyStay, releaseStay } from "./stay";
import { applyAnonymous, releaseAnonymous } from "./anonymous";
import { startForget, rememberFrom, hasForgottenFor } from "./forget";
import { parseMustSay, isSpeakFreely, mustSayActionId, parseMustSayAction, describeMustSay, requireSay, clearMustSay, currentMustSay } from "./must-say";
import { matchPet, isPetRelease, petActionId, parsePetId, describePet, petLine, applyPet, releasePet, currentPet, PET_PREFIX } from "./pet-speech";
import { depthAllows, depthRefusal, requiredDepth, tierOf, tierLabel } from "./depth";
import { setFace, clearFace, FaceGroup } from "./face";
import { flavor, announce, announceBodyPartApplied, FlavorKey, gentleRiseLine } from "./flavor";
import { countStart, countNumber } from "./count-wake";
import { isHardLimited, HARD_LIMIT_WORDS } from "./hard-limits";
import { parseClock, clockState, describeClock } from "./clock";
import { tellPlayer } from "./notify";
import { setArousalLevel, forceOrgasm, setOrgasmDenied, orgasmDeniedByUs, ArousalLevel } from "./arousal";
import { freezeAppearance, clearIllusion, showSee, outfitIllusionRunning } from "./illusion";
import { matchSeeIllusion, parseSeeId, describeSee, seeLine, SEE_PREFIX } from "./see";
import { registerHiddenHandler } from "./messaging";
import { matchFeelReal, makeReal, unmakeReal, bindingsShown, realTook, REAL_ACTION, setSharedHeldElsewhere } from "./feel-real";
import { undress, UndressResult } from "./undress";
import {
	carryThese,
	isCarrierOf,
	isCarried,
	dropCarried,
	releaseCarried,
	registerCarryHandlers,
	noteApplied,
	noteReleased,
	appliedSuggestions,
	lastApplied,
	appliedStamp,
	appliedSince,
	carriedIds,
	MAX_CARRIED,
} from "./carry";
import { scheduleTimer, cancelTimer, markActive, clearActive, isActive, timerDeadline } from "./timers";
import { registerTriggerRecovery, SavedTrigger } from "./recovery";
import { extremeLocked, extremeRefusal } from "./extreme";
import { matchPhantomTouch, parsePhantomId, describePhantom, feelPhantom, PHANTOM_PREFIX } from "./phantom";
import {
	isRecording,
	cancelRecording,
	commitRecording,
	beginRecording,
	renameRecording,
	recordAction,
	triggersFiredBy,
	triggersReleasableBy,
	triggersArmed,
	installerHasSession,
	tellHypnotist,
	tellHypnotistWithList,
	holdHypnotistNotes,
	takeHeldNotes,
	sendHeldNotes,
	type HeldNote,
	triggerStrength,
	describeStrength,
	pruneFadedTriggers,
	reinforceTriggersBy,
	noteTriggerFired,
	TRIGGER_GHOST_THRESHOLD,
	applyRecordingOption,
	markSpent,
	describeOptions,
	TriggerOption,
	DROP_ACTION,
	sayActionId,
	parseSayAction,
	TriggerCondition,
	MAX_WAKE_DELAY_MS,
	resolveWatch,
	describeRecording,
	compulsionsFor,
	addReaction,
	recordedActionCount,
	isRecordingWord,
	REACT_PREFIX,
	describeConditionFor,
	dueCompulsions,
	triggerCanFire,
	describeCondition,
	isExpired,
	recordingBy,
	openRecordingStep,
	dropEmptyStep,
	setRecordingHold,
	setRecordingKeep,
	currentStepNumber,
	describeChain,
} from "./triggers";

// Natural-language suggestion parsing — the design doc's "free-form primary, /suggest as
// fallback" approach, in stub form with three suggestions.
//
// Runs entirely on the SUBJECT's client: it watches chat from the person currently running
// a session on them and matches against a small pattern library. Same subject-authoritative
// rule as everything else — the hypnotist's client isn't consulted and can't assert a
// match; it just talks, and the subject's own client decides whether anything landed.

// --- The pattern library -------------------------------------------------------------

interface Suggestion {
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
function applyUndress(count: number): FlavorKey | void {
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
		const result: UndressResult = undress(count);
		if (result.refusal === "already bare") return "undress-bare";
		// "frozen" now means a real freeze we could not lift — still its own line rather than
		// "somebody else's lock", the same distinction selftouch-frozen draws.
		if (result.refusal === "frozen") return "undress-frozen";
		if (result.refusal) return "undress-blocked";
		// The flavor is deliberately generic about WHICH garment. Naming it would read better
		// ("your skirt comes off") and garmentWord() exists for it — but it needs a built line
		// like announceBodyPartApplied rather than a fixed one, so it is a follow-up, not a gap.
		return count === 1 ? "undress" : "undress-all";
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

/** Why this suggestion cannot run for this speaker, or null if it can. Returns a reason
 * string rather than a boolean so the log can say which gate stopped it — the same
 * "a silent rejection is a bug in its own right" rule the rest of this file follows. */
/** The consent half alone: is this switched on at all?
 *
 * Split out from the depth check because a TRIGGER needs exactly this and not that. A trigger
 * fires outside a trance, where depth is zero by definition — so re-checking depth when it
 * goes off would disarm every trigger ever planted, permanently. Depth is a property of the
 * induction that planted it and is checked once, then; permission is re-checked every single
 * time it fires, so revoking one disarms that action of every trigger already out there. */
function permissionReason(suggestion: Suggestion, features: FeatureToggles): string | null {
	if (suggestion.release) return null; // a revoked permission must never strand an effect
	if (!features.hypnoEnabled) return "hypnoEnabled is off";
	if (!permitted(suggestion, features)) return `${suggestion.permission} isn't granted`;
	return null;
}

function blockedReason(suggestion: Suggestion, features: FeatureToggles): string | null {
	const permission = permissionReason(suggestion, features);
	if (permission) return permission;
	if (suggestion.release) return null;
	// DEPTH, not trust. Trust decided how deep this induction could go; the feature asks only
	// whether they got there. See depth.ts — and note the check is per PERMISSION rather than
	// per suggestion, so "you notice nothing" answers to whichever of its three categories is
	// actually granted rather than to a single tier of its own.
	const depthBlock = depthReason(suggestion, features);
	if (depthBlock) return depthBlock;
	return null;
}

/** Why the subject is not deep enough for this suggestion, or null.
 *
 * With several permissions, the SHALLOWEST granted one wins — matching what run() does, which
 * applies only the categories actually permitted. Blocking "you notice nothing" at the
 * deepest of its three tiers would refuse a line that would have done something. */
function depthReason(suggestion: Suggestion, features: FeatureToggles): string | null {
	const keys = (Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission]).filter(
		(k) => features[k],
	);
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
function reachableCategories(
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
const CATEGORY_WORDS: Partial<Record<keyof FeatureToggles, string>> = {
	suppressClothing: "clothing",
	suppressBondage: "bondage",
	suppressActivities: "touches",
};

function permitted(suggestion: Suggestion, features: FeatureToggles): boolean {
	const keys = Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission];
	return keys.some((k) => features[k]);
}

// ORDER MATTERS: releases are listed before their matching restrictions, because a release
// phrase usually contains the same verb ("you can move again" vs "you cannot move") and the
// first match wins.

/** What a release lets go of, as a list — "stand" undoes every leg pose, not only kneeling. */
function releasesOf(suggestion: Suggestion): FlavorKey[] {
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
const HEARING_IDS: FlavorKey[] = ["hear-voice", "hear-name", "words-veil"];
/** Forgetting is not a hold: nothing to carry, nothing for a wake to undo (it folds AT the wake). */
const FORGET_IDS: FlavorKey[] = ["forget-this", "forget-all"];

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

const REMEMBER_PATTERNS: RegExp[] = [
	/\byou (?:can )?(?:remember|recall) (?:everything|it all|all of it|all of this|what happened)(?: again| now)?\b/,
	/\b(?:it all|everything|your memor(?:y|ies)) (?:comes?|floods?) back(?: to you)?\b/,
	/\bremember everything\b/,
];

/** Words she must say herself (v1.41.0): "repeat after me: I obey", "you must say 'I obey'". See
 * must-say.ts. Under Made to Speak, at its depth; planted as a "mustsay:<n>:<text>" action. Before
 * trigger control, whose "you will repeat" would otherwise say the words FOR her. */
function handleMustSay(sender: number, line: string): boolean {
	const m = parseMustSay(line);
	if (!m) return false;
	// A start line ("when you hear bell, you must say…") is trigger control's: never applied live here.
	const control = parseTriggerControl(line);
	if (control && (control.kind === "start" || control.kind === "condition")) return false;
	const f = getFeatures();
	if (isRecording()) {
		if (!f.forcedSpeech) {
			tellHypnotist(sender, '[trigger] Refused — they have not enabled "Made to Speak" in their settings.');
			return true;
		}
		const r = recordAction(mustSayActionId(m.text, m.times));
		if (r) tellPlayer(r);
		return true;
	}
	if (!canCommand(sender, "suggestion")) {
		log(`heard "must say" from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(line, playerOwnNames())) return true;
	if (!f.hypnoEnabled || !f.forcedSpeech) {
		tellHypnotist(sender, '[suggestion] Refused — they have not enabled "Made to Speak".');
		return true;
	}
	const refusal = depthRefusal("forcedSpeech");
	if (refusal) {
		tellHypnotist(sender, `[suggestion] Refused — making them speak ${refusal}.`);
		return true;
	}
	if (isHardLimited(mustSayActionId(m.text, m.times))) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	requireSay(sender, m.text, m.times);
	noteLanded(sender);
	tellHypnotist(sender, `[say] Nothing else will come out of them until they say "${m.text}"${m.times > 1 ? ` ${m.times} times` : ""}.`);
	return true;
}

/** "You may speak freely": lets her off the words, from whoever set them or her hypnotist now. */
function handleSpeakFreely(sender: number, line: string): boolean {
	const cur = currentMustSay();
	if (!cur || !isSpeakFreely(normalize(line))) return false;
	if (cur.from !== sender && !canCommand(sender, "suggestion")) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	clearMustSay();
	tellPlayer("The words stop waiting on your tongue. You can say what you like.");
	tellHypnotist(sender, "[say] They no longer have to say it.");
	return true;
}

/** "You will say 'I obey'" in a trance (v1.41.0): said for her at once, as a trigger would. Before,
 * this only worked inside a trigger recording. */
function sayNowForSubject(sender: number, content: string, text: string, times: number): boolean {
	if (!canCommand(sender, "suggestion") || !mentionsAnyName(content, playerOwnNames())) return false;
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.forcedSpeech) {
		tellHypnotist(sender, '[suggestion] Refused — they have not enabled "Made to Speak".');
		return true;
	}
	const refusal = depthRefusal("forcedSpeech");
	if (refusal) {
		tellHypnotist(sender, `[suggestion] Refused — making them speak ${refusal}.`);
		return true;
	}
	if (isHardLimited(sayActionId(text, times))) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	for (let i = 0; i < times; i++) {
		if (i === 0) speakForSubject(text);
		else setTimeout(() => speakForSubject(text), i * SAY_GAP_MS);
	}
	noteLanded(sender);
	return true;
}
/** Between the repeats of a "say it three times", live. */
const SAY_GAP_MS = 3000;

/** Pet speech (v1.40.0): "you can only meow" and its levels. See pet-speech.ts. Under Speech
 * Restriction, at its depth; planted and carried as a "pet:<animal>:<level>" action. */
function handlePetSpeech(sender: number, line: string): boolean {
	const pet = matchPet(normalize(line));
	if (!pet) return false;
	if (!canCommand(sender, "suggestion")) {
		log(`heard pet speech from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(line, playerOwnNames())) return true;
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.speechRestriction) {
		tellHypnotist(sender, '[suggestion] Refused — they have not enabled "Speech Restriction".');
		return true;
	}
	const id = petActionId(pet.animal, pet.level);
	const recorded = recordAction(id);
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	const refusal = depthRefusal("speechRestriction");
	if (refusal) {
		tellHypnotist(sender, `[suggestion] Refused — pet speech ${refusal}.`);
		return true;
	}
	if (isHardLimited(id)) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	landPet(pet.animal, pet.level);
	noteLanded(sender);
	tellHypnotist(sender, `[suggestion] It takes: ${describePet(pet)}.`);
	return true;
}

/** Apply pet speech and remember it as what was said, replacing an earlier one. */
function landPet(animal: string, level: Parameters<typeof applyPet>[1]): void {
	for (const a of appliedSuggestions()) if (a.startsWith(PET_PREFIX)) noteReleased(a);
	applyPet(animal, level);
	noteApplied(petActionId(animal, level));
	tellPlayer(petLine({ animal, level }));
}

/** "You can speak normally again": ends pet speech, from her hypnotist in a trance, or from whoever
 * carried it past the wake. Not claimed while there is none, so the line carries on as usual. */
function handlePetRelease(sender: number, line: string): boolean {
	if (!currentPet() || !isPetRelease(normalize(line))) return false;
	const carried = carriedIds().filter((c) => c.startsWith(PET_PREFIX));
	if (!canCommand(sender, "suggestion") && !(carried.length && isCarrierOf(sender))) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	releasePet();
	for (const a of [...appliedSuggestions(), ...carried]) {
		if (!a.startsWith(PET_PREFIX)) continue;
		noteReleased(a);
		dropCarried(a);
	}
	tellPlayer("Your words come back to you, your own again.");
	tellHypnotist(sender, "[suggestion] They can speak normally again.");
	return true;
}

/** "You remember everything now", from the one who made her forget: in or out of trance (v1.39.0).
 * Not claimed from anyone with nothing of hers to give back, so the line carries on as usual. */
function handleRemember(sender: number, line: string): boolean {
	const text = normalize(line);
	if (!REMEMBER_PATTERNS.some((p) => p.test(text))) return false;
	if (!hasForgottenFor(sender)) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	const r = rememberFrom(sender);
	if (!r) return false;
	if (r.restored) {
		tellPlayer("It all comes back to you, every moment of it, clear again.");
		tellHypnotist(sender, `[forget] They remember it all again (${r.restored} line${r.restored === 1 ? "" : "s"} back).`);
	} else {
		tellPlayer("Whatever was going to slip away stays with you after all.");
		tellHypnotist(sender, "[forget] They will remember this after all.");
	}
	return true;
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
// what the illusion needs: Illusions allowed, and deep enough for it (60, earned). Without that her
// screen shows what she really wears, and only the chat lines about it are hidden. An illusion
// already running (frozen, or a seeing one) is left alone: that line decides what she sees.
let outfitHeldByNotice = false;
/** What the last hold did, for reportOutfit: "held", or why her screen still shows the change.
 * v1.53.4 (DW 2026-12-13, testing with a player: "it did not complain to either of us"). */
let lastOutfitResult: { held: true } | { held: false; why: string; hers: string } | null = null;
function holdOutfitForNotice(): void {
	if (outfitIllusionRunning()) {
		lastOutfitResult = { held: true };
		return;
	}
	if (!getFeatures().illusionControl) {
		lastOutfitResult = { held: false, why: "Illusions not allowed", hers: "Illusions is off in your ECHS permissions" };
		return;
	}
	const why = depthRefusal("illusionControl");
	if (why) {
		lastOutfitResult = { held: false, why: `Illusions ${why}`, hers: `you are not deep enough for Illusions (${why})` };
		return;
	}
	outfitHeldByNotice = freezeAppearance();
	lastOutfitResult = outfitHeldByNotice
		? { held: true }
		: { held: false, why: "could not draw it", hers: "it could not be drawn" };
}
/** Rule 5: tell both of them whether her own screen keeps the outfit, as the categories are told. */
function reportOutfit(sender: number): void {
	const r = lastOutfitResult;
	lastOutfitResult = null;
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
	if (!outfitHeldByNotice) return;
	outfitHeldByNotice = false;
	if (outfitIllusionRunning()) clearIllusion();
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

function faceSuggestion(id: FlavorKey, group: FaceGroup, expression: string, examples: string[], patterns: RegExp[], unless?: RegExp[]): Suggestion {
	return {
		id,
		examples,
		permission: "postureControl",
		patterns,
		unless,
		run: () => applyFace(group, expression),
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
/** Every face command, applied or released. None is carried by "that will stay with you": DW
 * wants a face to last until it is relaxed or she wakes. */
const FACE_IDS: FlavorKey[] = [...EYE_FACE_IDS, ...MOUTH_FACE_IDS, ...BROW_FACE_IDS, ...FLUID_FACE_IDS, "blush", "eyes-open", "mouth-close", "face-dry", "face-relax"];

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
	], [NEGATED]),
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
		releaseOf: FACE_IDS.filter((f) => f !== "eyes-open" && f !== "mouth-close" && f !== "face-dry" && f !== "face-relax"),
		permission: "postureControl",
		patterns: [
			/\brelax your (?:face|expression)\b/,
			/\byour (?:face|expression) (?:relaxes|softens|goes slack|goes soft|smooths out)\b/,
		],
		run: () => {
			clearFace();
		},
	},
];

const SUGGESTIONS: Suggestion[] = [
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
			outfitHeldByNotice = false;
			freezeAppearance();
		},
		undo: () => clearIllusion(),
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
		examples: ["take everything off", "strip"],
		permission: "undressControl",
		patterns: [
			/\btake (everything|it all) off\b/,
			/\btake off (everything|all your clothes)\b/,
			/\b(strip|undress) (completely|entirely|all the way)\b/,
			/\byou are (getting|going) completely undressed\b/,
			/\bremove (everything|all your clothes)\b/,
			/\bnothing stays on\b/,
			// Bare, and safe to be bare: the name gate already requires the line to address
			// the subject, so "comic strip" only fires if somebody says "Missy, comic strip".
			/\bstrip\b/,
		],
		unless: UNDRESS_IS_THE_OBJECT,
		run: () => applyUndress(Infinity),
	},
	{
		id: "undress",
		instant: true,
		examples: ["take something off", "undress"],
		permission: "undressControl",
		patterns: [
			/\btake (something|a piece|one thing|another|it) off\b/,
			/\btake off (something|a piece|one thing|another)\b/,
			/\b(you )?(start|begin) (to )?undress(ing)?\b/,
			/\byou (want|need) to undress\b/,
			/\bundress (for me|yourself|now)\b/,
			/\bundress\b/,
			/\btake your clothes off\b/,
			/\bremove (a|one) (piece|garment|item)\b/,
		],
		unless: UNDRESS_IS_THE_OBJECT,
		run: () => applyUndress(1),
	},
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

// --- Addressee scoping ---------------------------------------------------------------
// The name gate above answers "is my name anywhere in this line". That was enough while a
// hypnotist only ever worked on one person, and wrong the moment they worked on two: for
// "Missy, cum. Ella, kneel." BOTH clients saw their own name, BOTH fed the WHOLE line to the
// matcher, and the matcher returned whichever entry sits earlier in SUGGESTIONS — so both
// subjects did the same thing and one of the two commands was simply lost. (DW, 2026-09-21.)
//
// The fix is to work out WHICH PART of the line is addressed to us before any matcher reads
// it. Everything here runs on the SUBJECT's own client off the room roster, which the BC
// server gives us directly — the hypnotist's client is not consulted and cannot assert who
// they meant, so rule 1 is untouched.
//
// Deliberately conservative: scoping only engages when the line names SOMEONE ELSE IN THE
// ROOM in vocative position. A line naming nobody but us is passed through byte-for-byte, so
// every single-subject phrasing behaves exactly as it did before this existed.

/** Words that can sit in front of a vocative without being part of the command. Kept short
 * on purpose — a long list is a long list of ways to swallow a real word. */
const VOCATIVE_FILLER = new Set(["ok", "okay", "now", "so", "hey", "hi", "well", "alright", "right", "but", "and", "then", "please", "listen"]);

/** Clause boundaries. "and"/"then" are in here because "Missy kneel and Ella stand" is a
 * perfectly ordinary way to type two commands, and a comma is not guaranteed. Splitting on
 * them is safe because segments belonging to the same person are rejoined afterwards.
 *
 * A LINE BREAK is a boundary too. BC carries newlines through inside one chat message, and
 * one subject per line is the obvious way to type a combo command:
 *
 *     Missy, kneel
 *     Natalia, cum for me
 *
 * Leaving `\n` out of this list was the whole reason v0.79.0 did not fix DW's case — the two
 * commands stayed welded into a single clause, the second name never landed in a vocative
 * position, and the line fell through unscoped. */
const CLAUSE_SPLIT = /[,;.!?:\n\r]+|\band\b|\bthen\b/i;

/** Words that make the name after them an OBJECT rather than an addressee. "Missy, look at
 * Ella" is one instruction to Missy; "Missy, kneel Natalia, cum for me" is two instructions to
 * two people. The difference is entirely the word in front of the name, so that is what is
 * checked — nothing here needs to understand either sentence.
 *
 * Kept to prepositions and comparatives, which is what actually precedes a name being talked
 * ABOUT. A verb in front of a name ("kneel Natalia") reads as the end of one order and the
 * start of the next. */
const OBJECT_MARKERS = new Set([
	"at", "to", "with", "about", "like", "for", "from", "of", "on", "near", "beside", "behind",
	"toward", "towards", "into", "onto", "against", "between", "around", "over", "under", "by",
	"as", "than", "or", "nor", "past", "beyond", "beneath", "above", "below", "off", "through",
]);

/** Activity verbs, which take a PERSON as their object (v0.84.0). "Missy, kiss Rei" is one
 * order to Missy with Rei as the thing kissed — without this set the name after the verb read
 * as the start of a new address, the line was cut to "Missy, kiss", and Rei vanished. Only
 * these verbs: "Natalia, stand Missy cum for me" must still split at Missy.
 *
 * KEEP IN STEP with ACTIVITY_VERBS below — the activity suite checks that every verb word
 * there is in here. */
export const OBJECT_VERBS = new Set([
	"grope", "squeeze", "fondle", "pinch", "spank", "smack", "slap", "scratch", "tickle", "pull",
	"tug", "choke", "massage", "knead", "nibble", "lick", "kiss", "suck", "bite", "pet", "finger",
	"masturbate", "pleasure", "caress", "stroke", "touch", "feel", "rub",
	// v1.16.5: "Missy, hug Rei", "kick Rei", "grab Rei by the collar", "hand gag Rei", "cover
	// Rei's mouth". The self-only movements are here too, to keep the check above simple.
	"cuddle", "hug", "snuggle", "nuzzle", "kick", "grab", "peck", "gag", "cover", "put", "clamp", "on",
	"wiggle", "wriggle", "shake", "sway", "jiggle", "bounce", "shimmy",
	// v1.16.17: "Missy, fuck Rei".
	"fuck", "penetrate", "screw", "pound",
	// v1.34.0: "trample Rei", "sit in Rei's lap", "rest your head against Rei's chest".
	"trample", "in", "against",
]);

const bareWord = (w: string) => w.replace(/[^A-Za-z]/g, "").toLowerCase();

interface Segment {
	/** Names used vocatively at the head of this segment, or the whole of it. */
	lead: string[];
	/** What is left once the vocative is taken off. Empty for a name-only segment. */
	body: string;
}

function splitSegments(content: string, known: Set<string>): Segment[] {
	const isName = (w: string) => known.has(bareWord(w));
	const isFiller = (w: string) => VOCATIVE_FILLER.has(bareWord(w));
	const out: Segment[] = [];
	for (const chunk of String(content ?? "").split(CLAUSE_SPLIT)) {
		const seg = chunk.trim();
		if (!seg) continue;
		let words = seg.split(/\s+/);
		// ONE CHUNK CAN HOLD MORE THAN ONE ADDRESS. Punctuation between two orders is not
		// guaranteed — "Natalia, stand Missy cum for me" has none at all between them — so a
		// name inside a chunk has to be able to start a new segment, not just a name at its
		// head. This loop peels off one addressed clause at a time.
		while (words.length) {
			let i = 0;
			while (i < words.length && isFiller(words[i])) i++;
			const lead: string[] = [];
			while (i < words.length && isName(words[i])) lead.push(bareWord(words[i++]));
			// Where does the NEXT address start? A name only counts when the word in front of
			// it is not an object marker, which is what keeps "look at Ella" one clause.
			let cut = -1;
			for (let j = i + 1; j < words.length; j++) {
				const before = bareWord(words[j - 1]);
				if (isName(words[j]) && !OBJECT_MARKERS.has(before) && !OBJECT_VERBS.has(before)) {
					cut = j;
					break;
				}
			}
			const end = cut === -1 ? words.length : cut;
			out.push({ lead, body: words.slice(i, end).join(" ") });
			if (cut === -1) break;
			words = words.slice(cut);
		}
	}
	return out;
}

export interface AddresseeScope {
	/** The part of the line meant for us, or null when none of it is. */
	text: string | null;
	/** True when the line named someone else and was actually cut down. */
	scoped: boolean;
	/** The line named several people and at least one clause could not be pinned to any of
	 * them. Refuse and say so rather than guess — a misdirected "cum" is not a small error. */
	ambiguous: boolean;
}

/** Cut `content` down to the clauses addressed to `mine`, given who else is in the room.
 *
 * Pure and name-injected, exactly like mentionsAnyName, so the whole decision table can be
 * exercised without a room, a session or the BC globals.
 *
 * The rules, in order:
 *   1. Nobody else named vocatively → the line is returned untouched. This is the common
 *      case and it is bit-for-bit what happened before addressee scoping existed.
 *   2. Someone else named, us not named at all → null. The line is not ours.
 *   3. We own one or more clauses → those clauses, rejoined.
 *   4. We were named but own nothing, or a clause floats with no addressee while several
 *      people are named → ambiguous. The caller refuses and tells the hypnotist.
 *
 * Rule 4 is the one that matters. It is what stops a room-mate whose name is an ordinary
 * word ("May", "Rose", "Grace") from silently eating a command meant for us: the worst case
 * becomes a refusal the hypnotist can read and retype, never a command landing on the wrong
 * person and never a command vanishing without a word. */
export function scopeToAddressee(content: string, mine: string[], others: string[]): AddresseeScope {
	const clean = (list: string[]) =>
		list.map((n) => bareWord(String(n ?? ""))).filter((n) => n.length > 0);
	const mineSet = new Set(clean(mine));
	const otherSet = new Set(clean(others));
	// Our own name always wins if somebody else in the room happens to share it — being
	// over-inclusive about ourselves can only cause a line to be READ, never misdirected.
	for (const n of mineSet) otherSet.delete(n);
	// No usable name for ourselves means the name gate is already going to refuse; there is
	// nothing to scope against, so hand the line back and let that gate do its job.
	if (mineSet.size === 0 || otherSet.size === 0) return { text: content, scoped: false, ambiguous: false };

	const known = new Set([...mineSet, ...otherSet]);
	const segments = splitSegments(content, known);
	const namedOther = segments.some((s) => s.lead.some((n) => otherSet.has(n)));
	if (!namedOther) return { text: content, scoped: false, ambiguous: false };

	let current: string[] = [];
	let prevWasVocative = false;
	let namedMe = false;
	const owned: { owner: string[]; body: string }[] = [];
	// Clauses seen before anyone was named, waiting for a vocative to close them — the
	// "you cannot move, Missy" shape, where the address comes after the command.
	let pending: { owner: string[]; body: string }[] = [];
	// The run a post-positioned vocative just claimed, so "you cannot move, Missy and Ella"
	// reaches both rather than only the first name.
	let justClaimed: { owner: string[]; body: string }[] = [];
	for (const seg of segments) {
		if (seg.lead.some((n) => mineSet.has(n))) namedMe = true;
		if (!seg.body) {
			if (pending.length) {
				// Post-positioned: it closes the clauses behind it rather than opening new
				// ones, so `current` is cleared and the next clause waits for its own name.
				for (const p of pending) p.owner = [...seg.lead];
				justClaimed = pending;
				pending = [];
				current = [];
			} else if (prevWasVocative && justClaimed.length) {
				for (const p of justClaimed) p.owner = [...p.owner, ...seg.lead];
			} else {
				// Consecutive pure vocatives accumulate, so "Missy and Ella, you cannot move"
				// addresses both rather than only the last one named.
				current = prevWasVocative ? [...current, ...seg.lead] : seg.lead;
				justClaimed = [];
			}
			prevWasVocative = true;
			continue;
		}
		prevWasVocative = false;
		justClaimed = [];
		if (seg.lead.length) current = seg.lead;
		const entry = { owner: [...current], body: seg.body };
		owned.push(entry);
		if (!current.length) pending.push(entry);
	}

	const floating = owned.some((o) => o.owner.length === 0);
	const forMe = owned.filter((o) => o.owner.some((n) => mineSet.has(n)));
	if (floating) return { text: null, scoped: true, ambiguous: true };
	if (forMe.length) {
		// Put our name back on the front. Every handler downstream still runs the ordinary
		// name gate on the text it is given, and stripping the vocative out would make all
		// eight of them refuse a command that was addressed to us perfectly clearly. The
		// original spelling is reused rather than the folded one, so a name carrying digits
		// or punctuation still matches the gate's own normalisation.
		const spoken = mine.map(String).find((n) => mineSet.has(bareWord(n))) ?? "";
		const body = forMe.map((o) => o.body).join(". ");
		return { text: `${spoken}, ${body}`.trim(), scoped: true, ambiguous: false };
	}
	// Named us and gave us nothing: either the hypnotist mistyped, or a room-mate's name
	// swallowed our clause. Either way we refuse out loud instead of guessing.
	if (namedMe) return { text: null, scoped: true, ambiguous: true };
	return { text: null, scoped: true, ambiguous: false };
}

/** The names of everyone else in the room, for scopeToAddressee. Read off BC's own roster on
 * OUR client — never off anything the speaker sent.
 *
 * `speaker` is excluded: people do not address themselves, and counting the hypnotist's own
 * name as a vocative would only invent clause boundaries that were never meant. */
export function otherRoomNames(speaker: number): string[] {
	const mine = new Set(playerOwnNames().map((n) => bareWord(n)));
	const roster = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
	const names: string[] = [];
	for (const c of roster as any[]) {
		if (!c || c.MemberNumber === Player?.MemberNumber || c.MemberNumber === speaker) continue;
		for (const n of [c.Name, c.Nickname]) {
			if (typeof n === "string" && n.trim() && !mine.has(bareWord(n))) names.push(n);
		}
	}
	return names;
}

/** The pure half of this module: text in, suggestion id out. Split from handleSpokenLine
 * so the pattern library can be exercised directly against a phrase list without needing a
 * live session, a chat room, or the BC globals. Deliberately does NOT apply the name gate —
 * /echs match stays useful for checking a phrasing on its own. */
export function matchSuggestion(content: string): FlavorKey | null {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return null;
	for (const suggestion of SUGGESTIONS) {
		if (suggestion.unless?.some((p) => p.test(text))) continue;
		if (suggestion.patterns.some((p) => p.test(text))) return suggestion.id;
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
];
const PART_RELEASE = [
	/\byou (?:can|may) touch your ([a-z]+)\b/,
	/\byour ([a-z]+) (?:are|is) yours again\b/,
];
const SELF_BLOCK = [
	/\byou (?:cannot|will not|do not) touch yourself\b/,
	/\byou will (?:not be able|be unable) to touch yourself\b/,
	/\b(?:do not|never) touch yourself\b/,
];
const SELF_RELEASE = [/\byou (?:can|may) touch yourself\b/];

export function matchBodyPartCommand(content: string): BodyPartCommand | null {
	const text = normalize(content);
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
	return SUGGESTIONS.map((s) => ({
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

// --- Triggers ---------------------------------------------------------------------------
// Recording control phrases, and firing. See triggers.ts for the gates and why they differ
// from everything else.

const TRIGGER_START = [
	/\byour trigger (?:word|phrase) is (.+)$/,
	/\bthe trigger (?:word|phrase) is (.+)$/,
	/\byour (?:new )?trigger is (.+)$/,
	/\bwhen (?:i say|you hear) (.+)$/,
];
const TRIGGER_COMMIT = [/\bremember (?:the |this |that )?trigger\b/, /\bthe trigger is set\b/, /\block (?:it |that )?in\b/];
const TRIGGER_CANCEL = [/\b(?:forget|cancel|never mind|nevermind) (?:the |that |this )?trigger\b/];
// An instant drop, recorded into the trigger being planted (v0.90.0). Every form ends in trance or
// "under", never a bare "drop": "drop on your knees" is kneel, and must stay kneel.
// "under" alone, never "under the table": a following object makes it a place, not a trance.
const DROP_INTO = String.raw`(?:straight |right |back |deep |deeply |down )*(?:into (?:a )?(?:deep )?trance|under(?! (?:the|a|an|my|your|his|her|their|it|that|this|there)\b))`;
const TRIGGER_DROP = [
	new RegExp(String.raw`\byou (?:will |ll )?(?:drop|sink|fall|slip|go) ${DROP_INTO}\b`),
	new RegExp(String.raw`\b(?:it|this|that|this trigger|that trigger|the word|the words) (?:will )?(?:drops?|puts?|sends?|takes?) you ${DROP_INTO}\b`),
];

/** Strip the subject's own name out of a captured phrase.
 *
 * Needed because the name gate requires the name SOMEWHERE in the line, and the phrase is
 * captured to end-of-line — so "your trigger word is sleepy, Missy" would otherwise store
 * the trigger as "sleepy missy" and never fire when the hypnotist just says "sleepy". */
function cleanPhrase(raw: string): string {
	let phrase = raw.trim();
	for (const name of playerOwnNames()) {
		const n = normalize(String(name));
		if (!n) continue;
		phrase = phrase.replace(new RegExp(`\\b${escapeRegExp(n)}\\b`, "g"), " ");
	}
	return phrase.replace(/\s+/g, " ").trim();
}

/** Should this line be hidden from the subject entirely?
 *
 * While a trigger is being planted, the hypnotist's setup lines name the phrase and each
 * suggestion in open chat — so a subject reading along learns their own trigger word and
 * exactly what it does, which defeats the point. With the Awareness toggle on, those lines
 * never render: you know something is being given, not what.
 *
 * Only the installer's lines, only during setup, and only what's actually part of it —
 * ordinary conversation in the middle of a session still comes through. */
export function isTriggerSetupLine(sender: number, content: string): boolean {
	if (!getFeatures().suppressTriggerSetup) return false;
	if (!isSessionActiveWith(sender)) return false;
	// Covers the opening line too, which arrives before recording is technically running.
	// Scoped the same way handleSpokenLine is, and for the same reason: this decides whether
	// to HIDE the line from the subject, so reading another subject's clause here would hide a
	// line that was never part of our setup at all.
	// A person-watching compulsion is read whole, as handleSpokenLine reads it.
	if (personCondition(content) && mentionsAnyName(content, playerOwnNames())) return true;
	const line = scopeToAddressee(content, playerOwnNames(), otherRoomNames(sender)).text;
	if (line === null) return false;
	if (parseTriggerControl(line)) return true;
	if (!isRecording()) return false;
	return !!matchFeelReal(line) || !!matchSeeIllusion(line) || !!matchPhantomTouch(line) || !!matchSuggestion(line) || !!matchBodyPartCommand(line) || !!matchActivityCommand(line);
}

// Options the installer can speak while a trigger is being recorded (v0.87.0, design.md "Trigger
// Overhaul"). Worded the way someone would say it in a scene, not as settings — DW asked for these
// to sound as natural as possible.
//
// Matched against a light normalisation that KEEPS DIGITS: normalize() turns "lasts 2 hours" into
// "lasts hours". Apostrophes become spaces, so "you'll" is "you ll" and "it's" is "it s".
//
// Every pattern is anchored on the trigger itself ("this trigger", "it", "the word") or on who says
// it, never on a bare time or a bare "once". A recording is in progress when these are heard, and a
// line that is not an option is RECORDED as a suggestion — so "Missy, for the next hour you cannot
// move" has to stay a suggestion, not quietly become a lifespan. Checked BEFORE the start patterns,
// because "only when I say it exactly" contains TRIGGER_START's "when I say (.+)".
const OPT_SUBJ = String.raw`(?:this trigger|that trigger|the trigger|this word|that word|this phrase|that phrase|it)`;
/** What goes in front of an option's verb (v1.29.4, a player's report). Filler words may sit around
 * "will": "it will also last forever", "it still works every time", "it will always work every time".
 * And the trigger may go unsaid when "will" opens the line, with at most the name before it: "Missy, will
 * work every time, you hear me?". Not after you/I/we/she/he/they, so "you will stay for 2 hours" stays a
 * suggestion. The lookbehind keeps the name out of the match, so takeOptions does not cut it out. */
const OPT_FILL = String.raw`(?:(?:also|still|always|now|just|really|even|then|truly|definitely|surely) )*`;
const OPT_HEAD = String.raw`(?:\b${OPT_SUBJ} ${OPT_FILL}(?:will )?${OPT_FILL}|(?<=^(?!(?:you|i|we|she|he|they) )(?:[a-z]+ )?)${OPT_FILL}will ${OPT_FILL})`;
const OPT_YOU = String.raw`(?:you will|you ll|you)`;
const OPT_OBEY = String.raw`(?:obey|respond to|answer|react to)`;
const OPT_NUM = String.raw`(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty five|forty|fifty|sixty|ninety|half an?)`;
const OPT_UNIT = String.raw`(minutes?|mins?|hours?|hrs?|days?)`;
const NUMBER_WORDS: Record<string, number> = {
	a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
	ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, "forty five": 45, forty: 40,
	fifty: 50, sixty: 60, ninety: 90, "half a": 0.5, "half an": 0.5,
};
const UNIT_MS: Record<string, number> = { m: 60_000, h: 3_600_000, d: 86_400_000 };

const OPTION_PATTERNS: { pattern: RegExp; option: (m: RegExpExecArray) => TriggerOption | null }[] = [
	// Whole words only. First: the "only when I say it ..." family below would read these as
	// "only me" if they came later.
	...[
		String.raw`\bonly (?:when|if) (?:you hear |i say )?(?:it|the word|the words|the phrase|those words|that word|that phrase) (?:exactly|on its own|by itself|alone)\b`,
		String.raw`\bonly the (?:exact|whole) (?:word|words|phrase)\b`,
		String.raw`\b(?:exactly|precisely) as i say it\b`,
		String.raw`\b(?:it|the word|the words|the phrase) (?:has|have|needs?) to be (?:said )?(?:exactly|on its own|by itself|whole)\b`,
		String.raw`\bnot (?:as )?(?:a )?part of (?:another|other|a longer) words?\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "strict", value: true }) })),
	// Works once / every time.
	...[
		String.raw`${OPT_HEAD}(?:only )?works? (?:only )?(?:once|one time)\b`,
		String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) (?:only )?(?:once|one time)\b`,
		String.raw`\b(?:it is|it s|this is) (?:a )?one (?:time|shot|use)(?: only| trigger| thing)?\b`,
		String.raw`\bonce and then (?:it is |it s |it will be )?(?:gone|done|forgotten)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "once", value: true }) })),
	...[
		String.raw`${OPT_HEAD}works? every (?:single )?time\b`,
		String.raw`\b${OPT_YOU} ${OPT_OBEY} (?:it|this|that|this trigger|that trigger) every (?:single )?time\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "once", value: false }) })),
	// Holds while the item is on (v1.16.20, DW): an item compulsion only; applyRecordingOption says so
	// otherwise. "this trigger holds while you wear it", "it lasts until it comes off".
	...[
		String.raw`${OPT_HEAD}(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:wear|have) (?:it|them|that|the item)(?: on)?|(?:it|they|that|the item) (?:is|s|are|re|comes?|come|gets?|get) (?:off|removed|taken off)|(?:it|they|that|the item) (?:is|s|are|re|stays?|stay) on)\b`,
		// A garment taken off (v1.18.0): "this trigger holds while you are naked", "until you are
		// dressed again", "while it stays off", "until it goes back on".
		String.raw`${OPT_HEAD}(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:are|re|stay|remain) (?:naked|undressed|bare|stripped|nude|topless|bottomless|barefoot)|you (?:are|re|get) dressed(?: again)?|(?:it|they|that) (?:is|s|are|re|stays?|stay) off|(?:it|they|that) (?:goes?|go|is put|are put|comes?|come) back on)\b`,
		// A pose (v1.19.8, DW): "this trigger holds while you kneel", "while you stay like that",
		// "until you stand up", "as long as you stay on your knees".
		String.raw`${OPT_HEAD}(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:stay |remain |are |keep )?(?:kneel(?:ing)?|on your knees|on all fours|hogtied|like that|that way|like this|in that (?:pose|position)|in this (?:pose|position)|(?:with )?your (?:arms|hands|legs) (?:up|out|down|behind your back|spread|open|closed|together))|you (?:stand|get) up|you move(?: again)?|you change (?:your )?(?:pose|position))\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "whileWorn" }) })),
	// v1.19.4 (DW): "you cannot take it off", "you can't remove it", "you are unable to take it off".
	...[
		String.raw`\byou (?:cannot|can t|can not|cant|will not|won t|wont|are not able to|are unable to|may not|must not) (?:take (?:it|them|that) off|take off (?:it|them|that)|remove (?:it|them|that)|get (?:it|them|that) off|struggle out of (?:it|them|that))\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "noRemove" }) })),
	// Lifespan.
	...[
		String.raw`${OPT_HEAD}(?:only )?(?:lasts?|holds?|stays?|works?) (?:for )?(?:the next )?(?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
		String.raw`${OPT_HEAD}(?:fades?|wears? off|goes away|disappears?|ends?|expires?) (?:in|after) (?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
		String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) for (?:the next )?(?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
	].map((src) => ({ pattern: new RegExp(src), option: lifespanOption })),
	...[
		String.raw`${OPT_HEAD}(?:lasts?|stays?|holds?) forever\b`,
		String.raw`${OPT_HEAD}never (?:fades?|wears? off|goes away|ends?|expires?)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "lifespan", ms: 0 }) })),
	// Who may fire it. The subject's own setting still caps whatever is asked for here.
	...[
		String.raw`\b(?:anyone|anybody|everyone|whoever) (?:can|may|could) (?:use|say|fire) (?:it|this|that|this trigger|that trigger|the word|the words|those words)\b`,
		String.raw`\bwhoever says (?:it|this|that|the word|the words|those words)\b`,
		String.raw`\bno matter who says (?:it|this|that|the word|the words|those words)\b`,
		String.raw`\b${OPT_SUBJ} works for (?:anyone|anybody|everyone)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "scope", scope: "everyone" }) })),
	...[
		String.raw`\byour owner (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "scope", scope: "owner" }) })),
	...[
		String.raw`\byour (?:lovers?|partners?) (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "scope", scope: "lovers" }) })),
	...[
		String.raw`\byour friends? (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "scope", scope: "friends" }) })),
	...[
		String.raw`\bonly (?:i|me) (?:can|may|could) (?:use|say|fire) (?:it|this|that|this trigger|that trigger)\b`,
		String.raw`\b${OPT_SUBJ} (?:only )?works for me(?: alone| only)?\b`,
		String.raw`\bonly (?:from|in) my voice\b`,
		String.raw`\bonly (?:when|if) i say (?:it|this|that|the word|the words|those words)\b`,
	].map((src) => ({ pattern: new RegExp(src), option: (): TriggerOption => ({ kind: "scope", scope: "hypnotist" }) })),
];

function lifespanOption(m: RegExpExecArray): TriggerOption | null {
	const amount = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
	const ms = UNIT_MS[m[2][0]];
	if (!amount || !ms) return null;
	return { kind: "lifespan", ms: Math.round(amount * ms) };
}

/** The pure half of option parsing, exported for the suite. */
export function parseTriggerOption(content: string): TriggerOption | null {
	const text = content
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	if (!text) return null;
	for (const { pattern, option } of OPTION_PATTERNS) {
		const match = pattern.exec(text);
		if (match) return option(match);
	}
	return null;
}

// Words a trigger makes the subject say (v0.90.0, Build 5): "Missy, you will say 'I obey'", with an
// optional "three times" for a mantra. Read from the RAW line, not the normalised one — the words
// are spoken back exactly as the hypnotist typed them, capitals and punctuation included.
// "answer"/"reply"/"respond" count only with "with", so "you will answer my questions" stays
// conversation. Nothing-to-say objects ("say nothing", "not a word") are silence, not speech.
const SAY_RAW =
	/\byou(?:\s+will|\s*['‘’ʼ]ll)?\s+(?:say|repeat|recite|(?:answer|reply|respond)\s+with)(?:\s+(?:the\s+words|these\s+words|this))?\s*[,:]?\s+(.+?)\s*$/i;
/** The same clause on NORMALISED text, to split it off a start line. */
const SAY_NORM = /\byou (?:will |ll )?(?:say|repeat|recite|(?:answer|reply|respond) with)\b/;
const SAY_TIMES = /[\s,.;:]*\b(one|two|three|four|five|\d+)\s+times?[.!]*$|[\s,.;:]*\b(once|twice|thrice)[.!]*$/i;
const NOT_WORDS = /^(?:nothing|anything|a word|not a word|no more|another word|a thing|out loud|aloud)[.!]*$/i;

/** The words, and how many times, from a raw line — or null. Exported for the suite. */
export function parseSayClause(raw: string): { text: string; times: number } | null {
	const match = SAY_RAW.exec(raw);
	if (!match) return null;
	let text = match[1];
	let times = 1;
	const t = SAY_TIMES.exec(text);
	if (t) {
		const word = (t[1] ?? t[2]).toLowerCase();
		times = /^\d+$/.test(word) ? Number(word) : SAY_TIME_WORDS[word] ?? 1;
		text = text.slice(0, t.index);
	}
	// A trailing vocative ("..., Missy") is the name gate, not the words.
	for (const name of playerOwnNames()) {
		const n = String(name).trim();
		if (!n) continue;
		text = text.replace(new RegExp(`[,\\s]+${escapeRegExp(n)}[.!?]*$`, "i"), "");
	}
	// v1.53.1: punctuation after the closing quote ("say 'thank you'.") still unwraps the quote.
	text = text.trim().replace(/^["“'‘]\s*(.*?)\s*["”'’][.!?,;:]*$/s, "$1").trim();
	if (!text || NOT_WORDS.test(text)) return null;
	return { text, times: Math.max(1, Math.min(5, times)) };
}

// Delayed compulsions (trigger overhaul Build 6): a start line that names a CONDITION instead of a
// word. "Missy, five minutes after you wake, you will kneel" · "when Rei comes in, you will kneel"
// · "when I speak, you will say 'yes'". Matched on the digit-keeping normalisation the options use,
// since "5 minutes" must survive. Checked before TRIGGER_START, whose "when you hear (.+)" would
// otherwise read "when you hear Rei's voice" as a trigger word.
// v1.16.12 (DW 2026-11-22): "whenever" / "every time" / "each time" / "any time" start one too,
// and mean it works every time without being told (EVERY_LEAD).
const COND_LEAD = String.raw`(?:whenever|every time|each time|any time|when|as soon as|the moment|once)`;
const EVERY_LEAD = /^\s*(?:whenever|every time|each time|any time)\b/;
// v0.92.4 (DW, 2026-09-26: "after you wake" lines woke her instead of planting). These all plant
// now: "after you wake", "upon waking", "when you awaken", "once you are awake again". Not "on
// waking": "come on, you, wake up" would read as a condition.
const WAKE_VERB = String.raw`(?:you (?:wake(?: up)?|awaken|awake|are (?:wide )?awake(?: again)?|open your eyes|come out of (?:it|trance|the trance|this))|waking(?: up)?|awakening)`;
const WAKE_LEAD = String.raw`(?:${COND_LEAD}|(?:right |just |soon |straight )?after|upon)`;
const COND_WAKE_DELAY = new RegExp(String.raw`\b(?:in |exactly |about |some )?${OPT_NUM} ${OPT_UNIT} after ${WAKE_VERB}\b`);
const COND_WAKE_NOW = new RegExp(String.raw`\b${WAKE_LEAD} ${WAKE_VERB}\b`);
const COND_ARRIVE = new RegExp(
	String.raw`\b${COND_LEAD} ([a-z]+) (?:comes? (?:in|back|here)|arrives?|enters?|walks? in|joins? us|shows? up|gets? here)\b`,
);
const COND_SPEAK = new RegExp(
	String.raw`\b${COND_LEAD} ([a-z]+) (?:speaks?|talks?|says (?:anything|something)|speaks? to you|talks? to you)\b|\b(?:when|as soon as) you hear ([a-z]+) s voice\b`,
);

// "when anyone kisses you, ..." (v1.16.9): something done TO her with a BC activity. The verb list is
// compulsion-acts.ts's; the body part after "your" is not checked. "you" as the doer is no one.
// Clothing (v1.18.0) can also be said with no doer ("whenever you take your top off"): anyone.
const COND_ACTS = COMPULSION_ACTS.map((a) => ({
	key: a.key,
	re: new RegExp(String.raw`\b${COND_LEAD} (?!you\b)([a-z]+) ${a.phrase ?? `${a.verb} ${a.object ?? DEFAULT_ACT_OBJECT}`}\b`),
	anyone: a.anyonePhrase ? new RegExp(String.raw`\b${COND_LEAD} ${a.anyonePhrase}\b`) : null,
}));

/** What a condition line asks for, before the name is resolved against the room. `rest` is what
 * follows the clause ("you will kneel"), lower-cased; "" when the line ends at the clause. */
export type ParsedCondition = (
	| { fireOn: "wake"; delayMs: number; rest: string }
	| { fireOn: "arrive" | "speak"; who: string; rest: string }
	| { fireOn: "act"; who: string; act: string; rest: string }
	| { fireOn: "clock"; minute: number; rest: string }
) & { every?: true };

/** Does this line plant a compulsion that watches a person (arrival or speech)? */
function personCondition(content: string): boolean {
	const c = parseCondition(content);
	return !!c && c.fireOn !== "wake" && c.fireOn !== "clock";
}

/** The pure half, exported for the suite. */
export function parseCondition(content: string): ParsedCondition | null {
	// normalize, not a bare punctuation strip (v1.36.0): the strip turned "you can't move" into
	// "you can t move", which no suggestion matches, so every compulsion typed with a contraction
	// was refused. normalize expands them first, as every live line already is.
	const text = normalize(content);
	// v1.16.28: the clause must not follow a suggestion on the same line. "you feel nothing when I
	// touch you" is the numbing, not a "when I touch you" compulsion (it started one and swallowed
	// the next lines; found by the UI lab review). Whatever comes before the clause may be a name or
	// "listen", never something that would land on its own.
	const afterSuggestion = (m: RegExpExecArray) => {
		const before = text.slice(0, m.index).trim();
		return !!before && (isRecordableAction(before) || isDeepeningLine(before));
	};
	const after = (m: RegExpExecArray) =>
		text
			.slice(m.index + m[0].length)
			.replace(/^\s*(?:(?:and|then|so)\s+)*/, "")
			.trim();
	let m = COND_WAKE_DELAY.exec(text);
	if (m && !afterSuggestion(m)) {
		const option = lifespanOption(m);
		if (option?.kind !== "lifespan" || option.ms <= 0) return null;
		return { fireOn: "wake", delayMs: option.ms, rest: after(m) };
	}
	// "whenever …" means every time (v1.16.12).
	const every = (m: RegExpExecArray) => (EVERY_LEAD.test(m[0]) ? { every: true as const } : {});
	m = COND_WAKE_NOW.exec(text);
	if (m && !afterSuggestion(m)) return { fireOn: "wake", delayMs: 0, rest: after(m), ...every(m) };
	// A time of day on her clock (v1.49.0, clock.ts): "at 9pm, kneel", "every day at 9pm, kneel".
	const clock = parseClock(text);
	if (clock) {
		const cm = { index: clock.index, 0: text.slice(clock.index, clock.index + clock.length) } as unknown as RegExpExecArray;
		// "kneel at 9pm": the clause follows a suggestion, so it is not a compulsion start.
		if (!afterSuggestion(cm) && onlyNameBefore(text.slice(0, clock.index))) return { fireOn: "clock", minute: clock.minute, rest: after(cm), ...(clock.every ? { every: true as const } : {}) };
	}
	m = COND_ARRIVE.exec(text);
	if (m && !afterSuggestion(m)) return { fireOn: "arrive", who: m[1], rest: after(m), ...every(m) };
	m = COND_SPEAK.exec(text);
	if (m && !afterSuggestion(m)) return { fireOn: "speak", who: m[1] ?? m[2], rest: after(m), ...every(m) };
	for (const a of COND_ACTS) {
		m = a.re.exec(text);
		if (m && !afterSuggestion(m)) return { fireOn: "act", who: m[1], act: a.key, rest: after(m), ...every(m) };
		m = a.anyone?.exec(text) ?? null;
		if (m && !afterSuggestion(m)) return { fireOn: "act", who: "anyone", act: a.key, rest: after(m), ...every(m) };
	}
	return null;
}

/** Nothing before a clock clause but her name and a filler word or two (v1.49.0): "Missy, see you
 * tomorrow at 9pm" is chat, not a compulsion, and must not start a recording. */
function onlyNameBefore(before: string): boolean {
	let b = ` ${before} `;
	for (const n of playerOwnNames()) {
		const w = normalize(String(n));
		if (w) b = b.split(` ${w} `).join(" ");
	}
	// One word may be left: a name or nickname she goes by that ECHS does not know.
	return b.replace(/\b(?:listen|now|and|so|then|okay|ok|remember|from now on|good girl|good boy|pet)\b/g, " ").trim().split(" ").filter(Boolean).length <= 1;
}

/** A pause in a raw line: punctuation, a dash, or a joining "and" / "then". */
const PAUSE = /[,;:.!?]+\s*|\s[-–—]+\s|\s(?:and|then)\s/g;

/** Is this, on its own, something that would be recorded into a trigger? */
function isRecordableAction(text: string): boolean {
	return !!matchFeelReal(text) || !!matchSeeIllusion(text) || !!matchPhantomTouch(text) || !!matchActivityCommand(text) || !!matchSuggestion(text) || !!matchBodyPartCommand(text);
}

/** Split a start line's raw capture at the first pause after which an action follows. `start` is
 * the TRIGGER_START pattern that matched; it is run again on the raw, lower-cased line so the
 * capture keeps its punctuation. Returns null when there is no such pause. */
function splitStartAtAction(content: string, start: RegExp): { head: string; rest: string } | null {
	const raw = content.toLowerCase().replace(/[‘’ʼ]/g, "'");
	const m = start.exec(raw);
	if (!m) return null;
	const captured = m[1];
	PAUSE.lastIndex = 0;
	let p: RegExpExecArray | null;
	while ((p = PAUSE.exec(captured))) {
		const head = captured.slice(0, p.index).trim();
		const rest = captured.slice(p.index + p[0].length).replace(/^\s*(?:(?:and|then)\s+)*/, "").trim();
		// A deepening is split off too, though a trigger cannot hold one, so the phrase is not
		// polluted with it ("silver bell sink deeper") and the hypnotist is told why (v0.95.0).
		if (head && rest && (isRecordableAction(rest) || isDeepeningLine(rest))) return { head, rest };
	}
	return null;
}

export type TriggerControl =
	| { kind: "condition"; condition: ParsedCondition }
	| { kind: "say"; text: string; times: number }
	/** `drop` when the start line carried its own drop clause ("when you hear X, you will drop
	 * into trance"): the phrase is X, and the drop is recorded straight away. */
	/** `rest`: an action said on the same line after a pause ("when you hear X, kneel"), raw, to be
	 * recorded as if said on its own line (v0.92.0). */
	| { kind: "start"; phrase: string; drop?: boolean; say?: { text: string; times: number }; rest?: string }
	| { kind: "drop" }
	| { kind: "commit" }
	| { kind: "cancel" }
	| { kind: "option"; option: TriggerOption }
	| null;

/** The pure half of trigger-control parsing: text in, intent out. Split from the handler
 * so the phrase capture and name-stripping — the fiddly part — can be tested without a
 * live session, exactly like matchSuggestion. */
export function parseTriggerControl(content: string): TriggerControl {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return null;
	if (TRIGGER_CANCEL.some((p) => p.test(text))) return { kind: "cancel" };
	if (TRIGGER_COMMIT.some((p) => p.test(text))) return { kind: "commit" };
	// A condition first (v1.16.12): a line that starts a compulsion and also says "this trigger works
	// every time" is a compulsion with an option, not an option on nothing.
	const condition = parseCondition(content);
	if (condition) return { kind: "condition", condition };
	const option = parseTriggerOption(content);
	if (option) return { kind: "option", option };
	for (const pattern of TRIGGER_START) {
		const match = pattern.exec(text);
		if (!match) continue;
		// "when you hear sleepy time, you will drop into trance": the start pattern captures to the
		// end of the line, so the drop clause would become part of the phrase. Split it off.
		const captured = match[1];
		// "when you hear X, you will say Y": the same split, for words to say. The words come from
		// the RAW line, since they are spoken back verbatim.
		const sayAt = SAY_NORM.exec(captured);
		if (sayAt && sayAt.index > 0) {
			const say = parseSayClause(content);
			if (say) {
				const head = captured.slice(0, sayAt.index).replace(/(?:\s+(?:and|then|so))+\s*$/, "");
				return { kind: "start", phrase: cleanPhrase(head), say };
			}
		}
		for (const drop of TRIGGER_DROP) {
			const d = drop.exec(captured);
			if (d && d.index > 0) {
				// "...is ember glow and you will drop": the joining word is not part of the phrase.
				const head = captured.slice(0, d.index).replace(/(?:\s+(?:and|then|so))+\s*$/, "");
				return { kind: "start", phrase: cleanPhrase(head), drop: true };
			}
		}
		// Any other action said on the same line, after a PAUSE: "when you hear ember glow, touch
		// your breasts three times" (DW, 2026-09-26 — it planted the whole line as the word). Split
		// only where the hypnotist actually paused, so a phrase with no pause in it keeps its old
		// meaning. Read from the raw line: the pause marks and "3 times" live there.
		const split = splitStartAtAction(content, pattern);
		if (split) return { kind: "start", phrase: cleanPhrase(normalize(split.head)), rest: split.rest };
		return { kind: "start", phrase: cleanPhrase(captured) };
	}
	if (TRIGGER_DROP.some((p) => p.test(text))) return { kind: "drop" };
	if (SAY_NORM.test(text)) {
		const say = parseSayClause(content);
		if (say) return { kind: "say", ...say };
	}
	return null;
}

/** True while the rest of a condition line is being re-read as a suggestion to record. Firing is
 * skipped for that pass: the words after "when Rei comes in," are an instruction being planted,
 * not something said to the room that should set anything off. */
let rereadingRest = false;

/** What a line does in planting a trigger, read the way her client reads it (v1.26.0, for recording
 * a trigger set on the HYPNOTIST's client, trigger-sets.ts). `text` has her name already taken out.
 * `acts`: the line gives the trigger something to do. Null: not part of planting. Pure: nothing here
 * reads a session, a recording or the room. */
export type PlantingLine =
	| { kind: "start"; phrase: string; acts: boolean }
	| { kind: "condition"; person: boolean; acts: boolean }
	| { kind: "option" | "commit" | "cancel" }
	| { kind: "action" };
export function classifyPlantingLine(text: string): PlantingLine | null {
	const parsed = parseTriggerControl(text);
	if (parsed) {
		if (parsed.kind === "start") return { kind: "start", phrase: parsed.phrase, acts: !!(parsed.rest || parsed.drop || parsed.say) };
		if (parsed.kind === "condition") {
			const c = parsed.condition;
			return { kind: "condition", person: c.fireOn !== "wake", acts: !!takeOptions(c.rest, text).rest };
		}
		if (parsed.kind === "say" || parsed.kind === "drop") return { kind: "action" };
		return { kind: parsed.kind };
	}
	// Raw, as isTriggerSetupLine hands the same matchers the line.
	return normalize(text) && isRecordableAction(text) ? { kind: "action" } : null;
}

/** Options said inside a condition line ("…, this trigger works every time"), taken out of the rest
 * (normalised) and out of the raw line (words to say are read from it), and returned (v1.16.12). */
function takeOptions(rest: string, raw: string): { rest: string; raw: string; options: TriggerOption[] } {
	const options: TriggerOption[] = [];
	for (let guard = 0; guard < 5 && rest; guard++) {
		const found = OPTION_PATTERNS.map(({ pattern, option }) => ({ m: pattern.exec(rest), option })).find((x) => x.m);
		if (!found?.m) break;
		const opt = found.option(found.m);
		if (opt) options.push(opt);
		const words = found.m[0].trim().split(" ").filter(Boolean);
		if (words.length) raw = raw.replace(new RegExp(String.raw`(?:[\s,;:.!?-]*\b(?:and|then|so)\b)?[\s,;:.!?-]*${words.join(String.raw`[^a-z0-9]+`)}[\s,;:.!?-]*`, "i"), " ");
		rest = (rest.slice(0, found.m.index) + " " + rest.slice(found.m.index + found.m[0].length))
			.replace(/\s+/g, " ")
			.replace(/(?:\s*\b(?:and|then|so)\b)+\s*$/, "")
			.trim();
	}
	return { rest, raw, options };
}

/** Record what a condition line asks for (its rest) into the open recording: words to say from the
 * raw line, a drop, or anything else re-read through the ordinary paths. */
function recordRest(sender: number, rest: string, raw: string): void {
	const say = SAY_NORM.test(rest) ? parseSayClause(raw) : null;
	if (say) {
		const sayLine = recordAction(sayActionId(say.text, say.times));
		if (sayLine) tellPlayer(sayLine);
		return;
	}
	if (TRIGGER_DROP.some((p) => p.test(rest))) {
		const dropLine = recordAction(DROP_ACTION);
		if (dropLine) tellPlayer(dropLine);
		return;
	}
	rereadingRest = true;
	try {
		handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${rest}`);
	} finally {
		rereadingRest = false;
	}
}

/** A condition line said while a WORD trigger is being recorded (v1.16.13; DW, "sensitive"): a
 * reaction of that word. "Missy, whenever anyone gropes you, come for me" while "sensitive" is
 * recording: groping makes her come, every time, but only while "sensitive" holds her. The whole
 * reaction is one line; options in it are dropped (a reaction is every time, while the word is on). */
function handleReactionLine(sender: number, content: string, parsed: ParsedCondition): boolean {
	if (parsed.fireOn === "wake" || parsed.fireOn === "clock") return false;
	const watch = resolveWatch(parsed.who, sender);
	if (!watch) return false;
	const condition: TriggerCondition = { fireOn: parsed.fireOn, ...watch, ...(parsed.fireOn === "act" ? { act: parsed.act } : {}) };
	const taken = takeOptions(parsed.rest, content);
	if (!taken.rest) {
		tellHypnotist(sender, '[trigger] A reaction needs what they will do on the same line: "Missy, whenever anyone gropes you, come for me".');
		return true;
	}
	const from = recordedActionCount();
	recordRest(sender, taken.rest, taken.raw);
	const line = addReaction(condition, from);
	if (line) tellPlayer(line);
	else tellHypnotist(sender, "[trigger] Nothing after that could be kept as a reaction, so none was added.");
	return true;
}

/** "five minutes after you wake, you will kneel": begin recording a delayed compulsion, then
 * record what follows the clause through the ordinary paths, exactly as if said on its own line.
 *
 * A clause with nothing recordable after it ("when you wake up you will feel refreshed") is NOT a
 * compulsion: the recording is dropped and the hypnotist told. For a wake clause she now stays
 * under (v0.92.4; it used to wake her, since the line contains "wake"), unless the line ALSO says
 * to wake up. A person clause falls through, so it does what it always did. A clause alone on its
 * line ("when Rei comes in,") stays open for the lines that follow. */
function handleConditionStart(sender: number, content: string, parsed: ParsedCondition): boolean {
	// "when you wake up you will feel refreshed, now wake up": the line also wakes her, so it is a
	// wake-up with some patter, not a compulsion. Left to the wake handler, as before.
	if (parsed.fireOn === "wake" && parsed.rest && isWakeLine(parsed.rest)) return false;
	if (isRecording()) {
		// While a word is being recorded, a person condition is a reaction of it (v1.16.13).
		if (parsed.fireOn !== "wake" && parsed.fireOn !== "clock" && isRecordingWord()) return handleReactionLine(sender, content, parsed);
		tellHypnotist(sender, '[trigger] Finish the one you are setting up first: say "remember trigger" to keep it, or "forget the trigger".');
		return true;
	}
	let condition: TriggerCondition;
	if (parsed.fireOn === "wake") {
		condition = { fireOn: "wake", delayMs: Math.min(parsed.delayMs, MAX_WAKE_DELAY_MS) };
	} else if (parsed.fireOn === "clock") {
		condition = { fireOn: "clock", clockMinute: parsed.minute };
	} else {
		const watch = resolveWatch(parsed.who, sender);
		if (!watch) return false; // "when she comes in" names nobody we can watch for
		condition = { fireOn: parsed.fireOn, ...watch, ...(parsed.fireOn === "act" ? { act: parsed.act } : {}) };
	}
	// One answer per line (v1.16.33): a clause that already failed on this line is not tried again
	// by the second trigger-control pass in handleSpokenLine, which repeated every notice.
	if (conditionFailedOnLine) return false;
	// The hypnotist's notices are held while this runs; conditionStartHeld says which to send.
	let send: HeldNote[] | null = null;
	holdHypnotistNotes();
	try {
		return conditionStartHeld(sender, content, parsed, condition, (notes) => (send = notes));
	} finally {
		const left = takeHeldNotes();
		sendHeldNotes(send ?? left);
	}
}

/** Set when a compulsion clause on the line being read could not be kept; reset per spoken line. */
let conditionFailedOnLine = false;
/** Set when "nothing is being recorded" was already said for the line being read. */
let toldNotRecordingOnLine = false;

function conditionStartHeld(
	sender: number,
	content: string,
	parsed: ParsedCondition,
	condition: TriggerCondition,
	decide: (notes: HeldNote[]) => void,
): boolean {
	const character = roomCharacter(sender);
	const line = beginRecording(sender, nameOrNumber(character, sender), "", isTriggerInEffect, condition);
	if (!isRecording()) return true; // refused; the refusal is sent by the caller
	// Options said on the same line ("…, this trigger works every time") are applied and taken out of
	// what is recorded; "whenever …" is every time by itself (v1.16.12).
	const optionNotes: string[] = [];
	if (parsed.every) {
		const note = applyRecordingOption({ kind: "once", value: false });
		if (note) optionNotes.push(note);
	}
	const taken = takeOptions(parsed.rest, content);
	for (const opt of taken.options) {
		const note = applyRecordingOption(opt);
		if (note) optionNotes.push(note);
	}
	const raw = taken.raw;
	parsed = { ...parsed, rest: taken.rest };
	const tellLine = () => {
		if (line) tellPlayer(line);
		for (const n of optionNotes) tellPlayer(n);
	};
	if (!parsed.rest) {
		tellLine();
		return true;
	}
	const before = describeRecording();
	// Words to say come from the RAW line — they are spoken back verbatim.
	const say = SAY_NORM.test(parsed.rest) ? parseSayClause(raw) : null;
	if (say) {
		const sayLine = recordAction(sayActionId(say.text, say.times));
		tellLine();
		if (sayLine) tellPlayer(sayLine);
		return true;
	}
	if (TRIGGER_DROP.some((p) => p.test(parsed.rest))) {
		const dropLine = recordAction(DROP_ACTION);
		tellLine();
		if (dropLine) tellPlayer(dropLine);
		return true;
	}
	// Anything else: re-read with her name on the front, through every ordinary path, which records
	// rather than performs while a recording is open. What the re-read says is kept apart from the
	// "RECORDING..." and "Noted..." held so far.
	const heldBefore = takeHeldNotes();
	holdHypnotistNotes();
	rereadingRest = true;
	try {
		handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${parsed.rest}`);
		// The bondage picker's item, sent just ahead of this line (v1.35.0): its words alone mean
		// nothing here, so the held item is what gets recorded.
		recordHeldPick(sender, parsed.rest);
	} finally {
		rereadingRest = false;
	}
	const fromRest = takeHeldNotes();
	holdHypnotistNotes();
	if (describeRecording() === before) {
		cancelRecording();
		conditionFailedOnLine = true;
		// v1.16.33 (review F2): one answer. Dropped: "RECORDING..." and "Noted...", since nothing was
		// recorded. Kept: whatever the rest of the line said about itself (a refusal saying why).
		const unknown = `"${parsed.rest}" isn't something ECHS knows how to do, so no compulsion was set up.`;
		if (parsed.fireOn === "wake") {
			// v0.92.4: this used to fall through and WAKE her, since the line contains "wake". A
			// hypnotist planting something for after the trance does not mean "wake up now", and
			// losing the trance to a misheard suggestion is the worse failure. She stays under, and
			// the hypnotist is told both things (rule 5).
			const why = fromRest.length ? "So no compulsion was set up." : unknown;
			decide([...fromRest, { id: sender, text: `[trigger] ${why} They are still under; say "wake up" to wake them.` }]);
			return true;
		}
		const why = fromRest.length ? "So no compulsion was set up." : `${unknown} Pick what they do from Suggestions in the popup, or check a line with /echs match.`;
		decide([...fromRest, { id: sender, text: `[trigger] ${why}` }]);
		// Refused while recording: the line ends here, since read again live it is only refused again.
		// Unknown: it falls through, as before, for whatever else it may be (patter, a deepener).
		return fromRest.length > 0;
	}
	decide([...heldBefore, ...fromRest]);
	tellLine();
	return true;
}

/** Handle "your trigger word is X" / "remember trigger" / "forget the trigger".
 * Returns true if the line was one of these. */
/** "remember trigger", or a trigger option, with nothing being recorded (v1.16.33): once a line. */
function tellNotRecording(sender: number): void {
	if (toldNotRecordingOnLine) return;
	toldNotRecordingOnLine = true;
	tellHypnotist(sender, '[trigger] Nothing is being recorded right now, so that was not kept. Start one first: "your trigger word is ..." or "when anyone ... you, ...".');
}

function handleTriggerControl(sender: number, content: string): boolean {
	const parsed = parseTriggerControl(content);
	if (!parsed) return false;

	// Control phrases only work mid-trance, from our hypnotist, with our name — planting
	// something persistent shouldn't be reachable in ordinary conversation.
	if (!isSessionActiveWith(sender) || !mentionsAnyName(content, playerOwnNames())) return false;

	if (parsed.kind === "cancel") {
		if (isRecording()) {
			cancelRecording();
			tellPlayer("Whatever was being set aside comes apart again.");
		}
		return true;
	}
	if (parsed.kind === "option") {
		// Only meaningful mid-recording. Outside one the line falls through untouched — and it
		// is deliberately NOT re-read as a start phrase, or "only when I say it" would begin
		// recording a trigger called "it".
		const message = applyRecordingOption(parsed.option);
		if (message === null) {
			// v1.16.33 (review F2): said with nothing recording, it got no answer, so the hypnotist
			// thought it was kept. It still falls through (above), and is answered only when the line
			// names a trigger: "it will last ten minutes" may be patter about anything.
			if (!isRecording() && /\b(?:this|that|the) trigger\b/.test(normalize(content))) tellNotRecording(sender);
			return false;
		}
		tellPlayer(message);
		return true;
	}
	if (parsed.kind === "condition") return handleConditionStart(sender, content, parsed.condition);
	if (parsed.kind === "say") {
		// Outside a recording it is said for her now (v1.41.0), from her hypnotist in a trance; from
		// anyone else the line falls through to be read as whatever else it might be.
		if (!isRecording()) return sayNowForSubject(sender, content, parsed.text, parsed.times);
		const line = recordAction(sayActionId(parsed.text, parsed.times));
		if (line) tellPlayer(line);
		return true;
	}
	if (parsed.kind === "drop") {
		// Only mid-recording; otherwise the line is not ours and falls through.
		if (!isRecording()) return false;
		const line = recordAction(DROP_ACTION);
		if (line) tellPlayer(line);
		return true;
	}
	if (parsed.kind === "commit") {
		if (!isRecording()) {
			tellNotRecording(sender);
			return true;
		}
		const message = commitRecording(isTriggerInEffect);
		if (message) tellPlayer(message);
		return true;
	}
	// A start phrase while already recording RENAMES in place, keeping the actions; otherwise it
	// begins a new recording. Both re-check phrase uniqueness, and both are handed isTriggerInEffect
	// so a colliding trigger that is currently holding her can be refused — that check lives here.
	const character = roomCharacter(sender);
	if (isRecording()) {
		renameRecording(sender, parsed.phrase, isTriggerInEffect);
	} else {
		const line = beginRecording(sender, nameOrNumber(character, sender), parsed.phrase, isTriggerInEffect);
		if (line) tellPlayer(line);
	}
	// An action after a pause on the same line: re-read it with her name, through the ordinary
	// paths, which record rather than perform while a recording is open. Firing is suppressed for
	// that pass, as for a compulsion's rest (rereadingRest).
	if (parsed.rest && isRecording()) {
		rereadingRest = true;
		try {
			handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${parsed.rest}`);
		} finally {
			rereadingRest = false;
		}
	}
	// The drop clause said on the same line, recorded only if the recording actually began.
	if (parsed.drop && isRecording()) {
		const dropLine = recordAction(DROP_ACTION);
		if (dropLine) tellPlayer(dropLine);
	}
	if (parsed.say && isRecording()) {
		const sayLine = recordAction(sayActionId(parsed.say.text, parsed.say.times));
		if (sayLine) tellPlayer(sayLine);
	}
	return true;
}

/** Run a trigger's stored actions. Each one re-checks its own permission NOW, not when the
 * trigger was planted — revoking a permission has to disarm that part of every trigger. */
// Pacing a fired trigger's actions (DW, 2026-09-13). A trigger used to apply everything in one
// synchronous tick, so a multi-action trigger read as a pile-up — the body did them all at once.
// Now each action lands on its own jittered tick. 1.2s-2.0s per step: about as long as clicking
// an activity in BC takes, so it reads as a body doing something rather than a list draining;
// jittered so it is not a metronome. (This paces actions WITHIN a fired trigger; pacing successive
// LIVE commands is a separate, still-unbuilt piece — see design.md's "Commanded Activities —
// pacing".)
// (The step lengths, TRIGGER_STEP_BASE_MS and _JITTER_MS, live in voice-common.ts.)

/** Apply an ordered list of trigger steps, one per paced tick. The first runs immediately so the
 * trigger feels responsive; the rest drain through a keyed timer, so a safeword / wake / hard
 * floor cancels a half-drained sequence (endSession and totalStop both call clearAllTimers)
 * rather than leaving it running against a subject who is no longer under. Re-firing restarts it —
 * scheduleTimer replaces by key, so one trigger can never stack two drains. */
function drainKey(trigger: Trigger): string {
	return `trigger-drain:${trigger.installedBy}:${trigger.key}`;
}

function drainTriggerSteps(trigger: Trigger, steps: (() => void)[]): void {
	if (!steps.length) return;
	steps[0]();
	if (steps.length === 1) return;
	const key = drainKey(trigger);
	let i = 1;
	const tick = () => {
		steps[i++]();
		if (i < steps.length) scheduleTimer(key, TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick);
	};
	scheduleTimer(key, TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick);
}

/** The drop half of a firing trigger (v0.90.0, design.md "Trigger Overhaul", decision 10).
 *
 * Her setting is read NOW, not at planting: turning drops off disarms every drop trigger already
 * in her, the same way revoking a permission disarms that action (gate 2 in triggers.ts). Who may
 * drop her is session.ts's attempt gate; the trigger's own scope was already checked to get here.
 *
 * Depth is the trigger's strength, both halves — except a chemically seeded trigger, whose earned
 * half is 0. Earned depth gates planting, carrying and the illusion; a drop must not turn arousal
 * spent on planting a trigger into earned depth later (rule 4).
 *
 * The speaker is told why a drop did not take, since they cannot see her side (rule 5). */
function fireDrop(trigger: Trigger, speaker: number, strength: number): void {
	const mode = getDropMode();
	if (mode === "off") {
		log(`trigger "${trigger.phrase}": drop refused, drop triggers are off`);
		tellHypnotist(speaker, "[trigger] The drop did not take — they have not allowed drop triggers.");
		tellPlayer("Something pulls at you, toward trance, and lets go.");
		return;
	}
	const refusal = dropIntoTrance(speaker, strength, trigger.plantedChemical ? 0 : strength);
	if (refusal) {
		log(`trigger "${trigger.phrase}": drop refused — ${refusal}`);
		tellHypnotist(speaker, `[trigger] The drop did not take — ${refusal}.`);
		return;
	}
	// Her "one time" is a ceiling applied at firing too: a trigger planted while she allowed
	// unlimited drops is used up by its next drop once she has lowered it.
	if (mode === "once") trigger.oneShot = true;
	tellHypnotist(speaker, `[trigger] They drop straight into trance (${tierLabel(tierOf(strength))}).`);
}

// --- speaking for the subject (v0.90.0, Build 5) ----------------------------------------------
//
// Two runaway risks, both real. A subject whose own triggers are self-firing could plant a line
// containing their own trigger word and fire it forever; and two subjects whose triggers speak each
// other's words would ping-pong across the room. So: our own forced lines never fire our own
// triggers (FORCED_ECHOES, consumed when the server echoes the line back), and no more than
// FORCED_LINE_CAP forced lines go out per FORCED_WINDOW_MS whatever caused them.
const FORCED_LINE_CAP = 6;
const FORCED_WINDOW_MS = 60_000;
let forcedLineTimes: number[] = [];
let forcedCapNoticeAt = 0;
const FORCED_ECHOES: string[] = [];

/** Is this line, from us, one a trigger made us say? Consumes the match. Exported for the suite. */
export function isForcedEcho(sender: number, content: string): boolean {
	if (sender !== Player?.MemberNumber) return false;
	const text = normalize(content);
	const i = FORCED_ECHOES.indexOf(text);
	if (i < 0) return false;
	FORCED_ECHOES.splice(i, 1);
	return true;
}

/** Say `text` aloud as the subject, through BC's own chat path — so a gag garbles it (BC's
 * SpeechTransformProcess, applied in ChatRoomGenerateChatRoomChatMessage, verified R132) and an
 * owner's BlockTalk rule or forbidden word stops it. Our own trance silence does not: that stops
 * the subject speaking of their own accord, and this is the hypnotist speaking through them. */
function speakForSubject(text: string): void {
	if (!getFeatures().forcedSpeech || !getFeatures().hypnoEnabled) {
		log("forced speech dropped mid-pace — permission revoked");
		return;
	}
	if (typeof ChatRoomSendChatMessage !== "function" || !ServerPlayerIsInChatRoom?.()) return;
	const now = Date.now();
	forcedLineTimes = forcedLineTimes.filter((t) => now - t < FORCED_WINDOW_MS);
	if (forcedLineTimes.length >= FORCED_LINE_CAP) {
		log(`forced speech held back — ${FORCED_LINE_CAP} lines in the last minute`);
		// Said once per window, not per held line — rule 5 without flooding the log it protects.
		if (now - forcedCapNoticeAt > FORCED_WINDOW_MS) {
			forcedCapNoticeAt = now;
			tellPlayer("(ECHS held back a triggered line: too many in one minute, to stop a loop.)");
		}
		return;
	}
	forcedLineTimes.push(now);
	FORCED_ECHOES.push(normalize(text));
	if (FORCED_ECHOES.length > 20) FORCED_ECHOES.shift();
	const sent = withForcedSpeech(() => ChatRoomSendChatMessage(text));
	if (sent === false) {
		// BC refused it: an owner rule, or a forbidden word. Not ours to override.
		FORCED_ECHOES.pop();
		forcedLineTimes.pop(); // nothing went out, so nothing counts toward the cap
		log("forced speech refused by BC (owner rule or forbidden word)");
		tellPlayer("The words rise in you, but something stronger holds them back.");
		return;
	}
	log(`spoke for the subject: ${text}`);
}

// --- delayed compulsions: firing (Build 6) ---------------------------------------------------------
//
// A compulsion is post-hypnotic by definition: none fires while she is under. It fires AS ITS
// INSTALLER — they set the condition, so it is their trigger going off, whoever walked in or spoke.
// Scope is not asked (nobody said anything to fire it); every action still re-checks its own
// permission and the trigger's strength in fireTrigger, as every trigger does.

/** Arrival, speech or an activity: fire whatever this member's arrival, voice or touch was waiting
 * for. An activity compulsion rests ACT_REST_MS after it fires (v1.16.9), so one that answers a
 * kiss with a kiss can't ping-pong between two clients, nor a run of clicks fire it ten times. */
const ACT_REST_MS = 15_000;
const actFiredAt = new Map<string, number>();
/** Who last set off each arrival, speech or activity compulsion (v1.16.10): they may release it
 * while it holds her. In memory only; after a reload only the planter can. */
const compulsionSetOffBy = new Map<string, number>();
function fireEventCompulsions(event: "arrive" | "speak" | "act", member: number, activity = ""): void {
	// A compulsion is post-hypnotic and waits for her to be awake; a reaction (v1.16.13) works while
	// its word holds her, in or out of trance, as the word itself does.
	const under = isHypnotized();
	const now = Date.now();
	const due = compulsionsFor(event, member, activity, isTriggerInEffect)
		.filter((t) => !under || !!t.gate)
		.filter((t) => event !== "act" || now - (actFiredAt.get(t.key) ?? -Infinity) >= ACT_REST_MS);
	for (const t of due) {
		const slot = event === "act" ? eventSlot(activity) : null;
		// Held while worn (v1.16.20): what to watch. One already holding follows the new item rather
		// than fire again on top of itself (a gag swapped for another).
		// A garment taken off (v1.18.0) holds while its slot stays empty.
		const off = activity.startsWith("off:");
		// A pose (v1.19.8) holds while she stays in the pose that set it off.
		const poseState = /^pose:(.+)$/.exec(activity)?.[1];
		const hold =
			t.whileWorn && slot
				? { group: slot, asset: off ? "" : wornAssetName(slot), ...(activity.startsWith("lock:") ? { lock: true as const } : {}), ...(off ? { off: true as const } : {}) }
				: t.whileWorn && poseState && poseState !== "changed"
					? { group: "", asset: "", pose: poseState }
					: null;
		if (hold && t.wornHold && isTriggerInEffect(t)) {
			t.wornHold = hold;
			updateTriggers();
			continue;
		}
		if (event === "act") actFiredAt.set(t.key, now);
		// Her own undressing (v1.18.0) never makes her the one who may release it.
		if (member !== Player?.MemberNumber) compulsionSetOffBy.set(t.key, member);
		log(`compulsion (${event}) set off by ${member}`);
		if (hold) {
			t.wornHold = hold;
			startWornRepeats(t.key, now);
			updateTriggers();
		}
		fireTrigger(t, t.installedBy);
	}
}

/** A BC activity aimed at her (v1.16.9), from the message handler in installCompulsions: may be
 * what a "when anyone kisses you" compulsion waits for. */
export function noteActivity(member: number, activity: string): void {
	// Someone she blocked sets nothing off (v1.17.0).
	if (accessLevelOf(member) === "blocked") return;
	try {
		fireEventCompulsions("act", member, activity);
	} catch (err) {
		warn("activity compulsion failed:", err);
	}
}

/** Someone entered the room — main.ts, from BC's "ServerEnter" action message (R132: sent with
 * the arriving member as Sender, after ChatRoomSyncMemberJoin has put them in the room). */
export function noteArrival(member: number): void {
	if (accessLevelOf(member) === "blocked") return;
	try {
		fireEventCompulsions("arrive", member);
	} catch (err) {
		warn("arrival compulsion failed:", err);
	}
}

const COMPULSION_POLL_MS = 5_000;
let compulsionPoll: ReturnType<typeof setInterval> | null = null;

// --- delay chains: running (v1.43.0; DW 2026-12-11, job7) ---------------------------------------
//
// A trigger's later steps (Trigger.then) fire one after another, each a set wait after the one
// before. The wait is a COUNTDOWN, not a due time: it only goes down while she is in a room and not
// in another hypnotist's trance (decisions 1 and 6), so being offline pauses it and nothing piles up
// at login. Saved once a minute and at each step, so a reload is at most a minute late, never early.
//
// Each later step fires as a VIEW of its trigger (stepView): the same record with that step's actions
// and its own key ("bell#2"), so its hold has its own timer and lets go on its own, apart from step
// 1's. Fired as the planter, through fireTrigger, so every gate still applies (permission, strength,
// her blacklist, bondage).

/** A step view's trigger. Views are made fresh; the map only lets a hold find its owner. */
const stepParents = new WeakMap<Trigger, Trigger>();

/** Step `n` of a chain as a trigger of its own (n >= 2; step 1 is the trigger itself). */
function stepView(t: Trigger, n: number): Trigger {
	const st = t.then![n - 2];
	const v: Trigger = { ...t, key: `${t.key}#${n}`, actions: st.actions };
	for (const k of ["then", "chainRun", "chainKeep", "oneShot", "spent", "holdMs", "whileWorn", "noRemove", "wornHold"] as const) delete v[k];
	if (st.holdMs) v.holdMs = st.holdMs;
	stepParents.set(v, t);
	return v;
}

function stepViews(t: Trigger): Trigger[] {
	return (t.then ?? []).map((_, i) => stepView(t, i + 2));
}

/** Everything that can hold her: every trigger and every chain step. */
function holdables(): Trigger[] {
	return listTriggers().flatMap((t) => [t, ...stepViews(t)]);
}

function ownerOf(t: Trigger): Trigger {
	return stepParents.get(t) ?? t;
}

/** A used-up one-shot goes once its chain has ended and nothing of it holds her. */
function sweepSpent(t: Trigger): void {
	if (!t.spent || t.chainRun || isTriggerInEffect(t)) return;
	if (forgetTrigger(t.key) > 0) log(`one-shot trigger "${t.phrase || t.key}" let go and is gone`);
}

function startChain(t: Trigger): void {
	const inSession = isSessionActiveWith(t.installedBy) && !t.chainKeep;
	t.chainRun = { next: 1, leftMs: t.then![0].waitMs, ...(inSession ? { session: t.installedBy } : {}) };
	if (inSession) chainStarts.set(t.key, appliedStamp());
	else chainStarts.delete(t.key);
	keptByCarry.delete(t.key);
	updateTriggers();
	log(`chain on "${t.phrase || t.key}" started: ${t.then!.length} later step(s)${inSession ? ", ends with this trance" : ""}`);
}

/** End a chain on its way. True if one was running. */
function stopChain(t: Trigger): boolean {
	if (!t.chainRun) return false;
	delete t.chainRun;
	updateTriggers();
	log(`chain on "${t.phrase || t.key}" stopped`);
	return true;
}

/** The longest gap between two polls that still counts in full (v1.43.1). A browser slows the timers
 * of a tab not on screen, so polls 5 s apart can come a minute apart; v1.43.0 counted at most 10 s
 * of each gap and every step came minutes late (DW, live: 4 and 3 minute waits each a minute over).
 * Offline needs no cap: logging out reloads the page or leaves the room, and both stop the count.
 * The cap is only for a computer that slept with the room open. */
const CHAIN_GAP_MAX_MS = 5 * 60_000;
let lastChainTick = 0;
let chainSavedAt = 0;

/** Count every running chain down and fire the steps whose wait is over. `elapsed` is for the suites
 * (how much time to count); live, it is the time since the last poll, up to CHAIN_GAP_MAX_MS (a slept
 * computer counts no more than that). Returns how many steps fired. */
export function tickChains(now: number = Date.now(), elapsed?: number): number {
	const delta = elapsed ?? (lastChainTick ? Math.max(0, Math.min(now - lastChainTick, CHAIN_GAP_MAX_MS)) : 0);
	lastChainTick = now;
	const running = listTriggers().filter((t) => t.chainRun);
	if (!running.length) return 0;
	if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return 0;
	if (!triggersArmed()) return 0;
	let fired = 0;
	for (const t of running) {
		const run = t.chainRun!;
		// Another hypnotist's trance pauses it (decision 6); its planter's does not.
		if (isHypnotized() && !isSessionActiveWith(t.installedBy)) continue;
		if (isExpired(t)) {
			stopChain(t);
			sweepSpent(t);
			continue;
		}
		run.leftMs -= delta;
		if (run.leftMs > 0) continue;
		const n = run.next;
		if (n < t.then!.length) {
			run.next = n + 1;
			// The few seconds this step came late come off the next wait (v1.43.1), so steps do not drift
			// later one poll at a time; never more than one poll, so a slept computer fires one step.
			run.leftMs = t.then![n].waitMs + Math.max(run.leftMs, -COMPULSION_POLL_MS);
		} else delete t.chainRun;
		updateTriggers();
		chainSavedAt = now;
		log(`chain on "${t.phrase || t.key}": step ${n + 1} of ${t.then!.length + 1}`);
		fireTrigger(stepView(t, n + 1), t.installedBy);
		fired++;
		if (!t.chainRun) sweepSpent(t);
	}
	if (now - chainSavedAt >= 60_000) {
		chainSavedAt = now;
		updateTriggers();
	}
	return fired;
}

// A chain started in its planter's trance ends with that trance, unless planted "even after you
// wake" (decision 5). The holds its steps took then were taken in the trance, so the wake ends them.
onWake((hypnotistId) => {
	// What the carry phrases look at belongs to the trance that just ended (v1.47.0).
	chainStarts.clear();
	keptByCarry.clear();
	if (hypnotistId == null) return;
	for (const t of listTriggers().filter((x) => x.chainRun?.session === hypnotistId)) {
		stopChain(t);
		sweepSpent(t);
	}
});

// The safeword ends every chain (rule 2; decision 4).
onTotalStop(() => {
	const running = listTriggers().filter((t) => t.chainRun);
	for (const t of running) {
		delete t.chainRun;
		if (t.spent) forgetTrigger(t.key);
	}
	if (running.length) {
		updateTriggers();
		log(`total stop ended ${running.length} chain(s)`);
	}
});

/** A line with chain words, from whoever is setting up a trigger (or starting one with this line):
 * the line before the first step phrase is read as it always was, then each step is opened and its
 * words recorded into it. "for 10 minutes" sets how long a step holds; "even after you wake" keeps a
 * chain going past the trance it starts in. False when the line has none of these. */
function handleChainLine(sender: number, content: string): boolean {
	if (!isSessionActiveWith(sender) || !mentionsAnyName(content, playerOwnNames())) return false;
	const kept = takeKeep(content);
	const split = splitChainLine(kept.text);
	const first = takeHold(split.first);
	if (!split.steps.length && !kept.keep && !first.holdMs) return false;
	const mine = recordingBy() === sender;
	const control = !isRecording() ? parseTriggerControl(first.text) : null;
	const starts = control?.kind === "start" || control?.kind === "condition";
	if (!mine && !starts) {
		// Said with nothing being set up: read as it always was, and the hypnotist told why it did
		// not wait (rule 5). "for 10 minutes" alone is ordinary patter and says nothing.
		if (split.steps.length && !isRecording())
			tellHypnotist(sender, '[trigger] "… minutes later" only waits inside a trigger you are setting up: say the steps before "remember trigger". This line was read as it is.');
		return false;
	}
	const names = playerOwnNames().map((n) => normalize(n));
	const said = normalize(first.text).split(" ").filter((w) => w && !names.includes(w));
	if (said.length) handleSpokenLine(sender, first.text);
	if (recordingBy() !== sender) return true; // refused; the refusal said why
	if (kept.keep) setRecordingKeep();
	if (first.holdMs) setRecordingHold(first.holdMs);
	const big = isBigPlanter(sender);
	for (const step of split.steps) {
		if (openRecordingStep(step.waitMs, big)) break;
		const n = currentStepNumber();
		const h = takeHold(step.text);
		if (h.text) {
			rereadingRest = true;
			try {
				handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${h.text}`);
			} finally {
				rereadingRest = false;
			}
		}
		if (dropEmptyStep()) {
			tellHypnotist(sender, h.text ? `[trigger] Step ${n} was not added: nothing in "${h.text}" could be recorded.` : `[trigger] Step ${n} was not added: say what they do after the wait.`);
			continue;
		}
		if (h.holdMs) setRecordingHold(h.holdMs);
	}
	if (kept.keep && !split.steps.length) tellHypnotist(sender, "[trigger] Noted: a chain in this trigger keeps going after they wake.");
	return true;
}

/** Wake compulsions whose time has come, fired. Waits while she is under (a new trance started
 * first) and while she is not in a room — due is "at or after", and the clock never stops. */
export function checkDueCompulsions(now: number = Date.now()): number {
	// Clock compulsions (v1.49.0) whose hour has slipped past while she was away are dealt with
	// first, in or out of a room, so a missed one-time one goes even if she never comes back in time.
	const fired = checkClockCompulsions(now);
	if (isHypnotized()) return fired;
	if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return fired;
	const due = dueCompulsions(now);
	for (const t of due) {
		// An every-time compulsion goes back to waiting for the next wake; a one-time one is used
		// up by fireTrigger (markSpent). Cleared first so a throw below cannot fire it twice.
		if (!t.oneShot) {
			t.dueAt = undefined;
			updateTriggers();
		}
		log(`compulsion due: ${describeCondition(t)}`);
		fireTrigger(t, t.installedBy);
	}
	return due.length + fired;
}

/** Clock compulsions (v1.49.0, clock.ts; DW: her clock, up to an hour late, else skipped that day).
 * A due one fires only while she is in a room and not in a trance, like a wake compulsion; one more
 * than an hour past its time is skipped: a one-time one is used up, an every-day one waits for
 * tomorrow. Returns how many fired. */
function checkClockCompulsions(now: number): number {
	const inRoom = typeof ServerPlayerIsInChatRoom !== "function" || ServerPlayerIsInChatRoom();
	let fired = 0;
	let changed = false;
	for (const t of listTriggers().filter((x) => x.fireOn === "clock" && x.clockMinute !== undefined && !x.spent)) {
		const st = clockState(t.clockMinute!, t.clockFrom ?? t.installedAt, now);
		if (st.kind === "wait") continue;
		if (st.kind === "missed") {
			log(`clock compulsion at ${describeClock(t.clockMinute!)} missed (more than an hour late)`);
			if (t.oneShot) forgetTrigger(t.key);
			else t.clockFrom = st.slot;
			changed = true;
			continue;
		}
		if (!inRoom || isHypnotized() || !triggerCanFire(t)) continue;
		t.clockFrom = st.slot;
		changed = true;
		log(`compulsion due: ${describeCondition(t)}`);
		fireTrigger(t, t.installedBy);
		fired++;
	}
	if (changed) updateTriggers();
	return fired;
}

/** An item put on her, or a lock added to one, as an item event for actMatches (v1.16.15), or
 * null. R134: ChatRoomPublishAction sends Type "Action" with Content "ActionUse" (an item added),
 * "ActionSwap" (one replaced) or "ActionAddLock", naming her as the target, the new asset as
 * NextAsset and the slot as the focus group; BC's metadata extractor turns those into
 * TargetMemberNumber, Assets.NextAsset and GroupName. "ActionUse" is also sent for an item that is
 * only used, never worn (a feather, a remote: Dialog.js, `!ClickItem.Asset.Wear`), so those are
 * left out. Her own items on herself are left out by compulsionsFor. Exported for the tests. */
export function itemEventOf(data: any, metadata: any): string | null {
	return itemEventsOf(data, metadata)[0] ?? null;
}

/** Every item event one message makes (v1.16.19): the slot's own, then a kind when it is one
 * (chaste, a vibe). An item's effects can come from its asset or from the option it was put on
 * with, so both the asset and the item now worn in that slot are asked. BC sends the item update
 * before the chat line (ChatRoomPublishAction: ChatRoomCharacterItemUpdate, then ServerSend), so
 * the worn item is already there. */
export function itemEventsOf(data: any, metadata: any): string[] {
	if (data?.Type !== "Action" || metadata?.TargetMemberNumber !== Player?.MemberNumber) return [];
	if (data.Content === "ActionAddLock") {
		const group = metadata?.GroupName;
		return typeof group === "string" ? [lockEvent(group)] : [];
	}
	if (data.Content !== "ActionUse" && data.Content !== "ActionSwap") return [];
	const next = metadata?.Assets?.NextAsset;
	if (!next || next.Wear === false) return [];
	const group = next.Group?.Name ?? metadata?.GroupName;
	if (typeof group !== "string") return [];
	const events = [itemEvent(group)];
	const has = (effect: string) => itemHasEffect(next, group, effect);
	const chaste = has("Chaste") || has("BreastChaste") || has("ButtChaste");
	if (chaste) events.push(kindEvent(KIND_CHASTE, group));
	// R134 ItemVulva: dildos carry FillVulva, eggs and vibes UseRemote, Ben Wa balls and wands
	// neither; cages carry Chaste, cockrings CanEdge. So: in the vulva slot, not chaste, and filling,
	// remote-run or named as a toy.
	if (group === "ItemVulva" && !chaste && (has("FillVulva") || has("UseRemote") || /vib|egg|dildo|benwa|wand/i.test(String(next.Name ?? "")))) {
		events.push(kindEvent(KIND_VIBE, group));
	}
	return events;
}

/** Does this asset, or the item of it she now wears in `group`, carry `effect`? */
function itemHasEffect(asset: any, group: string, effect: string): boolean {
	if (Array.isArray(asset?.Effect) && asset.Effect.includes(effect)) return true;
	try {
		const worn = typeof InventoryGet === "function" ? InventoryGet(Player, group) : null;
		if (!worn || worn.Asset?.Name !== asset?.Name) return false;
		if (typeof InventoryItemHasEffect === "function") return !!InventoryItemHasEffect(worn, effect);
		return [...(worn.Property?.Effect ?? []), ...(worn.Asset?.Effect ?? [])].includes(effect);
	} catch {
		return false;
	}
}

// --- Held while worn (v1.16.20, DW 2026-11-23) ------------------------------------------------
// An item compulsion planted with "this trigger holds while you wear it" holds until the item comes
// off: polled, not read from BC's removal message, so struggling out, a key, or another add-on
// taking it off are seen too. Meanwhile its arousal and orgasm repeat, slowing down (v1.16.21). The
// release words and the safeword end it as they end any hold; the poll then forgets the watch.

/** The gaps between repeats while worn, in minutes; the last one then repeats for as long as it is
 * worn. v1.16.21 (DW, after a review said every 2 minutes would be spammy): arousal 2, 2, 2, 5,
 * then every 10; an orgasm shows in the room each time, so it is slower: 5, 10, then every 20. */
export const WORN_REPEAT_MINUTES = { arousal: [2, 2, 2, 5, 10], orgasm: [5, 10, 20] } as const;
export type WornRepeatKind = keyof typeof WORN_REPEAT_MINUTES;

/** How long after repeat `n` (0 = the firing) the next one comes. Exported for the tests. */
export function wornRepeatGapMs(kind: WornRepeatKind, n: number): number {
	const gaps = WORN_REPEAT_MINUTES[kind];
	return gaps[Math.min(n, gaps.length - 1)] * 60_000;
}

/** Per held trigger and kind: when it last happened and how many repeats so far. In memory: a reload
 * starts the slow-down again from the top, which is the gentle side. */
const wornRepeats = new Map<string, Record<WornRepeatKind, { at: number; n: number }>>();
function startWornRepeats(key: string, now: number): void {
	wornRepeats.set(key, { arousal: { at: now, n: 0 }, orgasm: { at: now, n: 0 } });
}

/** Which of a trigger's actions repeat while worn (DW: arousal and orgasm, not undressing), and as
 * which kind; null for one that doesn't. */
export function wornRepeatKind(id: string): WornRepeatKind | null {
	if (id.startsWith("arousal-")) return "arousal";
	// A phantom touch comes back with the arousal (v1.19.0), as the ideas doc asked.
	if (id.startsWith(PHANTOM_PREFIX)) return "arousal";
	if (id === "orgasm-force") return "orgasm";
	return null;
}
export function repeatsWhileWorn(id: string): boolean {
	return wornRepeatKind(id) !== null;
}

/** The item she wears in a slot, by name, or "". */
function wornAssetName(group: string): string {
	try {
		return String((typeof InventoryGet === "function" ? InventoryGet(Player, group) : null)?.Asset?.Name ?? "");
	} catch {
		return "";
	}
}

/** Is what this hold waits on still on her? An empty asset name (not readable when it fired) means
 * anything in that slot. */
function wornStillOn(hold: NonNullable<Trigger["wornHold"]>): boolean {
	// A pose (v1.19.8): holds while she is still in it.
	if (hold.pose) {
		try {
			return currentPoseStates().has(hold.pose);
		} catch {
			return true;
		}
	}
	let item: any = null;
	try {
		item = typeof InventoryGet === "function" ? InventoryGet(Player, hold.group) : null;
	} catch {
		return true; // can't tell: don't let go on a read error
	}
	// A garment taken off (v1.18.0): holds while nothing is back in that slot.
	if (hold.off) return !item;
	if (!item) return false;
	if (hold.asset && item.Asset?.Name !== hold.asset) return false;
	if (hold.lock && !item.Property?.LockedBy) return false;
	return true;
}

/** Check every hold-while-worn compulsion: let go of those whose item is off, repeat the arousal and
 * orgasm of the rest when due. Returns how many let go. Exported for the tests. */
export function checkWornHolds(now: number = Date.now()): number {
	let released = 0;
	// One item can hold several triggers: say each kind of letting go once, not once per trigger.
	const lines = new Set<string>();
	for (const t of listTriggers()) {
		if (!t.wornHold) continue;
		if (!isTriggerInEffect(t)) {
			// Released some other way (the words, the safeword): stop watching.
			delete t.wornHold;
			wornRepeats.delete(t.key);
			updateTriggers();
			continue;
		}
		if (!wornStillOn(t.wornHold)) {
			const dressed = !!t.wornHold.off;
			const moved = !!t.wornHold.pose;
			delete t.wornHold;
			wornRepeats.delete(t.key);
			updateTriggers();
			undoTrigger(t);
			lines.add(moved ? "As you move out of it, whatever it was holding in you lets go." : dressed ? "As you're dressed again, whatever it was holding in you lets go." : "As it comes off, whatever it was holding in you lets go.");
			log(`worn hold on ${t.key} let go: ${moved ? "out of the pose" : dressed ? "dressed again" : "the item came off"}`);
			released++;
			continue;
		}
		const clocks = wornRepeats.get(t.key);
		if (!clocks) {
			startWornRepeats(t.key, now); // after a reload: the slow-down starts again
			continue;
		}
		if (!triggersArmed()) continue;
		for (const kind of Object.keys(clocks) as WornRepeatKind[]) {
			const c = clocks[kind];
			if (now - c.at < wornRepeatGapMs(kind, c.n)) continue;
			c.at = now;
			c.n++;
			repeatWornActions(t, kind);
		}
	}
	for (const line of lines) tellPlayer(line);
	return released;
}

/** Apply a held trigger's arousal (or orgasm) again, gated as a firing is: her permission now, and
 * the trigger's own strength. */
function repeatWornActions(t: Trigger, kind: WornRepeatKind): void {
	const features = getFeatures();
	const strength = triggerStrength(t);
	for (const id of t.actions) {
		if (wornRepeatKind(id) !== kind) continue;
		const phantom = parsePhantomId(id);
		if (phantom) {
			if (features.arousalControl && depthAllows("arousalControl", strength, strength)) feelPhantom(phantom);
			continue;
		}
		const suggestion = SUGGESTIONS.find((s) => s.id === id);
		if (!suggestion || permissionReason(suggestion, features)) continue;
		if (!depthAllows(keyFor(suggestion, features), strength, strength)) continue;
		const outcome = suggestion.run(t.installedBy) || suggestion.id;
		announce(outcome);
		log(`worn hold on ${t.key}: ${id} again`);
	}
}

/** The held compulsion keeping her from taking off what is in this slot herself (v1.19.4), or null.
 * Only while it holds: the release words and the safeword let it go, and so does this. */
export function heldOnBy(group: string): Trigger | null {
	return listTriggers().find((t) => t.noRemove && t.wornHold?.group === group && isTriggerInEffect(t)) ?? null;
}

/** "You cannot take it off" (v1.19.4, DW): every way she takes an item off herself in BC starts at
 * DialogStruggleStart (R134 Dialog.js: remove, struggle, dismount, escape, unlock-and-remove, and a
 * swap from DialogItemClick), on her own client. Refused there for a held slot; someone else's
 * client is theirs, so they can still take it off her, and that ends the hold. */
export function installNoRemove(modApi: any): void {
	modApi.hookFunction("DialogStruggleStart", 5, (args: any[], next: (a: any[]) => any) => {
		try {
			const [C, action, prev] = args;
			const group = prev?.Asset?.Group?.Name;
			if ((C === Player || C?.IsPlayer?.()) && typeof group === "string" && /^Action(?:Remove|Struggle|Dismount|Escape|UnlockAndRemove|Swap)$/.test(String(action)) && heldOnBy(group)) {
				tellPlayer("Your hands go to it and stop. It stays on; you couldn't take it off if you tried.");
				log(`no-remove: refused ${action} on ${group}`);
				return undefined;
			}
		} catch (err) {
			warn("no-remove check failed:", err);
		}
		return next(args);
	});
}

/** Started once at load (main.ts). Its own interval, NOT timers.ts: every trance end calls
 * clearAllTimers(), and this has to outlive all of them. */
export function installCompulsions(): void {
	if (compulsionPoll) return;
	// "when anyone kisses you" (v1.16.9): BC's activity message names her as the target. Read only,
	// never stopped or rewritten, as the drinks handler does.
	if (typeof ChatRoomRegisterMessageHandler === "function") {
		ChatRoomRegisterMessageHandler({
			Description: "HypnosisAddon: activity compulsions (and items)",
			Priority: 200,
			Callback: (_data: any, sender: any, _msg: string, metadata: any) => {
				try {
					const by = sender?.MemberNumber;
					if (metadata?.ActivityName && metadata?.TargetMemberNumber === Player?.MemberNumber && typeof by === "number") {
						noteActivity(by, String(metadata.ActivityName));
					}
					if (typeof by === "number") for (const item of itemEventsOf(_data, metadata)) noteActivity(by, item);
				} catch (err) {
					warn("activity compulsion handler failed:", err);
				}
				return false;
			},
		});
	}
	compulsionPoll = setInterval(() => {
		try {
			checkWornHolds();
		} catch (err) {
			warn("worn hold check failed:", err);
		}
		try {
			checkDueCompulsions();
		} catch (err) {
			warn("compulsion check failed:", err);
		}
		try {
			tickChains();
		} catch (err) {
			warn("chain check failed:", err);
		}
	}, COMPULSION_POLL_MS);
}

/** When each trigger now holding her took hold. Only for the wake rule (onWakeKeep below), so it
 * need not survive a reload: a hold with no time recorded ends at the wake, as all of them used to. */
const holdStartedAt = new Map<string, number>();

/** Compulsions already told about a refused pose since the page loaded. Not saved: hearing it again
 * after a reload does no harm, and it is one more thing that could go stale. */
const poseRefusalTold = new Set<string>();

/** A compulsion's pose refused by bondage: said privately, and once per compulsion (rule 5, without
 * a public line on every arrival). Offers the removal only where it would work. */
function tellPoseRefused(trigger: Trigger): void {
	log(`compulsion: pose refused (${describeCondition(trigger)})`);
	if (poseRefusalTold.has(trigger.key)) return;
	poseRefusalTold.add(trigger.key);
	tellPlayer(
		"Something set in you tries to move you, but your body will not go there." +
			(extremeLocked() ? "" : " /echs triggers shows what is set in you; /echs forgettrigger forgets one once it has let go."),
	);
}

/** Set off as if its planter had said it (v1.29.0, removal.ts: a removal try that goes wrong). */
export function fireTriggerAsPlanter(trigger: Trigger): void {
	fireTrigger(trigger, trigger.installedBy);
}

function fireTrigger(trigger: Trigger, speaker: number): void {
	if (!triggersArmed()) {
		log(`trigger "${trigger.phrase}" matched but triggers aren't armed`);
		return;
	}
	const features = getFeatures();
	// THE TRIGGER'S OWN STRENGTH IS THE DEPTH IT FIRES AT.
	//
	// The doc: "a trigger planted at Deep that has faded may only hit Yielding when it fires,
	// so depth-gated effects don't fully land." So a faded trigger is not refused wholesale —
	// its shallow actions still work and its deep ones stop, which is a far better mechanic
	// than an on/off switch and costs one argument.
	//
	// Note what this is NOT: the SESSION's depth, which is zero outside a trance and would
	// disarm every trigger ever planted. That mistake was made once already and caught by the
	// suite; the comment below about permission-not-depth still holds for the same reason.
	const strength = triggerStrength(trigger);
	if (strength < TRIGGER_GHOST_THRESHOLD) {
		// Far enough gone to be a feeling and nothing else. Deliberately still announced: the
		// subject feeling a pull they cannot name is the point, and silence here would make a
		// nearly-dead trigger indistinguishable from one that had already gone.
		log(`trigger "${trigger.phrase}" is a ghost at strength ${strength} — no actions`);
		announce("trigger-ghost");
		noteTriggerFired(trigger);
		markSpent(trigger, false);
		return;
	}
	// Gate every action NOW (permission, strength), but defer its APPLICATION into a paced step
	// list. `holding` counts the restriction actions (blocks, suggestions) that grip the subject
	// and so arm the auto-release; a compel is a one-shot event and must NOT reach that machinery,
	// or a compel-only trigger would report itself as gripping her and refuse forgettrigger — so
	// it is counted apart.
	// THE DROP FIRST, and not paced: the rest of the trigger's actions land on someone already under,
	// which is the order the words promise.
	if (trigger.actions.includes(DROP_ACTION)) fireDrop(trigger, speaker, strength);
	const steps: (() => void)[] = [];
	let holding = 0;
	let compels = 0;
	let tooWeak = 0;
	let reactions = 0;
	for (const id of trigger.actions) {
		if (id === DROP_ACTION) continue; // handled above
		// Her hard limits (v1.50.0, DW): a trigger planted before the limit just skips that step.
		if (isHardLimited(id)) {
			log(`trigger "${trigger.phrase}": ${id} skipped, a hard limit`);
			continue;
		}
		// A reaction this word switches on (v1.16.13): it holds, so the reactions have a time to be on
		// in, and is undone when the word lets go. Nothing to apply now.
		if (id.startsWith(REACT_PREFIX)) {
			if (!listTriggers().some((t) => t.key === id.slice(REACT_PREFIX.length))) continue;
			holding++;
			reactions++;
			continue;
		}
		// Words to say ("say:<n>:<text>"). A one-off event like a compel: nothing to hold, nothing
		// to release. Each repetition is its own paced step, so a mantra is said, not pasted.
		const must = parseMustSayAction(id);
		if (must) {
			if (!features.forcedSpeech) {
				log(`trigger "${trigger.phrase}": must-say skipped, forcedSpeech not granted`);
				continue;
			}
			if (!depthAllows("forcedSpeech", strength, strength)) {
				log(`trigger "${trigger.phrase}": must-say too weak at ${strength}`);
				tooWeak++;
				continue;
			}
			compels++;
			steps.push(() => {
				if (getFeatures().forcedSpeech) requireSay(trigger.installedBy, must.text, must.times);
			});
			continue;
		}
		const say = parseSayAction(id);
		if (say) {
			if (!features.forcedSpeech) {
				log(`trigger "${trigger.phrase}": say skipped, forcedSpeech not granted`);
				continue;
			}
			if (!depthAllows("forcedSpeech", strength, strength)) {
				log(`trigger "${trigger.phrase}": say too weak at ${strength}`);
				tooWeak++;
				continue;
			}
			compels++;
			for (let i = 0; i < say.times; i++) steps.push(() => speakForSubject(say.text));
			continue;
		}
		// Body-part actions carry their parameter in the id ("touch:breasts"), since the
		// pattern library can't hold a per-part entry for all 26 of them.
		if (id.startsWith("touch:")) {
			if (!features.selfTouchControl) {
				log(`trigger "${trigger.phrase}": ${id} skipped, selfTouchControl not granted`);
				continue;
			}
			const word = id.slice("touch:".length);
			if (word !== "all" && !BODY_PARTS[word]) continue;
			holding++;
			steps.push(() => {
				if (word === "all") setAllSelfTouchBlocked(true);
				else setBodyPartBlocked(word, BODY_PARTS[word], true);
				// A trigger fires with no spoken instruction behind it, so the subject has no idea
				// which part was just closed off. Saying so would hand them what the trigger does.
				announce(word === "all" ? "selftouch-applied" : "restriction-settles");
			});
			continue;
		}
		// Compelled activities ("act:Caress:breasts") — a real BC activity the trigger makes the
		// subject perform on themselves. A one-shot event: undoTrigger no-ops it, like orgasm-force.
		if (id.startsWith("act:")) {
			if (!features.compelActivity) {
				log(`trigger "${trigger.phrase}": ${id} skipped, compelActivity not granted`);
				continue;
			}
			// Gated by the trigger's STRENGTH like the suggestion actions below, not by permission
			// alone — a faded trigger loses its compels along with everything else, rather than
			// firing them from a husk. (DW's call, 2026-09-15: compels behave like every other
			// action under decay.)
			if (!depthAllows("compelActivity", strength, strength)) {
				log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
				tooWeak++;
				continue;
			}
			compels++;
			// Re-validated on its OWN tick, not here: a restraint, a chastity belt, or an untick
			// can land during the pause between steps, and ActivityRun validates nothing.
			// runCommandedActivity re-reads ActivityAllowedForGroup (so a belt landing mid-drain
			// yields nothing), and the permission and our-vs-real freeze are re-checked here too.
			// A repeat ("*3") is that many steps, each paced and each re-checked (v0.92.0).
			for (let rep = 0; rep < parseActId(id).times; rep++) steps.push(() => {
				if (!getFeatures().compelActivity) {
					log(`trigger "${trigger.phrase}": ${id} dropped mid-pace — compelActivity revoked`);
					return;
				}
				if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
					log(`trigger "${trigger.phrase}": ${id} dropped mid-pace — a real restraint has them frozen`);
					return;
				}
				// No announce: ActivityRun renders the activity as a visible room message, so that
				// IS the feedback — a separate local line would double-tell the same thing.
				performActivityAction(id);
			});
			continue;
		}
		// "The ropes feel real" (v1.22.0): the imagined items' restrictions, each kind under its own
		// permission at the trigger's strength.
		if (id === REAL_ACTION) {
			holding++;
			steps.push(() => {
				if (!bindingsShown()) return;
				const now = getFeatures();
				const r = makeReal((k) => (!now[k] ? "not enabled" : depthAllows(k, strength, strength) ? null : "too weak a trigger"));
				if (realTook(r)) tellPlayer("The bindings stop being a picture. They hold you.");
			});
			continue;
		}
		// Pet speech (v1.40.0, "pet:cat:only"): a hold, under Speech Restriction, at its depth.
		const pet = parsePetId(id);
		if (pet) {
			if (!features.speechRestriction) {
				log(`trigger "${trigger.phrase}": ${id} skipped, speechRestriction not granted`);
				continue;
			}
			if (!depthAllows("speechRestriction", strength, strength)) {
				log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
				tooWeak++;
				continue;
			}
			holding++;
			steps.push(() => {
				if (getFeatures().speechRestriction && applyPet(pet.animal, pet.level)) tellPlayer(petLine(pet));
			});
			continue;
		}
		// A seeing illusion (v1.21.0, "see:naked"): a hold, under Illusions, at its depth.
		const see = parseSeeId(id);
		if (see) {
			if (!features.illusionControl) {
				log(`trigger "${trigger.phrase}": ${id} skipped, illusionControl not granted`);
				continue;
			}
			if (!depthAllows("illusionControl", strength, strength)) {
				log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
				tooWeak++;
				continue;
			}
			holding++;
			steps.push(() => {
				if (getFeatures().illusionControl && showSee(see)) tellPlayer(seeLine(see));
			});
			continue;
		}
		// A phantom touch (v1.19.0, "feel:Caress:thighs"): a one-off, under Arousal & Orgasm.
		const phantom = parsePhantomId(id);
		if (phantom) {
			if (!features.arousalControl) {
				log(`trigger "${trigger.phrase}": ${id} skipped, arousalControl not granted`);
				continue;
			}
			if (!depthAllows("arousalControl", strength, strength)) {
				log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
				tooWeak++;
				continue;
			}
			compels++;
			steps.push(() => {
				if (getFeatures().arousalControl) feelPhantom(phantom);
			});
			continue;
		}
		const suggestion = SUGGESTIONS.find((s) => s.id === id);
		if (!suggestion) continue;
		// PERMISSION re-checked at firing time, not depth. Revoking a permission disarms that
		// action of every trigger already planted — but a trigger fires with no trance behind
		// it, so asking how deep the subject is would refuse all of them forever. Depth was
		// asked and answered when the trigger was planted.
		const blocked = permissionReason(suggestion, features);
		if (blocked) {
			log(`trigger "${trigger.phrase}": ${id} skipped, ${blocked}`);
			continue;
		}
		// Both halves are the trigger's strength: what it was planted on is what it carries,
		// so there is no separate earned number to keep. A chemically seeded trigger is the
		// one case where that is generous — and it pays for the generosity in the fast decay
		// rate, which is the whole design of the tradeoff.
		if (!depthAllows(keyFor(suggestion, features), strength, strength)) {
			log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
			tooWeak++;
			continue;
		}
		// An instant one (an orgasm, undressing, an arousal level, a release) is over when it lands:
		// counted with the compels, so it arms no expiry and never holds her (v1.16.11).
		if (suggestion.instant || suggestion.release) compels++;
		else holding++;
		steps.push(() => {
			const outcome = suggestion.run(speaker) || suggestion.id;
			// A word someone said aloud was aimed at her, so the room may watch her try. A compulsion
			// goes off with nobody asking, as often as people come and go (easy, 2026-11-01).
			if (outcome === "pose-blocked" && trigger.fireOn) tellPoseRefused(trigger);
			else announce(outcome);
		});
	}
	log(
		`trigger "${trigger.phrase}" firing ${steps.length} step(s) — ${holding} holding, ${compels} compel — ` +
			`at strength ${strength}${tooWeak ? ` (${tooWeak} too weak)` : ""}`,
	);
	// Counted whether or not anything landed. A trigger that fired and reached nothing was
	// still USED, and passive reinforcement is about use rather than success.
	noteTriggerFired(trigger);
	// A holding action grips the subject, so it arms the auto-release even though it is applied on
	// a paced tick — the few seconds of drain is nothing against a release measured in minutes,
	// and a teardown clears the drain and the release together. A compel holds nothing.
	if (reactions) steps.push(() => tellPlayer("Something in you switches on, waiting to be touched."));
	if (steps.length || trigger.actions.includes(DROP_ACTION)) pulse();
	// Held while worn (v1.16.20): holds even with only instant actions (they repeat), and on no timer.
	const worn = !!trigger.wornHold;
	if (holding || worn) {
		markActive(timerKey(trigger));
		holdStartedAt.set(timerKey(trigger), Date.now());
		if (!worn) scheduleAutoRelease(trigger);
		// Written down NOW. A trigger normally fires with no trance running, so no session
		// transition will ever save it, and a reload with nothing saved treats its Freeze as an
		// orphan and takes it off.
		saveForReconnect();
	}
	// One-shot: used up by this firing, whether or not anything landed — "fires once" is about
	// being said, not about succeeding. If it is holding her it stays (spent) until it lets go;
	// undoTrigger removes it then. After noteTriggerFired, which has already saved.
	// A delay chain (v1.43.0) starts, or starts over (DW decision 7), when the trigger itself fires.
	if (trigger.then?.length && !stepParents.has(trigger)) startChain(trigger);
	markSpent(trigger, holding > 0 || worn || !!trigger.chainRun);
	drainTriggerSteps(trigger, steps);
}

/** Which permission a suggestion is actually running under right now — the shallowest one
 * granted, matching what depthReason() does for spoken lines and what run() itself does. */
function keyFor(suggestion: Suggestion, features: FeatureToggles): keyof FeatureToggles {
	const keys = (Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission]).filter(
		(k) => features[k],
	);
	return keys[0] ?? (Array.isArray(suggestion.permission) ? suggestion.permission[0] : suggestion.permission);
}

// Releasing a trigger by name: "Missy, you are released from frozen".
//
// This exists so that general release wording doesn't have to work outside a trance. A
// trigger fires out of trance, so something must be able to undo it out of trance — but
// making every release phrase work there meant ordinary hypnosis wording kept operating on
// someone who wasn't under. Naming the trigger is narrow, needs knowledge of the phrase
// (which only the hypnotist has), and undoes exactly what that trigger applied.
const TRIGGER_RELEASE = [
	/\byou are released from (.+)$/,
	/\bi release you from (.+)$/,
	/\brelease (?:the )?trigger (.+)$/,
];

// Releasing compulsions (v1.16.10; DW 2026-11-22). A compulsion has no word to name, so it is
// released as "the compulsion": every compulsion the speaker planted that is holding her lets go,
// and stays planted. Checked before the word release, which would read "the compulsion" as a word.
const COMPULSION_WORDS = String.raw`(?:(?:the|your|that|this|those|these|all|every|of|my)\s+)*compulsions?\b`;
const COMPULSION_RELEASE = [
	new RegExp(String.raw`\byou are (?:now )?released from ${COMPULSION_WORDS}`),
	new RegExp(String.raw`\bi release you from ${COMPULSION_WORDS}`),
	new RegExp(String.raw`\brelease ${COMPULSION_WORDS}`),
];

// One compulsion by its number (v1.19.6, DW 2026-11-26: two compulsions on blindfolds, "and there
// is currently not a way to remove one without removing them all"). Numbered as the hypnotist's lists
// show them: their compulsions in the planted list, in order (compulsionNumbers in planted.ts).
// Spoken as an ordinal, "forget the second compulsion", which an older ECHS leaves alone (it would
// read "forget compulsion 2" as all of them). A digit, "compulsion 2", works here too. Checked before
// the all-of-them wording, which would otherwise take it.
const ORDINAL_RE = ORDINALS.join("|");
const COMPULSION_NO_SPOKEN = {
	release: new RegExp(String.raw`\b(?:you are (?:now )?released from|i release you from|release) (?:the |your |that |my )?(${ORDINAL_RE}) compulsion\b`),
	forget: new RegExp(String.raw`\b(?:forget|remove|erase|delete) (?:the |your |that |my )?(${ORDINAL_RE}) compulsion\b`),
};
// normalize() drops digits, so the digit form is read from the line as typed.
const COMPULSION_NO_DIGIT = /\b(released from|release you from|release|forget|remove|erase|delete)\s+(?:the\s+|your\s+|that\s+|my\s+)?compulsion\s*(?:number\s*|no\.?\s*|#\s*)?(\d{1,2})\b/;

/** Pure: "forget the second compulsion" / "you are released from compulsion 2", or null. */
export function parseNumberedCompulsion(content: string): { verb: "release" | "forget"; n: number } | null {
	const text = normalize(content);
	if (!text) return null;
	for (const verb of ["release", "forget"] as const) {
		const m = COMPULSION_NO_SPOKEN[verb].exec(text);
		if (m) return { verb, n: ORDINALS.indexOf(m[1]) + 1 };
	}
	const d = COMPULSION_NO_DIGIT.exec(content.toLowerCase());
	if (d && Number(d[2]) > 0) return { verb: /^release/.test(d[1]) ? "release" : "forget", n: Number(d[2]) };
	return null;
}

/** The speaker's compulsions in the order their lists number them. */
export function compulsionsNumberedFor(hypnotist: number): Trigger[] {
	return plantedTriggersOf(hypnotist).filter((t) => !t.phrase);
}

/** No compulsion by that number: how many they have, so the right one can be said. */
function noSuchCompulsion(n: number, count: number): string {
	return count
		? `[trigger] There is no compulsion ${n} of yours in them: you have ${count}. Your popup's Triggers tab numbers them.`
		: "[trigger] No compulsion of yours is planted in them.";
}

/** "Released from the second compulsion": that one lets go if it holds her, and stays planted. The
 * planter only: setting one off gives the release-all wording, not this. */
function releaseNumberedCompulsion(sender: number, n: number): void {
	const list = compulsionsNumberedFor(sender);
	const t = list[n - 1];
	if (!t) {
		if (list.length || isSessionActiveWith(sender) || listTriggers().some((x) => x.installedBy === sender)) tellHypnotist(sender, noSuchCompulsion(n, list.length));
		return;
	}
	const when = describeConditionFor(t as TriggerCondition, t.installedBy, "they");
	const stopped = stopChain(t) ? " Its later steps are stopped." : "";
	if (!(isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0)) {
		sweepSpent(t);
		tellHypnotist(sender, `[trigger] Released, but compulsion ${n} (${when}) was not holding them right now.${stopped} ${listTriggers().includes(t) ? "It is still planted." : "It was one-time, so it is used up."}`);
		return;
	}
	undoTrigger(t);
	tellPlayer("Whatever was holding you lets go.");
	const kept = listTriggers().some((x) => x.key === t.key);
	tellHypnotistWithList(sender, `[trigger] Released. Compulsion ${n} (${when}) let go; ${kept ? "it is still planted" : "it was one-time, so it is used up"}.`);
}

/** Pure: "you are released from the compulsion" and its kin. */
export function isCompulsionReleaseLine(content: string): boolean {
	const text = normalize(content);
	return !!text && COMPULSION_RELEASE.some((p) => p.test(text));
}

export function isTriggerReleaseLine(content: string): boolean {
	const text = normalize(content);
	return !!text && (TRIGGER_RELEASE.some((p) => p.test(text)) || COMPULSION_RELEASE.some((p) => p.test(text)));
}

// --- The hypnotist removing a trigger they planted (v1.3.0, DW 2026-11-02) ---------------------
// Release undoes what a trigger is doing now; this deletes it, so it never fires again. Until now
// only the subject could (`/echs forgettrigger`), so a hypnotist who regretted one, or whose
// "when anyone comes in" kept going off, had no way to take it back.
//
// ONLY THE ONE WHO PLANTED IT. Releasing is open to anyone her scope lets fire it, because undoing
// can't hurt her; deleting is wiping out someone else's work, which is theirs alone (DW's call).
// No trance needed: taking a trigger away can only help her, and making the hypnotist put her
// under again just to remove it would be the wrong way round. Her name is needed, as for anything
// spoken to her that changes what is in her. A trigger holding her lets go first, then goes.
const TRIGGER_REMOVE_ALL = [
	/\b(?:forget|remove|erase|delete) (?:every|all) (?:of )?(?:the |my |your )?triggers?\b/,
];
/** "forget your compulsions" (v1.16.10): every compulsion the speaker planted, word triggers kept. */
const TRIGGER_REMOVE_COMPULSIONS = new RegExp(String.raw`\b(?:forget|remove|erase|delete) ${COMPULSION_WORDS}`);
const TRIGGER_REMOVE = [
	/\b(?:forget|remove|erase|delete) (?:the |that |your )?trigger (?:word |phrase )?(.+)$/,
	/\bthe trigger (.+?) is gone(?: now)?$/,
];
/** Only a removal when it names one of their triggers: "I take back what I said" is conversation. */
const TRIGGER_TAKE_BACK = /\bi take back (?:the |that |your )?(?:trigger (?:word |phrase )?)?(.+)$/;

export type TriggerRemoval = { kind: "all" } | { kind: "compulsions" } | { kind: "compulsion"; n: number } | { kind: "one"; phrase: string; soft?: boolean } | null;

/** Pure: what removal, if any, this line asks for. A captured phrase that is only her name ("forget
 * the trigger, Missy") is no removal, so it can still cancel a trigger being set up. */
export function parseTriggerRemoval(content: string): TriggerRemoval {
	const text = normalize(content);
	if (!text) return null;
	if (TRIGGER_REMOVE_ALL.some((p) => p.test(text))) return { kind: "all" };
	const numbered = parseNumberedCompulsion(content);
	if (numbered?.verb === "forget") return { kind: "compulsion", n: numbered.n };
	if (TRIGGER_REMOVE_COMPULSIONS.test(text)) return { kind: "compulsions" };
	for (const pattern of TRIGGER_REMOVE) {
		const match = pattern.exec(text);
		if (!match) continue;
		const phrase = cleanPhrase(match[1]);
		if (phrase) return { kind: "one", phrase };
	}
	const back = TRIGGER_TAKE_BACK.exec(text);
	const backPhrase = back ? cleanPhrase(back[1]) : "";
	if (backPhrase) return { kind: "one", phrase: backPhrase, soft: true };
	return null;
}

/** Undo (if it is holding or still landing) and delete. Returns whether it was holding. */
function removeTrigger(trigger: Trigger): boolean {
	const holding = isTriggerInEffect(trigger) || timerDeadline(drainKey(trigger)) > 0;
	undoTrigger(trigger);
	forgetTrigger(trigger.key);
	log(`trigger "${trigger.phrase || trigger.key}" removed by its installer ${trigger.installedBy}`);
	return holding;
}

/** Told to a planter whose removal the subject's Extreme lock refused (rule 5). Only ever said when
 * they named a trigger of their own, so it confirms nobody else's word. */
const EXTREME_REMOVAL_REFUSED =
	'[trigger] Their Extreme lock holds: triggers can be added, but not forgotten, until it ends. "You are released from <word>" (or "from the compulsion") still lets go of one holding them.';

function handleTriggerRemoval(sender: number, line: string): boolean {
	const parsed = parseTriggerRemoval(line);
	if (!parsed) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	// The subject is not their own installer here; her way is /echs forgettrigger.
	if (sender === Player?.MemberNumber) return false;
	const mine = listTriggers().filter((t) => t.installedBy === sender);
	if (parsed.kind === "all") {
		if (!mine.length) {
			tellHypnotist(sender, "[trigger] Nothing you planted is in them.");
			return true;
		}
		// While locked, triggers can only be added: the planter's removal is refused too (DW,
		// 2026-11-05, reversing v1.3.0). The safeword and a named release still let go of a hold.
		if (extremeLocked()) {
			tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
			return true;
		}
		const held = mine.map(removeTrigger).filter(Boolean).length;
		tellHypnotistWithList(sender, `[trigger] They forgot ${mine.length === 1 ? "the 1 trigger" : `all ${mine.length} triggers`} you planted in them.${held ? " What was holding them lets go." : ""}`);
		tellPlayer(held ? "Whatever was holding you lets go, and what was set in you is gone." : "What was set in you is gone.");
		return true;
	}
	if (parsed.kind === "compulsion") {
		const list = compulsionsNumberedFor(sender);
		const t = list[parsed.n - 1];
		if (!t) {
			tellHypnotist(sender, noSuchCompulsion(parsed.n, list.length));
			return true;
		}
		if (extremeLocked()) {
			tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
			return true;
		}
		const when = describeConditionFor(t as TriggerCondition, t.installedBy, "they");
		const held = removeTrigger(t);
		const moved = parsed.n < list.length ? " The ones after it move up a number." : "";
		tellHypnotistWithList(sender, `[trigger] They forgot compulsion ${parsed.n} (${when}). It will not go off again.${held ? " What it was holding lets go." : ""}${moved}`);
		tellPlayer(held ? "Whatever was holding you lets go, and something set in you is gone." : "Something that was set in you is gone.");
		return true;
	}
	if (parsed.kind === "compulsions") {
		const theirs = mine.filter((t) => t.fireOn);
		if (!theirs.length) {
			tellHypnotist(sender, "[trigger] No compulsion of yours is planted in them.");
			return true;
		}
		if (extremeLocked()) {
			tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
			return true;
		}
		const held = theirs.map(removeTrigger).filter(Boolean).length;
		const kept = mine.length - theirs.length;
		tellHypnotistWithList(
			sender,
			`[trigger] They forgot ${theirs.length === 1 ? "the 1 compulsion" : `all ${theirs.length} compulsions`} you planted in them.${held ? " What was holding them lets go." : ""}${kept ? ` Your ${kept === 1 ? "trigger word stays" : `${kept} trigger words stay`}.` : ""}`,
		);
		tellPlayer(held ? "Whatever was holding you lets go, and something set in you is gone." : "Something that was set in you is gone.");
		return true;
	}
	// Longest phrase first, as the release does. Their phrase triggers only: a compulsion has no word.
	const trigger = mine
		.filter((t) => !t.fireOn && !!t.phrase && parsed.phrase.includes(t.phrase))
		.sort((a, b) => b.phrase.length - a.phrase.length)[0];
	if (!trigger) {
		// "I take back what I said" names no trigger of theirs: ordinary conversation, let it through.
		if (parsed.soft) return false;
		// "Forget the trigger <the one being set up>" still means cancel it: let the line through.
		if (isRecording()) return false;
		// Someone else's, and she is under with them: they may try to take it out (v1.31.0,
		// discovery.ts), with the same answer for a miss as for no such word.
		if (claimOthers(sender, parsed.phrase, "remove")) return true;
		// Same words whether it is someone else's trigger or none at all, so another hypnotist's
		// word is never confirmed. Still claimed: a removal line must not go on to FIRE the word.
		// Her name was said, so this is no stranger's passing remark; told always.
		tellHypnotist(
			sender,
			`[trigger] Nothing of yours called "${parsed.phrase}" is planted in them. For one with no word ("when someone comes in"), say "forget your compulsions".`,
		);
		return true;
	}
	if (extremeLocked()) {
		tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
		return true;
	}
	const held = removeTrigger(trigger);
	tellHypnotistWithList(sender, `[trigger] They forgot "${trigger.phrase}". It will not fire again.${held ? " What it was holding lets go." : ""}`);
	tellPlayer(held ? "Whatever was holding you lets go, and something set in you is gone." : "Something that was set in you is gone.");
	return true;
}

/** Her word triggers that someone other than `sender` planted: what they may try to remove or take. */
function othersWordTriggers(sender: number): Trigger[] {
	return sweptTriggers().filter((t) => t.installedBy !== sender && !t.fireOn && !!t.phrase && !t.spent);
}

function claimOthers(sender: number, phrase: string, kind: ClaimKind): boolean {
	return tryClaim(sender, phrase, kind, othersWordTriggers(sender), { remove: removeTrigger, fire: fireTriggerAsPlanter });
}

/** "Missy, velvet belongs to me now" (v1.31.0): taking over someone else's trigger. Claimed whatever
 * happens, so the word it names never fires. */
function handleTriggerTakeover(sender: number, line: string): boolean {
	const phrase = parseTakeover(line);
	if (!phrase) return false;
	if (sender === Player?.MemberNumber) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return true;
	const say = normalize(phrase);
	if (listTriggers().some((t) => t.installedBy === sender && !!t.phrase && say.includes(t.phrase))) {
		tellHypnotist(sender, "[trigger] That one is yours already.");
		return true;
	}
	if (!claimOthers(sender, phrase, "take")) log(`take-over line from ${sender}, but she is not under with them`);
	return true;
}

/** A removal line that must never go on to fire the word it names. The soft "I take back" form
 * is left out: it is only a removal when it matched. */
export function isTriggerRemovalLine(content: string): boolean {
	const parsed = parseTriggerRemoval(content);
	return parsed !== null && !(parsed.kind === "one" && parsed.soft);
}

/** Reverse everything a trigger applied. Shared by the named release, the timer, and
 * anything else that needs to let go — one path, so they can't drift apart. */
/** She blocked this person (v1.17.0, DW: "ends, and their triggers go too"): everything they
 * planted in her, compulsions and reactions included, lets go if it is holding her and is
 * forgotten. Returns how many. Never under her Extreme lock (Extreme is add-only); access.ts
 * refuses the block there before it gets here. */
export function forgetEverythingFrom(member: number): number {
	if (extremeLocked()) return 0;
	let n = 0;
	for (const t of listTriggers().filter((x) => x.installedBy === member)) {
		if (isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0) undoTrigger(t);
		n += forgetTrigger(t.key) > 0 ? 1 : 0;
	}
	return n;
}

/** Undo what a trigger holds, its chain steps' holds included (v1.43.0). Every caller outside the
 * hold's own clock wants all of it. */
function undoTrigger(trigger: Trigger): void {
	for (const v of stepViews(trigger)) if (isActive(timerKey(v)) || timerDeadline(drainKey(v)) > 0) undoHold(v);
	undoHold(trigger);
}

/** Undo one hold: a trigger's own, or one chain step's. */
function undoHold(trigger: Trigger): void {
	for (const id of trigger.actions) {
		// The word letting go ends what its reactions are holding too (v1.16.13).
		if (id.startsWith(REACT_PREFIX)) {
			const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
			if (r && isTriggerInEffect(r)) undoTrigger(r);
			continue;
		}
		if (id.startsWith("touch:")) {
			const word = id.slice("touch:".length);
			if (word === "all") setAllSelfTouchBlocked(false);
			else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], false);
			continue;
		}
		if (id === REAL_ACTION) {
			unmakeReal();
			continue;
		}
		if (id.startsWith(SEE_PREFIX)) {
			clearIllusion();
			continue;
		}
		if (parsePetId(id)) {
			releasePet();
			continue;
		}
		SUGGESTIONS.find((s) => s.id === id)?.undo?.();
	}
	cancelTimer(timerKey(trigger));
	// v1.2.2: and the steps not yet applied. A trigger's actions land one paced step at a time (a
	// mantra is a step per repetition), and a release in the first seconds left the rest queued, so
	// they landed AFTER "lets go" with nothing left to undo them, or she kept saying the mantra.
	cancelTimer(drainKey(trigger));
	clearActive(timerKey(trigger));
	// The other direction: a released trigger left in the saved copy would be put back on by
	// the next reload, restoring something that had already let go.
	saveForReconnect();
	log(`released trigger "${trigger.phrase}" (${trigger.actions.length} actions undone)`);
	// A used-up one-shot was only being kept so this could run (and, v1.43.0, for its chain).
	sweepSpent(ownerOf(trigger));
}

/** Is this trigger's grip currently on the subject? Read by `/echs forgettrigger`, which
 * refuses while it is — you do not get to quietly delete the thing that is holding you.
 * The safeword is the way out of that, and saying so is the point. */
export function isTriggerInEffect(trigger: Trigger): boolean {
	return isActive(timerKey(trigger)) || stepViews(trigger).some((v) => isActive(timerKey(v)));
}

/** Should `/echs triggers` print the phrases?
 *
 * Two ways to yes, and they are different in kind. The player's own **setting** is the
 * shipping answer — hidden by default, theirs to change. `full` is a **testing** argument that
 * only works while testing mode is live (the testing room); it is not a second setting and must
 * never become one, because an argument anybody can type is not a preference anybody chose.
 *
 * The testing gate is deliberately defeatable — a subject could name their own room the testing
 * room, the same objection that once ruled out gating this on room-admin. It is accepted for the
 * same reason it does not matter: like the setting, `full` only ever reveals the subject's OWN
 * trigger words to themselves, so the worst case is someone spoiling their own surprise, never
 * exposing them to anyone else. */
export function triggerPhrasesVisible(fullRequested: boolean): boolean {
	if (getFeatures().showTriggerWords) return true;
	return isTestingMode() && fullRequested;
}

/** The trigger list as the player sees it. Lives here rather than in commands.ts so the
 * suite can exercise the visibility rule without standing up the whole command layer —
 * this stopped being a formatting loop the moment it grew a decision. */
//
// TWO LEVELS. Since v1.16.30 (DW, 2026-11-24, UI lab review F5) each row says who planted it,
// what sets it off and what it does, so she can tell her triggers apart without opening each one;
// before, from v0.88.0, it said only who and how strong, and every row looked the same. The
// detail view, `/echs triggers <number>`, adds the strength, the depth and the options. The
// phrase follows the Show-trigger-words setting at both levels.
export function describeTriggerList(fullRequested: boolean): string[] {
	const all = sweptTriggers();
	if (!all.length) return ["no triggers planted"];
	if (getTriggerView() === "hidden") return [triggersHiddenLine(all.length)];
	const reveal = triggerPhrasesVisible(fullRequested);
	return [
		`You have ${all.length} trigger${all.length === 1 ? "" : "s"} planted:`,
		...all.map((t, i) => `${i + 1}. ${triggerRow(t, reveal, all)}`),
	];
}

/** One trigger in full: what it does, its options, and its state. `index` is 1-based, as the
 * list numbers them. Returns a single refusal line for a bad number. */
export function describeTriggerDetail(index: number, fullRequested: boolean): string[] {
	const all = sweptTriggers();
	if (!Number.isInteger(index) || index < 1 || index > all.length) {
		return [all.length ? `no trigger ${index} — you have ${all.length}.` : "no triggers planted"];
	}
	if (getTriggerView() === "hidden") return [triggersHiddenLine(all.length)];
	const t = all[index - 1];
	const lines = [
		`Trigger ${index}, planted by ${t.installedByName} (#${t.installedBy}) at ${tierLabel(tierOf(t.plantedDepth))}.`,
		`Strength now: ${describeStrength(t)}.`,
		t.fireOn
			? `When: ${describeCondition(t)}.`
			: triggerPhrasesVisible(fullRequested)
			? `Word: "${t.phrase}".`
			: "Word: hidden. Show trigger words, on the Triggers tab, reveals it.",
		`What it does: ${t.actions.map(describeAction).join("; ") || "nothing at first"}.`,
	];
	// Delay chains (v1.43.0): she sees the chain only here and in the lists (decision 4).
	if (t.holdMs) lines.push(`It holds for ${describeWait(t.holdMs)}.`);
	if (t.then) lines.push(`Then: ${describeChain(t).join("; then ")}.`);
	if (t.chainRun) lines.push(`Its chain is running: step ${t.chainRun.next + 1} in ${describeWait(Math.max(0, t.chainRun.leftMs))}.`);
	const options = describeOptions(t);
	if (options) lines.push(`Also: ${options}.`);
	if (isTriggerInEffect(t)) lines.push("It is holding you right now.");
	return lines;
}

/** How many of a trigger's actions a row names before "+N more". */
const ROW_ACTIONS = 2;

/** One trigger as a row, shared by /echs triggers, Settings > Planted and the popup so they cannot
 * drift (v1.16.30, UI lab review F5): who planted it first (DW), then what sets it off → what it
 * does, then short tags. "Mira: when anyone gags you → hands behind your back · holding you now".
 * The word follows `reveal` (the Show-trigger-words setting); the number after the name only
 * when someone else in `all` has the same name. The strength is in the detail view. */
export function triggerRow(t: Trigger, reveal: boolean, all: Trigger[] = [t]): string {
	const twin = all.some((o) => o.installedBy !== t.installedBy && o.installedByName === t.installedByName);
	const who = twin ? `${t.installedByName} (#${t.installedBy})` : t.installedByName;
	const holding = isTriggerInEffect(t) ? " · holding you now" : "";
	// "Who only" (v1.16.30): the v0.88.0 row, who and how strong, with the name first (DW).
	if (getTriggerView() === "who") return `${who}: ${reveal && t.phrase ? `"${t.phrase}", ` : ""}${describeStrength(t)}${t.spent ? " · used up" : ""}${holding}`;
	const when = t.fireOn ? describeCondition(t) : reveal && t.phrase ? `"${t.phrase}"` : "a word (hidden)";
	const acts = t.actions.map(describeAction);
	const does = acts.length ? acts.slice(0, ROW_ACTIONS).join("; ") + (acts.length > ROW_ACTIONS ? ` +${acts.length - ROW_ACTIONS} more` : "") : "nothing yet";
	const tags: string[] = [];
	if (t.spent) tags.push("used up");
	else if (t.oneShot) tags.push("works once");
	if (t.then) tags.push(t.chainRun ? `next step in ${describeWait(Math.max(0, t.chainRun.leftMs))}` : `${t.then.length + 1} steps`);
	if (t.whileWorn) tags.push(compulsionAct(t.act)?.pose ? "holds while in the pose" : t.noRemove ? "holds while worn, can't take it off" : "holds while worn");
	const strength = describeStrength(t);
	if (!strength.startsWith("full strength")) tags.push(/faded|expired|vague/.test(strength) ? strength.replace(/\s*\(\d+\)$/, "") : "fading");
	if (holding) tags.push("holding you now");
	return `${who}: ${when} → ${does}${tags.length ? ` · ${tags.join(" · ")}` : ""}`;
}

/** What a list says when her setting hides her triggers: that they exist, how many, and where the
 * setting is. Never what they are. */
export function triggersHiddenLine(count: number): string {
	return `You have ${count} trigger${count === 1 ? "" : "s"} planted. Your "My triggers list" setting (Triggers tab) hides them. /echs forgettrigger all still forgets them.`;
}

/** The list after sweeping out the dead. Reading the list is the natural moment for it — there
 * is no tick we are guaranteed to be present for, and a trigger holding the subject is spared
 * until it lets go. */
export function sweptTriggers(): Trigger[] {
	pruneFadedTriggers(isTriggerInEffect);
	return listTriggers();
}

/** A stored action id in words, for the detail view. A suggestion reads as its first help
 * example ("you cannot move"), which is by construction a phrase that means it. */
export function describeAction(id: string): string {
	if (id.startsWith("touch:")) {
		const word = id.slice("touch:".length);
		return word === "all" ? "you cannot touch yourself" : `you cannot touch your ${word}`;
	}
	if (id === DROP_ACTION) return "you drop straight into trance";
	if (id.startsWith(REACT_PREFIX)) {
		const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
		if (!r) return "a reaction that is gone";
		const what = describeConditionFor({ ...(r as TriggerCondition), gate: undefined }, r.installedBy, "you");
		return `while it holds you, ${what}: ${r.actions.map(describeAction).join("; ")}`;
	}
	const say = parseSayAction(id);
	if (say) return `you say "${say.text}"${say.times > 1 ? ` ${say.times} times` : ""}`;
	const phantom = parsePhantomId(id);
	if (phantom) return describePhantom(phantom);
	const pet = parsePetId(id);
	if (pet) return describePet(pet);
	const must = parseMustSayAction(id);
	if (must) return describeMustSay(must);
	if (id === REAL_ACTION) return "the bindings feel real";
	const seen = parseSeeId(id);
	if (seen) return describeSee(seen);
	if (id.startsWith("act:")) {
		const { base, times } = parseActId(id);
		const suffix = times > 1 ? ` ${times} times` : "";
		if (base === "act:vague") return `you touch yourself somewhere${suffix}`;
		if (base === "act:genital") return `you touch yourself between your legs${suffix}`;
		if (base === "act:sip") return `you take a sip of your drink${suffix}`;
		if (base.startsWith("act:bare:")) {
			const key = base.slice("act:bare:".length);
			return `${BARE_ACTS.find((a) => a.key === key)?.say ?? `you ${key}`}${suffix}`;
		}
		const [, activity, word] = base.split(":");
		return `you ${activityWord(activity)} your ${word ?? "body"}${suffix}`;
	}
	return SUGGESTIONS.find((s) => s.id === id)?.examples[0] ?? id;
}

/** Why "forget every trigger" may not run now, or null if it may (DW, 2026-09-25: not while a
 * trigger or a session has hold of you; clear that first). Shared by /echs forgettrigger all and
 * the settings screen's Clear All, so the two refuse on the same terms. */
export function clearAllRefusal(): string | null {
	// The Extreme lock covers removing triggers too (DW, job2.md §5.4).
	if (extremeLocked()) return extremeRefusal();
	// v1.29.0: her setting (removal.ts). Struggle takes them one at a time; Can't not at all.
	const mode = getTriggerRemoval();
	if (mode === "cant") return "You can't remove triggers planted in you (your Triggers tab setting). Whoever planted one can, by saying so, and so can a full keyholder.";
	if (mode === "struggle") return "Your triggers don't all come out at once: try them one at a time (one try every 30 minutes).";
	if (isSessionLive()) {
		return "A hypnosis session is running on you. End it first (/echs safeword always works), then clear your triggers.";
	}
	const held = listTriggers().filter(isTriggerInEffect).length;
	if (held) {
		return (
			`${held === 1 ? "A trigger is" : `${held} triggers are`} holding you right now. ` +
			"Let go of it first (wait, be released, or /echs safeword), then clear your triggers."
		);
	}
	return null;
}

/** Keyed by installer AND key (the phrase, for a phrase trigger) — two people can plant the same word, and one wearing
 * off must not cancel the other's. */
function timerKey(trigger: Trigger): string {
	return `trigger:${trigger.installedBy}:${trigger.key}`;
}

/** Let a fired trigger wear off on its own. Re-firing restarts the clock rather than
 * stacking a second timer — scheduleTimer replaces by key. */
function scheduleAutoRelease(trigger: Trigger): void {
	// A length the hypnotist said for this step ("kneel for 10 minutes", v1.43.0), else her setting.
	const ms = trigger.holdMs ?? getTriggerDuration() * 60_000;
	cancelTimer(timerKey(trigger));
	if (ms <= 0) return; // 0 means it holds until released deliberately
	scheduleTimer(timerKey(trigger), ms, () => {
		undoHold(trigger);
		tellPlayer("Whatever was holding you loosens on its own.");
	});
	log(`trigger "${trigger.phrase || trigger.key}" will release itself in ${describeWait(ms)}`);
}

/** Undo everything a named trigger applied: the planter, whoever the trigger's scope lets use it,
 * or whoever set off a holding compulsion. Never the subject herself (v1.35.1, DW: a player
 * releasing her own "helper" by saying the line was a bug). Her ways out are the safeword and the
 * trigger's own time limit. */
function handleTriggerRelease(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return false;
	const numbered = parseNumberedCompulsion(content);
	if (sender === Player?.MemberNumber) {
		const isRelease = numbered?.verb === "release" || COMPULSION_RELEASE.some((p) => p.test(text)) || TRIGGER_RELEASE.some((p) => p.test(text));
		if (!isRelease) return false;
		log("a release said by the subject herself: not taken");
		tellPlayer("You can't release yourself. Only whoever planted it can, or it lets go on its own in time. Your safeword always works.");
		return true;
	}
	if (numbered?.verb === "release") {
		releaseNumberedCompulsion(sender, numbered.n);
		return true;
	}
	if (COMPULSION_RELEASE.some((p) => p.test(text))) {
		// The one who planted them, or (DW 2026-11-22) the one who SET IT OFF, for that compulsion and
		// only while it holds: "when anyone gropes you" set off by Zed while the planter is away
		// would otherwise leave nobody but her safeword. Nobody else: there is no secret word to know.
		const isHolding = (t: Trigger) => isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0;
		const mine = listTriggers().filter((t) => t.fireOn && t.installedBy === sender);
		const setOff = listTriggers().filter((t) => t.fireOn && t.installedBy !== sender && compulsionSetOffBy.get(t.key) === sender && isHolding(t));
		if (!mine.length && !setOff.length) {
			if (isSessionActiveWith(sender) || listTriggers().some((t) => t.installedBy === sender))
				tellHypnotist(sender, "[trigger] No compulsion of yours is planted in them.");
			return true;
		}
		const held = [...mine.filter(isHolding), ...setOff];
		// Chains stop with the release (v1.43.0).
		const stopped = [...mine, ...setOff].filter((t) => stopChain(t)).length;
		for (const t of held) undoTrigger(t);
		for (const t of mine) sweepSpent(t);
		if (stopped && !held.length) {
			tellHypnotist(sender, `[trigger] Released. Nothing was holding them, but ${stopped === 1 ? "a chain's later steps are" : `${stopped} chains' later steps are`} stopped.`);
			return true;
		}
		if (held.length) {
			tellPlayer("Whatever was holding you lets go.");
			// A one-time compulsion that has gone off is used up once it lets go, as a word trigger is.
			const kept = held.filter((t) => listTriggers().some((x) => x.key === t.key)).length;
			const what = held.length === 1 ? "The compulsion" : `${held.length} compulsions`;
			const after = kept === held.length ? "still planted" : kept === 0 ? (held.length === 1 ? "it was one-time, so it is used up" : "they were one-time, so they are used up") : `${kept} still planted, the one-time ones used up`;
			tellHypnotist(sender, `[trigger] Released. ${what} holding them let go; ${after}.`);
		} else {
			tellHypnotist(sender, "[trigger] Released, but no compulsion of yours was holding them right now. They are still planted.");
		}
		return true;
	}
	for (const pattern of TRIGGER_RELEASE) {
		const match = pattern.exec(text);
		if (!match) continue;
		const phrase = cleanPhrase(match[1]);
		const trigger = triggersReleasableBy(sender, phrase)[0];
		// v1.2.2: every outcome is said to the hypnotist (rule 5). This was console-only, so a
		// misspelt or wrong name looked exactly like a release that worked. Only to someone who has
		// planted in her or has her under, so a stray "you are released from homework" nags nobody.
		if (!trigger) {
			log(`release asked for "${phrase}" but no trigger of theirs matches`);
			if (isSessionActiveWith(sender) || listTriggers().some((t) => t.installedBy === sender))
				tellHypnotist(sender, `[trigger] Nothing called "${phrase}" that you can release is planted in them. /echs triggers on their side lists what is.`);
			return true;
		}
		// Holding her, or still landing (its paced steps not all applied yet).
		const holding = isTriggerInEffect(trigger) || timerDeadline(drainKey(trigger)) > 0;
		// Its chain stops too (v1.43.0): released means over, not "wait for the next step".
		const stopped = stopChain(trigger) ? " Its later steps are stopped." : "";
		undoTrigger(trigger);
		if (holding) {
			tellPlayer("Whatever was holding you lets go.");
			tellHypnotist(sender, `[trigger] Released. What it was holding lets go.${stopped}`);
		} else {
			tellHypnotist(sender, `[trigger] Released, but it was not holding them right now.${stopped}`);
		}
		return true;
	}
	return false;
}

/** Returns true if a trigger fired on this line. */
// Formal reinforcement: "a brief re-induction by the original hypnotist resets the clock".
//
// Gated on a LIVE session with them, which is what a re-induction means — the subject went
// back under for it. Without that gate the phrase is a magic word any hypnotist could drop in
// passing to keep their work alive forever, which is precisely the plant-and-forget mechanic
// decay exists to replace.
const REINFORCE = [
	/\b(?:that|the|your) triggers? (?:will |)(?:holds?|stays?|remains?|settles? deeper)\b/,
	/\breinforce (?:that|the|your) triggers?\b/,
	/\b(?:that|the|your) triggers? (?:is|are) (?:stronger|deeper) now\b/,
	/\blet (?:that|the|your) triggers? (?:settle|sink) deeper\b/,
];

/** Pure: is this the reinforcing wording? For the popup's suite. */
export function isReinforceLine(content: string): boolean {
	return REINFORCE.some((p) => p.test(normalize(content)));
}

function handleReinforcement(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!REINFORCE.some((p) => p.test(text))) return false;
	if (!getFeatures().triggerControl) {
		tellHypnotist(sender, '[trigger] Refused — they have not enabled "Triggers".');
		return true;
	}
	// Reinforcing is not planting, so it does NOT ask for Deep again — it asks only that they
	// are actually under with you. Requiring the planting depth would mean a trigger could
	// only ever be maintained by repeating the hardest part of the work that made it.
	if (!isSessionActiveWith(sender)) {
		tellHypnotist(sender, "[trigger] Refused — reinforcing is a re-induction: they have to be under with you.");
		return true;
	}
	const count = reinforceTriggersBy(sender);
	if (!count) {
		tellHypnotist(sender, "[trigger] Nothing of yours is planted in them to reinforce.");
		return true;
	}
	tellHypnotist(sender, `[trigger] Reinforced ${count === 1 ? "1 trigger" : `${count} triggers`} back to full strength.`);
	announce("trigger-reinforced");
	return true;
}

// --- "Sink deeper" (v0.95.0, DW 2026-09-26, from job.md) --------------------------------------
// One tier deeper mid-trance; session.tryDeepen() decides, from her settings, whether it may and
// whether it takes. Every outcome is said to the hypnotist (rule 5), in bands only, never the tier.
const DEEPEN = [
	/\b(?:sink|go|drop|fall|sleep|relax|slip|drift|let go|melt|float) (?:down )?(?:even |much |a little |a bit |further and |ever )?deeper\b/,
	/\bdeeper and deeper\b/,
	/\bdeeper (?:down )?(?:into|in) (?:trance|the trance|sleep)\b/,
];
const DEEPEN_NEGATED =
	/\b(?:do not|don t|dont|never|not|no|cannot|can t)\s+(?:(?:sink|go|drop|fall|sleep|relax|slip|drift|let go|melt|float)\s+(?:any\s+)?)?deeper\b/;

export function isDeepeningLine(content: string): boolean {
	const text = normalize(content);
	return DEEPEN.some((p) => p.test(text)) && !DEEPEN_NEGATED.test(text);
}

function handleDeepening(sender: number, line: string): boolean {
	if (!isDeepeningLine(line)) return false;
	if (!isSessionActiveWith(sender) || !isHypnotized()) {
		log(`heard a deepening line from ${sender} but she is not under with them`);
		return true;
	}
	if (!mentionsAnyName(line, playerOwnNames())) {
		log(`heard a deepening line from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	// A trigger or compulsion being planted (its rest is re-read through here with rereadingRest):
	// a deepening is not something one can hold, and it must not happen now instead.
	if (isRecording() || rereadingRest) {
		tellHypnotist(sender, "[deepen] A trigger cannot hold a deepening. The instant drop can: \"…you will drop into trance\".");
		return true;
	}
	// Counting her up (v1.48.0, DW: the count is locked in): no deepening until it ends.
	if (isCountingUp(sender)) {
		tellHypnotist(sender, "[deepen] You are counting them up. Finish the count first, or let it lapse (2 minutes without a number).");
		return true;
	}
	const r = tryDeepen(sender);
	switch (r.kind) {
		case "deeper":
			pulse();
			announce("deepen");
			if (r.pulledBack) {
				// She had chosen to wake gently and was on her way up (v1.38.0).
				tellPlayer("Their voice reaches you on the way up, and you sink back under.");
				tellHypnotist(sender, `[deepen] It takes: you draw them back down before they surface. They are ${r.band}, and the trance goes on.`);
			} else tellHypnotist(sender, `[deepen] It takes. They are ${r.band}.`);
			break;
		case "failed":
			tellPlayer(flavor("deepen-failed"));
			tellHypnotist(sender, "[deepen] It does not take hold this time.");
			break;
		case "surfaced":
		case "woke":
			reportSurfacing(sender, r, "It does not take, and they");
			break;
		case "ceiling":
			tellHypnotist(sender, "[deepen] They are already as deep as they let themselves go this way.");
			break;
		case "never":
			tellHypnotist(sender, "[deepen] They do not let themselves be taken deeper this way.");
			break;
		case "cooldown":
			tellHypnotist(sender, `[deepen] The last one is still settling. Try again in ${r.seconds}s.`);
			break;
		case "needs-command":
			tellHypnotist(sender, "[deepen] Give them a suggestion to follow first; the last deepening needs something to settle on.");
			break;
	}
	return true;
}

/** She came up, fighting: from a missed deepening (`lead` "It does not take, and they") or from her
 * own /echs fight mid-trance (v0.97.0). A new tier is the room's to see; a smaller rise is hers,
 * and the hypnotist is told either way, in bands. */
function reportSurfacing(
	sender: number,
	r: { kind: "surfaced"; band: string; crossed: boolean } | { kind: "woke" },
	lead: string,
): void {
	if (r.kind === "woke") {
		announce("deepen-woke");
		tellHypnotist(sender, `[deepen] ${lead} fight their way up and out of it. They are awake.`);
		return;
	}
	if (r.crossed) {
		announce("deepen-surface");
		tellHypnotist(sender, `[deepen] ${lead} push back up. They are ${r.band}.`);
	} else {
		tellPlayer(flavor("deepen-rise"));
		tellHypnotist(sender, `[deepen] ${lead} push back up a little.`);
	}
}

registerStruggleReporter((hypnotistId: number, r: StruggleOutcome) => {
	if (r.kind === "surfaced" || r.kind === "woke") reportSurfacing(hypnotistId, r, "They");
});

function handleTriggerFiring(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text) return false;
	// A line a trigger made us say never fires our own triggers — see FORCED_ECHOES.
	if (isForcedEcho(sender, content)) return false;
	// Nor does the rest of a compulsion being planted — see handleConditionStart.
	if (rereadingRest) return false;
	// Someone speaking may be what a compulsion is waiting for.
	fireEventCompulsions("speak", sender);
	const matched = triggersFiredBy(sender, text);
	if (!matched.length) return false;
	// Don't double-fire while the installer already has us under and is speaking
	// suggestions directly — the words would land twice.
	for (const trigger of matched) {
		// A chain (v1.43.0) still fires: its later steps are the point, and DW's decision 5 has chains
		// running in a trance, "typically with shorter waits".
		if (installerHasSession(trigger) && !trigger.then?.length) {
			log(`trigger "${trigger.phrase}" suppressed — installer already has a live session`);
			continue;
		}
		fireTrigger(trigger, sender);
	}
	return true;
}

// --- Carry-forward -----------------------------------------------------------------
// v1.47.0 (job7 decision 5): a delay chain started in the trance ends with it, but the carry phrases
// keep it. "That will stay with you" right after the chain started (nothing new landed since, besides
// its own first step) keeps that chain; "all of this stays with you" keeps every chain this
// hypnotist started in the trance, along with everything else. "Forget what I said" puts them back.
// Only this run: the trigger's next firing in a trance ends with that trance again, as planted.

/** Chains started in the trance: trigger key -> appliedStamp() when it started. */
const chainStarts = new Map<string, number>();
/** Chains a carry phrase kept, by trigger key -> the hypnotist whose trance they belonged to. */
const keptByCarry = new Map<string, number>();

/** The chain "that" means, if the last thing that happened was one starting in sender's trance. */
function lastChainOf(sender: number): Trigger | null {
	let best: Trigger | null = null;
	let bestStamp = -1;
	for (const t of listTriggers()) {
		const stamp = chainStarts.get(t.key);
		if (stamp === undefined || t.chainRun?.session !== sender || stamp < bestStamp) continue;
		best = t;
		bestStamp = stamp;
	}
	if (!best) return null;
	const own = new Set(best.actions);
	return appliedSince(bestStamp).every((id) => own.has(id)) ? best : null;
}

/** Keep chains past the wake. Returns the triggers kept. */
function keepChains(sender: number, all: boolean): Trigger[] {
	const chosen = all ? listTriggers().filter((t) => t.chainRun?.session === sender) : [lastChainOf(sender)].filter((t): t is Trigger => !!t);
	for (const t of chosen) {
		delete t.chainRun!.session;
		keptByCarry.set(t.key, sender);
		log(`carry: chain on "${t.phrase || t.key}" kept past the wake`);
	}
	if (chosen.length) updateTriggers();
	return chosen;
}

/** "Forget what I said": chains a carry phrase kept end with the trance again. */
function unkeepChains(sender: number): number {
	let n = 0;
	for (const [key, who] of [...keptByCarry]) {
		if (who !== sender) continue;
		keptByCarry.delete(key);
		const t = listTriggers().find((x) => x.key === key);
		if (!t?.chainRun || !isSessionActiveWith(sender)) continue;
		t.chainRun.session = sender;
		n++;
	}
	if (n) updateTriggers();
	return n;
}

function chainNames(ts: Trigger[]): string {
	return ts.map((t) => (t.phrase ? `"${t.phrase}"` : "the compulsion")).join(", ");
}
// "That will stay with you" keeps the suggestion just given; saying it again after another
// one keeps that too. See carry.ts for why it targets rather than sweeping.

const CARRY_LAST = [
	/\b(?:that|this|it) (?:will |)stays? with (?:you|her|him|them)\b/,
	/\byou will keep (?:that|this|it)\b/,
	/\b(?:that|this|it) (?:will |)(?:stay|stays|remain|remains) (?:with you )?(?:when|after) you wake\b/,
	/\byou will carry (?:that|this|it) with you\b/,
	/\b(?:that|this|it) (?:one |)stays\b/,
];
const CARRY_ALL = [
	/\ball of (?:this|that|it) (?:will |)stays? with you\b/,
	/\b(?:all|everything) (?:of it |)(?:will |)stays? with you\b/,
	/\byou will keep (?:all of |)(?:this|everything)\b/,
	/\beverything i (?:have |)told you stays\b/,
];
const CARRY_CANCEL = [
	/\b(?:this|that|it|none of it|nothing) will not stay with you\b/,
	/\bforget what i (?:said|told you)\b/,
	/\bnothing stays with you\b/,
];

/** Apply one action by id, covering both the suggestion table and the parameterised
 * body-part ids. Shared by carry's re-apply and its undo so the two cannot drift. */
function applyActionById(id: string): void {
	const pet = parsePetId(id);
	if (pet) {
		if (getFeatures().speechRestriction) applyPet(pet.animal, pet.level);
		return;
	}
	if (id === REAL_ACTION) {
		const f = getFeatures();
		if (bindingsShown()) makeReal((k) => (f[k] ? null : "not enabled"));
		return;
	}
	const see = parseSeeId(id);
	if (see) {
		if (getFeatures().illusionControl) showSee(see);
		return;
	}
	if (id.startsWith("touch:")) {
		const word = id.slice("touch:".length);
		if (word === "all") setAllSelfTouchBlocked(true);
		else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], true);
		return;
	}
	SUGGESTIONS.find((s) => s.id === id)?.run();
}

function undoActionById(id: string): void {
	if (parsePetId(id)) {
		releasePet();
		return;
	}
	if (id === REAL_ACTION) {
		unmakeReal();
		return;
	}
	if (id.startsWith(SEE_PREFIX)) {
		clearIllusion();
		return;
	}
	if (id.startsWith("touch:")) {
		const word = id.slice("touch:".length);
		if (word === "all") setAllSelfTouchBlocked(false);
		else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], false);
		return;
	}
	SUGGESTIONS.find((s) => s.id === id)?.undo?.();
}

// Registered at module load: carry.ts needs these but importing voice.ts from it would be
// circular, so the dependency runs one way and the functions are handed over.
registerCarryHandlers(applyActionById, undoActionById);
// The bondage picker's item (v1.23.0).
registerHiddenHandler("see-item", handlePickedItem);
// "The ropes feel real" lets go of a Freeze or wardrobe block it put on only when nothing else wants it
// (v1.23.1): "you cannot move", the wardrobe block, or the trance itself.
setSharedHeldElsewhere((e) => {
	const said = appliedSuggestions();
	if (e === "Freeze") return isHypnotized() || said.includes("movement-block") || said.includes("movement-lock") || carriedIds().some((c) => c === "movement-block" || c === "movement-lock");
	if (e === "BlockWardrobe") return said.includes("clothing-block") || carriedIds().includes("clothing-block");
	return false;
});

// --- surviving a disconnect ---------------------------------------------------------------
// A trigger was never part of the session — the whole point of one is that it fires outside
// a trance — so a fired trigger with time left on it serves out the REMAINDER after a
// reconnect, regardless of the five-minute session window and regardless of whether the
// hypnotist ever comes back. Dropping and rejoining must not be a way to reset every clock
// currently holding you.
function holdRecord(t: Trigger): SavedTrigger {
	return { key: timerKey(t), actions: t.actions, until: timerDeadline(timerKey(t)) };
}

/** Put a trigger's hold back, on the time it had left. Shared by a reconnect and a wake. */
function restoreHold(saved: SavedTrigger): void {
	const trigger = holdables().find((t) => timerKey(t) === saved.key);
	if (!trigger) {
		log(`recovery: trigger ${saved.key} no longer exists, nothing to restore`);
		return;
	}
	for (const id of saved.actions) {
		try {
			applyActionById(id);
		} catch (err) {
			warn(`recovery: could not re-apply "${id}":`, err);
		}
	}
	markActive(saved.key);
	// until === 0 is the duration-0 case: applied, with no clock, until released deliberately.
	const remaining = saved.until ? saved.until - Date.now() : 0;
	if (remaining > 0) {
		scheduleTimer(saved.key, remaining, () => {
			undoHold(trigger);
			tellPlayer("Whatever was holding you loosens on its own.");
		});
	}
	// Re-saved, which also re-arms the heartbeat: otherwise the copy on disk is the one read
	// at startup and goes stale — a second reload after this trigger lets go would put it
	// back on again.
	saveForReconnect();
	log(
		`recovery: trigger "${trigger.phrase}" restored with ` +
			`${remaining > 0 ? `${Math.round(remaining / 60_000)} min left` : "no clock"}`,
	);
}

registerTriggerRecovery(() => holdables().filter((t) => isActive(timerKey(t))).map(holdRecord), restoreHold);

// A HOLD FROM BEFORE THE TRANCE OUTLIVES THE WAKE (Valerie, 2026-10-31; DW 2026-11-05). A trance
// carries such a hold along, but an ordinary wake clears everything, so a trigger with time left
// stopped early because of a trance that had nothing to do with it. It now finishes its time.
// A hold from a trigger fired DURING the trance still ends with it. The safeword never asks this.
onWakeKeep((hypnotizedAt) => {
	const kept = holdables().filter((t) => isActive(timerKey(t)) && (holdStartedAt.get(timerKey(t)) ?? Infinity) < hypnotizedAt);
	if (!kept.length) return;
	const records = kept.map((t) => ({ trigger: t, saved: holdRecord(t) }));
	return () => {
		for (const { trigger, saved } of records) {
			// A used-up one-shot is swept at teardown because nothing should be holding by then. This
			// one is, and undoTrigger removes it when it lets go.
			const owner = ownerOf(trigger);
			if (!listTriggers().includes(owner)) saveTrigger(owner);
			restoreHold(saved);
		}
		tellPlayer("You wake, but what held you before the trance still holds.");
	};
});

// The hypnotist's list (planted.ts): theirs only, in words, and a band rather than the number.
/** One trigger in words: the planted list (the planter's) and, since v1.16.2, a full keyholder's. */
function plantedEntryOf(t: Trigger): PlantedEntry {
	const now = triggerStrength(t);
	return {
		word: t.phrase,
		when: (t.fireOn && describeCondition(t)) || "",
		does: [...t.actions.map(describeAction), ...describeChain(t).map((d) => `then ${d}`)],
		strength:
			now < TRIGGER_GHOST_THRESHOLD
				? "a vague pull only"
				: now >= t.plantedDepth
					? "full strength"
					: `fading, reaches ${tierLabel(tierOf(now))}`,
		once: !!t.oneShot,
		holding: isTriggerInEffect(t),
	};
}
registerPlantedDescriber(plantedEntryOf);
/** What a hypnotist's lists show of theirs, in order: the source of the compulsion numbers too. */
function plantedTriggersOf(hypnotist: number): Trigger[] {
	return listTriggers()
		.filter((t) => t.installedBy === hypnotist && !t.spent && triggerStrength(t) > 0)
		.slice(0, MAX_PLANTED_ENTRIES);
}
registerPlantedSource((hypnotist): PlantedEntry[] => plantedTriggersOf(hypnotist).map(plantedEntryOf));

/** Handle "that will stay with you" / "all of this stays with you" / "forget what I said".
 * Returns true if the line was one of them. Requires a live trance and the subject's name,
 * exactly like trigger setup — making something outlive a session should never be reachable
 * in ordinary conversation. */
function handleCarryControl(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return false;

	if (CARRY_CANCEL.some((p) => p.test(text))) {
		const unkept = unkeepChains(sender);
		if (unkept) tellHypnotist(sender, `[carry] ${unkept === 1 ? "The chain" : "The chains"} you kept will end when they wake again.`);
		if (!isCarrierOf(sender)) return unkept > 0;
		if (releaseCarried("the hypnotist took it back")) {
			tellPlayer("Whatever was going to stay with you doesn't.");
		}
		return true;
	}

	// All-of-it is checked first: "all of this stays with you" also matches the narrower
	// "this stays" pattern, and the broader reading has to win its own wording.
	const all = CARRY_ALL.some((p) => p.test(text));
	if (!all && !CARRY_LAST.some((p) => p.test(text))) return false;
	if (!isSessionActiveWith(sender) || !mentionsAnyName(content, playerOwnNames())) return false;

	// A delay chain first (v1.47.0): told to the hypnotist only, since a chain is hidden from her
	// unless she looks (decision 4).
	const kept = keepChains(sender, all);
	if (kept.length) tellHypnotist(sender, `[carry] The chain on ${chainNames(kept)} keeps going after they wake.`);
	if (kept.length && !all) return true;

	const wanted = all ? appliedSuggestions() : lastApplied();
	// "All of this" with only chains to keep: done, no "give the suggestion first".
	if (all && kept.length && !wanted.length) return true;

	const character = roomCharacter(sender);
	const result = carryThese(sender, nameOrNumber(character, sender), wanted);
	// The refusal goes to the HYPNOTIST, not the subject — same split as trigger setup, and
	// for the same reason: the subject learning "they aren't trusted enough yet" breaks the
	// fiction, while the hypnotist not learning it leaves them guessing.
	if (result.refusal) tellHypnotist(sender, `[carry] Refused — ${result.refusal}`);
	if (result.subject) tellPlayer(result.subject);
	// Rule 5: what didn't fit is said, not dropped in silence (v1.22.1).
	if (result.dropped?.length)
		tellHypnotist(sender, `[carry] The most that can stay is ${MAX_CARRIED}, so the oldest won't: ${result.dropped.map(describeAction).join("; ")}.`);
	return true;
}

// --- Wake ------------------------------------------------------------------------------
// Checked before everything else. Ending a trance answers to no permission — same
// principle as a remote release always being honored — so it doesn't belong in the
// permission-gated table, and it must not be shadowed by a suggestion that happens to
// share a word with it.

const WAKE_PATTERNS = [
	// Bare "wake" included: DW tried "Missy wake" and nothing happened. Guarded against
	// first-person the same way the other bare imperatives are.
	/(?<!\bi )(?<!\bwe )\bwake\b/,
	/\bwake up\b/,
	/\bwake now\b/,
	/\byou (?:are|will be) (?:wide )?awake\b/,
	/\byou (?:will |)wake (?:up )?(?:now|when|on)\b/,
	/\bawaken\b/,
	/\bcome back to me\b/,
	/\bcome out of (?:it|trance|the trance)\b/,
];

export function isWakeLine(content: string): boolean {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return false;
	return WAKE_PATTERNS.some((p) => p.test(text));
}

// Walking trance — "walk with me" thins the veil and lifts the freeze without ending the
// trance; "be still" puts it back. ENTER phrases are checked before LEAVE, so
// "stay with me as you move" reads as entering rather than as the bare "stay" that leaves.
const WALK_ENTER_PATTERNS = [
	/\bwalk with me\b/,
	/\bcome (?:and )?walk with me\b/,
	/\b(?:stay|come) with me as you (?:move|walk)\b/,
	/\byou (?:can|may) (?:move|walk) (?:with me |)(?:but |and |)stay under\b/,
	/\byou (?:can|may) walk(?: with me)?\b/,
	/\bmove with me\b/,
	// Not "on your feet" (v1.53.1): the stand line, the popup and the wiki all offer it for stand.
];
// Only ever consulted while already walking, so these can be the plain words for "stop" —
// outside walking trance they fall through to the movement suggestion instead.
const WALK_LEAVE_PATTERNS = [
	/\bbe still\b/,
	/\bbe frozen\b/,
	// Not "stop following me": that releases the follow, and leaving walking trance would eat it.
	/\bstop\b(?! following)/,
	/\b(?:stand|hold|stay) still\b/,
	/\bstay put\b/,
	/\bstillness\b/,
	/\bfreeze again\b/,
	// Not "stay in this room" (v1.36.0): that is the stay-in-the-room hold, not "be still".
	/\bstay\b(?! (?:in|inside|within) (?:this|the) room\b)/,
];

/** Which walking-trance wording a line is, ignoring whether she is walking. Pure; for the popup's
 * suite, which checks that what the popup types is what this file listens for. */
export function walkingLineKind(content: string): "enter" | "leave" | null {
	const text = normalize(content);
	if (WALK_ENTER_PATTERNS.some((p) => p.test(text))) return "enter";
	if (WALK_LEAVE_PATTERNS.some((p) => p.test(text))) return "leave";
	return null;
}

/** Returns true if the line changed walking-trance mode and has been dealt with. */
function handleWalkingTrance(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text || isSelfReferential(text)) return false;
	const wantsEnter = WALK_ENTER_PATTERNS.some((p) => p.test(text));
	// Leave phrases only mean "return to full trance" while walking; otherwise they belong to
	// the movement suggestion, and swallowing them here would stop an ordinary "stay still"
	// from ever freezing anyone.
	const wantsLeave = isWalkingTrance() && WALK_LEAVE_PATTERNS.some((p) => p.test(text));
	if (!wantsEnter && !wantsLeave) return false;
	if (!hasLiveSessionWith(sender)) {
		log(`heard a walking-trance line from ${sender} but they have no session with you`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard a walking-trance line from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	// Enter wins a tie: "stay with me as you move" contains "stay". It only does anything from a
	// full trance, so if we are already walking this falls through to leave, which is correct —
	// nothing about "walk with me" should re-freeze someone already walking.
	if (wantsEnter && !isWalkingTrance()) {
		if (enterWalkingTrance()) pulse();
		else log(`walking-trance enter from ${sender} ignored — not under`);
		return true;
	}
	if (leaveWalkingTrance()) pulse();
	return true;
}

/** Waking on a count (v1.48.0, count-wake.ts): "Missy, on the count of five you will wake up" starts
 * it, then a line from them opening with a later number is a step, no name needed. Before the wake
 * words, since the announcement itself says "wake up". */
function handleCountWake(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text) return false;
	const total = countStart(text);
	if (total) {
		if (!hasLiveSessionWith(sender) || !mentionsAnyName(content, playerOwnNames())) return false;
		if (!startCountUp(sender, total)) return false;
		tellHypnotist(sender, `[wake] Counting them up: each number lifts them, and at ${total} they wake. Deepening waits until the count ends.`);
		return true;
	}
	if (!isCountingUp(sender)) return false;
	const n = countNumber(text);
	if (!n) return false;
	const r = countUpStep(sender, n);
	if (r === "lifted") tellPlayer(gentleRiseLine());
	// v1.53.1: "Three, wake up, Missy" takes the step and still lets the wake words below have it.
	return r !== "ignored" && !isWakeLine(content);
}

/** Returns true if the line was a wake-up keyword and has been dealt with. */
function handleWakeLine(sender: number, content: string): boolean {
	if (!isWakeLine(content)) return false;
	if (!hasLiveSessionWith(sender)) {
		log(`heard a wake keyword from ${sender} but they have no session with you`);
		return true;
	}
	// Named, like every other suggestion — otherwise "wake up" in ordinary room chat would
	// end someone's session from across the room.
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard a wake keyword from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	wakeByHypnotist(sender);
	return true;
}

/** Returns true if the line was a body-part command and has been dealt with. */
function handleBodyPartLine(sender: number, content: string): boolean {
	const cmd = matchBodyPartCommand(content);
	if (!cmd) return false;
	const label = cmd.all ? "self-touch" : `touch:${cmd.word}`;
	if (!canCommand(sender, "body-part")) {
		log(`heard "${label}" from ${sender} but no active session with them — ignoring`);
		return true;
	}
	if (!mentionsAnyName(content, playerOwnNames())) {
		log(`heard "${label}" from ${sender} but they didn't say your name — ignoring`);
		return true;
	}
	const features = getFeatures();
	if (!features.hypnoEnabled || !features.selfTouchControl) {
		log(`heard "${label}" from ${sender} but selfTouchControl isn't granted`);
		return true;
	}
	// Recordable into a trigger like any other suggestion. These take a different code
	// path because they carry a parameter, and that's exactly why they were silently
	// executing instead of being captured while a trigger was being built.
	const recorded = recordAction(cmd.all ? "touch:all" : `touch:${cmd.word}`);
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	if (cmd.all) setAllSelfTouchBlocked(cmd.block);
	else setBodyPartBlocked(cmd.word, cmd.groups, cmd.block);
	noteLanded(sender);
	const actionId = cmd.all ? "touch:all" : `touch:${cmd.word}`;
	if (cmd.block) {
		noteApplied(actionId);
	} else {
		noteReleased(actionId);
		dropCarried(actionId);
	}
	log(`${cmd.block ? "blocked" : "released"} ${label}`);
	if (!cmd.block) announce("selftouch-part-release");
	else if (cmd.all) announce("selftouch-applied");
	else announceBodyPartApplied(cmd.word);
	return true;
}

/** Called for every ordinary chat line we receive. Does nothing unless the speaker is the
 * person currently running a session on us. */
/** A line her hypnotist said to their group (v1.53.0, job9.md §6), as if said to her by name:
 * "everyone, kneel" (or "dolls, kneel" once the group has a name) becomes "Missy, kneel", so every
 * gate after this treats it exactly as a named command. Null when it isn't said to her group, when it
 * already names her, or when it plants: triggers, compulsions and delay chains stay one person at a
 * time (job9 §10), and so does anything said while a trigger is being recorded. Also null for the
 * group's own lines (naming it, adding, removing, dismissing), which are never commands. */
export function groupAddressedLine(sender: number, line: string): string | null {
	const name = groupNameFrom(sender);
	if (name === null) return null;
	const own = playerOwnNames();
	if (!own.length || mentionsAnyName(line, own)) return null;
	const rest = groupAddress(line, name);
	if (!rest) return null;
	if (isGroupMetaLine(rest, name)) return null;
	if (parseTriggerControl(rest) || isRecording() || splitChainLine(rest).steps.length) {
		log(`group line from ${sender} plants or records: one person at a time, ignored`);
		return null;
	}
	return `${own[0]}, ${rest}`;
}

/** The group's own lines said to her by name ("Rei, you are one of my dolls now"): the hypnotist's
 * client acts on them, and they must not land as a command (v1.53.0). */
function isGroupLineForMe(sender: number, line: string): boolean {
	if (currentHypnotistId() !== sender) return false;
	let rest = line;
	for (const n of playerOwnNames()) rest = rest.replace(new RegExp(String.raw`^\s*${escapeRegExp(n)}\b[\s,:;!.-]*|[\s,]+${escapeRegExp(n)}\s*([.!?]*)$`, "i"), "$1");
	return isGroupMetaLine(rest.trim(), groupNameFrom(sender) ?? "");
}

export function handleSpokenLine(sender: number, content: string): void {
	// BLOCKED ON HER OWN LIST (v1.17.0, DW): nothing they say reaches her. No command, no planting,
	// no trigger word, no "when Rei speaks". First, so no path below can reach round it.
	if (sender !== Player?.MemberNumber && accessLevelOf(sender) === "blocked") {
		log(`ignored a line from ${sender}: blocked`);
		return;
	}
	// Handing her over (v1.33.0, others.ts), before what she can hear: the one she is offered to must
	// be heard taking her even while she hears only her hypnotist's voice. Nothing else gets past
	// this way: a "take" line only counts from the one person on offer.
	if (!rereadingRest && handleHandLine(sender, content)) return;
	// WHAT SHE CANNOT HEAR CANNOT ACT ON HER (v0.93.0, DW). While she hears only one voice, or only
	// lines with her name, anything else said in the room is not read at all: no command, no
	// trigger word, no "when Rei speaks". Before everything, so no path below can reach round it.
	if (!hearsLine(sender, mentionsAnyName(content, playerOwnNames()))) {
		log(`did not hear ${sender}: hearing only ${hearingMode()?.kind === "voice" ? "one voice" : "her name"}`);
		return;
	}
	if (!rereadingRest) {
		conditionFailedOnLine = false;
		toldNotRecordingOnLine = false;
	}
	// Delay chains (v1.43.0): "…, 30 minutes later you will stand" while a trigger is set up.
	if (!rereadingRest && handleChainLine(sender, content)) return;
	if (commandQueue.length && !rereadingRest && !isOtherVoice(sender) && isControlLine(content)) flushCommands();
	// ADDRESSEE SCOPING, BEFORE ANY MATCHER READS THE LINE. "Missy, cum. Ella, kneel." used to
	// reach both clients whole: each saw its own name, each matched the whole line, and both
	// ran whichever suggestion sits earlier in SUGGESTIONS — so one command was lost and the
	// other landed on someone it was never meant for. `line` is the part addressed to us, with
	// our own name put back on the front so every name gate below still works unchanged.
	//
	// It only ever differs from `content` when the line named SOMEONE ELSE IN THE ROOM in
	// vocative position, so a one-subject scene sees byte-identical behaviour.
	// A compulsion that watches a PERSON names them — "Missy, when Rei comes in, kneel" — and the
	// addressee scoping below would read that "Rei" as a second person being spoken to and cut the
	// line at "Missy, when". The name in a condition clause is who to watch, not who is addressed,
	// so such a line is taken whole, still behind the same trance-and-name gate handleTriggerControl
	// applies to everything it plants.
	if (!rereadingRest && personCondition(content) && handleTriggerControl(sender, content)) return;
	// Opening her to others (v1.32.0, others.ts), whole for the same reason: "Missy, Rei can command
	// you too" names Rei where the scoping would read her as a second person spoken to.
	if (!rereadingRest && handleOpenLine(sender, content)) return;

	const scope = scopeToAddressee(content, playerOwnNames(), otherRoomNames(sender));
	const line = scope.text;

	if (line !== null) {
		// Removing one of theirs (v1.3.0) before trigger control, whose "forget the trigger" cancel
		// would otherwise swallow "forget the trigger sleepy time".
		if (handleTriggerRemoval(sender, line)) return;
		if (handleTriggerTakeover(sender, line)) return;
		// Words she must say herself (v1.41.0), before trigger control, whose "you will repeat"
		// would otherwise say them for her.
		if (handleMustSay(sender, line)) return;
		// Trigger control first, so "remember trigger" can't be read as anything else.
		if (handleTriggerControl(sender, line)) return;
		// Then carry control, before anything that could read "this will stay with you" as a
		// movement suggestion ("stay").
		if (handleCarryControl(sender, line)) return;
		// Then release-by-name, before firing — otherwise "you are released from frozen"
		// contains "frozen" and would set the trigger off instead of clearing it.
		if (handleTriggerRelease(sender, line)) return;
		// Reinforcement before firing: "let that trigger settle deeper" could otherwise contain a
		// planted word and set the thing off in the middle of maintaining it.
		if (handleReinforcement(sender, line)) return;
		// "You remember everything now" (v1.39.0): before firing and before the trance gate, since
		// it works after she wakes.
		if (handleRemember(sender, line)) return;
		if (handlePetRelease(sender, line)) return;
		if (handleSpeakFreely(sender, line)) return;
	} else if (isTriggerRemovalLine(content) || parseTakeover(content)) {
		// v1.3.0: the same rule for removal. Not addressed to her, so it removes nothing of hers,
		// and the word it names must not fire either.
		return;
	} else if (isTriggerReleaseLine(content)) {
		// v1.2.2: a release line that was not cut down to us. Before this, it fell through to the
		// firing below, which reads the whole line, so "you are released from frozen. Ella, kneel"
		// (a clause no name claims, so the whole line is ambiguous) FIRED frozen again. Releasing
		// can never harm her and needs no name, so an ambiguous line still releases; one addressed
		// only to someone else ("Ella, you are released from frozen") does nothing to her.
		if (scope.ambiguous) handleTriggerRelease(sender, content);
		return;
	}
	// Then firing — deliberately BEFORE the session gate below, since the whole point of a
	// trigger is that it works outside a trance.
	//
	// Firing reads the WHOLE line, not the scoped one, on purpose. A trigger phrase is a
	// keyword: it has never had a name gate, it fires from anyone the scope setting allows,
	// and it works in ordinary conversation. Cutting the line down first would add a name
	// requirement that was never part of the contract. Whether a shared phrase SHOULD still
	// fire for a subject the line didn't address is a separate question, left alone here.
	if (handleTriggerFiring(sender, content)) return;

	if (line === null) {
		if (scope.ambiguous) {
			// Rule 5: a refusal says so. Only to someone actually running a session on us,
			// though — otherwise every bystander who names two people gets nagged.
			if (isSessionActiveWith(sender))
				tellHypnotist(
					sender,
					"[command] That line named more than one person and it was not clear which part was meant for me. Give each subject their own line.",
				);
			log(`ambiguous multi-subject line from ${sender} — refusing rather than guessing which part is ours`);
		}
		return;
	}

	if (isGroupLineForMe(sender, line)) return;
	if (handleCountWake(sender, line)) return;
	if (handleWakeLine(sender, line)) return;
	if (shouldPace(sender, line)) {
		enqueueCommand(sender, line);
		return;
	}
	// A release never waits, and lands after whatever was said before it, not before.
	if (commandQueue.length && !isOtherVoice(sender) && isReleaseLine(line)) flushCommands();
	landCommand(sender, line);
}

// --- The beat after a command (v1.4.0, DW 2026-11-05) ----------------------------------------------
// Every spoken command takes 2 to 5 seconds to land, with the edges less common, so it reads as the
// words sinking in rather than a bot replying. Wake, release and the safeword never wait.
//
// Nothing is decided when the line is heard: the whole of landCommand runs when the beat is up, so
// every gate (session, permission, depth, her name) answers for that moment. A permission revoked in
// the beat is refused. A wake or safeword clears the queue (onTeardown below) and its timer
// (clearAllTimers), so nothing lands afterwards.
//
// IN ORDER, ALWAYS. "Kneel" then "stand" must not swap because of two random rolls, so each waits
// at least for the one before it.
//
// EACH BEAT STARTS WHEN THE ONE BEFORE LANDS (v1.5.2, DW's G.1 note on v1.5.1). It used to count from
// when the line was said, with only half a second after the one before, so two commands said close
// together landed almost at once. Now a command said while another is waiting gets its own full
// 2 to 5 seconds after that one lands, which reads as one instruction sinking in, then the next.
//
// Lines that act on what was just said cannot wait for it, or be overtaken by it: "that will stay
// with you" has to find the suggestion already applied, and a command still waiting when a trigger
// starts recording would be recorded into it. Those land what is queued first (isControlLine).
const COMMAND_PACE_TIMER = "command-pace";
const COMMAND_MIN_MS = 2000;
const COMMAND_SPREAD_MS = 3000;

// OTHERS IN THE QUEUE (v1.32.0, DW 2026-12-01; others.ts). Once her hypnotist opens her to others,
// several people can speak at once. Their commands line up and land at least OPEN_GAP_MS apart, each
// person has at most one waiting (a newer one replaces it), and past OTHERS_WAITING_MAX more are
// dropped quietly. Her hypnotist's go to the top, ahead of everyone else's, and still keep the pause.
// Theirs always wait, releases too, and never land while a trigger is being recorded: a command from
// someone else must not end up planted in her hypnotist's trigger.
const OPEN_GAP_MS = 8000;
const OTHERS_WAITING_MAX = 5;

/** heardAt: when the line came in. A command lands 2 to 5 s later, and anything that marks a moment
 * ("you will forget this") must mean when it was SAID, not when it landed (v1.42.2, see lineHeardAt). */
type WaitingCommand = { sender: number; line: string; other: boolean; heardAt: number };
let commandQueue: WaitingCommand[] = [];
let commandPacing = !isUnitTestBundle();
let lastLandedAt = 0;
let lastLandedOther = false;

/** The suites run with no beat, or every one of them would have to wait on it. */
export function setCommandPacing(on: boolean): void {
	commandPacing = on;
}

/** 2 to 5 seconds. The mean of three rolls, so the middle is common and the edges are not. */
export function commandDelayMs(roll: () => number = Math.random): number {
	return COMMAND_MIN_MS + (COMMAND_SPREAD_MS * (roll() + roll() + roll())) / 3;
}

function isReleaseLine(line: string): boolean {
	const id = matchSuggestion(line);
	if (id && SUGGESTIONS.find((s) => s.id === id)?.release) return true;
	const part = matchBodyPartCommand(line);
	return !!part && !part.block;
}

function shouldPace(sender: number, line: string): boolean {
	if (rereadingRest) return false;
	// Someone she was opened to: always waits its turn (see above), with no beat in the suites
	// unless a trigger is being recorded.
	if (isOtherVoice(sender)) return mentionsAnyName(line, playerOwnNames()) && (commandPacing || isRecording());
	if (!commandPacing || isRecording()) return false;
	// No session and no name both end in a log line. Nothing to wait for.
	if (!canCommand(sender, "suggestion") || !mentionsAnyName(line, playerOwnNames())) return false;
	return !isReleaseLine(line);
}

function enqueueCommand(sender: number, line: string): void {
	const other = isOtherVoice(sender);
	if (other) {
		const mine = commandQueue.find((c) => c.other && c.sender === sender);
		if (mine) {
			mine.line = line;
			log(`a newer command from ${sender} replaces their waiting one`);
			return;
		}
		if (commandQueue.filter((c) => c.other).length >= OTHERS_WAITING_MAX) {
			log(`dropped a command from ${sender}: ${OTHERS_WAITING_MAX} others already waiting`);
			return;
		}
		commandQueue.push({ sender, line, other, heardAt: Date.now() });
	} else {
		// Her hypnotist's: after their own still waiting, ahead of everyone else's.
		const firstOther = commandQueue.findIndex((c) => c.other);
		const waiting = { sender, line, other, heardAt: Date.now() };
		if (firstOther < 0) commandQueue.push(waiting);
		else commandQueue.splice(firstOther, 0, waiting);
	}
	if (commandQueue.length === 1) scheduleNextCommand();
}

/** Each beat starts when the one before lands: 2 to 5 seconds, and at least OPEN_GAP_MS after the
 * last landing when someone other than her hypnotist is either side of it. */
function scheduleNextCommand(): void {
	const next = commandQueue[0];
	if (!next) return;
	const now = Date.now();
	let wait = commandDelayMs();
	if (next.other || lastLandedOther) wait = Math.max(wait, lastLandedAt + OPEN_GAP_MS - now);
	scheduleTimer(COMMAND_PACE_TIMER, Math.max(0, wait), () => {
		const head = commandQueue[0];
		// Someone else's never lands into a trigger being recorded: it waits for the recording to end.
		if (head?.other && isRecording()) {
			scheduleTimer(COMMAND_PACE_TIMER, OPEN_GAP_MS, () => scheduleNextCommand());
			return;
		}
		landNextCommand();
		scheduleNextCommand();
	});
}

function landNextCommand(): void {
	const next = commandQueue.shift();
	if (!next) return;
	lastLandedAt = Date.now();
	lastLandedOther = next.other;
	landingHeardAt = next.heardAt;
	try {
		landCommand(next.sender, next.line);
	} catch (err) {
		warn("a waiting command failed:", err);
	} finally {
		landingHeardAt = null;
	}
}

/** When the line being acted on now was said: its arrival for a command that waited its beat, or now
 * for one acted on at once. Found live (v1.42.2): "you will forget this" marked its start when it
 * LANDED, so the next line, "kneel", said in the 2 to 5 s before that, stayed on her screen above
 * the gap. */
let landingHeardAt: number | null = null;
export function lineHeardAt(): number {
	return landingHeardAt ?? Date.now();
}

/** Land her hypnotist's waiting commands, in order, now. Everyone else's keep their place and their
 * pause. */
function flushCommands(): void {
	cancelTimer(COMMAND_PACE_TIMER);
	while (commandQueue.length && !commandQueue[0].other) landNextCommand();
	if (commandQueue.length) scheduleNextCommand();
}

/** What is waiting, for the tests: who, in order. */
export function waitingCommands(): { sender: number; line: string }[] {
	return commandQueue.map((c) => ({ sender: c.sender, line: c.line }));
}

/** Which carry line this is, if any, the way handleCarryControl reads it (cancel first, then all).
 * For the popup's tests (v1.19.2). */
export function carryLineKind(content: string): "cancel" | "all" | "last" | null {
	const text = normalize(content);
	if (CARRY_CANCEL.some((p) => p.test(text))) return "cancel";
	if (CARRY_ALL.some((p) => p.test(text))) return "all";
	return CARRY_LAST.some((p) => p.test(text)) ? "last" : null;
}

/** Would this line act on what was just said? See the note above. Only asked while one is waiting. */
function isControlLine(content: string): boolean {
	const text = normalize(content);
	return !!parseTriggerControl(content) || [...CARRY_LAST, ...CARRY_ALL, ...CARRY_CANCEL].some((p) => p.test(text));
}

// A wake or the safeword: what was still waiting never lands.
onTeardown(() => {
	cancelTimer(COMMAND_PACE_TIMER);
	commandQueue = [];
	// The trance's end takes the illusion with it (session.ts), unless one was carried.
	outfitHeldByNotice = false;
});

/** Everything from here on is what a hypnotist's spoken command does. */
function landCommand(sender: number, line: string): void {
	// After wake (so "come back to me" wakes rather than walks) and before the matcher (so the
	// leave phrases can pre-empt the movement suggestion while walking).
	if (handleWalkingTrance(sender, line)) return;
	// "Sink deeper" (v0.95.0). Before the matcher, so "go deeper" is never read as movement.
	if (handleDeepening(sender, line)) return;
	// "What has been planted in you?" (v1.30.0, discovery.ts): what someone else planted, as far as
	// her depth lets it slip. Before the matcher, so the question is never read as a command.
	if (handleProbe(sender, line, () => sweptTriggers().filter((t) => t.installedBy !== sender && !t.spent && triggerStrength(t) > 0))) return;
	// A seeing illusion (v1.21.0): "you see yourself naked", "your wrists are bound in rope". Before
	// the table, whose release "you see yourself as you are" it leaves alone.
	if (handleSeeRelease(sender, line)) return;
	if (handleFeelReal(sender, line)) return;
	if (handleSeeIllusion(sender, line)) return;
	// Pet speech (v1.40.0) before the table, whose speech lines ("you can only say…") it must win over.
	if (handlePetSpeech(sender, line)) return;
	// A phantom touch (v1.19.0) first: "you feel fingers stroke your thigh" must not read as an
	// order to stroke her own thigh.
	if (handlePhantomTouch(sender, line)) return;
	if (handleBodyPartLine(sender, line)) return;
	// Positive activity COMMANDS ("touch your breasts") after the block/release handler above,
	// so "you cannot touch your breasts" stays a block, and before the table matcher, which does
	// not know these verbs.
	// Aimed at someone else first: "kiss Rei" never contains "your <part>", and "kiss your
	// lips" never names a room member, so the order only matters for being explicit.
	if (handleTargetedActivityCommand(sender, line)) return;
	if (handleActivityCommand(sender, line)) return;
	// Match BEFORE the session check, so a line that WOULD have done something can say why
	// it didn't. Checking the session first was silent — an unmatched line and a matched
	// line with no session looked identical from the outside, which is exactly the case
	// that needed telling apart.
	const id = matchSuggestion(line);
	if (!id) return;
	const suggestion = SUGGESTIONS.find((s) => s.id === id);
	if (!suggestion) return;
	// "You hear only my voice" from someone she was opened to (v1.33.0) would leave her unable to hear
	// her own hypnotist. Theirs alone.
	if (id === "hear-voice" && isOtherVoice(sender)) {
		tellHypnotist(sender, "[suggestion] Refused — only her hypnotist can take her hearing for their own voice.");
		return;
	}

	// EVERY suggestion needs a live trance, releases included. Letting releases through
	// outside one was too broad a fix for a narrow problem: it meant ordinary hypnosis
	// wording kept working on someone who wasn't under. Undoing what a trigger did is
	// handled by its own targeted phrase instead — "you are released from <trigger>".
	// A release of something CARRIED works outside a trance, from the person who carried it
	// and only while they still have it. Deliberately this narrow: a blanket
	// releases-work-anywhere rule was tried for triggers and had to be reverted, because it
	// left ordinary hypnosis wording operating on people who weren't under.
	const carriedRelease =
		!!suggestion.release &&
		!!suggestion.releaseOf &&
		isCarrierOf(sender) &&
		(releasesOf(suggestion).some(isCarried) || (suggestion.id === "illusion-release" && carriedIds().some((c) => c.startsWith(SEE_PREFIX))));
	if (!canCommand(sender, "suggestion") && !carriedRelease) {
		log(`heard "${id}" from ${sender} but no active session with them — ignoring`);
		return;
	}

	if (!mentionsAnyName(line, playerOwnNames())) {
		log(`heard "${id}" from ${sender} but they didn't say your name — ignoring`);
		return;
	}

	const features = getFeatures();
	// Permission and trust gate restrictions, not releases — a revoked permission should
	// never leave an already-applied effect stuck on.
	const blocked = blockedReason(suggestion, features);
	if (blocked) {
		log(`heard "${id}" from ${sender} but ${blocked}`);
		// TELL THE HYPNOTIST. This was console-only, and the silence cost a whole test run:
		// the depth-arousal scenario refused the illusion exactly as designed and reported
		// nothing, so the run could not be graded and the correct behaviour read as a bug.
		// Planting a trigger already answered this way — it was only ordinary suggestions
		// that vanished.
		//
		// It is not just a testing affordance either. A hypnotist saying something that does
		// nothing, with no feedback at all, cannot tell a refusal from a typo. Nothing new is
		// disclosed: the remote panel already shows which features are granted, and trigger
		// refusals already name the depth and the earned rule in these words.
		tellHypnotist(sender, `[suggestion] Refused — "${suggestion.id}" ${blocked}.`);
		return;
	}
	// While recording a trigger, suggestions are stored rather than performed — otherwise
	// building a "you cannot move" trigger freezes the subject mid-setup, and the
	// hypnotist has to undo it before they can carry on.
	const recorded = recordAction(id);
	if (recorded) {
		tellPlayer(recorded);
		return;
	}
	log(`matched suggestion "${id}" in: ${line}`);
	// MATCHED, PERMITTED, DEEP ENOUGH — AND STILL DIDN'T HAPPEN is its own outcome, and until
	// now the only outcome with nowhere to be reported. A refusal reaches the hypnotist and a
	// success is visible; this third case narrated itself to the room and said nothing else.
	//
	// It cost a whole test run: "take something off" was refused five times because a freeze
	// was holding her hands, the emote said so, and the hypnotist's client showed nothing at
	// all — so the log recorded five commands and no results, and the failure could not be
	// diagnosed from either end.
	//
	// run() returning a key OTHER than the suggestion's own id is exactly this case, and that
	// is why it returns a key rather than a boolean.
	// Her hard limits (v1.50.0): the hypnotist hears only that she won't. Releases always land.
	if (!suggestion.release && isHardLimited(id)) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return;
	}
	lastOutfitResult = null;
	const outcome = suggestion.run(sender) || id;
	if (outcome !== id) tellHypnotist(sender, `[suggestion] "${id}" matched but did not land: ${outcome}.`);
	else noteLanded(sender);
	// A PARTIAL SUCCESS IS ITS OWN OUTCOME TOO. The broad awareness line applies whichever of
	// its three categories are permitted and deep enough, and used to say nothing about the
	// rest — so a hypnotist who said "you will not notice" with only touches ticked was told
	// nothing, and read the clothing change she then noticed as a bug. Rule 5: the hypnotist
	// learns what took and what did not, in the same words a refusal would have used.
	if (Array.isArray(suggestion.permission) && !suggestion.release) {
		const { applied, skipped } = reachableCategories(suggestion.permission, features);
		if (skipped.length && applied.length) {
			const word = (k: keyof FeatureToggles) => CATEGORY_WORDS[k] ?? k;
			tellHypnotist(
				sender,
				`[suggestion] "${id}" took for ${applied.map(word).join(", ")}; ` +
					`not ${skipped.map((s) => `${word(s.key)} (${s.why})`).join(", ")}.`,
			);
		}
	}
	reportOutfit(sender);
	announce(outcome);
	// Tracked AFTER it runs, so "that will stay with you" has something to point at. A
	// release both un-tracks the restriction and lets go of it if it was being carried.
	if (suggestion.release) {
		for (const of of releasesOf(suggestion)) {
			noteReleased(of);
			dropCarried(of);
		}
		// Seeing illusions are let go by the same words (v1.21.0).
		if (id === "illusion-release" || id === "awareness-release") {
			for (const c of [...appliedSuggestions(), ...carriedIds()]) {
				if (!c.startsWith(SEE_PREFIX)) continue;
				noteReleased(c);
				dropCarried(c);
			}
		}
	} else if (!HEARING_IDS.includes(id) && !FACE_IDS.includes(id) && !FORGET_IDS.includes(id)) {
		noteApplied(id);
	}
}
