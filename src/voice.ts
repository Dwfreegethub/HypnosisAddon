import { plural } from "./words";
import { parseTriggerOption, spellOutMoment, parseTriggerOptions, optionWords, FIRST_STEP_FIELDS } from "./trigger-options";
export { parseTriggerOption, parseTriggerOptions };
import { isIgnoredItem } from "./ignored-items";
import { log, warn, isTestingMode, isUnitTestBundle } from "./log";
import { displayNameOf, nameOrNumber, roomCharacter, escapeRegExp } from "./names";
import {
	pulse,
	noteLanded,
	normalize,
	isSelfReferential,
	mentionsAnyName,
	wordsOfName,
	playerOwnNames,
	TRIGGER_STEP_BASE_MS,
	TRIGGER_STEP_JITTER_MS,
	setLineHeardAt,
} from "./voice-common";
import {
	SUGGESTIONS,
	matchSuggestion,
	matchBodyPartCommand,
	suggestionHelp,
	describeMatch,
	type SuggestionHelp,
	permissionReason,
	blockedReason,
	reachableCategories,
	releasesOf,
	keyFor,
	reportOutfit,
	clearOutfitResult,
	HEARING_IDS,
	FORGET_IDS,
	FACE_IDS,
	CATEGORY_WORDS,
} from "./voice-suggestions";
// Kept on voice.ts's surface (v1.55.0 split): other modules and the tests read these from here.
export { matchSuggestion, matchBodyPartCommand, suggestionHelp, describeMatch, type SuggestionHelp };
export { unstutter, stripOOC, mentionsAnyName, playerOwnNames, asAddressed } from "./voice-common";
import {
	matchActivityCommand,
	handlePhantomTouch,
	hintNameAPart,
	stopRepeatedTouch,
	handleActivityCommand,
	handleTargetedActivityCommand,
} from "./voice-activities";
import { handleFeelReal, handleSeeRelease, handleSeeIllusion, handlePickedItem, recordHeldPick } from "./voice-illusions";
export { bindReminder, handlePickedItem } from "./voice-illusions";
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
	type TargetedActivityCommand,
	type PenetrateTool,
	matchTargetedActivityCommand,
} from "./voice-activities";
import {
	itemEvent,
	lockEvent,
	KIND_CHASTE,
	KIND_VIBE,
	kindEvent,
	eventSlot,
} from "./compulsion-acts";
import { registerPlantedSource, registerPlantedDescriber, MAX_PLANTED_ENTRIES } from "./planted";
import { handleProbe, tryClaim, parseTakeover, type ClaimKind } from "./discovery";
import { canCommand, handleOpenLine, handleHandLine, isOtherVoice } from "./others";
import { currentPoseStates } from "./pose-states";
import { describeMoment, momentNow } from "./trigger-moment";
import { onTeardown, onWakeKeep, onWake, onTotalStop } from "./teardown";
import { splitChainLine, hasTimedSteps, takeHold, takeKeep, describeWait, isBigPlanter, type ChainRun } from "./chain";
import { isWalkingTrance, withForcedSpeech } from "./effects";
import { hearingMode, hearsLine } from "./suppression";
import { onOwnActivity, setBodyPartBlocked, setAllSelfTouchBlocked } from "./selftouch";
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
	dropIntoTrance,
	tryDeepen,
	type DeepenOutcome,
	isCountingDown,
	startCountDown,
	countDownStep,
	currentDepthBand,
	isCountingUp,
	startCountUp,
	countUpStep,
	registerStruggleReporter,
	StruggleOutcome,
	groupNameFrom,
	releaseAll,
} from "./session";
import { groupAddress, isGroupMetaLine } from "./group-words";
import { rememberFrom, hasForgottenFor } from "./forget";
import { describeAction, reapplyAction, undoAction, registerSuggestionActions, kindOf, type FireContext } from "./trigger-actions";
// Kept on voice.ts's surface: the tests and older callers read it from here.
export { describeAction };
import { onBackFromAway } from "./away";
import { parseMantra, mantraActionId, startMantra, stopMantra, currentMantra, isMantraRelease, clockWords, parseMantraId, setMantraSpeaker } from "./mantra";
import { parseSpeechRule, parseRuleRelease, ruleActionId, applyRule, removeRule, currentRules, describeRule, ruleLine, parseRuleId, ruleKey } from "./speech-rules";
import { parseMustSay, isSpeakFreely, mustSayActionId, requireSay, clearMustSay, currentMustSay } from "./must-say";
import { matchPet, isPetRelease, petActionId, describePet, petLine, applyPet, releasePet, currentPet, PET_PREFIX } from "./pet-speech";
import { depthAllows, depthRefusal, tierOf, tierLabel, gateFor } from "./depth";
import { flavor, announce, announceBodyPartApplied, gentleRiseLine, countSinkLine } from "./flavor";
import { countStart, countNumber, countDownStart } from "./count-wake";
import { isDepthQuestion, depthAnswer } from "./depth-check";
import { isHardLimited, HARD_LIMIT_WORDS } from "./hard-limits";
import { tellPlayer, tellRoom, fillTokens } from "./notify";
import { splitEnd, untilText } from "./end-cue";
import { startEnd, forgetEndOf, noteEndAct, noteEndArrival, noteEndLeave, checkEndTimes, makeEndRule, startTriggerEnd, forgetTriggerEnd, registerTriggerHoldRelease } from "./end-watch";
import { matchSeeIllusion, SEE_PREFIX } from "./see";
import { registerHiddenHandler } from "./messaging";
import { matchFeelReal, setSharedHeldElsewhere } from "./feel-real";
import {
	carryThese,
	isCarrierOf,
	isCarried,
	dropCarried,
	releaseCarried,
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
import { matchPhantomTouch, parsePhantomId, feelPhantom, PHANTOM_PREFIX } from "./phantom";
import {
	isRecording,
	cancelRecording,
	commitRecording,
	beginRecording,
	renameRecording,
	recordAction,
	applyRecordingOption,
	DROP_ACTION,
	sayActionId,
	describeRecording,
	addReaction,
	reactionRefusal,
	recordedActionCount,
	isRecordingWord,
	REACT_PREFIX,
	recordingBy,
	openRecordingStep,
	dropEmptyStep,
	setRecordingHold,
	setRecordingUntil,
	setRecordingKeep,
	currentStepNumber,
	describeChain,
	markRecordingLine,
	openCount,
	closeCount,
	openChoice,
	closeChoices,
} from "./trigger-record";
import { readChoiceWords, splitChoiceActions, liveActions, pickChoice, doesWords } from "./trigger-choices";
import { handleShareLine, sharerNames } from "./trigger-share";
import { advanceCount, markWoke, growFactor, grownStrength, readCountLine, nth, keepsCount } from "./trigger-builds";
import { ceilingDepth } from "./session-odds";
import { triggersFiredBy, triggersReleasableBy, triggersArmed, installerHasSession, describeOptions, herLimits } from "./triggers";
import { tellHypnotist, tellHypnotistWithList, holdHypnotistNotes, takeHeldNotes, sendHeldNotes, type HeldNote } from "./trigger-notes";
import {
	triggerStrength,
	describeStrength,
	pruneFadedTriggers,
	reinforceTriggersBy,
	noteTriggerFired,
	TRIGGER_GHOST_THRESHOLD,
	markSpent,
	triggerCanFire,
	isExpired,
} from "./trigger-strength";
import {
	resolveWatch,
	compulsionsFor,
	ownCompulsionsFor,
	doesCompulsionsFor,
	doesRefusal,
	describeConditionFor,
	describeCondition,
} from "./trigger-conditions";
import { isBoop, noteBoop } from "./boop";
import { isForgetReleaseWord, parseReleaseWord, saysReleaseWord } from "./release-word";
import { forgetReleaseWord, listReleaseWords, setReleaseWord } from "./storage";
import { compulsionKind, comesUp, emotedText, type OwnKind, type ParsedCondition, type PersonKind, type TriggerCondition } from "./compulsion-kinds";

import { veiledBy } from "./suppression";
import { asReaction, beforeSaying, chainOf, comesRound, inboundChain, noteInbound, noteWentOff, startChain as startReaction, tooOften } from "./loop-guard";
import { failedSuggestion, couldNot, triedWhy } from "./failed-try";
import { registerOnNow, landing, lineMissed } from "./on-now";
import { heldNow } from "./held";
import { holdPoseUntil, endPoseHold } from "./poses";
import {
	COMPULSION_RELEASE,
	REINFORCE,
	SAY_NORM,
	TRIGGER_DROP,
	TRIGGER_RELEASE,
	cleanPhrase,
	isDeepeningLine,
	isTriggerReleaseLine,
	isTriggerRemovalLine,
	parseNumberedCompulsion,
	parseSayClause,
	parseTriggerControl,
	parseTriggerRemoval,
	personCondition, parseCondition, withoutSometimes,
	takeOptions,
	classifyPlantingLine as classifyLine,
} from "./trigger-words";
// Kept on voice.ts's surface (v1.63.1 split): the tests read these from here.
export {
	type PlantingLine,
	type TriggerControl,
	type TriggerRemoval,
	classifyPlantingLine,
	isCompulsionReleaseLine,
	isDeepeningLine,
	isReinforceLine,
	isTriggerReleaseLine,
	isTriggerRemovalLine,
	parseCondition,
	parseNumberedCompulsion,
	parseSayClause,
	parseTriggerControl,
	parseTriggerRemoval,
} from "./trigger-words";

// Natural-language suggestion parsing — the design doc's "free-form primary, /suggest as
// fallback" approach, in stub form with three suggestions.
//
// Runs entirely on the SUBJECT's client: it watches chat from the person currently running
// a session on them and matches against a small pattern library. Same subject-authoritative
// rule as everything else — the hypnotist's client isn't consulted and can't assert a
// match; it just talks, and the subject's own client decides whether anything landed.

const REMEMBER_PATTERNS: RegExp[] = [
	/\byou (?:can )?(?:remember|recall) (?:everything|it all|all of it|all of this|what happened)(?: again| now)?\b/,
	/\b(?:it all|everything|your memor(?:y|ies)) (?:comes?|floods?) back(?: to you)?\b/,
	/\bremember everything\b/,
];

/** The live gate the speech handlers share, in one order: switched on, deep enough, not one of
 * her hard limits. Tells the hypnotist and returns true when it refuses. The feature's name comes
 * from depth.ts, so it reads as the settings do. */
function refuseLive(sender: number, key: keyof FeatureToggles, what: string, actionId: string): boolean {
	const f = getFeatures();
	if (!f.hypnoEnabled || !f[key]) {
		tellHypnotist(sender, `[suggestion] Refused — they have not enabled "${gateFor(key)?.label ?? key}".`);
		return true;
	}
	const refusal = depthRefusal(key);
	if (refusal) {
		tellHypnotist(sender, `[suggestion] Refused — ${what} ${refusal}.`);
		return true;
	}
	if (isHardLimited(actionId)) {
		tellHypnotist(sender, `[suggestion] ${HARD_LIMIT_WORDS}`);
		return true;
	}
	return false;
}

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
	if (refuseLive(sender, "forcedSpeech", "making them speak", mustSayActionId(m.text, m.times))) return true;
	requireSay(sender, m.text, m.times);
	noteLanded(sender);
	tellHypnotist(sender, `[say] Nothing else will come out of them until they say "${m.text}"${m.times > 1 ? ` ${m.times} times` : ""}.`);
	return true;
}

/** Mantras (v1.92.0, mantra.ts): "every few minutes you will say: I love to obey", "your mantra is
 * 'I obey'". Said for her on a clock, under Made to Speak, at its depth; one at a time. Planted and
 * carried as a "mantra:<minutes>:<words>" action. Before must-say and trigger control, whose "you
 * will say" would otherwise say it once. */
function handleMantra(sender: number, line: string): boolean {
	const m = parseMantra(line);
	if (!m) return false;
	const control = parseTriggerControl(line);
	if (control && (control.kind === "start" || control.kind === "condition")) return false;
	const id = mantraActionId(m.text, m.minutes);
	if (isRecording()) {
		if (!getFeatures().forcedSpeech) {
			tellHypnotist(sender, '[trigger] Refused — they have not enabled "Made to Speak" in their settings.');
			return true;
		}
		const r = recordAction(id);
		if (r) tellPlayer(r);
		return true;
	}
	if (!canCommand(sender, "suggestion")) {
		log(`heard a mantra from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(line, playerOwnNames())) return true;
	if (refuseLive(sender, "forcedSpeech", "making them speak", id)) return true;
	// One at a time: the old one is no longer what was said, or carried.
	dropMantraIds();
	startMantra(m.text, m.minutes, sender);
	noteApplied(id);
	noteLanded(sender);
	tellPlayer(`The words settle into you, to rise again ${clockWords(m.minutes)} whether you mean them to or not.`);
	tellHypnotist(sender, `[mantra] They will say "${m.text}" ${clockWords(m.minutes)}${m.minutes ? "" : " (3 to 5)"}, until you say "you can stop saying it" or they wake. "That will stay with you" keeps it after.`);
	return true;
}

/** Let the mantra's ids go: not re-applied, not carried. */
function dropMantraIds(): void {
	for (const a of [...appliedSuggestions(), ...carriedIds()]) {
		if (!parseMantraId(a)) continue;
		noteReleased(a);
		dropCarried(a);
	}
}

/** "You can stop saying it", "no more mantra": from whoever set it, her hypnotist now, or its carrier. */
function handleMantraRelease(sender: number, line: string): boolean {
	const cur = currentMantra();
	if (!cur || !isMantraRelease(normalize(line))) return false;
	if (!(cur.from === sender || canCommand(sender, "suggestion") || isCarrierOf(sender))) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	stopMantra();
	dropMantraIds();
	tellPlayer("The words sink back down and stay there. You don't have to say them any more.");
	tellHypnotist(sender, `[mantra] They no longer say "${cur.text}".`);
	return true;
}

/** "You may speak freely": lets her off the words, from whoever set them or her hypnotist now. */
function handleSpeakFreely(sender: number, line: string): boolean {
	const cur = currentMustSay();
	// Speech rules (v1.75.0) end on the same words.
	const ruled = currentRules().filter((r) => r.from === sender || canCommand(sender, "suggestion") || isCarrierOf(sender));
	// A mantra (v1.92.0) ends on the same words.
	const mantra = currentMantra();
	const mantraToo = !!mantra && (mantra.from === sender || canCommand(sender, "suggestion") || isCarrierOf(sender));
	if ((!cur && !ruled.length && !mantraToo) || !isSpeakFreely(normalize(line))) return false;
	const mustToo = !!cur && (cur.from === sender || canCommand(sender, "suggestion"));
	if (!mustToo && !ruled.length && !mantraToo) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	if (mustToo) clearMustSay();
	if (ruled.length) dropRules(ruled);
	if (mantraToo) {
		stopMantra();
		dropMantraIds();
	}
	tellPlayer("The words stop waiting on your tongue. You can say what you like.");
	tellHypnotist(sender, mustToo ? "[say] They no longer have to say it." : ruled.length ? "[suggestion] Their speech rules are gone." : "[mantra] Their mantra is gone.");
	return true;
}

/** Let rules go, and stop them being re-applied or carried. */
function dropRules(list: { kind: "must" | "ban"; text: string }[]): void {
	for (const r of list) {
		removeRule(r);
		for (const a of [...appliedSuggestions(), ...carriedIds()]) {
			const id = parseRuleId(a);
			if (!id || id.kind !== r.kind || ruleKey(id.text) !== ruleKey(r.text)) continue;
			noteReleased(a);
			dropCarried(a);
		}
	}
}

/** Speech rules (v1.75.0, speech-rules.ts): "call me Mistress", "never say no". Under Speech Restriction,
 * at its depth; planted and carried as a "rule:<kind>:<word>" action. Before pet speech and the table,
 * whose "you cannot say…" lines it must win over for a single word. */
function handleSpeechRule(sender: number, line: string): boolean {
	const rule = parseSpeechRule(line);
	if (!rule) return false;
	if (!canCommand(sender, "suggestion")) {
		log(`heard a speech rule from ${sender} but no active session with them`);
		return true;
	}
	if (!mentionsAnyName(line, playerOwnNames())) return true;
	const f = getFeatures();
	if (!f.hypnoEnabled || !f.speechRestriction) {
		tellHypnotist(sender, '[suggestion] Refused — they have not enabled "Speech Restriction".');
		return true;
	}
	const id = ruleActionId(rule.kind, rule.text);
	const recorded = recordAction(id);
	if (recorded) {
		tellPlayer(recorded);
		return true;
	}
	if (refuseLive(sender, "speechRestriction", "a speech rule", id)) return true;
	// The same word the other way round goes: it can't be both required and banned.
	for (const a of appliedSuggestions()) {
		const old = parseRuleId(a);
		if (old && ruleKey(old.text) === ruleKey(rule.text)) noteReleased(a);
	}
	applyRule(rule.kind, rule.text, sender);
	noteApplied(id);
	noteLanded(sender);
	tellPlayer(ruleLine(rule));
	tellHypnotist(sender, `[suggestion] It takes: ${describeRule(rule)}, in the room and in whispers to you.`);
	return true;
}

/** "You can say no again", "you don't have to call me Mistress anymore": one rule off, from her hypnotist in
 * a trance, whoever set it, or whoever carried it past the wake. Not claimed while there is no such rule. */
function handleRuleRelease(sender: number, line: string): boolean {
	const rel = parseRuleRelease(line);
	if (!rel) return false;
	const mine = (r: { from: number | null }) => r.from === sender || canCommand(sender, "suggestion") || isCarrierOf(sender);
	const hit = currentRules().filter((r) => r.kind === rel.kind && mine(r) && ("all" in rel || ruleKey(r.text) === ruleKey(rel.text)));
	if (!hit.length || !mentionsAnyName(line, playerOwnNames())) return false;
	dropRules(hit);
	const words = hit.map((r) => `"${r.text}"`).join(", ");
	tellPlayer(rel.kind === "ban" ? `${words} can come out of you again.` : `Your words come out without ${words} again.`);
	tellHypnotist(sender, `[suggestion] That speech rule is gone: ${words}.`);
	return true;
}

/** "You will say 'I obey'" in a trance (v1.41.0): said for her at once, as a trigger would. Before,
 * this only worked inside a trigger recording. */
function sayNowForSubject(sender: number, content: string, text: string, times: number): boolean {
	if (!canCommand(sender, "suggestion") || !mentionsAnyName(content, playerOwnNames())) return false;
	if (refuseLive(sender, "forcedSpeech", "making them speak", sayActionId(text, times))) return true;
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
	if (refuseLive(sender, "speechRestriction", "pet speech", id)) return true;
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

/** "Everything I said is gone" (v1.69.0): a clean slate, still under (session.ts releaseAll). */
const RELEASE_ALL_PATTERNS: RegExp[] = [
	/\b(?:everything|all) (?:that )?i (?:have |)(?:said|told you) (?:is|has|are) (?:gone|erased|wiped(?: away| clean)?|lifted)\b/,
	/\blet go of (?:everything|all) (?:that )?i (?:have |)(?:said|told you)\b/,
	/\ball (?:of )?my suggestions (?:are|have) (?:gone|lifted|erased)\b/,
	/\bclean slate\b/,
];

/** For the popup's test. */
export function isReleaseAllLine(line: string): boolean {
	return RELEASE_ALL_PATTERNS.some((p) => p.test(normalize(line)));
}

/** Release all, from her hypnotist or anyone she obeys, while she is under. */
function handleReleaseAll(sender: number, line: string): boolean {
	if (!isReleaseAllLine(line)) return false;
	if (!isHypnotized() || !canCommand(sender, "suggestion")) return false;
	if (!mentionsAnyName(line, playerOwnNames())) return false;
	if (!releaseAll()) return false;
	tellPlayer("Everything you were told slips away, wiped clean. You stay just as deep, waiting for what comes next.");
	tellHypnotist(sender, "[suggestion] Clean slate: everything said to them is gone. They are still under.");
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
		tellHypnotist(sender, `[forget] They remember it all again (${plural(r.restored, "line")} back).`);
	} else {
		tellPlayer("Whatever was going to slip away stays with you after all.");
		tellHypnotist(sender, "[forget] They will remember this after all.");
	}
	return true;
}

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
	// v1.65.0: "cup Rei's breasts"; and "strip Rei" is no order to strip herself.
	"cup", "strip", "undress",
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
	// Names of several words first, longest first, each as one made-up word: "Rose Marie, kneel" is hers
	// alone, not Rose's (v1.102.1). Put back in what is handed on.
	const swapped: { standIn: string; said: string }[] = [];
	const swap = (names: string[], text: string, to: string[]) => {
		for (const name of names) {
			const re = wordsOfName(name);
			if (!re) continue;
			text = text.replace(re, (said) => {
				const standIn = `zq${"abcdefghijklmnopqrstuvwxyz"[swapped.length % 26].repeat(3 + Math.floor(swapped.length / 26))}qz`;
				swapped.push({ standIn, said });
				to.push(standIn);
				return standIn;
			});
		}
		return text;
	};
	const mineToo: string[] = [];
	const othersToo: string[] = [];
	const ours = new Set(mine.map((n) => normalize(String(n ?? ""))));
	const theirs = others.filter((n) => !ours.has(normalize(String(n ?? ""))));
	let text = content;
	const longest = [...new Set([...mine, ...theirs].map((n) => String(n ?? "")))].sort((a, b) => b.length - a.length);
	for (const name of longest) text = swap([name], text, mine.includes(name) ? mineToo : othersToo);
	if (!swapped.length) return scopeWords(content, mine, others);
	const scope = scopeWords(text, [...mineToo, ...mine], [...othersToo, ...others]);
	if (scope.text === null) return scope;
	let back = scope.text;
	for (const s of swapped) back = back.split(s.standIn).join(s.said);
	return { ...scope, text: back };
}

function scopeWords(content: string, mine: string[], others: string[]): AddresseeScope {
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

// --- Triggers ---------------------------------------------------------------------------
// Recording control phrases, and firing. See triggers.ts for the gates and why they differ
// from everything else.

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

/** True while the rest of a condition line is being re-read as a suggestion to record. Firing is
 * skipped for that pass: the words after "when Rei comes in," are an instruction being planted,
 * not something said to the room that should set anything off. */
let rereadingRest = false;

/** Record what a condition line asks for (its rest) into the open recording: words to say from the
 * raw line, a drop, or anything else re-read through the ordinary paths. */
function recordRest(sender: number, rest: string, raw: string): void {
	// A mantra (v1.92.0) before a one-off "you will say", whose words it also has.
	const chant = parseMantra(raw);
	if (chant) {
		const chantLine = recordAction(mantraActionId(chant.text, chant.minutes));
		if (chantLine) tellPlayer(chantLine);
		return;
	}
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

/** What a condition line asks for, as it is kept, or null when it names nobody we can watch for ("when
 * she comes in"). */
function conditionFrom(parsed: ParsedCondition, sender: number): TriggerCondition | null {
	const watch = "who" in parsed ? resolveWatch(parsed.who, sender) : "whom" in parsed ? resolveWatch(parsed.whom, sender) : {};
	// Someone else's doing (v1.102.0): who they do it to, too. "" is refused with a reason (doesRefusal).
	if (parsed.fireOn === "theirs") {
		const other: { watchName?: string; watchMember?: number } | null = parsed.other ? resolveWatch(parsed.other, sender) : {};
		if ((parsed.who && !watch) || !other) return null;
		return {
			fireOn: "theirs", ...(watch ?? {}), ...(other.watchName ? { otherName: other.watchName } : {}), ...(other.watchMember ? { otherMember: other.watchMember } : {}),
			...compulsionKind("theirs")!.keep(parsed), ...(parsed.sometimes ? { sometimes: true as const } : {}), ...(parsed.nthTime ? { nthTime: parsed.nthTime } : {}),
		};
	}
	return watch && { fireOn: parsed.fireOn, ...watch, ...compulsionKind(parsed.fireOn)!.keep(parsed), ...(parsed.sometimes ? { sometimes: true as const } : {}), ...(parsed.nthTime ? { nthTime: parsed.nthTime } : {}) };
}

/** A condition line said while a WORD trigger is being recorded (v1.16.13; DW, "sensitive"): a
 * reaction of that word. "Missy, whenever anyone gropes you, come for me" while "sensitive" is
 * recording: groping makes her come, every time, but only while "sensitive" holds her. The whole
 * reaction is one line; options in it are dropped (a reaction is every time, while the word is on). */
function handleReactionLine(sender: number, content: string, parsed: ParsedCondition): boolean {
	const condition = conditionFrom(parsed, sender);
	if (!condition) return false;
	const refused = reactionRefusal() ?? (condition.fireOn === "theirs" ? doesRefusal(condition, sender) : null);
	if (refused) {
		tellHypnotist(sender, `[trigger] Reaction not added: ${refused}.`);
		return true;
	}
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
	const kind = compulsionKind(parsed.fireOn)!;
	if (kind.soundsLikeWaking && parsed.rest && isWakeLine(parsed.rest)) return false;
	// The "sometimes" is the condition's, not part of words to say.
	if (parsed.sometimes) content = withoutSometimes(content);
	if (isRecording()) {
		// While a word is being recorded, a person condition is a reaction of it (v1.16.13).
		if (kind.person && isRecordingWord()) return handleReactionLine(sender, content, parsed);
		tellHypnotist(sender, '[trigger] Finish the one you are setting up first: say "remember trigger" to keep it, or "forget the trigger".');
		return true;
	}
	const condition = conditionFrom(parsed, sender);
	if (!condition) return false;
	// One answer per line (v1.16.33): a clause that already failed on this line is not tried again
	// by the second trigger-control pass in handleSpokenLine, which repeated every notice.
	if (conditionFailedOnLine) return false;
	// One always and two sometimes per act of hers (v1.97.0, DW).
	const crowded = doesRefusal(condition, sender, (t) => compulsionsNumberedFor(sender).indexOf(t) + 1);
	if (crowded) {
		conditionFailedOnLine = true;
		tellHypnotist(sender, `[trigger] Not set up: ${crowded}.`);
		return true;
	}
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

/** The raw line after "… you say <word>" (v1.76.0), or all of it if the word can't be found. */
function afterSaidWord(raw: string, word: string): string {
	const words = word.split(" ").filter(Boolean).join("[^a-z0-9]+");
	const m = new RegExp(String.raw`\b(?:say|utter|use|speak)\b[^a-z0-9]+(?:the (?:words?|phrase)[^a-z0-9]+)?["'“‘]?${words}(?:e?s)?\b["'”’]?`, "i").exec(raw);
	return m ? raw.slice(m.index + m[0].length) : raw;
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
	// Asked of the raw line, whose quotes say what is hers to say; the rest has none left.
	const spelled = spellOutMoment(content);
	const taken = spelled === content ? takeOptions(parsed.rest, content) : takeOptions(spellOutMoment(parsed.rest), spelled);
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
	// Words to say come from the RAW line — they are spoken back verbatim. "Whenever you say no, you will
	// say yes" (v1.76.0): from after the word she must say, or its "say" is read as the one to say.
	const sayFrom = parsed.fireOn === "say" ? afterSaidWord(raw, parsed.word) : raw;
	// A mantra (v1.92.0) before a one-off "you will say", whose words it also has.
	const chant = parseMantra(sayFrom);
	if (chant) {
		const chantLine = recordAction(mantraActionId(chant.text, chant.minutes));
		tellLine();
		if (chantLine) tellPlayer(chantLine);
		return true;
	}
	const say = SAY_NORM.test(parsed.rest) ? parseSayClause(sayFrom) : null;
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
		if (compulsionKind(parsed.fireOn)!.soundsLikeWaking) {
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

/** "remember trigger", or a trigger option, with nothing being recorded (v1.16.33): once a line. */
function tellNotRecording(sender: number): void {
	if (toldNotRecordingOnLine) return;
	toldNotRecordingOnLine = true;
	tellHypnotist(sender, '[trigger] Nothing is being recorded right now, so that was not kept. Start one first: "your trigger word is ..." or "when anyone ... you, ...".');
}

/** Handle "your trigger word is X" / "remember trigger" / "forget the trigger".
 * Returns true if the line was one of these. */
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
		const messages = parseTriggerOptions(content).map(applyRecordingOption);
		if (messages[0] === null) {
			// v1.16.33 (review F2): said with nothing recording, it got no answer, so the hypnotist
			// thought it was kept. It still falls through (above), and is answered only when the line
			// names a trigger: "it will last ten minutes" may be patter about anything.
			if (!isRecording() && /\b(?:this|that|the) trigger\b/.test(normalize(content))) tellNotRecording(sender);
			return false;
		}
		tellPlayer(messages[0]);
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
	const missed = lineMissed(); // set off by a word she did not catch: so are its later actions
	const tick = () => {
		asReaction(ownerOf(trigger).key, () => landing(missed, steps[i++]));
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
 * Depth is the trigger's strength. What the speaker may then do with it is asked of them afresh
 * (lasting.ts), so a drop gives nobody a lasting effect they could not have given before.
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
	const refusal = dropIntoTrance(speaker, strength);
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
// Mantras go the same way as every forced line (v1.92.0).
setMantraSpeaker(speakForSubject);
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
	beforeSaying();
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

/** Something a person did: fire whatever was waiting for it. A kind with a rest (`restMs`) does not go
 * off again until it is over. */
const actFiredAt = new Map<string, number>();
/** Who last set off each arrival, speech or activity compulsion (v1.16.10): they may release it
 * while it holds her. In memory only; after a reload only the planter can. */
const compulsionSetOffBy = new Map<string, number>();
/** Is it a moment this compulsion works in (v1.109.0, trigger-moment.ts)? Asked before its rest, its count and its
 * chance, so what happens at another time leaves no mark. Nobody is told (DW). */
function atItsMoment(t: Trigger, now: number = Date.now()): boolean {
	return !t.moment || momentNow(t.moment, now);
}
/** Its chance and its count (v1.98.0, compulsion-kinds.ts comesUp), the count saved. */
function goesOff(t: Trigger): boolean {
	const yes = comesUp(t);
	if (t.nthTime) updateTriggers();
	if (!yes) log(`compulsion held back: ${describeCondition(t)}${t.nthTime ? ` (${t.nthCount ?? 0} so far)` : ""}`);
	return yes;
}
/** How often one may go off in ten minutes before it goes quiet (loop-guard.ts). DW's "long rest" for what others
 * do; the rest only stop what no one would do by hand. A line is counted only when it makes her speak. */
const OFTEN_LIMIT = { theirs: 5, act: 20, emote: 20, speak: 20 } as const;
const THEIRS_HOURLY = 12;
function oftenLimit(t: Trigger): number | null {
	if (t.fireOn === "speak" && ![...t.actions, ...(t.choices ?? []).flat(), ...(t.atCount ?? []).flatMap((c) => c.actions)].some((id) => id.startsWith("say:"))) return null;
	return OFTEN_LIMIT[t.fireOn as keyof typeof OFTEN_LIMIT] ?? null;
}
function fireEventCompulsions(event: PersonKind, member: number, activity = "", group?: string, other?: number, doer = member): void {
	// Who has reacted already to bring this about (v1.102.0, loop-guard.ts). She never goes round twice.
	// A pose of her own is never ECHS's doing (pose-watch.ts), so it starts afresh, however lately ECHS acted (v1.109.1).
	const byHand = doer === Player?.MemberNumber && activity.startsWith("pose:");
	const cause = byHand ? [] : chainOf(doer, event === "speak");
	if (event === "act") noteInbound(cause);
	// A compulsion is post-hypnotic and waits for her to be awake; a reaction (v1.16.13) works while
	// its word holds her, in or out of trance, as the word itself does.
	const under = isHypnotized();
	const now = Date.now();
	const restMs = compulsionKind(event)?.restMs ?? 0;
	const due = compulsionsFor(event, member, activity, isTriggerInEffect, group, other)
		.filter((t) => !under || !!t.gate)
		.filter((t) => now - (actFiredAt.get(t.key) ?? -Infinity) >= restMs);
	if (due.length && comesRound(cause)) {
		log(`compulsion (${event}) not set off by ${member}: it would go round (${cause.join(", ")})`);
		return;
	}
	for (const t of due) {
		const slot = eventSlot(activity);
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
		if (!atItsMoment(t, now)) continue;
		if (restMs) actFiredAt.set(t.key, now);
		const limit = oftenLimit(t);
		const often = limit ? tooOften(t.key, limit, event === "theirs" ? THEIRS_HOURLY : undefined) : "no";
		if (often === "stop") {
			tellPlayer("(ECHS is resting one of your compulsions: it went off too often, so this stops a loop.)");
			if (t.installedBy !== Player?.MemberNumber) tellHypnotist(t.installedBy, `[trigger] The compulsion (${describeConditionFor(t as TriggerCondition, t.installedBy, "they")}) keeps going off, so it rests until what sets it off has stopped for ten minutes. That is there to stop a loop.`);
		}
		if (often !== "no" || !goesOff(t)) continue;
		if (limit) noteWentOff(t.key);
		// Her own undressing (v1.18.0) never makes her the one who may release it.
		if (member !== Player?.MemberNumber) compulsionSetOffBy.set(t.key, member);
		log(`compulsion (${event}) set off by ${member}`);
		if (hold) {
			t.wornHold = hold;
			startWornRepeats(t.key, now);
			updateTriggers();
		}
		fireTrigger(t, t.installedBy, cause);
	}
}

/** Something someone else did, or that happened to them (v1.102.0, their-watch.ts). `other`: who they did it to, or
 * who did it to them. */
export function noteTheirDoing(member: number, event: string, group?: string, other?: number): void {
	if (accessLevelOf(member) === "blocked") return;
	try {
		// Done to them by someone else: it is the doer's chain that matters.
		fireEventCompulsions("theirs", member, event, group, other, event.startsWith("done:") ? other : member);
	} catch (err) {
		warn("their doing failed:", err);
	}
}

/** A line someone emoted, or *stars* in what they said (v1.79.0, main.ts): may be what a "whenever I snap my
 * fingers" compulsion waits for. Her own emotes set nothing off. */
export function noteEmote(member: number, type: string, text: string): void {
	if (member === Player?.MemberNumber || accessLevelOf(member) === "blocked") return;
	const emoted = emotedText(type, text);
	if (!emoted.trim()) return;
	try {
		fireEventCompulsions("emote", member, emoted);
	} catch (err) {
		warn("emote compulsion failed:", err);
	}
}

/** A BC activity aimed at her (v1.16.9), from the message handler in installCompulsions: may be
 * what a "when anyone kisses you" compulsion waits for. */
export function noteActivity(member: number, activity: string, group?: string): void {
	// Someone she blocked sets nothing off (v1.17.0).
	if (accessLevelOf(member) === "blocked") return;
	// A boop on the nose (v1.80.0, boop.ts): her wake-up, if she has it on; then it is nothing else.
	if (isBoop(activity, group) && noteBoop(member)) return;
	// An order said to end with it (v1.68.0): "kneel until I kiss your neck".
	try {
		noteEndAct(member, activity, group);
	} catch (err) {
		warn("order end check failed:", err);
	}
	try {
		fireEventCompulsions("act", member, activity, group);
	} catch (err) {
		warn("activity compulsion failed:", err);
	}
}

/** Someone entered the room — main.ts, from BC's "ServerEnter" action message (R132: sent with
 * the arriving member as Sender, after ChatRoomSyncMemberJoin has put them in the room). */
export function noteArrival(member: number): void {
	if (accessLevelOf(member) === "blocked") return;
	try {
		noteEndArrival(member);
	} catch (err) {
		warn("order end check failed:", err);
	}
	try {
		fireEventCompulsions("arrive", member);
	} catch (err) {
		warn("arrival compulsion failed:", err);
	}
}

/** Someone left the room (v1.93.0, DW job18 item 5) — main.ts, from BC's "ServerLeave" or
 * "ServerDisconnect" action message, sent by the one leaving while they are still in the room list
 * (ChatRoomSyncMemberLeave takes them out afterwards, R134), so their name is still there to match. */
export function noteLeave(member: number): void {
	if (member === Player?.MemberNumber || accessLevelOf(member) === "blocked") return;
	try {
		noteEndLeave(member);
	} catch (err) {
		warn("order end check failed:", err);
	}
	try {
		fireEventCompulsions("leave", member);
	} catch (err) {
		warn("departure compulsion failed:", err);
	}
}

/** Something she did herself (v1.76.0, DW job17 item 6): came into a room, had an orgasm, said a word.
 * Post-hypnotic like the rest: not while she is under. Fired as its planter, through every gate. */
function fireOwnCompulsions(event: OwnKind, detail = "", restMs = compulsionKind(event)?.restMs ?? 0): void {
	if (isHypnotized()) return;
	const now = Date.now();
	// An orgasm someone's compulsion brought on is part of that chain (v1.102.0).
	const cause = event === "orgasm" ? inboundChain() : [];
	if (comesRound(cause)) return log(`compulsion (${event}) not set off: it would go round`);
	for (const t of ownCompulsionsFor(event, detail)) {
		if (now - (actFiredAt.get(t.key) ?? -Infinity) < restMs || !atItsMoment(t, now)) continue;
		if (restMs) actFiredAt.set(t.key, now);
		if (!goesOff(t)) continue;
		log(`compulsion (${event}) set off by her own doing`);
		fireTrigger(t, t.installedBy, cause);
	}
}

/** She did an activity by her own hand (v1.97.0, DW job18 item 8), to someone or herself: selftouch.ts, after
 * it went through. DW: one that always goes off, and at most one of the "sometimes" ones. Planting keeps
 * to that; this holds it too, for two that came to overlap later (a new owner, a name). Everything the act
 * matched rests, so a run of clicks is one go and one roll. */
export function noteOwnAct(target: any, activity: string, groups: string[]): void {
	// Struggle and Thrash in Bondage (v1.100.0): never one ECHS had her do, so "whenever you struggle, struggle"
	// can't feed itself.
	if (/^Struggle/.test(activity) && target?.MemberNumber === Player?.MemberNumber) noteOwnStruggle("start");
	if (isHypnotized()) return;
	const now = Date.now();
	const restMs = compulsionKind("does")!.restMs!;
	const due = doesCompulsionsFor(target, activity, groups).filter((t) => now - (actFiredAt.get(t.key) ?? -Infinity) >= restMs && atItsMoment(t, now));
	for (const t of due) actFiredAt.set(t.key, now);
	const up = due.filter(goesOff);
	const always = up.find((t) => !t.sometimes);
	const lucky = up.filter((t) => t.sometimes);
	const joins = lucky[Math.floor(Math.random() * lucky.length)];
	for (const t of [always, joins]) {
		if (!t) continue;
		log(`compulsion (does ${activity}) set off by her own doing`);
		fireTrigger(t, t.installedBy);
	}
}
onOwnActivity(noteOwnAct);

// She logs in, or comes back to the keyboard (v1.95.0, DW job18 item 7). A login counts only after 5 minutes
// or more offline, so a reload or a dropped connection is not one: the time she was last online is kept in
// this browser, per member, written at most once a minute by the compulsion poll. It goes off in the first
// room she is in after it (main.ts, a moment after ChatRoomSync), where there is someone to see it.
const LOGIN_GAP_MS = 5 * 60_000;
let loginPending = false;
let onlineWrittenAt = 0;
const onlineKey = () => `echs-online-${Player?.MemberNumber ?? 0}`;
function noteOnline(now: number): void {
	if (now - onlineWrittenAt < 60_000 || typeof Player?.MemberNumber !== "number") return;
	onlineWrittenAt = now;
	try {
		localStorage.setItem(onlineKey(), String(now));
	} catch {
		/* storage refused: a login then always counts */
	}
}
/** main.ts, after BC's LoginResponse. */
export function noteLogin(now: number = Date.now()): void {
	let last = 0;
	try {
		last = Number(localStorage.getItem(onlineKey()) ?? 0) || 0;
	} catch {
		/* none */
	}
	loginPending = !last || now - last >= LOGIN_GAP_MS;
	onlineWrittenAt = 0;
	noteOnline(now);
}
/** main.ts, a moment after she is in a room. */
export function noteInRoomAfterLogin(): void {
	if (!loginPending) return;
	loginPending = false;
	try {
		fireOwnCompulsions("back", "login");
	} catch (err) {
		warn("login compulsion failed:", err);
	}
}
onBackFromAway(() => {
	if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return;
	try {
		fireOwnCompulsions("back", "away");
	} catch (err) {
		warn("back-from-away compulsion failed:", err);
	}
});

/** She has come into a room (main.ts, once per room: not when she reconnects to the one she was in). */
export function noteOwnEntry(room: string): void {
	try {
		fireOwnCompulsions("enter", room);
	} catch (err) {
		warn("room entry compulsion failed:", err);
	}
}

/** How long between goes while she keeps at the same struggle (DW: about every 30 seconds). */
const STILL_STRUGGLING_MS = 30_000;
/** She struggled (v1.100.0, DW job18 item 14): an activity, or struggle-watch.ts. "start" rests 15 seconds, so
 * opening one try after another, or clicking away, is not a flood. */
export function noteOwnStruggle(how: "start" | "still"): void {
	try {
		fireOwnCompulsions("struggle", "", how === "still" ? STILL_STRUGGLING_MS : undefined);
	} catch (err) {
		warn("struggle compulsion failed:", err);
	}
}

/** She has had a real orgasm (main.ts, BC's OrgasmCount went up). */
export function noteOwnOrgasm(): void {
	try {
		fireOwnCompulsions("orgasm");
	} catch (err) {
		warn("orgasm compulsion failed:", err);
	}
}

/** A line of hers came back from the server, in chat or a whisper: `said` is it with OOC taken out. A line
 * ECHS said for her is not hers (FORCED_ECHOES, looked at but left for the trigger check to take). */
export function noteOwnWords(content: string, said: string): void {
	if (!said || FORCED_ECHOES.includes(normalize(content))) return;
	try {
		fireOwnCompulsions("say", said);
	} catch (err) {
		warn("own words compulsion failed:", err);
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
	for (const k of ["then", "chainRun", "chainKeep", "spent", "holdMs", "until", "wornHold", "choices", "lastPick", "atCount", "buildReset", "buildCount", "buildAt", "buildWoke", ...FIRST_STEP_FIELDS] as const) delete v[k];
	if (st.holdMs) v.holdMs = st.holdMs;
	if (st.until) v.until = st.until;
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

/** "in 10 minutes", "when step 2 ends", "5 minutes after step 2 ends". */
function chainNextWords(run: ChainRun): string {
	if (!run.waiting) return `in ${describeWait(Math.max(0, run.leftMs))}`;
	return run.leftMs > 0 ? `${describeWait(run.leftMs)} after step ${run.next} ends` : `when step ${run.next} ends`;
}

/** Step `n` (1 = the trigger itself) is still at work on her: holding, or its paced actions still landing. */
function stepBusy(t: Trigger, n: number): boolean {
	const v = n === 1 ? t : stepView(t, n);
	return isActive(timerKey(v)) || timerDeadline(drainKey(v)) > 0;
}

function startChain(t: Trigger): void {
	const inSession = isSessionActiveWith(t.installedBy) && !t.chainKeep;
	t.chainRun = { next: 1, leftMs: t.then![0].waitMs, ...(inSession ? { session: t.installedBy } : {}), ...(t.then![0].afterEnd ? { waiting: true as const } : {}) };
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
		// A "then" step (v1.86.0): nothing counts down while the step before still holds her. Its wait
		// starts on the poll that finds it ended (or on the release itself: see undoHold).
		if (run.waiting) {
			if (stepBusy(t, run.next)) continue;
			delete run.waiting;
			if (run.leftMs > 0) {
				updateTriggers();
				continue;
			}
		} else run.leftMs -= delta;
		if (run.leftMs > 0) continue;
		const n = run.next;
		if (n < t.then!.length) {
			run.next = n + 1;
			const after = t.then![n];
			// The few seconds this step came late come off the next wait (v1.43.1), so steps do not drift
			// later one poll at a time; never more than one poll, so a slept computer fires one step.
			// A "then" step's wait starts when this one ends, so nothing comes off it.
			if (after.afterEnd) {
				run.leftMs = after.waitMs;
				run.waiting = true;
			} else run.leftMs = after.waitMs + Math.max(run.leftMs, -COMPULSION_POLL_MS);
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
	// "It grows each time until you wake" (v1.85.0): those counts start over at their next firing.
	if (markWoke(listTriggers())) updateTriggers();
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
		// A plain "then" outside a trigger is just how people talk (v1.86.0): no note.
		if (hasTimedSteps(split) && !isRecording())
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
		if (openRecordingStep(step.waitMs, big, !!step.afterEnd)) break;
		const n = currentStepNumber();
		// A step on a line of its own ("Missy, then", "Missy, 30 minutes later", v1.86.1): it stays open,
		// and what they say next goes into it.
		if (!step.text) {
			const when = step.afterEnd ? (step.waitMs ? `${describeWait(step.waitMs)} after step ${n - 1} ends` : `when step ${n - 1} ends`) : `${describeWait(step.waitMs)} after step ${n - 1} begins`;
			tellHypnotist(sender, `[trigger] Step ${n} starts ${when}. Now say what they do in it; "then" starts another step, "remember trigger" saves.`);
			continue;
		}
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
			tellHypnotist(sender, h.text ? `[trigger] Step ${n} was not added: nothing in "${h.text}" could be recorded.` : `[trigger] Step ${n} was not added: say what they do after ${step.afterEnd && !step.waitMs ? '"then"' : "the wait"}.`);
			continue;
		}
		if (h.holdMs) setRecordingHold(h.holdMs);
	}
	if (kept.keep && !split.steps.length) tellHypnotist(sender, "[trigger] Noted: a chain in this trigger keeps going after they wake.");
	return true;
}

/** The line with her own names taken out, for reading the words around them. */
function withoutOwnNames(content: string): string {
	let text = content;
	for (const n of playerOwnNames()) {
		if (!n) continue;
		text = text.replace(new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(n)}(?=$|[^\\p{L}\\p{N}])`, "giu"), "$1");
	}
	return text.replace(/^[\s,;:!.-]+/, "");
}

/** Random choices (v1.83.0; trigger-choices.ts), from whoever is setting up a trigger: "either kneel and
 * blush, or giggle" records each part into a choice of its own, "or giggle" starts the next choice, and
 * "that is the list" (alone or at the end) closes the list. False when the line has none of these. */
/** "Missy, the third time you will also go quiet" (v1.85.0, trigger-builds.ts) while a trigger is set up:
 * the rest is re-read into that count step. */
function handleCountLine(sender: number, content: string): boolean {
	if (recordingBy() !== sender || !mentionsAnyName(content, playerOwnNames())) return false;
	const read = readCountLine(normalize(withoutOwnNames(content)));
	if (!read) return false;
	// "The third time anyone gropes you, come" (v1.98.0) is a reaction that counts; "the third time you …"
	// is still an action that joins in.
	const counts = /^you\b/.test(read.rest) || /\btime you\b/.test(normalize(content)) ? null : parseCondition(content);
	if (counts?.nthTime && counts.rest && compulsionKind(counts.fireOn)?.person) return false;
	if (openCount(read.n)) return true;
	const name = playerOwnNames()[0] ?? "";
	rereadingRest = true;
	try {
		handleSpokenLine(sender, `${name}, ${/^(?:you|it) /.test(read.rest) ? read.rest : `you will ${read.rest}`}`);
	} finally {
		rereadingRest = false;
		closeCount();
	}
	return true;
}

function handleChoiceLine(sender: number, content: string): boolean {
	if (recordingBy() !== sender || !mentionsAnyName(content, playerOwnNames())) return false;
	const words = readChoiceWords(withoutOwnNames(content));
	if (!words) return false;
	const name = playerOwnNames()[0] ?? "";
	// "kneel and blush" goes into the choice as both (handleSeveralActions, on the re-read).
	const reread = (text: string) => {
		rereadingRest = true;
		try {
			handleSpokenLine(sender, `${name}, ${text}`);
		} finally {
			rereadingRest = false;
		}
	};
	const parts = [...words.parts];
	let refused = false;
	if (words.lead) {
		refused = !!openChoice(words.lead);
		if (!refused) {
			if (parts.length) reread(parts.shift()!);
			for (const p of parts) {
				if (openChoice("or")) {
					refused = true;
					break;
				}
				reread(p);
			}
		}
	} else if (parts.length) reread(parts[0]);
	if (words.closes && !refused) closeChoices();
	return true;
}

/** Several actions on one line while a trigger is set up (v1.83.1, DW 2026-12-18): "Missy, kneel and
 * blush" records both. A line used to record only its first match. Cut at "and" / "then" (never inside
 * double quotes), and only when every piece is an action or a trigger option on its own ("kneel and this
 * trigger works once" keeps both: the option used to eat the line), so "on your hands and knees" or a
 * condition line is read whole, as before. Each piece is re-read, so it
 * records into the step or choice open now. False when the line is not cut. */
function handleSeveralActions(sender: number, content: string): boolean {
	if (recordingBy() !== sender || !mentionsAnyName(content, playerOwnNames())) return false;
	const pieces = splitChoiceActions(withoutOwnNames(content));
	if (pieces.length < 2) return false;
	const name = playerOwnNames()[0] ?? "";
	// An option piece ("… and this trigger works once") is applied as one; at least one piece must act.
	const kinds = pieces.map((p) => classifyLine(`${name}, ${p}`)?.kind);
	if (!kinds.includes("action") || !kinds.every((k) => k === "action" || k === "option")) return false;
	const was = rereadingRest;
	rereadingRest = true;
	try {
		for (const p of pieces) handleSpokenLine(sender, `${name}, ${p}`);
	} finally {
		rereadingRest = was;
	}
	return true;
}

/** Fire the compulsions whose time has come: after waking, or at a time of day. One waits while she is
 * under (a new trance started first) and while she is not in a room: due is "at or after". One whose time
 * went by is dealt with wherever she is, so it goes even if she never comes back in time: a one-time one
 * is used up, the rest wait for the next. Returns how many fired. */
export function checkDueCompulsions(now: number = Date.now()): number {
	const inRoom = typeof ServerPlayerIsInChatRoom !== "function" || ServerPlayerIsInChatRoom();
	let fired = 0;
	for (const t of listTriggers().slice()) {
		const kind = compulsionKind(t.fireOn);
		const state = t.spent ? "wait" : (kind?.state?.(t, now) ?? "wait");
		if (state === "wait") continue;
		if (state === "missed") {
			log(`compulsion missed: ${describeCondition(t)}`);
			// "The third time …" (v1.98.0) is not used up by a time that went by.
			if (t.oneShot && !t.nthTime) forgetTrigger(t.key);
			else {
				kind!.next?.(t, now);
				updateTriggers();
			}
			continue;
		}
		// Not its moment: it waits, like one due while she is under, until its moment or until it is missed.
		if (!inRoom || isHypnotized() || !triggerCanFire(t) || !atItsMoment(t, now)) continue;
		// Her arousal, brought on by someone's compulsion (v1.102.0). It waits; the next look asks again.
		const cause = t.fireOn === "worn" ? inboundChain() : [];
		if (comesRound(cause)) continue;
		log(`compulsion due: ${describeCondition(t)}`);
		// First, so a throw below cannot fire it twice.
		kind!.next?.(t, now);
		updateTriggers();
		if (!goesOff(t)) {
			// A one-time wake keeps its due time until it goes off: this one waits for the next wake.
			if (t.fireOn === "wake" && t.dueAt) {
				delete t.dueAt;
				updateTriggers();
			}
			continue;
		}
		fireTrigger(t, t.installedBy, cause);
		fired++;
	}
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

/** Every item event one message makes (v1.16.19; none for an add-on's marker, ignored-items.ts): the slot's own, then a kind when it is one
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
	if (typeof group !== "string" || isIgnoredItem(group, next)) return [];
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
			asReaction(t.key, () => repeatWornActions(t, kind));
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
	for (const id of liveActions(t)) {
		if (wornRepeatKind(id) !== kind) continue;
		const phantom = parsePhantomId(id);
		if (phantom) {
			if (features.arousalControl && depthAllows("arousalControl", strength)) feelPhantom(phantom);
			continue;
		}
		const suggestion = SUGGESTIONS.find((s) => s.id === id);
		if (!suggestion || permissionReason(suggestion, features)) continue;
		if (!depthAllows(keyFor(suggestion, features), strength)) continue;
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
						noteActivity(by, String(metadata.ActivityName), metadata.FocusGroup?.Name);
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
		noteOnline(Date.now());
		try {
			checkEndTimes();
		} catch (err) {
			warn("order time check failed:", err);
		}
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

/** When each trigger now holding her took hold, for the wake rule (onWakeKeep below). Saved with the hold
 * since v1.107.0; one with no time recorded ends at the wake. */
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

/** `cause`: who has already reacted, when another's compulsion brought this about (loop-guard.ts). */
function fireTrigger(trigger: Trigger, speaker: number, cause: number[] = []): void {
	const key = ownerOf(trigger).key;
	// A later step of a chain stays in the list its trigger went off with.
	if (!stepParents.has(trigger)) startReaction(key, cause);
	asReaction(key, () => fireTriggerNow(trigger, speaker));
}
function fireTriggerNow(trigger: Trigger, speaker: number): void {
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
	const planted = triggerStrength(trigger);
	if (planted < TRIGGER_GHOST_THRESHOLD) {
		// Far enough gone to be a feeling and nothing else. Deliberately still announced: the
		// subject feeling a pull they cannot name is the point, and silence here would make a
		// nearly-dead trigger indistinguishable from one that had already gone.
		log(`trigger "${trigger.phrase}" is a ghost at strength ${planted} — no actions`);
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
	// Random choices (v1.83.0, trigger-choices.ts): one picked now, never the last one. Kept on the
	// trigger (saved by noteTriggerFired below), so its hold, release and a reload use that pick. A pick
	// still holding her from the last firing lets go of what the new one does not do.
	// Building (v1.85.0, trigger-builds.ts): its count goes up (or starts over) now, and with it what has
	// joined in. What the last firing applied and this one does not lets go, as for a new pick.
	const before = isActive(timerKey(trigger)) ? liveActions(trigger) : [];
	const count = advanceCount(trigger, Date.now());
	if (trigger.choices?.length) trigger.lastPick = pickChoice(trigger);
	const nowActs = liveActions(trigger);
	for (const id of before) if (!nowActs.includes(id) && !id.startsWith(REACT_PREFIX)) undoAction(id);
	if (keepsCount(trigger) && count > 1) {
		const joined = (trigger.atCount ?? []).filter((c) => c.n === count).flatMap((c) => c.actions);
		const bits = [
			trigger.grows ? `it holds ${growFactor(trigger)} times as long and lands deeper` : "",
			joined.length ? `joining in now: ${joined.map(describeAction).join(" and ")}` : "",
		].filter(Boolean);
		if (bits.length) tellHypnotist(trigger.installedBy, `[trigger] ${trigger.phrase ? `"${trigger.phrase}"` : `The compulsion (${describeCondition(trigger)})`}, the ${nth(count)} time: ${bits.join("; ")}.`);
	}
	if (trigger.choices?.length && trigger.lastPick !== undefined) {
		const pick = trigger.lastPick;
		tellHypnotist(
			trigger.installedBy,
			`[trigger] ${trigger.phrase ? `"${trigger.phrase}"` : `The compulsion (${describeCondition(trigger)})`} picked choice ${pick + 1} of ${trigger.choices.length}: ${trigger.choices[pick].map(describeAction).join(" and ")}.`,
		);
	}
	const actions = liveActions(trigger);
	// Growing, it lands deeper each time, never past her "deepest I go" (v1.85.0).
	const strength = grownStrength(trigger, planted, ceilingDepth());
	// THE DROP FIRST, and not paced: the rest of the trigger's actions land on someone already under,
	// which is the order the words promise.
	if (actions.includes(DROP_ACTION)) fireDrop(trigger, speaker, strength);
	const steps: (() => void)[] = [];
	let holding = 0;
	let compels = 0;
	let tooWeak = 0;
	let reactions = 0;
	// The gate each action kind shares: permitted, and the trigger strong enough. Logs why not
	// (a too-weak one is counted for the summary) and returns false.
	const gate = (key: keyof FeatureToggles, what: string): boolean => {
		if (!features[key]) {
			log(`trigger "${trigger.phrase}": ${what} skipped, ${key} not granted`);
			return false;
		}
		if (!depthAllows(key, strength)) {
			log(`trigger "${trigger.phrase}": ${what} too weak at ${strength}`);
			tooWeak++;
			return false;
		}
		return true;
	};
	const fireCtx: FireContext = { trigger, strength, speak: speakForSubject };
	for (const id of actions) {
		if (id === DROP_ACTION) continue; // handled above
		// Her hard limits (v1.50.0, DW): a trigger planted before the limit just skips that step.
		if (isHardLimited(id)) {
			log(`trigger "${trigger.phrase}": ${id} skipped, a hard limit`);
			continue;
		}
		// Every kind but a suggestion is in the action table (trigger-actions.ts, v1.54.1): its gate,
		// whether it holds her, and its paced steps.
		const kind = kindOf(id);
		if (kind) {
			const fire = kind.fire;
			if (!fire || (fire.usable && !fire.usable(id))) continue;
			if (fire.gate) {
				if (fire.strengthGated === false) {
					if (!features[fire.gate]) {
						log(`trigger "${trigger.phrase}": ${id} skipped, ${fire.gate} not granted`);
						continue;
					}
				} else if (!gate(fire.gate, fire.logAs ?? id)) continue;
			}
			const kindSteps = fire.steps(id, fireCtx);
			if (!kindSteps) continue;
			if (fire.holds) holding++;
			else compels++;
			if (fire.reaction) reactions++;
			steps.push(...kindSteps);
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
		// The trigger's strength is its depth: what it was planted on is what it carries.
		if (!depthAllows(keyFor(suggestion, features), strength)) {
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
			else if (trigger.fireOn || !failedSuggestion(id, outcome)) announce(outcome);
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
	if (steps.length || actions.includes(DROP_ACTION)) pulse();
	// Held while worn (v1.16.20): holds even with only instant actions (they repeat), and on no timer.
	const worn = !!trigger.wornHold;
	if (holding || worn) {
		markActive(timerKey(trigger));
		holdStartedAt.set(timerKey(trigger), Date.now());
		if (!worn) scheduleAutoRelease(trigger);
		// Planted with a cue (v1.68.1): it lets go on the cue, or on the clock just set, whichever first.
		if (!worn && trigger.until) startTriggerEnd(trigger.key, actions, trigger.until, trigger.installedBy);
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

/** Reverse everything a trigger applied. Shared by the named release, the timer, and
 * anything else that needs to let go — one path, so they can't drift apart.
 *
 * Undo what a trigger holds, its chain steps' holds included (v1.43.0). Every caller outside the
 * hold's own clock wants all of it. */
function undoTrigger(trigger: Trigger): void {
	// Letting go can stand her up or dress her: part of the same chain (v1.102.0).
	if (!isTriggerInEffect(trigger)) return undoTriggerNow(trigger);
	asReaction(ownerOf(trigger).key, () => undoTriggerNow(trigger));
}
function undoTriggerNow(trigger: Trigger): void {
	for (const v of stepViews(trigger)) if (isActive(timerKey(v)) || timerDeadline(drainKey(v)) > 0) undoHold(v);
	undoHold(trigger);
}

/** Undo one hold: a trigger's own, or one chain step's. */
function undoHold(trigger: Trigger): void {
	// Only what its last firing applied: its every-time actions and the choice it picked (v1.83.0).
	for (const id of liveActions(trigger)) {
		// The word letting go ends what its reactions are holding too (v1.16.13).
		if (id.startsWith(REACT_PREFIX)) {
			const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
			if (r && isTriggerInEffect(r)) undoTrigger(r);
			continue;
		}
		undoAction(id);
	}
	cancelTimer(timerKey(trigger));
	endPoseHold(timerKey(trigger));
	forgetTriggerEnd(trigger.key);
	// v1.2.2: and the steps not yet applied. A trigger's actions land one paced step at a time (a
	// mantra is a step per repetition), and a release in the first seconds left the rest queued, so
	// they landed AFTER "lets go" with nothing left to undo them, or she kept saying the mantra.
	cancelTimer(drainKey(trigger));
	clearActive(timerKey(trigger));
	// The other direction: a released trigger left in the saved copy would be put back on by
	// the next reload, restoring something that had already let go.
	saveForReconnect();
	log(`released trigger "${trigger.phrase}" (${liveActions(trigger).length} actions undone)`);
	// A used-up one-shot was only being kept so this could run (and, v1.43.0, for its chain).
	sweepSpent(ownerOf(trigger));
	// A "then" step waiting on this one (v1.86.0) goes now, not at the next poll. A moment later, so
	// the cue that ended this hold (one orgasm) is done before the next step starts watching for its own.
	if (ownerOf(trigger).chainRun?.waiting) setTimeout(() => tickChains(), 0);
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
	const words = listReleaseWords().map((r) => `"${r.word}" (${r.byName})`);
	// Release words (v1.81.0): ways out, so always listed.
	const release = words.length ? [`Release words: ${words.join(", ")}. Anyone saying one wakes you from that hypnotist's trance.`] : [];
	const all = sweptTriggers();
	if (!all.length) return ["no triggers planted", ...release];
	if (getTriggerView() === "hidden") return [triggersHiddenLine(all.length), ...release];
	const reveal = triggerPhrasesVisible(fullRequested);
	return [
		`You have ${plural(all.length, "trigger")} planted:`,
		...all.map((t, i) => `${i + 1}. ${triggerRow(t, reveal, all)}`),
		...release,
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
		`What it does: ${doesWords(t, describeAction).join("; ") || "nothing at first"}.`,
	];
	// Delay chains (v1.43.0): she sees the chain only here and in the lists (decision 4).
	if (t.holdMs) lines.push(`It holds for ${describeWait(t.holdMs)}.`);
	if (t.then) lines.push(`Then: ${describeChain(t).join("; then ")}.`);
	if (t.chainRun) lines.push(`Its chain is running: step ${t.chainRun.next + 1} ${chainNextWords(t.chainRun)}.`);
	const options = describeOptions(t, "her");
	if (options) lines.push(`Also: ${options}.`);
	if (t.sharedWith?.length) lines.push(`${sharerNames(t).join(", ")} can use it too.`);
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
	const acts = doesWords(t, describeAction);
	const does = acts.length ? acts.slice(0, ROW_ACTIONS).join("; ") + (acts.length > ROW_ACTIONS ? ` +${acts.length - ROW_ACTIONS} more` : "") : "nothing yet";
	const tags: string[] = [];
	if (t.spent) tags.push("used up");
	tags.push(...optionWords(t, herLimits(), true, "her"));
	if (t.then) tags.push(t.chainRun ? `next step ${chainNextWords(t.chainRun)}` : `${t.then.length + 1} steps`);
	if (t.sharedWith?.length) tags.push(`${sharerNames(t).join(", ")} can use it too`);
	const strength = describeStrength(t);
	if (!strength.startsWith("full strength")) tags.push(/faded|expired|vague/.test(strength) ? strength.replace(/\s*\(\d+\)$/, "") : "fading");
	if (holding) tags.push("holding you now");
	return `${who}: ${when} → ${does}${tags.length ? ` · ${tags.join(" · ")}` : ""}`;
}

/** What a list says when her setting hides her triggers: that they exist, how many, and where the
 * setting is. Never what they are. */
export function triggersHiddenLine(count: number): string {
	return `You have ${plural(count, "trigger")} planted. Your "My triggers list" setting (Triggers tab) hides them.${getTriggerRemoval() === "legacy" ? " /echs forgettrigger all still forgets them." : ""}`;
}

/** The list after sweeping out the dead. Reading the list is the natural moment for it — there
 * is no tick we are guaranteed to be present for, and a trigger holding the subject is spared
 * until it lets go. */
export function sweptTriggers(): Trigger[] {
	pruneFadedTriggers(isTriggerInEffect);
	return listTriggers();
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

/** The suggestions that pose her: what "stand" and "relax your arms" undo (v1.96.3). */
function poseIds(): Set<string> {
	const of = (id: string) => { const r = SUGGESTIONS.find((x) => x.id === id)?.releaseOf; return Array.isArray(r) ? r : r ? [r] : []; };
	return new Set([...of("stand"), ...of("arms-relax")]);
}

/** Let a fired trigger wear off on its own. Re-firing restarts the clock rather than
 * stacking a second timer — scheduleTimer replaces by key. */
function scheduleAutoRelease(trigger: Trigger): void {
	// A length the hypnotist said for this step ("kneel for 10 minutes", v1.43.0), else her setting.
	// Growing (v1.85.0): stretched by its count, up to 3 times.
	const ms = Math.round((trigger.holdMs ?? getTriggerDuration() * 60_000) * growFactor(trigger));
	cancelTimer(timerKey(trigger));
	if (ms <= 0) return; // 0 means it holds until released deliberately
	scheduleTimer(timerKey(trigger), ms, () => {
		undoHold(trigger);
		tellPlayer("Whatever was holding you loosens on its own.");
	});
	// A step with its own length that poses her (v1.96.3): she is held in the pose until it ends.
	if (trigger.holdMs && liveActions(trigger).some((id) => poseIds().has(id))) holdPoseUntil(timerKey(trigger), Date.now() + ms);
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

// --- a planted release word (v1.81.0, release-word.ts; DW job17 item 12) ------------------------------------

/** "Missy, your release word is pineapple", or "forget your release word": only the one she is under plants
 * one, and only their own is forgotten. */
function handleReleaseWordLine(sender: number, line: string): boolean {
	if (sender === Player?.MemberNumber) return false;
	const text = normalize(line);
	if (isForgetReleaseWord(text)) {
		const had = forgetReleaseWord(sender);
		if (had) tellHypnotist(sender, "[release] Your release word is forgotten.");
		else if (isSessionActiveWith(sender)) tellHypnotist(sender, "[release] You have no release word planted in them.");
		return had || isSessionActiveWith(sender);
	}
	const word = parseReleaseWord(text);
	if (word === null) return false;
	if (!isSessionActiveWith(sender) || !isHypnotized()) {
		tellHypnotist(sender, "[release] They must be under with you to plant a release word.");
		return true;
	}
	if (!word) {
		tellHypnotist(sender, '[release] That names no word. Say one, up to three words: "your release word is pineapple".');
		return true;
	}
	setReleaseWord({ by: sender, byName: displayNameOf(roomCharacter(sender)) || `#${sender}`, word, at: Date.now() });
	log(`release word from ${sender} planted`);
	tellHypnotist(sender, `[release] Saved: your release word for them is "${word}". Anyone who says it wakes them from your trance and lets go of what your triggers hold. Your triggers stay planted.`);
	return true;
}

/** Someone said a release word (not she herself): she wakes from that hypnotist's trance, and what their
 * triggers hold lets go. False when it had nothing to do, so the line goes on to be read. */
function handleReleaseWordSaid(sender: number, content: string): boolean {
	if (sender === Player?.MemberNumber) return false;
	let any = false;
	for (const r of listReleaseWords()) {
		if (!saysReleaseWord(content, r.word)) continue;
		const underThem = isSessionActiveWith(r.by) && isHypnotized();
		const theirs = listTriggers().filter((t) => t.installedBy === r.by);
		const held = theirs.filter((t) => isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0);
		const chains = theirs.filter((t) => stopChain(t)).length;
		if (!underThem && !held.length && !chains) continue;
		if (underThem) {
			wakeByHypnotist(r.by);
			releaseCarried("release word");
		}
		for (const t of held) undoTrigger(t);
		for (const t of theirs) sweepSpent(t);
		updateTriggers();
		any = true;
		log(`release word of ${r.by} said by ${sender}: ${underThem ? "woke, " : ""}${held.length} let go, ${chains} chain(s) stopped`);
		tellPlayer(`"${r.word}". You come back to yourself, and whatever ${r.byName}'s words held lets go.`);
		const who = sender === r.by ? "You said" : `${displayNameOf(roomCharacter(sender)) || `#${sender}`} said`;
		tellHypnotist(r.by, `[release] ${who} your release word: ${underThem ? "they are awake, and " : ""}what your triggers held lets go. Your triggers stay planted.`);
	}
	return any;
}

/** Returns true if a trigger fired on this line. */
// Formal reinforcement: "a brief re-induction by the original hypnotist resets the clock".
//
// Gated on a LIVE session with them, which is what a re-induction means — the subject went
// back under for it. Without that gate the phrase is a magic word any hypnotist could drop in
// passing to keep their work alive forever, which is precisely the plant-and-forget mechanic
// decay exists to replace.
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
	// Counting her down (v1.88.0): "deeper and deeper" between the numbers is part of the count.
	if (isCountingDown(sender)) {
		log(`deepening line from ${sender} during their countdown: part of the count`);
		return true;
	}
	reportDeepen(sender, tryDeepen(sender));
	return true;
}

/** What a deepening try did, told to her, the room and the hypnotist. A plain "deeper" and the end of
 * a countdown (v1.88.0) share it. */
function reportDeepen(sender: number, r: DeepenOutcome): void {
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
}

/** Counting her down, deeper (v1.88.0, count-wake.ts): "Missy, as I count down from five you will sink
 * deeper" starts it; then a line from them opening with a lower number is a step, no name needed, and
 * "one" is the roll. Before the wake words and the pacing, like the count up. */
function handleCountDeeper(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text) return false;
	const from = countDownStart(text);
	if (from) {
		if (!mentionsAnyName(content, playerOwnNames())) return false;
		if (!isSessionActiveWith(sender) || !isHypnotized()) {
			log(`heard a countdown from ${sender} but she is not under with them`);
			return true;
		}
		if (isRecording() || rereadingRest) {
			tellHypnotist(sender, "[deepen] A trigger cannot hold a countdown. Count them down while they are under, with no trigger being set.");
			return true;
		}
		const no = startCountDown(sender, from);
		if (!no) {
			tellHypnotist(
				sender,
				`[deepen] Counting them down from ${from}: say each number, and at one they sink, with a better chance than a plain "deeper". "Deeper and deeper" between the numbers is part of the count. One countdown every 10 minutes.`,
			);
			tellPlayer(countSinkLine());
		} else if (no.kind === "rest")
			tellHypnotist(sender, `[deepen] Their last countdown is still settling: one every 10 minutes. Try again in ${no.minutes} min, or use a plain "deeper".`);
		else if (no.kind === "needs-command") reportDeepen(sender, { kind: "needs-command" });
		else reportDeepen(sender, { kind: no.kind });
		return true;
	}
	if (!isCountingDown(sender)) return false;
	const n = countNumber(text);
	if (!n) return false;
	const r = countDownStep(sender, n);
	if (r === "ignored") return false;
	if (r === "step") tellPlayer(countSinkLine());
	else reportDeepen(sender, r);
	return true;
}

/** "Missy, how deep are you?" (v1.88.0, depth-check.ts): she answers aloud, in character, from her
 * band; the hypnotist is told the band. Only the one she is under with may ask. At most one room
 * answer every 30 seconds, so it cannot be used to spam the room; the hypnotist is told every time. */
let lastDepthAnswerAt = 0;
const DEPTH_ANSWER_REST_MS = 30_000;
function handleDepthQuestion(sender: number, content: string): boolean {
	if (!isDepthQuestion(normalize(content)) || !mentionsAnyName(content, playerOwnNames())) return false;
	if (!isHypnotized()) {
		tellHypnotist(sender, "[depth] They are not in trance.");
		return true;
	}
	if (!isSessionActiveWith(sender)) {
		tellHypnotist(sender, "[depth] Only the one who has them under can ask that.");
		return true;
	}
	const band = currentDepthBand();
	if (Date.now() - lastDepthAnswerAt >= DEPTH_ANSWER_REST_MS) {
		lastDepthAnswerAt = Date.now();
		const said = fillTokens(depthAnswer(band));
		if (!tellRoom(said)) tellPlayer(`You answer without meaning to: ${said}`);
	}
	tellHypnotist(sender, `[depth] They are ${band}.`);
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

/** When each trigger's planter was last told it was said at the wrong moment, by trigger key. */
const wrongMomentToldAt = new Map<string, number>();
const WRONG_MOMENT_NOTE_MS = 60_000;

/** Is it a moment this trigger works in (v1.87.0, trigger-moment.ts)? If not, its planter is told, at most once
 * a minute a trigger, so a quiet trigger isn't taken for a broken one (DW 2026-12-19). */
function rightMoment(t: Trigger, now: number = Date.now()): boolean {
	if (!t.moment || momentNow(t.moment, now)) return true;
	log(`trigger "${t.phrase}" heard at the wrong moment; it only works ${describeMoment(t.moment, "they")}`);
	if (t.installedBy !== Player?.MemberNumber && now - (wrongMomentToldAt.get(t.key) ?? -Infinity) >= WRONG_MOMENT_NOTE_MS) {
		wrongMomentToldAt.set(t.key, now);
		tellHypnotist(t.installedBy, `[trigger] "${t.phrase}" was heard, but it only works ${describeMoment(t.moment, "they")}, and that isn't now, so nothing happened.`);
	}
	return false;
}

function handleTriggerFiring(sender: number, content: string): boolean {
	const text = normalize(content);
	if (!text) return false;
	// A line a trigger made us say never fires our own triggers — see FORCED_ECHOES.
	if (isForcedEcho(sender, content)) return false;
	// Nor does the rest of a compulsion being planted — see handleConditionStart.
	if (rereadingRest) return false;
	// Someone speaking may be what a compulsion is waiting for.
	fireEventCompulsions("speak", sender);
	// "Only when whispered" (v1.77.0): said aloud, it is not set off (its word is still heard and hidden).
	// "Only works while you kneel" (v1.87.0): at another moment it does nothing to her, as if unsaid.
	const matched = triggersFiredBy(sender, text).filter((t) => (!t.whisperOnly || heardWhisper) && rightMoment(t));
	if (!matched.length) return false;
	// A line ECHS said for them, in a chain she is already in (v1.102.0, loop-guard.ts).
	const cause = chainOf(sender, true);
	if (comesRound(cause)) {
		log(`trigger not set off by ${sender}: it would go round (${cause.join(", ")})`);
		return true;
	}
	// Don't double-fire while the installer already has us under and is speaking
	// suggestions directly — the words would land twice.
	for (const trigger of matched) {
		// A chain (v1.43.0) still fires: its later steps are the point, and DW's decision 5 has chains
		// running in a trance, "typically with shorter waits".
		if (installerHasSession(trigger) && !trigger.then?.length) {
			log(`trigger "${trigger.phrase}" suppressed — installer already has a live session`);
			continue;
		}
		fireTrigger(trigger, sender, cause);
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
	const own = new Set(liveActions(best));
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

// The suggestion table's part of the action table (trigger-actions.ts, v1.54.0): every id no other
// kind reads is a suggestion's. Handed over, since trigger-actions.ts must not import this file.
// A trigger's hold, by key, for a cue that ends it (v1.68.1, end-watch.ts).
const holdingNow = (v: Trigger) => isActive(timerKey(v)) || timerDeadline(drainKey(v)) > 0;
registerTriggerHoldRelease(
	(key) => {
		const v = holdables().find((h) => h.key === key);
		if (!v || !holdingNow(v)) return false;
		undoHold(v);
		return true;
	},
	(key) => holdables().some((h) => h.key === key && holdingNow(h)),
);
// What is on her now, for her hypnotist's popup (v1.96.0, on-now.ts).
// A rule is also in appliedSuggestions by its action id: one of each.
// What is on her (v1.96.2, DW: "actively look and find out what options they have turned on"): the trance,
// then what was said, then every hold read live (held.ts heldNow), whatever put it on, her trance defaults
// included. The freeze is "trance-still" when the trance holds her (its release is "walk with me").
registerOnNow(() => {
	const held = heldNow();
	const freeze = held.find((h) => h.startsWith("freeze"));
	const byTrance = !!freeze && isHypnotized() && getFeatures().tranceCannotMove && !isWalkingTrance();
	return [
		...new Set([
			...(isHypnotized() ? ["trance"] : []),
			...(freeze ? [`${byTrance ? "trance-still" : "held:freeze"}${freeze.endsWith("+full") ? "+full" : ""}`] : []),
			...appliedSuggestions(),
			...currentRules().map((r) => ruleActionId(r.kind, r.text)),
			...(currentMantra() ? ["mantra"] : []),
			...held.filter((h) => !h.startsWith("freeze") && h !== "speech-rules" && h !== "mantra" && h !== "walking").map((h) => `held:${h}`),
		]),
	];
});
registerSuggestionActions({
	describe: (id) => SUGGESTIONS.find((s) => s.id === id)?.examples[0],
	reapply: (id) => void SUGGESTIONS.find((s) => s.id === id)?.run(),
	undo: (id) => SUGGESTIONS.find((s) => s.id === id)?.undo?.(),
});
// The bondage picker's item (v1.23.0).
registerHiddenHandler("see-item", handlePickedItem);
// "The ropes feel real" lets go of a Freeze or wardrobe block it put on only when nothing else wants it
// (v1.23.1): "you cannot move", the wardrobe block, or the trance itself.
setSharedHeldElsewhere((e) => {
	const said = appliedSuggestions();
	// The trance itself only where it holds her still (v1.66.0): not on her feet, nor with Cannot Move off.
	if (e === "Freeze") return (isHypnotized() && getFeatures().tranceCannotMove && !isWalkingTrance()) || said.includes("movement-block") || said.includes("movement-lock") || carriedIds().some((c) => c === "movement-block" || c === "movement-lock");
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
	return { key: timerKey(t), actions: liveActions(t), until: timerDeadline(timerKey(t)), since: holdStartedAt.get(timerKey(t)) };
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
			reapplyAction(id);
		} catch (err) {
			warn(`recovery: could not re-apply "${id}":`, err);
		}
	}
	markActive(saved.key);
	if (typeof saved.since === "number") holdStartedAt.set(saved.key, saved.since);
	else holdStartedAt.delete(saved.key);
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

/** Its time ran out while she was away, but the trance brought what it did back (recovery.ts). */
function expireHold(saved: SavedTrigger): void {
	const trigger = holdables().find((t) => timerKey(t) === saved.key);
	if (trigger) undoHold(trigger);
	// A used-up one-shot may be gone by now, and what it did must still come off.
	else for (const id of saved.actions) if (!id.startsWith(REACT_PREFIX)) undoAction(id);
	log(`recovery: ${saved.key} ran out while away, undone`);
}

registerTriggerRecovery(() => holdables().filter((t) => isActive(timerKey(t))).map(holdRecord), restoreHold, expireHold);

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
		does: [...doesWords(t, describeAction), ...describeChain(t).map((d) => `then ${d}`), ...(t.sharedWith?.length ? [`${sharerNames(t).join(", ")} can use it too`] : [])],
		strength:
			now < TRIGGER_GHOST_THRESHOLD
				? "a vague pull only"
				: now >= t.plantedDepth
					? "full strength"
					: `fading, reaches ${tierLabel(tierOf(now))}`,
		once: !!t.oneShot,
		holding: isTriggerInEffect(t),
		// v1.77.0: the planter sees what is left; she doesn't (DW).
		...(typeof t.usesLeft === "number" ? { uses: `${t.usesLeft} of ${t.maxUses ?? t.usesLeft} uses left` } : {}),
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
	// At Self-Touch's depth, as "you cannot touch yourself" is (v1.53.7: this path skipped it).
	// Letting go is never refused.
	const shallow = cmd.block ? depthRefusal("selfTouchControl") : null;
	if (shallow) {
		log(`heard "${label}" from ${sender} but ${shallow}`);
		tellHypnotist(sender, `[suggestion] Refused — "${label}" ${shallow}.`);
		return true;
	}
	if (cmd.block) stopRepeatedTouch();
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
	if (parseTriggerControl(rest) || isRecording() || hasTimedSteps(splitChainLine(rest))) {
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

/** Called for every ordinary chat line we receive. Commands act only when the speaker is
 * the person running a session on us, or someone they opened her to; trigger words go by their own
 * scope. */
/** The line being read was whispered to her (v1.77.0): a whisper-only trigger needs it. */
let heardWhisper = false;
/** Her own screen does not give her the words of this one's line: they slip past her, or she is deafened to
 * where BC garbles most of it (heavy or total; R134 GetDeafLevel 3 up). What it does is not on her "On you
 * now" list (v1.98.2, on-now.ts). */
function cannotCatch(sender: number): boolean {
	if (sender === Player?.MemberNumber) return false;
	return veiledBy() === sender || (Player?.GetDeafLevel?.() ?? 0) >= 3;
}

export function handleSpokenLine(sender: number, content: string, whispered = false): void {
	if (rereadingRest) return readSpokenLine(sender, content);
	const before = heardWhisper;
	heardWhisper = whispered;
	try {
		const stamp = appliedStamp();
		landing(cannotCatch(sender), () => readSpokenLine(sender, content), () => appliedSince(stamp));
	} finally {
		heardWhisper = before;
	}
}
function readSpokenLine(sender: number, content: string): void {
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
		if (recordingBy() === sender) markRecordingLine();
	}
	// Handing a trigger over (v1.84.0, trigger-share.ts): "Missy, Rei can use dolly too". Before the
	// line can fire the word it names.
	if (!rereadingRest && handleShareLine(sender, content, compulsionsNumberedFor)) return;
	// Delay chains (v1.43.0): "…, 30 minutes later you will stand" while a trigger is set up.
	if (!rereadingRest && handleChainLine(sender, content)) return;
	// Random choices (v1.83.0): "either … or …", "or …", "that is the list".
	if (!rereadingRest && handleCountLine(sender, content)) return;
	if (!rereadingRest && handleChoiceLine(sender, content)) return;
	// "kneel and blush" while a trigger is set up: both recorded (v1.83.1).
	if (handleSeveralActions(sender, content)) return;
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

	// A name only in an "until …" (v1.68.0) is who to wait for, not someone spoken to: "Missy, kneel
	// until Rei says go" is all Missy's.
	const until = untilText(content);
	const rest = until ? content.replace(until, " ") : content;
	const others = otherRoomNames(sender).filter((n) => !until || !mentionsAnyName(until, [n]) || mentionsAnyName(rest, [n]));
	const scope = scopeToAddressee(content, playerOwnNames(), others);
	const line = scope.text;

	if (line !== null) {
		// A clean slate (v1.69.0) before anything that reads part of it: "let go of", "what I told you".
		if (handleReleaseAll(sender, line)) return;
		// Removing one of theirs (v1.3.0) before trigger control, whose "forget the trigger" cancel
		// would otherwise swallow "forget the trigger sleepy time".
		if (handleTriggerRemoval(sender, line)) return;
		if (handleTriggerTakeover(sender, line)) return;
		// Words she must say herself (v1.41.0), before trigger control, whose "you will repeat"
		// would otherwise say them for her.
		// A mantra (v1.92.0) before must-say: "every few minutes you must say…" is a mantra.
		if (handleMantra(sender, line)) return;
		if (handleMustSay(sender, line)) return;
		// A release word (v1.81.0), before trigger control.
		if (handleReleaseWordLine(sender, line)) return;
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
		if (handleRuleRelease(sender, line)) return;
		if (handleMantraRelease(sender, line)) return;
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
	// A release word (v1.81.0) before firing, so a word that is also a trigger lets go rather than sets off.
	if (handleReleaseWordSaid(sender, content)) return;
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
	if (handleCountDeeper(sender, line)) return;
	if (handleDepthQuestion(sender, line)) return;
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
type WaitingCommand = { sender: number; line: string; other: boolean; heardAt: number; missed: boolean };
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
			mine.missed = lineMissed();
			log(`a newer command from ${sender} replaces their waiting one`);
			return;
		}
		if (commandQueue.filter((c) => c.other).length >= OTHERS_WAITING_MAX) {
			log(`dropped a command from ${sender}: ${OTHERS_WAITING_MAX} others already waiting`);
			return;
		}
		commandQueue.push({ sender, line, other, heardAt: Date.now(), missed: lineMissed() });
	} else {
		// Her hypnotist's: after their own still waiting, ahead of everyone else's.
		const firstOther = commandQueue.findIndex((c) => c.other);
		const waiting = { sender, line, other, heardAt: Date.now(), missed: lineMissed() };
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
	setLineHeardAt(next.heardAt);
	try {
		const stamp = appliedStamp();
		landing(next.missed, () => landCommand(next.sender, next.line), () => appliedSince(stamp));
	} catch (err) {
		warn("a waiting command failed:", err);
	} finally {
		setLineHeardAt(null);
	}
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
});

/** Everything from here on is what a hypnotist's spoken command does. */
/** A spoken order lands. "for 10 minutes" and "until I snap my fingers" (v1.68.0, end-cue.ts) are taken off
 * first, so nothing below reads the cue as an order ("until you strip"), and what the rest put on her is
 * then handed to end-watch.ts to end. An order said again without them is no longer ended by the old one. */
function landCommand(sender: number, line: string): void {
	const end = splitEnd(line);
	// Said into a trigger being set up (v1.68.1): the time and the cue go on the step, for when it fires.
	if (isRecording() && recordingBy() === sender && (end.cue || end.holdMs)) {
		landOrder(sender, end.text);
		if (recordingBy() !== sender) return;
		if (end.holdMs) setRecordingHold(end.holdMs);
		const rule = makeEndRule(sender, end.cue);
		if (rule) setRecordingUntil(rule);
		return;
	}
	const stamp = appliedStamp();
	landOrder(sender, end.text);
	const ids = [...new Set(appliedSince(stamp))].filter((id) => appliedSuggestions().includes(id));
	forgetEndOf(ids);
	if (end.cue || end.holdMs) startEnd(sender, ids, end);
	// "kneel for 10 minutes" (v1.96.3, DW: "nothing holds you in that position"): a pose given with a
	// length holds her in it until the time is up (poses.ts); end-watch lets it go, and so does "stand".
	if (end.holdMs && ids.some((id) => poseIds().has(id))) holdPoseUntil(`order:${ids.join(",")}`, Date.now() + end.holdMs);
}

function landOrder(sender: number, line: string): void {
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
	// Speech rules (v1.75.0) before pet speech and the table: "you cannot say the word no".
	if (handleSpeechRule(sender, line)) return;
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
	if (!id) {
		hintNameAPart(sender, line);
		return;
	}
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
	const blocked = blockedReason(suggestion, features, sender);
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
		// refusals already name the depth, or who it is for, in these words.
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
	clearOutfitResult(sender);
	const outcome = suggestion.run(sender) || id;
	if (outcome !== id) tellHypnotist(sender, `[suggestion] "${id}" matched but did not land: ${outcome}.${triedWhy(outcome)}`);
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
	// Something she wears stops her: she tries (v1.101.0, failed-try.ts).
	if (!failedSuggestion(id, outcome)) announce(outcome);
	// Tracked AFTER it runs, so "that will stay with you" has something to point at. A
	// release both un-tracks the restriction and lets go of it if it was being carried.
	if (suggestion.release) {
		for (const of of releasesOf(suggestion)) {
			noteReleased(of);
			dropCarried(of);
		}
		forgetEndOf(releasesOf(suggestion));
		// Seeing illusions are let go by the same words (v1.21.0).
		if (id === "illusion-release" || id === "awareness-release") {
			for (const c of [...appliedSuggestions(), ...carriedIds()]) {
				if (!c.startsWith(SEE_PREFIX)) continue;
				noteReleased(c);
				dropCarried(c);
			}
		}
	} else if (couldNot(outcome)) {
		// She only tried: nothing is on her to show or to make stay (v1.101.0).
		log(`"${id}" not kept: ${outcome}`);
	} else if (!HEARING_IDS.includes(id) && !FACE_IDS.includes(id) && !FORGET_IDS.includes(id)) {
		noteApplied(id);
	}
}
