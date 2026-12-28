import { lastingRefusal } from "./lasting";
import { log, isTestingMode } from "./log";
import { displayNameOf, nameOrNumber, roomName, escapeRegExp, memberInRoom } from "./names";
import { extremeLocked, EXTREME_SESSION_MINUTES } from "./extreme";
import { tellPlayer } from "./notify";
import { safewordIsOff, safewordOffRefusal } from "./safeword-off";
import {
	announceInductionBegin,
	announceTranceEnter,
	announceInductionMiss,
	inductionMissLine,
	inductionSpentLine,
	tranceExpiryLine,
	announceTranceExpiry,
	gentleWakeStartLine,
	gentleRiseLine,
} from "./flavor";
import { sendHiddenMessage, registerHiddenHandler } from "./messaging";
import { registerTranceSource, releaseSessionRestraints } from "./session-items";
import {
	getFeatures, trustWith, experienceValue, getMaxAttempts,
	getSkillHonour, accessLevelOf, getInductionSeconds,
} from "./storage";
import { idleMinutes } from "./away";
import { answerAsk, askPlayer } from "./ask";
import {
	noteInductionSuccess,
	noteInductionAttempt,
	noteDeepenSuccess,
	trustNameFor,
} from "./trust";
import { clearAllTimers, timerDeadline } from "./timers";
import { runTeardown, runWake, runTotalStop, captureWakeKeeps } from "./teardown";
import { fractionCycleFor, fractionRollBonus, fractionWindowShare, fractionLanded, fractionTranceEnded, resetFractionation } from "./fractionation";
import {
	tierOf,
	tierLabel,
	DepthTier,
	tierMinimum,
	setCurrentDepth,
	clearCurrentDepth,
	gateReport,
	GateReport,
} from "./depth";
import {
	persist,
	clearSaved,
	snapshotLocalState,
	startRecovery,
	registerRecoveryHandlers,
	snapshotTriggers,
	stopWaiting,
	giveUpWaiting,
	waitingTrance,
	RECOVERY_WINDOW_MS,
	SavedSession,
} from "./recovery";
import { clearOrgasmDenial } from "./arousal";
import { freezeAppearance, clearIllusion, describeIllusion, currentSees, illusionSnapshot, restoreIllusion } from "./illusion";
import {
	carryThroughWake,
	releaseCarried,
	isCarried,
	carriedIds,
	appliedSuggestions,
	restoreActiveSuggestions,
	carrierId,
	carrierNameFor,
	restoreCarried,
	describeCarry,
	clearActiveSuggestions,
} from "./carry";
import { applyEffect, removeEffect, setSpeechBlocked, setWalkingTrance, isWalkingTrance } from "./effects";
import { setScreenFade, WALKING_FADE_OPACITY, TRANCE_FADE_OPACITY } from "./screen-effects";
import { setHoldFully } from "./poses";
import { applyTranceEyes } from "./eyes";
import { anythingHeld, letGoOfTrance } from "./held";
import { COUNT_STALE_MS, countDepth } from "./count-wake";
import { session, newSession, SessionPhase, SessionChoice } from "./session-state";
import { trustGiftWaiting, trustGiftSpent, spendTrustGift, offerTrustGift, clearTrustGift } from "./trust-gift";
import { answerWithoutAsking } from "./session-answers";
import {
	CHANCE_CEILING, LANDED_DEPTH_MAX, TIER_ORDER, inductionChance, resolveDepth, fractionLanding, ceilingDepth, rpBonusFor,
	honourSkill, skillDescriptor, deepenChance, deepenStep, deepenBonus, surfaceChance, surfaceDrop,
} from "./session-odds";
import { installSessionView, dropOwnInductions } from "./session-view";
import { onNowList, unheardSnapshot, restoreUnheard } from "./on-now";

// The hypnosis session state machine, per the design doc's "Session Flow" section.
//
// SUBJECT-AUTHORITATIVE, same pattern as the remote-control feature: the subject's client
// owns the one true session state (it's the side holding trust, the private choice, and
// the cooldown) and pushes a deliberately lossy *view* of it to the hypnotist. The
// hypnotist's client never receives the subject's choice or any raw number — only bands —
// so a modified hypnotist client can't read them, rather than merely agreeing not to.
//
// Session state is in memory, and ALSO written down for reconnects — see recovery.ts.
// "Reload to get out" used to be described here as a deliberate escape hatch; it never was
// one. It was a comment written around the behaviour rather than a decision, and it was not
// even true: the BC effects survived a reload while the session that would release them did
// not, so reloading made things worse rather than better. The safeword is the escape hatch.
//
// Split in v1.57.0: what a session holds is session-state.ts, the odds session-odds.ts, her "answer
// without asking" settings session-answers.ts, "I trust you" trust-gift.ts, and the hypnotist's side of
// all this session-view.ts. This file is what happens to the subject, and the only one that changes it.

// The doc's state machine also lists a "Waking" state. We don't model it: waking is
// instantaneous here (release effects, go Idle) with nothing to observe in between. If a
// wake-up grace period is ever wanted, that's where it goes.

// --- Tuning constants. All guesses, meant to be played with. -------------------------
// Eventually several of these become player settings (the doc has session duration and the
// resistance floor as subject-set); constants until the flow itself is proven. The attempt
// limit has already left this list — see `maxAttempts()` below.
const PROMPT_TIMEOUT_MS = 60_000;
/** How long the roleplay window runs before the roll.
 *
 * Back to a minute as of 2026-09-01, per DW's priority list. It sat at 10 seconds through
 * development so an induction could be exercised repeatedly without a minute of dead time
 * per attempt — but ten seconds is far too short to actually roleplay an induction, which
 * is the entire point of this window, and it is now also the window the RP bonus is earned
 * in. Three substantive lines in ten seconds is typing speed, not roleplay.
 *
 * HER SETTING SINCE v1.6.0 (DW, 2026-11-08): 60, 45, 30, 20 or 10 seconds, default and most 60
 * (storage.getInductionSeconds). DW chose 10 as the floor knowing the above: it is her choice to
 * make a short one. Read when the window opens and fixed for that window. */
function inductionWindowMs(): number {
	return getInductionSeconds() * 1000;
}
/** How many attempts one hypnotist gets before the cooldown. A SETTING now, not a constant
 * — design.md decided "default 2, with 3 available as a player setting" and the code kept
 * the old 3. Read through the function at every use rather than captured into a local: it
 * is the subject's own, they can change it while a session is running, and the next roll
 * should honour what it says then. See storage.ts for the stored form. */
const maxAttempts = () => getMaxAttempts();
const COOLDOWN_MS = 10 * 60_000;
/** How long a trance runs before she is asked whether to stay under. Longer under her own Extreme
 * lock (DW, 2026-11-05). Read from her settings on her client, so the hypnotist has no say in it. */
const timeoutMinutes = (): number => (extremeLocked() ? EXTREME_SESSION_MINUTES : 30);
/** One stretch of trance before she is checked on. Since v1.38.0 (DW: "make the max session limit
 * be less obvious") it is the base give or take a sixth, picked fresh each time: 25 to 35 minutes,
 * 50 to 70 under Extreme. Same length on average, but it no longer lands on the half hour. */
const sessionTimeoutMs = (): number => {
	const base = timeoutMinutes() * 60_000;
	return Math.round(base + (Math.random() * 2 - 1) * (base / 6));
};
/** "Wake me gently" (v1.38.0, DW): she is counted up one depth tier at a time over about this long,
 * still in trance the whole way, so the hypnotist can try to draw her back down. */
const GENTLE_WAKE_MS = 180_000;
/** Taken off a deepening's chance while she is on her way up (DW: "at disadvantage"). */
const PULLBACK_PENALTY = 25;
const PULLBACK_FLOOR = 5;
/** How long the "stay under?" box waits when the time runs out (v1.2.0, DW 2026-11-02).
 * No answer ends the trance, as the timeout always did: staying under is something she chooses,
 * never something that happens because she looked away. */
const EXTEND_ASK_MS = 60_000;
/** Above this depth the subject can no longer pull themselves out — only the hypnotist,
 * the session timeout, or the safeword. */
const SELF_WAKE_MAX_DEPTH = 40;
// --- Presence: the hypnotist has to actually be here ---------------------------------
//
// Nothing used to ask. An attempt opened a sixty-second window, the window fired a roll on
// a timer, and the timer did not care whether the person who started it was still in the
// room — so a hypnotist could request an induction, walk out, and have the subject drop
// into a trance alone, with the freeze, the silence and the veil all applied and nobody
// there to lift them. The trance then held for the full thirty-minute timeout. DW,
// 2026-09-21, named it: "before a subject actually goes under, make sure the tist is still
// in the room."
//
// Read off ChatRoomCharacter on the SUBJECT's own client (rule 1). The hypnotist's client
// is never asked and never believed about this; a presence claim in a hidden message would
// be exactly the thing a modified client would forge.
//
/** How long the hypnotist may be out of the room before a trance they are running ends.
 *
 * Deliberately RECOVERY_WINDOW_MS — the same five minutes recovery.ts already uses for the
 * mirror-image case. When the SUBJECT drops out and comes back, DW's settled rule is that a
 * hypnotist still in the room inside five minutes means the scene continues. The hypnotist
 * stepping out is the same question with the players swapped, and answering it with a
 * different number would make "did the scene survive" depend on which of the two vanished. */
const TRANCE_ABSENCE_GRACE_MS = RECOVERY_WINDOW_MS;
/** The same question during an induction, where the stakes are lower and the tolerance is
 * shorter: nothing is applied yet, nothing is spent by ending, and leaving a consent prompt
 * on screen for someone who has gone is worse than making them re-ask. Long enough to ride
 * out a room-sync blip, short enough that the box does not outlive them by a minute. */
const INDUCTION_ABSENCE_GRACE_MS = 30_000;
/** How often the watcher looks. Matches recovery.ts's own WAIT_POLL_MS — this is the same
 * question asked from the other side, so it is asked at the same rate. */
const PRESENCE_POLL_MS = 3_000;

/** Shortest line that reads as roleplay rather than noise. Set low enough that real
 * induction phrasing clears it — "Look into my eyes" is 17 — and high enough that single
 * words and "ok" do not. */
const RP_MIN_LENGTH = 15;

// --- Subject side: the real state ----------------------------------------------------

let promptTimer: ReturnType<typeof setTimeout> | null = null;
let windowTimer: ReturnType<typeof setTimeout> | null = null;
let sessionTimer: ReturnType<typeof setTimeout> | null = null;
let cooldownTimer: ReturnType<typeof setTimeout> | null = null;
/** The "stay under?" question: when it lapses, or 0 when nothing is being asked. */
let extendAskUntil = 0;
let extendTimer: ReturnType<typeof setTimeout> | null = null;
/** The gentle wake's next step, and whether she is on her way up (v1.38.0). */
let risingTimer: ReturnType<typeof setTimeout> | null = null;
let rising = false;

/** When the hypnotist was first noticed to be gone, or 0 while they are here. Wall-clock
 * rather than a countdown so a missed poll (a backgrounded tab throttles timers to once a
 * minute) cannot quietly extend the grace. */
let hypnotistGoneSince = 0;
/** Set while handOver() sends the new hypnotist their first update: they did not put her under, so
 * their client must not credit it as a success (v1.33.0). */
let handingOver = false;
let presenceTimer: ReturnType<typeof setInterval> | null = null;

function clearTimers(): void {
	for (const t of [promptTimer, windowTimer, sessionTimer, cooldownTimer, extendTimer, risingTimer]) if (t) clearTimeout(t);
	promptTimer = windowTimer = sessionTimer = cooldownTimer = extendTimer = risingTimer = null;
	extendAskUntil = 0;
	rising = false;
	stopPresenceWatch();
}

function stopPresenceWatch(): void {
	if (presenceTimer) clearInterval(presenceTimer);
	presenceTimer = null;
	hypnotistGoneSince = 0;
}

/** The hard gate: may an induction resolve right now?
 *
 * Used at the two moments that actually matter — the window opening, and the roll landing.
 * Unlike the watcher below there is no grace here and no benefit of the doubt beyond an
 * unreadable roster: at the instant the subject would go under, the hypnotist is either in
 * the room or the induction does not happen. That is the whole of what DW asked for, and it
 * is checked at resolution rather than only at request because the gap between the two is
 * sixty seconds of unattended timer. */
function hypnotistPresentForInduction(): boolean {
	return memberInRoom(session.hypnotistId) !== false;
}

function notify(message: string): void {
	log(message);
	// No timeout — these are consent-relevant, they should stay in the log rather than
	// fade out while the player is looking somewhere else.
	tellPlayer(message);
}

// --- Bands: what the hypnotist is allowed to see -------------------------------------

/** `progress` now holds the CHANCE the last attempt had, not a score against a threshold —
 * so higher means closer, and the bands read straight off it. Still the only thing the
 * hypnotist ever learns about how it went: a feel for direction, never a number. */
function progressBand(chance: number): string {
	if (chance < 15) return "barely responsive";
	if (chance < 30) return "slightly relaxed";
	if (chance < 50) return "more relaxed";
	return "almost under";
}

/** Her band now, for "how deep are you?" (v1.88.0, depth-check.ts). */
export function currentDepthBand(): string {
	return depthBand(session.depth);
}

export function depthBand(depth: number): string {
	if (depth < 25) return "lightly under";
	if (depth < 60) return "deeply under";
	return "very deep";
}

// --- Subject side: pushing the view --------------------------------------------------

/** Absolute deadline of the running session timeout, so a resumed session gets the time it
 * had left rather than a fresh thirty minutes. */
let sessionEndsAt = 0;

/** How often to re-write the trance while it is running.
 *
 * A heartbeat is needed because pushUpdate() fires on SESSION transitions, and almost
 * nothing that needs saving is a session transition. Suggestions, triggers and panel buttons
 * all change what is in force without touching the phase, so a snapshot taken only at
 * transitions is stale in both directions: an effect applied by speech after the last one is
 * never saved at all, and an effect RELEASED after it stays saved as though it were still on.
 * The second is what made a reconnect announce a clothing illusion that had already been
 * lifted; the first is worse and quieter, since it drops real restrictions on resume. */
const PERSIST_HEARTBEAT_MS = 5_000;
let persistTimer: ReturnType<typeof setInterval> | null = null;

function stopPersistHeartbeat(): void {
	if (persistTimer) clearInterval(persistTimer);
	persistTimer = null;
}

/** Write down anything a reconnect would need, on a heartbeat and on every transition.
 *
 * "ONLY WHILE HYPNOTIZED" WAS THE BUG. Carried suggestions and fired triggers are precisely
 * the two things designed to OUTLIVE a session — and gating the save on a live trance meant
 * waking the subject wiped the record of them before they could ever be restored. DW hit it
 * exactly: carried two suggestions, was woken, disconnected, and came back with nothing. A
 * trigger firing outside a trance, which is the normal way a trigger fires, was never saved
 * at all.
 *
 * So the question is not "is a trance running" but "is anything in force". */
function persistState(): void {
	const state = currentState();
	// Waiting for the hypnotist after a reload (recovery.ts): that trance is what a second reload must
	// find, still counting its five minutes from when she first dropped.
	const waiting = session.phase === "Hypnotized" ? null : waitingTrance();
	if (waiting) {
		const { savedAt, hypnotizedAt, hypnotistId, hypnotistName, depth, depthEarned, choice } = waiting;
		persist({ ...state, sessionLive: true, hypnotizedAt, hypnotistId, hypnotistName, depth, depthEarned, sessionEndsAt: waiting.sessionEndsAt, choice }, savedAt);
		return;
	}
	if (!state.sessionLive && !state.carried.length && !state.triggers.length) {
		stopPersistHeartbeat();
		clearSaved();
		return;
	}
	// Self-arming, so no caller has to remember to start it — the check above is the only
	// place that decides whether there is anything worth saving.
	if (!persistTimer) persistTimer = setInterval(heartbeat, PERSIST_HEARTBEAT_MS);
	persist(state);
}

/** Everything in force now, as it is saved. */
function currentState(): Omit<SavedSession, "savedAt"> {
	return {
		...snapshotLocalState(),
		sessionLive: session.phase === "Hypnotized",
		hypnotizedAt: session.phase === "Hypnotized" ? session.hypnotizedAt : undefined,
		hypnotistId: session.hypnotistId,
		hypnotistName: roomName(session.hypnotistId),
		depth: session.depth,
		// Stable before v1.60.0 reads both: kept, so going back to it mid-trance changes nothing.
		depthEarned: session.depth,
		sessionEndsAt,
		choice: session.choice,
		applied: appliedSuggestions(),
		unheard: unheardSnapshot(),
		carried: carriedIds(),
		carriedUntil: timerDeadline("carry-forward"),
		carrierId: carrierId(),
		carrierName: carrierNameFor(),
		triggers: snapshotTriggers(),
	};
}

/** Save now, for the changes that are not session transitions: a trigger firing, letting go,
 * or coming back after a reconnect.
 *
 * Without this, a trigger fired outside a trance was held only in memory. persistState()
 * already knew to save it, but nothing asked it to: every caller sits on a session transition,
 * and the heartbeat is only armed by one. A reload then found nothing saved, read the
 * trigger's Freeze on the Emoticon item as an orphan from a crash, and took it off. That is
 * the "trigger effects cleared on relog" report. voice.ts calls this; it cannot reach
 * persistState() any other way without a cycle. */
export function saveForReconnect(): void {
	persistState();
}

/** Why a session just ended, when it is something the hypnotist's client should say out loud.
 * Only the timeout, for now: it is the one ending nobody on either side caused, so the one the
 * hypnotist had no way to know about. Additive on the wire — an older client ignores it and
 * its panel flips to idle exactly as before. */
type EndedHow = "timeout";

/** What we last told our hypnotist would land (depth.ts gateReport), so a change is sent once. */
let sentGates = "";
/** And what we last told them is on her (v1.96.0, on-now.ts). */
let sentOnNow = "";

function currentOnNow(): string[] | null {
	return session.phase === "Hypnotized" ? onNowList() : null;
}

function currentGates(): GateReport | null {
	return session.phase === "Hypnotized" ? gateReport(getFeatures(), (key) => session.hypnotistId != null && lastingRefusal(key, session.hypnotistId) !== null) : null;
}

/** The heartbeat: re-send the update if what would land has changed since we last said — a
 * permission ticked mid-trance, or depth moving without a session transition — then save as before.
 * Never more than once per beat, and nothing at all while it stays the same. */
function heartbeat(): void {
	if (session.phase === "Hypnotized" && session.hypnotistId != null && (JSON.stringify(currentGates()) !== sentGates || JSON.stringify(currentOnNow()) !== sentOnNow)) pushUpdate();
	else persistState();
}

function pushUpdate(refusedReason?: string, ended?: EndedHow): void {
	if (session.hypnotistId == null) return;
	const now = Date.now();
	const gates = currentGates();
	sentGates = JSON.stringify(gates);
	const onNow = currentOnNow();
	sentOnNow = JSON.stringify(onNow);
	sendHiddenMessage(
		{
			type: "session-update",
			phase: session.phase,
			attempts: session.attempts,
			maxAttempts: maxAttempts(),
			// Bands only — never `progress`, `depth`, or `choice` themselves.
			progressBand: session.phase === "AttemptFailed" ? progressBand(session.progress) : null,
			depthBand: session.phase === "Hypnotized" ? depthBand(session.depth) : null,
			cooldownRemaining: Math.max(0, session.cooldownUntil - now),
			windowRemaining: session.phase === "InductionInProgress" ? Math.max(0, session.windowEndsAt - now) : 0,
			refusedReason: refusedReason ?? null,
			ended: ended ?? null,
			// Which suggestions would land, for the hypnotist's popup only (job4.md stage 4). Additive:
			// an older client ignores it. Permission names and "deeper" — never the depth itself.
			gates,
			// What is on her (v1.96.0): ids only, for the chips that type a release. Additive.
			...(onNow ? { onNow } : {}),
			...(handingOver ? { handedOver: true } : {}),
		},
		session.hypnotistId,
	);
	persistState();
}

/** Back to no session at all, and one last view so the hypnotist's panel follows. pushUpdate() needs
 * a hypnotist, which a fresh session has none of, so theirs is kept just long enough to send it. */
function resetAndTell(refusedReason?: string, ended?: EndedHow): void {
	const hypnotist = session.hypnotistId;
	newSession();
	if (hypnotist == null) return;
	session.hypnotistId = hypnotist;
	pushUpdate(refusedReason, ended);
	session.hypnotistId = null;
}

/** A line about the trance in her hypnotist's chat log, if she has one. */
function tellHypnotist(text: string): void {
	if (session.hypnotistId != null) sendHiddenMessage({ type: "trigger-status", text: `[trance] ${text}` }, session.hypnotistId);
}

/** An update with no band, no gates and no window: for someone who isn't, or is no longer, her
 * hypnotist. */
function sendBareUpdate(to: number, view: { phase: SessionPhase; attempts: number; cooldownRemaining: number; refusedReason: string | null; handedOver?: true }): void {
	sendHiddenMessage({ type: "session-update", maxAttempts: maxAttempts(), progressBand: null, depthBand: null, windowRemaining: 0, ...view }, to);
}

/** Send a one-off refusal to someone who isn't (and isn't becoming) our hypnotist,
 * without disturbing whatever session state we're actually in. */
/** Who she let put her under for testing (v1.95.1): until she leaves the room (main.ts) or reloads. */
const testAllowed = new Set<number>();
export function forgetTestAllows(): void {
	testAllowed.clear();
}

function refuse(to: number, reason: string): void {
	// Our own hypnotist gets the real view with the reason on it (v1.55.2). A bare refusal replaced
	// theirs with no attempts, no time left, no band and no gates until the next update. An empty
	// reason is the session-query fallback for when the full view cannot be built: that stays bare.
	if (reason && session.hypnotistId === to) {
		pushUpdate(reason);
		return;
	}
	const ours = session.hypnotistId === to;
	sendBareUpdate(to, {
		phase: ours ? session.phase : "Idle",
		attempts: ours ? session.attempts : 0,
		cooldownRemaining: Math.max(0, session.cooldownUntil - Date.now()),
		refusedReason: reason,
	});
}

/** How the thirty minutes ran out, if they did: while the subject was here to see it, or
 * while they were logged out and are only now being told. Both tell the hypnotist; only the
 * first is something the room could have watched happen. */
type Expiry = "here" | "away";

/** Start (or restart) the clock on a running trance. */
function armSessionTimer(ms: number): void {
	if (sessionTimer) clearTimeout(sessionTimer);
	sessionEndsAt = Date.now() + ms;
	sessionTimer = setTimeout(askToExtend, ms);
}

/** The thirty minutes are up, with her here to be asked (v1.2.0). The trance holds while the box
 * is up; no answer ends it exactly as the timeout always has. */
function askToExtend(): void {
	sessionTimer = null;
	if (session.phase !== "Hypnotized") return;
	extendAskUntil = Date.now() + EXTEND_ASK_MS;
	if (extendTimer) clearTimeout(extendTimer);
	extendTimer = setTimeout(() => {
		extendTimer = null;
		extendAskUntil = 0;
		if (session.phase === "Hypnotized") expireSession("here");
	}, EXTEND_ASK_MS);
	// v1.38.0 (DW): a check-in, not a clock. No minutes on either screen, so the limit reads as
	// someone looking in on her rather than a timer running out.
	notify(
		`You've been under a while. Still OK? Stay under, wake gently or wake now: choose on the box, ` +
			`or type /echs stay. If you don't answer, you wake. (${Math.round(EXTEND_ASK_MS / 1000)}s)`,
	);
	tellHypnotist("Checking in on them: they are being asked whether they are still OK.");
	log("session: check-in, asking whether to stay under");
}

/** The "stay under?" box, while it is up. Drives prompt.ts. */
export function getPendingExtend(): { remainingMs: number; minutes: number } | null {
	if (!extendAskUntil || session.phase !== "Hypnotized") return null;
	return { remainingMs: Math.max(0, extendAskUntil - Date.now()), minutes: timeoutMinutes() };
}

/** Her answer to the check-in: "stay" (the box or /echs stay), "gentle" (counted up over a few
 * minutes, v1.38.0) or "wake" (now, as the timeout would have). */
export type ExtendAnswer = "stay" | "gentle" | "wake";
export function answerExtend(answer: ExtendAnswer): void {
	if (!getPendingExtend()) {
		notify("Nothing is asking whether you want to stay under right now.");
		return;
	}
	if (extendTimer) clearTimeout(extendTimer);
	extendTimer = null;
	extendAskUntil = 0;
	if (answer === "wake") {
		expireSession("here");
		return;
	}
	if (answer === "gentle") {
		startGentleWake();
		return;
	}
	armSessionTimer(sessionTimeoutMs());
	notify("You let it keep you, and sink back into the calm.");
	tellHypnotist("They chose to stay under.");
	pushUpdate();
	log("session: extended by the subject");
}

// --- Wake me gently (v1.38.0, DW 2026-12-11) ----------------------------------------------------
// "Count her up over several minutes with an option at disadvantage for the hypnotist to bring her
// back under." She rises one depth tier per step, the steps spread over GENTLE_WAKE_MS whatever
// tier she starts at, and stays in trance until the last one, so commands still land if her depth
// allows them. A deepening line from her hypnotist is a try to draw her back down, at
// -PULLBACK_PENALTY (tryDeepen); a hit stops the count and starts a new stretch. The safeword,
// /echs wake and the hypnotist's wake all still end it at once. Not saved for a reload: the session
// deadline has already passed, so a reload mid-count wakes her, which is where she was going.

/** True while she is being counted up. */
export function isRisingGently(): boolean {
	return rising && session.phase === "Hypnotized";
}

function startGentleWake(): void {
	rising = true;
	const steps = TIER_ORDER.indexOf(tierOf(session.depth)) + 1;
	const every = Math.round(GENTLE_WAKE_MS / Math.max(1, steps));
	notify(gentleWakeStartLine());
	tellHypnotist("They chose to wake slowly, and are drifting up over the next few minutes. Drawing them back down with a deepening line is harder now.");
	pushUpdate();
	log(`session: gentle wake, ${steps} step(s) every ${every} ms`);
	risingTimer = setTimeout(() => riseStep(every), every);
}

function riseStep(every: number): void {
	risingTimer = null;
	if (!isRisingGently()) return;
	const i = TIER_ORDER.indexOf(tierOf(session.depth));
	if (i <= 0) {
		tellHypnotist("They have drifted all the way up. They are awake.");
		endSession("you came up slowly, in your own time", false, undefined, true);
		announceTranceExpiry();
		return;
	}
	// The top of the tier below: one tier per step, so the count is the same length from anywhere
	// inside a tier.
	moveTo(tierMinimum(TIER_ORDER[i]) - 1);
	tellPlayer(gentleRiseLine());
	risingTimer = setTimeout(() => riseStep(every), every);
}

/** A deepening drew her back down mid-count: the trance goes on, with a fresh stretch. */
function stopRising(): void {
	rising = false;
	if (risingTimer) clearTimeout(risingTimer);
	risingTimer = null;
	armSessionTimer(sessionTimeoutMs());
	log("session: gentle wake stopped, drawn back under");
}

// --- Waking on a count (v1.48.0, DW 2026-12-13; count-wake.ts) -----------------------------------
// "On the count of five you will wake up", then "one", "two"... Each number lifts her an even share
// from where the count started; the last wakes her, as the hypnotist's wake (fractionation included).
// Not saved for a reload: a count is seconds to a minute long, and a reload mid-count leaves her
// where the last number put her, which is what a dropped count does anyway.
let counting: { by: number; total: number; done: number; start: number; lastAt: number } | null = null;

/** Is `sender` counting her up now? A count with no number for COUNT_STALE_MS is dropped here. */
export function isCountingUp(sender?: number): boolean {
	if (counting && (session.phase !== "Hypnotized" || session.hypnotistId !== counting.by || Date.now() - counting.lastAt > COUNT_STALE_MS)) {
		log(`session: count up dropped after ${counting.done} of ${counting.total}`);
		counting = null;
	}
	return !!counting && (sender === undefined || counting.by === sender);
}

/** Start a count of `total`. False when she isn't under with them. */
export function startCountUp(sender: number, total: number): boolean {
	if (session.phase !== "Hypnotized" || session.hypnotistId !== sender) return false;
	countingDown = null;
	counting = { by: sender, total, done: 0, start: session.depth, lastAt: Date.now() };
	log(`session: count up to ${total} from depth ${session.depth}`);
	return true;
}

/** Number `n` of the count. "lifted": she rose; "woke": the last number; "ignored": not a step
 * (no count, or a number not past the last one said). */
export function countUpStep(sender: number, n: number): "lifted" | "woke" | "ignored" {
	if (!isCountingUp(sender) || !counting || n <= counting.done || n > counting.total) return "ignored";
	if (n === counting.total) {
		counting = null;
		endSession("they woke you", false, undefined, true);
		return "woke";
	}
	counting.done = n;
	counting.lastAt = Date.now();
	moveTo(Math.max(1, countDepth(counting.start, n, counting.total)));
	return "lifted";
}

/** The timeout, spoken on all three screens. See tranceExpiryLine() in flavor.ts. */
function expireSession(when: Expiry): void {
	endSession(
		// No minutes (v1.38.0, DW): the limit should not read as a clock.
		when === "away" ? "the trance ran out while you were away" : "it was time to come back up",
		false,
		when,
	);
}

/** What a trance puts on her, all taken off (the table in held.ts). Each caller then deals with what it treats differently (denial, the illusion,
 * carried suggestions). */
function clearSessionEffects(): void {
	letGoOfTrance();
	clearActiveSuggestions();
}

/** `fraction`: her hypnotist woke her, or Wake gently finished, which opens a fractionation chain
 * (v1.42.0). Every other end of a trance closes it. */
function endSession(reason: string, quiet = false, expiry?: Expiry, fraction = false): void {
	clearTimers();
	counting = null;
	countingDown = null;
	const had = session.phase === "Hypnotized";
	const hypnotist = session.hypnotistId;
	if (had) fractionTranceEnded(hypnotist, fraction);
	// Read now, while what is holding her still can be. Put back at the end, after the clear.
	const keptThroughWake = had ? captureWakeKeeps(session.hypnotizedAt) : [];
	// Everything a session could have applied comes off together — a session ending must
	// never leave an effect stranded with no way to reach it.
	clearSessionEffects();
	clearCurrentDepth();
	stopWaiting();
	// NOT clearSaved() — carryThroughWake() below may put things back that are meant to
	// outlive this session, and persistState() at the end decides what is left to save.

	// The denial LOCK comes off; the arousal LEVEL stays. One is something we applied to
	// them, the other is a number they now carry — resetting it would be us reaching into
	// state that was theirs before the session and is theirs after it.
	clearOrgasmDenial();
	// The one effect the total-clear-then-reapply pattern cannot cover: re-applying the
	// illusion would take a FRESH snapshot, of the truth, at the moment of waking. So when
	// it is carried, the snapshot has to survive the clear rather than be rebuilt after it.
	if (!isCarried("illusion-block") && !carriedIds().some((id) => id.startsWith("see:"))) clearIllusion();
	clearAllTimers();
	// Anything registered against a trance ending — currently an in-progress trigger recording,
	// which only exists mid-trance and must not outlive the session that allowed it.
	runTeardown();
	resetAndTell(undefined, had && expiry ? "timeout" : undefined);
	if (!quiet && had && expiry) {
		// Its own line rather than the generic one below: "(session timed out)" in brackets was
		// the whole of what a timeout used to say, and read as a status code, not as the trance
		// ending. The reason stays in plain words after it so it is never mistaken for a wake.
		notify(`${tranceExpiryLine()} (${reason[0].toUpperCase()}${reason.slice(1)}.)`);
		// The room watched them go under; it sees them come back. Not on the away path: the room
		// watched them leave, and nothing happened in front of anyone.
		if (expiry === "here") announceTranceExpiry();
	} else if (!quiet) notify(had ? `You come out of trance. (${reason})` : `Hypnosis attempt ended. (${reason})`);
	// AFTER the clear, deliberately: the clear stays total so no branch can strand an
	// effect, and anything the hypnotist made durable is put back from a list rather than
	// by carving exceptions into the one function that guarantees a clean exit.
	const carried = carryThroughWake();
	if (carried && !quiet) notify(carried);
	for (const restore of keptThroughWake) restore();
	// An ordinary end of a TRANCE (not of an attempt) arms delayed compulsions the hypnotist left
	// for "after you wake" — trigger-conditions.ts. Last, so nothing above can clear what it arms; the arming
	// is a stored due time, not a timer, so clearAllTimers could not have taken it anyway.
	if (had) runWake(hypnotist);
}

/** "I trust you" (trust-gift.ts): she gives her trust to someone. Returns the private line to show her. */
export function giveTrust(memberId: number, name: string): string {
	if (!getFeatures().hypnoEnabled) return "Hypnosis is switched off, so there is nothing to trust anyone with.";
	if (memberId === Player?.MemberNumber) return "You cannot give your trust to yourself.";
	const current = session.hypnotistId === memberId && session.phase !== "Idle";
	// Already under: the roll and the depth are settled, so there is nothing left for it to change,
	// and saying she sank further would be a lie about her own state (rule 4). Not kept either: a
	// trance usually outlasts 5 minutes, so it would lapse unseen.
	if (current && session.phase === "Hypnotized") {
		return `You are already under with ${name}. Your trust has nothing more to do this time.`;
	}
	if (current && trustGiftSpent(memberId)) {
		return `${name} already has your trust for this one.`;
	}
	// In their cooldown (v1.66.8): nothing is running for it to go to, so it waits for their next try.
	if (current && session.phase === "CooldownRequired") {
		const wait = offerTrustGift(memberId, name, session.cooldownUntil);
		return `You trust ${name}. When they can try again, if they reach for you within ${wait} minutes, you will go along with it without being asked.`;
	}
	const minutes = offerTrustGift(memberId, name);
	if (current && session.phase === "AttemptMade") {
		// The box is already up for them: this IS the answer.
		spendTrustGift();
		if (promptTimer) {
			clearTimeout(promptTimer);
			promptTimer = null;
		}
		session.choice = "agree";
		beginInductionWindow();
		return `You trust ${name}. You let yourself go along with it.`;
	}
	if (current) {
		// Mid-window, or after a miss: it goes to this induction, and she goes along with the rest.
		spendTrustGift();
		session.choice = "agree";
		return `You trust ${name}. You stop holding anything back.`;
	}
	return `You trust ${name}. If they reach for you in the next ${minutes} minutes, you will go along with it without being asked.`;
}

/** "I trust you", with any softener BC players naturally put in. */
const TRUST_LINE = /\bi (?:really |truly |completely |fully |totally |do |still )?trust you\b/;
/** What makes it a denial, a condition or only half sure, said before it in the same part of the sentence, or
 * right at the end (v1.106.0, DW: only when she is sure). "I never do this, but I trust you" still counts. */
const TRUST_DOUBT = /n't\b|\b(?:never|not|dont|cant|wont|didnt|doubt|if|unless|until|before|whether|why|think|guess|suppose|maybe|perhaps|might|probably|almost|wish)\b/;
const TRUST_DOUBT_AFTER = /\b(?:not|maybe|perhaps|probably|i think|i guess|i suppose)[\s.!…]*$/;

function sureOfTrust(t: string): boolean {
	const at = t.search(TRUST_LINE);
	if (at < 0) return false;
	const before = t.slice(0, at).split(/[,.;:!?…]|\b(?:but|and|so|because)\b/).pop() ?? "";
	return !TRUST_DOUBT.test(before) && !TRUST_DOUBT_AFTER.test(t);
}

/** Is the "Give Pia your trust?" box up? The safeword closes it. */
let trustAsked = false;

/** Said aloud, her trust is asked for in a box first, every time (v1.106.0, DW), since it answers her next
 * induction for her. /echs trust doesn't ask: nobody types that by accident. Returns what to tell her now. */
function askTrust(memberId: number, name: string): string | null {
	const current = session.hypnotistId === memberId && session.phase !== "Idle";
	// Nothing would be given: giveTrust only says why.
	if (!getFeatures().hypnoEnabled || (current && (session.phase === "Hypnotized" || trustGiftSpent(memberId)))) return giveTrust(memberId, name);
	const asked = askPlayer({
		title: `Give ${name} your trust?`,
		lines: [`If ${name} reaches for you in the next few minutes, you will go along with it without being asked, and it is more likely to work.`],
		accept: "Yes",
		decline: "No",
	});
	if (!asked) return trustAsked ? null : "Another question is on your screen, so your trust went to no one. Answer it, then say it again.";
	trustAsked = true;
	void asked.then((a) => {
		trustAsked = false;
		tellPlayer(a === "accept" ? giveTrust(memberId, name) : `You didn't give ${name} your trust.`);
	});
	return null;
}

/** Her own chat line, checked for "I trust you". Returns what to tell her, or null when the line
 * is not one. `whisperTo` is the member she whispered it to, which names them by itself. */
export function noticeTrustLine(text: string, whisperTo?: number): string | null {
	const t = text.toLowerCase().replace(/[‘’]/g, "'");
	if (!sureOfTrust(t)) return null;
	// A question is not a gift: "do I trust you?", "I trust you?".
	if (/\?\s*$/.test(t)) return null;
	const others = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).filter(
		(c: any) => c?.MemberNumber && c.MemberNumber !== Player?.MemberNumber,
	);
	if (typeof whisperTo === "number" && whisperTo !== Player?.MemberNumber) {
		const c = others.find((o: any) => o.MemberNumber === whisperTo);
		return askTrust(whisperTo, nameOrNumber(c, whisperTo));
	}
	const esc = (n: string) => escapeRegExp(n.toLowerCase());
	const named = others.filter((c: any) =>
		[c.Name, c.Nickname].filter(Boolean).some((n: string) => new RegExp(`(^|[^\\w])${esc(n)}($|[^\\w])`).test(t)),
	);
	if (named.length === 1) return askTrust(named[0].MemberNumber, displayNameOf(named[0]));
	if (!getFeatures().hypnoEnabled) return null;
	// Rule 5: she meant something by it, so say why nothing happened.
	return named.length > 1
		? "That names more than one person here, so your trust went to no one. Say it with one name."
		: 'To give your trust to a hypnotist, say their name with it: "I trust you, Pia", or whisper it to them.';
}

/** Every ordinary line from the room, offered to the induction window.
 *
 * Only counts while an induction is actually running, and only from the person running it.
 * Deliberately does NOT require the hypnotist to say the subject's name, unlike suggestions:
 * an induction is a monologue delivered AT someone, and forcing "Missy" into every line of
 * it would buy nothing and make the scene read worse. The sender gate already establishes
 * who is being addressed.
 *
 * Two cheap defences rather than a real anti-gaming system, which the doc already accepts is
 * not winnable ("anything that measures effort is gameable too"): a length floor, and
 * refusing a line identical to the one before it. Faking +15 is then three distinct
 * sentences, which is most of the way to just roleplaying. */
export function noteInductionLine(sender: number, content: string): void {
	if (session.phase !== "InductionInProgress") return;
	if (!sender || sender !== session.hypnotistId) return;
	const text = (content ?? "").trim();
	if (text.length < RP_MIN_LENGTH) return;
	const key = text.toLowerCase();
	if (key === session.lastRpLine) return;
	session.lastRpLine = key;
	session.rpLines += 1;
	log(`induction RP line ${session.rpLines} — bonus now +${rpBonusFor(sender)}`);
}

function runInductionRoll(): void {
	windowTimer = null;
	if (session.phase !== "InductionInProgress" || session.hypnotistId == null) return;

	// THE GATE THIS WHOLE CHANGE EXISTS FOR. Checked here, at resolution, and not only when
	// the attempt was requested: the sixty seconds in between are an unattended timer, and
	// a hypnotist who walked out during them used to get a trance out of it anyway.
	//
	// Before the attempt is counted and before noteInductionAttempt(), deliberately — an
	// induction that was abandoned is not practice for anyone and must not spend one of the
	// subject's tries.
	if (!hypnotistPresentForInduction()) {
		lapseInduction("left before it could land");
		return;
	}
	// Toy mode ran the same window as anyone (v1.6.0), so the hypnotist and the room see an
	// ordinary induction. Now it lands, with no roll, exactly as it used to at once.
	if (session.toy) {
		toyLand();
		return;
	}

	const choice = session.choice ?? "ignore";
	const base = inductionChance(session.hypnotistId, choice);
	// Fractionation (v1.42.0): a quick re-drop by the hypnotist who woke her takes more easily.
	const chance = Math.max(base, Math.min(CHANCE_CEILING, base + fractionRollBonus(session.fraction)));
	const roll = Math.random() * 100;
	session.attempts += 1;
	// Every attempt is practice, whichever way it goes — see trust.ts. Called before the
	// branches so no exit path can miss it.
	noteInductionAttempt();
	const detail = `chance=${chance.toFixed(1)} roll=${roll.toFixed(1)} choice=${choice} trust=${trustWith(session.hypnotistId).toFixed(1)} exp=${experienceValue().toFixed(1)}`;

	// Depth no longer falls out of the roll (v0.97.0): the roll says whether it lands, and
	// resolveDepth() says how deep, from trust, relationship, skill, arousal and her stance.
	const landed = roll < chance ? resolveDepth(session.hypnotistId, choice) : null;

	if (landed !== null) {
		goUnder(fractionLanding(landed, session.fraction));
		// The accelerator, and the practice. Both halves only on success.
		noteInductionSuccess(session.hypnotistId, trustNameFor(session.hypnotistId));
		notify(`You slip under. (${tierLabel(tierOf(session.depth)).toLowerCase()})`);
		fractionLanded(session.hypnotistId, session.fraction);
		// The room's cue that it landed — the only signal the hypnotist gets, since the line
		// above is the subject's alone. Here rather than in applyTranceState so a reconnect,
		// which reuses that path, does not re-announce the drop.
		announceTranceEnter();
		log(`induction SUCCEEDED: ${detail} depth=${session.depth}`);
		if (session.groupCall) joinedGroup();
	} else if (session.groupCall) {
		// A group call has no retry and uses up none of her tries (DW): back to nothing at all.
		notify(inductionMissLine());
		announceInductionMiss();
		log(`group induction failed: ${detail}`);
		missedGroup();
		return;
	} else if (session.attempts >= maxAttempts()) {
		session.phase = "CooldownRequired";
		session.cooldownUntil = Date.now() + COOLDOWN_MS;
		session.progress = chance;
		scheduleCooldownEnd();
		notify(inductionSpentLine());
		// The room saw it begin and would have seen it land; without this it saw nothing at
		// all in between. Same pool as an ordinary miss on purpose, so onlookers cannot tell
		// a spent last attempt from a first one and count the hypnotist's tries.
		announceInductionMiss();
		log(`induction FAILED (final): ${detail}`);
	} else {
		session.phase = "AttemptFailed";
		session.progress = chance;
		notify(inductionMissLine());
		announceInductionMiss();
		log(`induction failed: ${detail} attempt=${session.attempts}`);
	}
	pushUpdate();
}

/** Put her under at this depth, with everything a trance starts with: the induction, toy mode, a
 * trigger drop and a forced test trance. The caller has set the hypnotist, and sends the update once
 * it has said its own lines. Only a reload's restore has its own copy (restoreSavedSession): it keeps
 * the old clock, and recovery.ts puts the effects back. */
function goUnder(depth: number): void {
	// Someone else got to her while an earlier trance waited for its hypnotist: that one is over.
	if (giveUpWaiting("someone else took her under")) notify("Whatever was left of the last trance slips away.");
	session.phase = "Hypnotized";
	session.depth = Math.max(0, Math.min(100, depth));
	setCurrentDepth(session.depth);
	session.hypnotizedAt = Date.now();
	armSessionTimer(sessionTimeoutMs());
	// The trance defaults: freeze, silence, fade, whatever she accepted for being under.
	applyTranceState();
	// Keep asking. Presence was checked at the gate — but the trance now runs for up to thirty
	// minutes, and the question "is anyone still here" has to be asked for all of it.
	startPresenceWatch();
}

/** Toy mode: no box, no roll, no attempt limit. She lands at her "sink deeper" ceiling
 * (DW: "Player accepts the risk"). Set to "Never deeper", there is no ceiling to snap
 * to, so it lands as a sure Agree would, without the roll. Not counted as practice or trust:
 * nothing was attempted, the same as a trigger drop.
 *
 * NOT AT ONCE SINCE v1.6.0 (DW, 2026-11-08, from his note on script_test B.1: the hypnotist could
 * tell toy mode by its landing instantly). It runs her induction time first, the same window and
 * the same countdown an ordinary induction shows, and lands when it ends (toyLand, from
 * runInductionRoll). The window's own gates still apply: a hypnotist who leaves lapses it, and
 * the safeword or a wake ends it. */
function toyInduction(who: string): void {
	session.choice = "agree";
	session.toy = true;
	const seconds = Math.round(getInductionSeconds() * fractionWindowShare(fractionCycleFor(session.hypnotistId)));
	notify(`${who} reaches for you, and you let it take you: toy mode. You go under in ${seconds} seconds. /echs safeword stops it.`);
	beginInductionWindow();
	log(`toy mode: ${who} [${session.hypnotistId}] started, landing in ${seconds}s`);
}

function toyLand(): void {
	const who = hypnotistLabel();
	const ceiling = ceilingDepth();
	goUnder(ceiling == null ? Math.max(1, resolveDepth(session.hypnotistId!, "agree")) : Math.min(LANDED_DEPTH_MAX, ceiling));
	notify(`You are theirs. (${tierLabel(tierOf(session.depth)).toLowerCase()}, toy mode)`);
	fractionLanded(session.hypnotistId, session.fraction);
	announceTranceEnter();
	if (session.groupCall) joinedGroup();
	pushUpdate();
	log(`toy mode: ${who} [${session.hypnotistId}] put us under at ${session.depth}`);
}

/** Return the subject to Idle when the cooldown runs out, and push one last view.
 *
 * The cooldown is the ONLY phase nothing else re-evaluates: a success ends on the running
 * session timer, a miss with tries left waits on the hypnotist, but a spent attempt just sat
 * there. So the phase stayed CooldownRequired forever — the hypnotist's countdown reached zero
 * and the button never re-enabled (there was no fresh view to re-enable it, and its disabled
 * state keys on the phase), and any OTHER hypnotist stayed refused with "someone else is already
 * working on them" (the phase-not-Idle gate). DW hit exactly this, 2026-09-13.
 *
 * A new attempt arriving DURING the cooldown was always handled correctly — the handler gates on
 * `cooldownUntil`, not the phase — so this only covers the case where none does: the clock simply
 * runs out and we drop back to Idle on our own. */
function scheduleCooldownEnd(): void {
	if (cooldownTimer) clearTimeout(cooldownTimer);
	cooldownTimer = setTimeout(
		() => {
			cooldownTimer = null;
			// A fresh attempt or a wake may already have moved us on — never stomp that.
			if (session.phase !== "CooldownRequired") return;
			resetAndTell();
			log("cooldown expired — subject reachable again");
		},
		Math.max(0, session.cooldownUntil - Date.now()),
	);
}

/** She just gave this person her keys (v1.45.1, DW 2026-12-13): "being the obvious trust at that
 * point". If she is in the cooldown after their spent attempts, it ends now, the same way it ends
 * on its own (Idle, and one last view so their button re-enables). Any key level counts (DW). A
 * cooldown with anyone else, or none, is left alone. Returns whether it cleared one. */
export function keysGivenTo(memberNumber: number, name: string): boolean {
	if (session.phase !== "CooldownRequired" || session.hypnotistId !== memberNumber) return false;
	if (session.cooldownUntil <= Date.now()) return false;
	if (cooldownTimer) clearTimeout(cooldownTimer);
	cooldownTimer = null;
	resetAndTell();
	notify(`Trusting ${name} with your keys clears the wait. They can try again now.`);
	log(`cooldown cleared — keys given to #${memberNumber}`);
	return true;
}

/** TESTING ONLY: put the player straight into a trance with `hypnotistId`, skipping the
 * handshake, the induction window and the roll.
 *
 * This exists because of a real hole in the test harness. Every depth gate is checked by
 * handleSpokenLine(), which requires isSessionActiveWith(sender) FIRST — so the scenarios
 * that opened with `/echs depth 30 30` and then had the bot speak could never do anything:
 * a forced depth is a number, not a session, and the suggestion was refused before the
 * depth was ever consulted. The addon was correct and the harness was testing nothing.
 *
 * Deliberately NOT counted as practice: no noteInductionAttempt, no noteInductionSuccess.
 * A hundred test tranches must not silently teach the trust store that this hypnotist is
 * enormously experienced, or later runs would be measuring the test runs instead of the
 * mechanic.
 *
 * Gated on isTestingMode() at both call sites, and again here. This one is worth the
 * belt-and-braces: a remote party being able to force a trance with no consent step is
 * precisely the thing the whole subject-authoritative design exists to prevent, so it must
 * be impossible outside the testing room rather than merely unreachable. */
export function forceTrance(hypnotistId: number, depth: number): string | null {
	if (!isTestingMode()) return "not available outside the testing room";
	if (!getFeatures().hypnoEnabled) return "hypnoEnabled is off — turn hypnosis on first";
	clearTimers();
	session.hypnotistId = hypnotistId;
	goUnder(depth);
	pushUpdate();
	log(`TESTING: forced trance with ${hypnotistId}, depth ${session.depth}`);
	return null;
}

/** An instant drop (v0.90.0, design.md "Trigger Overhaul", decision 10): a planted trigger puts the
 * subject straight into trance, with no prompt, no window and no roll. Returns null on success, or
 * the reason it did not land, worded for the person who spoke the trigger.
 *
 * The GATES are the induction attempt's (the `session-attempt` handler below), because DW's rule is
 * that a drop "follows who can hypnotise you today". Only the roll and the prompt are skipped, and
 * those are what the subject consented away by allowing drop triggers and letting this one be
 * planted. Whether drops are allowed at all, and the trigger's own scope, are checked by the caller.
 *
 * `hypnotistId` is whoever SPOKE the trigger: they are the one running the trance now, and the wake
 * button, the presence watch and the session timeout all key on them.
 *
 * Not counted as practice or trust (no noteInductionAttempt / noteInductionSuccess): nothing was
 * attempted. The work was done when the trigger was planted. */
export function dropIntoTrance(hypnotistId: number, depth: number): string | null {
	if (!getFeatures().hypnoEnabled) return "they aren't open to hypnosis";
	if (hypnotistId === Player?.MemberNumber) return "a drop needs someone else to go under for";
	if (memberInRoom(hypnotistId) === false) return "you aren't in the room with them";
	if (session.cooldownUntil > Date.now() && session.hypnotistId === hypnotistId) return "not yet — try again later";
	if (session.phase === "Hypnotized") {
		return session.hypnotistId === hypnotistId ? "they are already under" : "they are already in a trance";
	}
	// Exactly the attempt's rule, cooldown included: another hypnotist's cooldown is still "someone
	// else is working on them" until it runs out and the phase returns to Idle.
	if (session.phase !== "Idle" && session.hypnotistId !== hypnotistId) {
		return "someone else is already working on them";
	}
	clearTimers();
	const cycle = fractionCycleFor(hypnotistId);
	newSession();
	session.hypnotistId = hypnotistId;
	goUnder(Math.round(fractionLanding(depth, cycle)));
	notify(`You drop straight under. (${tierLabel(tierOf(session.depth)).toLowerCase()})`);
	fractionLanded(hypnotistId, cycle);
	announceTranceEnter();
	pushUpdate();
	log(`dropped into trance by ${hypnotistId}'s trigger, depth ${session.depth}`);
	return null;
}

// --- "Sink deeper" (v0.95.0, DW 2026-09-26, from job.md) ---------------------------------------
//
// This CHANGES a settled rule, with DW's say-so: design.md had depth "fixed at entry; to go deeper,
// wake and re-induce". Now the hypnotist can take her one tier deeper mid-trance. Fractionation
// (wake and re-induce) stays planned beside it. DW's decisions:
//  - Never past HER "deepest I go" setting (storage.getDeepestTier, default Entranced). A
//    per-hypnotist ceiling is on the todo list. How far a success goes is v0.97.0's, below.
//  - It counts for everything that needs depth since v1.60.0 (Part D), the lasting effects too: who
//    may use those is her "Lasting effects are for" setting (lasting.ts).
//  - The chance is v0.97.0's, below. Her trust gift, spent on this trance, makes it certain.
//  - 60 seconds between tries AND a suggestion from them that landed in between.
//  - The hypnotist sees bands only, never the tier (the existing rule).
const DEEPEN_COOLDOWN_MS = 60_000;
export type DeepenOutcome =
	| { kind: "deeper"; band: string; pulledBack?: boolean }
	| { kind: "failed" }
	/** She was fighting, it missed, and she came up. `crossed` when that took her up a tier. */
	| { kind: "surfaced"; band: string; crossed: boolean }
	/** ...all the way, which wakes her. The session has already ended. */
	| { kind: "woke" }
	| { kind: "ceiling" }
	| { kind: "never" }
	| { kind: "cooldown"; seconds: number }
	| { kind: "needs-command" };

/** A struggle she started herself with /echs fight mid-trance: the three ways a deepening's
 * struggle can end, plus holding (she lost) and resting (the minute has not passed). */
export type StruggleOutcome =
	| { kind: "surfaced"; band: string; crossed: boolean }
	| { kind: "woke" }
	| { kind: "held" }
	| { kind: "resting"; seconds: number };

/** voice.ts tells the hypnotist and the room about a struggle she starts herself, the same way it
 * tells them about one a deepening set off. session.ts cannot import voice.ts, so it registers. */
let struggleReporter: ((hypnotistId: number, outcome: StruggleOutcome) => void) | null = null;
export function registerStruggleReporter(fn: (hypnotistId: number, outcome: StruggleOutcome) => void): void {
	struggleReporter = fn;
}

/** A suggestion from the hypnotist landed: the next deepening may be tried. voice.ts calls this. */
export function noteSuggestionLanded(sender: number): void {
	if (session.phase === "Hypnotized" && session.hypnotistId === sender) session.landedSinceDeepen = true;
}

/** A whole number from lo to hi, both included. */
function between(lo: number, hi: number): number {
	return lo + Math.floor(Math.random() * (hi - lo + 1));
}

const STRUGGLE_COOLDOWN_MS = 60_000;

/** Move her to a new depth, and tell the hypnotist's view. */
function moveTo(depth: number): void {
	session.depth = Math.max(0, Math.min(100, Math.round(depth)));
	setCurrentDepth(session.depth);
	pushUpdate();
}

/** One struggle roll, fighting, unless the last one is still inside its minute. */
function struggle(hypnotistId: number): StruggleOutcome {
	const wait = session.lastStruggleAt + STRUGGLE_COOLDOWN_MS - Date.now();
	if (session.lastStruggleAt && wait > 0) return { kind: "resting", seconds: Math.ceil(wait / 1000) };
	session.lastStruggleAt = Date.now();
	const chance = surfaceChance(hypnotistId);
	const roll = Math.random() * 100;
	log(`fighting: surface chance ${chance.toFixed(1)}, roll ${roll.toFixed(1)}`);
	if (roll >= chance) return { kind: "held" };
	const before = tierOf(session.depth);
	const [lo, hi] = surfaceDrop(session.depth);
	const to = session.depth - between(lo, hi);
	if (to <= 0) {
		endSession("you fought your way up and out");
		return { kind: "woke" };
	}
	moveTo(to);
	return { kind: "surfaced", band: depthBand(session.depth), crossed: tierOf(session.depth) !== before };
}

/** She changes her stance mid-trance (/echs fight, agree, ignore). Private, as at the prompt.
 * Choosing to fight also struggles, at most once a minute (v0.97.0). */
function setTranceStance(choice: SessionChoice): void {
	session.choice = choice;
	notify(
		choice === "fight"
			? "You start fighting it. Somewhere under the calm, you push back."
			: choice === "agree"
				? "You stop resisting and let it take you."
				: "You stop pushing either way.",
	);
	persistState();
	if (choice !== "fight" || session.hypnotistId == null) return;
	const hypnotist = session.hypnotistId;
	const outcome = struggle(hypnotist);
	// Holding and resting change nothing the hypnotist could see, and telling them would give away
	// that she is fighting, which the stance never does by itself. Only she hears those.
	if (outcome.kind === "resting") notify(`You are still gathering yourself from the last push. Try again in ${outcome.seconds}s.`);
	else if (outcome.kind === "held") notify("You push against it, and it holds you where you are.");
	else struggleReporter?.(hypnotist, outcome);
}

// --- Counting her down, deeper (v1.88.0, DW 2026-12-20; count-wake.ts) ---------------------------
// "As I count down from five you will sink deeper", then "five", "four"... "one". The numbers build it;
// on "one" it is one deepening roll with a bonus: +15, or +30 while she is fighting (most of the
// fighting penalty back). DW: better than a plain "deeper", above all on someone fighting, and rarer:
// one countdown every 10 minutes. The other rules stand: her "deepest I go", a suggestion that
// landed since the last deepening, and a miss while fighting still lets her struggle.
export const COUNT_DOWN_BONUS = 15;
export const COUNT_DOWN_FIGHT_BONUS = 30;
export const COUNT_DOWN_REST_MS = 10 * 60_000;
let countingDown: { by: number; from: number; last: number; lastAt: number } | null = null;

function countDownBonus(): number {
	return session.choice === "fight" ? COUNT_DOWN_FIGHT_BONUS : COUNT_DOWN_BONUS;
}

/** Is `sender` counting her down now? Dropped here after COUNT_STALE_MS with no number. */
export function isCountingDown(sender?: number): boolean {
	if (countingDown && (session.phase !== "Hypnotized" || session.hypnotistId !== countingDown.by || Date.now() - countingDown.lastAt > COUNT_STALE_MS)) {
		log(`session: countdown dropped at ${countingDown.last}`);
		countingDown = null;
	}
	return !!countingDown && (sender === undefined || countingDown.by === sender);
}

/** Why a countdown cannot start now, or null when it can. "rest" carries the minutes left. */
export type CountDownRefusal = { kind: "never" | "ceiling" | "needs-command" } | { kind: "rest"; minutes: number };
function countDownCheck(): CountDownRefusal | null {
	if (ceilingDepth() == null) return { kind: "never" };
	const pulling = isRisingGently();
	const cap = ceilingDepth() ?? 0;
	if (session.depth >= cap && !pulling) return { kind: "ceiling" };
	const wait = session.lastCountDownAt + COUNT_DOWN_REST_MS - Date.now();
	if (session.lastCountDownAt && wait > 0) return { kind: "rest", minutes: Math.ceil(wait / 60_000) };
	if (!session.landedSinceDeepen && !pulling) return { kind: "needs-command" };
	return null;
}

/** Start counting her down from `from`. Null when it started; otherwise why not. The caller has
 * checked that she is under with `sender` and that the line named her. */
export function startCountDown(sender: number, from: number): CountDownRefusal | null {
	const no = countDownCheck();
	if (no) return no;
	counting = null;
	countingDown = { by: sender, from, last: from + 1, lastAt: Date.now() };
	log(`session: counting down from ${from}, depth ${session.depth}`);
	return null;
}

/** Number `n` of the countdown. "step": a number on the way; the outcome of the roll on "one";
 * "ignored": no countdown from them, or not a number below the last one said. */
export function countDownStep(sender: number, n: number): "step" | "ignored" | DeepenOutcome {
	if (!isCountingDown(sender) || !countingDown || n >= countingDown.last || n < 1) return "ignored";
	if (n > 1) {
		countingDown.last = n;
		countingDown.lastAt = Date.now();
		return "step";
	}
	countingDown = null;
	return tryDeepen(sender, true);
}

/** One "sink deeper" from `sender`. The caller has checked that they are her hypnotist and that
 * the line named her. Returns what happened; voice.ts does the telling. */
export function tryDeepen(sender: number, countdown = false): DeepenOutcome {
	const cap = ceilingDepth();
	if (cap == null) return { kind: "never" };
	// On her way up (v1.38.0) the hypnotist has minutes, not a whole trance: no suggestion needed
	// first, and her ceiling does not stop the try (a hit at the ceiling just holds her there), but
	// the chance is lower.
	const pulling = isRisingGently();
	if (session.depth >= cap && !pulling) return { kind: "ceiling" };
	// A countdown's own rest and its "a suggestion first" were checked when it started (countDownCheck);
	// the minute between plain deepenings does not apply to it.
	if (!countdown) {
		const wait = session.lastDeepenAt + DEEPEN_COOLDOWN_MS - Date.now();
		if (session.lastDeepenAt && wait > 0) return { kind: "cooldown", seconds: Math.ceil(wait / 1000) };
		if (!session.landedSinceDeepen && !pulling) return { kind: "needs-command" };
	}
	const base = pulling ? Math.max(PULLBACK_FLOOR, deepenChance(sender) - PULLBACK_PENALTY) : deepenChance(sender);
	const chance = countdown ? Math.min(100, base + countDownBonus()) : base;
	const roll = Math.random() * 100;
	session.lastDeepenAt = Date.now();
	if (countdown) session.lastCountDownAt = Date.now();
	session.landedSinceDeepen = false;
	log(`deepen${countdown ? " (countdown)" : ""} from ${session.depth}: chance ${chance.toFixed(1)}, roll ${roll.toFixed(1)}`);
	if (roll < chance) {
		const [, lo, hi] = deepenStep(session.depth);
		const bonus = deepenBonus(sender);
		// Never lower: a pull-back above her ceiling (forced there, or the ceiling changed) holds her.
		moveTo(Math.max(pulling ? session.depth : 0, Math.min(cap, session.depth + between(lo, hi) + bonus)));
		noteDeepenSuccess();
		if (pulling) {
			stopRising();
			return { kind: "deeper", band: depthBand(session.depth), pulledBack: true };
		}
		return { kind: "deeper", band: depthBand(session.depth) };
	}
	if (session.choice !== "fight") return { kind: "failed" };
	const fought = struggle(sender);
	// Holding, or a push still inside its minute: to the hypnotist it simply did not take.
	return fought.kind === "held" || fought.kind === "resting" ? { kind: "failed" } : fought;
}

/** The baseline "you are hypnotized" state, applied the moment the induction lands.
 *
 * These read the trance-* settings, NOT the per-feature permissions: the permissions
 * govern what a hypnotist may reach for on demand, while these describe what being under
 * is like for this player — something they opted into by accepting the induction at all.
 * They still answer to hypnoEnabled, and every exit path lets go of what it put on (held.ts). */
function applyTranceState(): void {
	const f = getFeatures();
	if (!f.hypnoEnabled) return;
	if (f.tranceCannotMove && applyEffect("Freeze")) setHoldFully(f.tranceNoOneMoves);
	if (f.tranceCannotSpeak) setSpeechBlocked(true);
	if (f.tranceScreenFade) setScreenFade(TRANCE_FADE_OPACITY);
	// Snapshot at the moment of going under, so the clothes the subject keeps seeing are
	// the ones they were wearing when they lost track — not whatever they had on at some
	// arbitrary later point.
	// Not over an illusion that stayed from the last trance (v1.66.0): it hid that one until she woke.
	if (f.tranceClothingFreeze && !currentSees().length) freezeAppearance();
	// After the snapshot, so her own frozen view keeps the eyes she went under with.
	applyTranceEyes();
	log(
		`trance state applied: move=${f.tranceCannotMove}${f.tranceCannotMove && f.tranceNoOneMoves ? " (no one moves her)" : ""} speak=${f.tranceCannotSpeak} ` +
			`fade=${f.tranceScreenFade} clothesFrozen=${f.tranceClothingFreeze}`,
	);
}

/** "Walk with me." Still under, but ambulatory: the movement lock comes off and the veil
 * thins to a hint. Everything else a trance is doing — speech, suppression, the illusion,
 * arousal — carries on untouched, because those are not about stillness.
 *
 * Governed by the trance DEFAULTS the subject accepted, not by the on-demand
 * `movementRestriction` permission: this is a change to what being under is like, the same
 * class of thing as the freeze and the fade it adjusts. Only reachable while actually under —
 * there is no walking a trance that is not happening. Returns false if there is nothing to
 * enter. */
export function enterWalkingTrance(): boolean {
	if (session.phase !== "Hypnotized") return false;
	if (isWalkingTrance()) return true; // already walking; saying it again is harmless
	removeEffect("Freeze");
	// The veil only thins if it was there to begin with — a subject who turned screen fade off
	// stays with no veil rather than gaining a faint one.
	if (getFeatures().tranceScreenFade) setScreenFade(WALKING_FADE_OPACITY);
	setWalkingTrance(true);
	notify("You are on your feet, moving — and still theirs. Nothing about that feels strange to you.");
	log("walking trance entered");
	return true;
}

/** "Be still." Back to a full trance: the movement lock and the full veil return, exactly as
 * the subject set their trance defaults, and the walking flag clears. A no-op when not
 * walking, so an ordinary "stay still" outside walking trance is left to the movement
 * suggestion. */
export function leaveWalkingTrance(): boolean {
	if (!isWalkingTrance()) return false;
	const f = getFeatures();
	if (f.tranceCannotMove && applyEffect("Freeze")) setHoldFully(f.tranceNoOneMoves);
	if (f.tranceScreenFade) setScreenFade(TRANCE_FADE_OPACITY);
	setWalkingTrance(false);
	notify("You go still, and the world recedes again.");
	log("walking trance left — full trance restored");
	return true;
}

/** Who to name when they are not here to be looked up. */
// "Your hypnotist" when no name is known (v1.66.7): "They" read "They is not in the room".
function hypnotistLabel(): string {
	const id = session.hypnotistId;
	if (id == null) return "Your hypnotist";
	const resolved = roomName(id);
	// roomName falls back to "#12345" for anyone not on the roster — which is
	// exactly this case, since they have gone. The name travelled with the attempt for this
	// reason: so the subject can be told who, without depending on that character still
	// being loaded on their client.
	return resolved.startsWith("#") ? session.promptName || "Your hypnotist" : resolved;
}

/** End an induction that nobody is running any more, WITHOUT spending anything.
 *
 * Deliberately not endSession(). endSession resets to a fresh session, which zeroes
 * `attempts` — and a retry lapsing that way would hand the hypnotist a brand-new pair of
 * tries every time they stepped out of the room, turning this fix into a cooldown bypass.
 * So a lapse puts the subject back exactly where the last completed roll left them: the
 * count stands, the cooldown stands, and the hypnotist has to come back and ask again.
 *
 * Nothing is applied before the roll lands, so there is nothing to release here — this is
 * the one exit path in this file that does not need the total clear. */
function lapseInduction(reason: string): void {
	const wasRunning = session.phase === "InductionInProgress";
	const name = hypnotistLabel();
	if (promptTimer) {
		clearTimeout(promptTimer);
		promptTimer = null;
	}
	if (windowTimer) {
		clearTimeout(windowTimer);
		windowTimer = null;
	}
	stopPresenceWatch();
	session.choice = null;
	session.rpLines = 0;
	session.lastRpLine = "";
	session.promptExpiresAt = 0;
	if (session.attempts > 0) {
		// A retry that lapsed. Back to the miss it grew out of, count intact.
		session.phase = "AttemptFailed";
		notify(`${name} ${reason}. The attempt ends — you are no further under, and it still counts as ${session.attempts} of ${maxAttempts()}.`);
		pushUpdate();
	} else {
		session.phase = "Idle";
		notify(`${name} ${reason}. Nothing came of it, and nothing was used up.`);
		pushUpdate();
		session.hypnotistId = null;
		session.promptName = "";
	}
	// The room only hears about this if it heard the induction begin. An unanswered prompt
	// was never announced, so closing it with a line would be narrating a non-event.
	//
	// The MISS pool, not a pool of its own, and that is the point: onlookers must not be
	// able to tell a lapse from an ordinary miss. A distinct "he walked out on her" line
	// would say out loud which of the two ended it, in front of the room, every time.
	if (wasRunning) announceInductionMiss();
	log(`induction lapsed: ${reason} (attempts=${session.attempts})`);
}

/** The watcher. Exported so a suite can drive it a tick at a time rather than sleeping
 * through a five-minute grace — and so the rule it enforces is testable at all (rule 6).
 *
 * The phases it acts on are the ones with something LIVE and unattended: a consent prompt on
 * screen, a window counting down to a roll, or a trance actually applied. AttemptFailed and
 * CooldownRequired are deliberately left alone — those are dormant states holding the
 * subject's own protection (the spent count, the cooldown clock), and clearing them because
 * the hypnotist stepped out would hand back the tries they had used. Presence is enforced on
 * those two where it belongs instead: at the moment the hypnotist tries to act again. */
export function checkHypnotistPresence(): void {
	if (session.hypnotistId == null) {
		stopPresenceWatch();
		return;
	}
	const phase = session.phase;
	if (phase !== "AttemptMade" && phase !== "InductionInProgress" && phase !== "Hypnotized") {
		stopPresenceWatch();
		return;
	}
	const here = memberInRoom(session.hypnotistId);
	// Cannot tell — no roster to read, which usually means WE are the one who has left, or
	// the client has not synced a room yet. Hold the clock where it is rather than counting
	// a blind moment as an absence.
	if (here === null) return;
	if (here) {
		if (hypnotistGoneSince) {
			hypnotistGoneSince = 0;
			notify(`${hypnotistLabel()} is back.`);
		}
		return;
	}
	if (!hypnotistGoneSince) {
		hypnotistGoneSince = Date.now();
		const minutes = Math.round((phase === "Hypnotized" ? TRANCE_ABSENCE_GRACE_MS : INDUCTION_ABSENCE_GRACE_MS) / 60_000);
		notify(
			phase === "Hypnotized"
				? `${hypnotistLabel()} is not in the room. If they are not back within ${minutes || 1} minute${minutes === 1 ? "" : "s"}, this ends on its own.`
				: `${hypnotistLabel()} is not in the room.`,
		);
		return;
	}
	const grace = phase === "Hypnotized" ? TRANCE_ABSENCE_GRACE_MS : INDUCTION_ABSENCE_GRACE_MS;
	if (Date.now() - hypnotistGoneSince < grace) return;
	if (phase === "Hypnotized") {
		// The full teardown, same as any other ending: every effect comes off and anything
		// made durable is put back by carryThroughWake(). A carried suggestion or a planted
		// trigger was never part of the session, and it is not the hypnotist's presence that
		// keeps it alive — see the durable half of recovery.ts.
		endSession("they left and did not come back");
	} else {
		lapseInduction("left, and did not come back");
	}
}

function startPresenceWatch(): void {
	hypnotistGoneSince = 0;
	if (presenceTimer) return;
	presenceTimer = setInterval(checkHypnotistPresence, PRESENCE_POLL_MS);
}

function beginInductionWindow(): void {
	// The first of the two hard gates. The subject has answered the prompt (or let it lapse
	// to Ignore) and is about to start a minute that ends in a roll — if the person who asked
	// has already gone, that minute must not start.
	if (!hypnotistPresentForInduction()) {
		lapseInduction("is no longer in the room");
		return;
	}
	session.phase = "InductionInProgress";
	// What onlookers see now that the hypnotist is actually working — until now the whole
	// induction was silent to the room. Choice-agnostic, so it never leaks agree/ignore/fight.
	announceInductionBegin();
	// Fresh count per attempt. The attempts in a session are separate performances,
	// and letting the first one's effort pay for the third would reward giving up.
	session.rpLines = 0;
	session.lastRpLine = "";
	if (windowTimer) clearTimeout(windowTimer);
	// A quick re-drop by the hypnotist who just woke her runs a shorter window (v1.42.0).
	session.fraction = fractionCycleFor(session.hypnotistId);
	const windowMs = Math.round(inductionWindowMs() * fractionWindowShare(session.fraction));
	session.windowEndsAt = Date.now() + windowMs;
	windowTimer = setTimeout(runInductionRoll, windowMs);
	startPresenceWatch();
	pushUpdate();
}

function showPrompt(hypnotistName: string): void {
	const group = session.groupCall;
	if (promptTimer) clearTimeout(promptTimer);
	session.promptName = hypnotistName;
	session.promptExpiresAt = Date.now() + PROMPT_TIMEOUT_MS;
	promptTimer = setTimeout(() => {
		promptTimer = null;
		if (session.phase !== "AttemptMade") return;
		// Silence is neutral, not refusal — an AFK or distracted subject shouldn't get a
		// resistance bonus they didn't ask for, nor a cooperation bonus they didn't give.
		session.choice = "ignore";
		notify("You didn't respond — the induction proceeds without your intent either way.");
		beginInductionWindow();
	}, PROMPT_TIMEOUT_MS);
	// A consent prompt has to be about someone who is here. If they leave while the box is up
	// it comes down rather than sitting there for the full minute naming an empty chair.
	startPresenceWatch();
	// The instinct clause, if she has any read on them — about her, never about him, and never a
	// number. Its own sentence so it reads as a feeling rather than as a stat tacked on.
	const descriptor = skillDescriptor(session.honouredSkill);
	notify(
		`${hypnotistName} is attempting to hypnotize ${group ? "everyone in the room, you among them" : "you"}. Choose on the box in the room, or with /echs agree, /echs ignore, /echs fight — they will not be told which you chose. (${Math.round(PROMPT_TIMEOUT_MS / 1000)} seconds to answer.)` +
			(descriptor ? ` ${descriptor}` : ""),
	);
}

/** The pending induction prompt, if there is one. Drives the in-room choice box (see
 * prompt.ts); null in every other phase, which is what makes the box appear and vanish.
 *
 * Returns the remaining time rather than the deadline so the caller can't accidentally
 * render a countdown against the wrong clock. */
export function getPendingPrompt(): { hypnotistName: string; remainingMs: number; descriptor: string | null; group?: boolean } | null {
	if (session.phase !== "AttemptMade") return null;
	return {
		...(session.groupCall ? { group: true } : {}),
		hypnotistName: session.promptName || "Someone",
		remainingMs: Math.max(0, session.promptExpiresAt - Date.now()),
		descriptor: skillDescriptor(session.honouredSkill),
	};
}

// --- Subject side: public entry points (commands) ------------------------------------

export function answerPrompt(raw: string): void {
	const choice = (raw ?? "").trim().toLowerCase() as SessionChoice;
	if (!["agree", "ignore", "fight"].includes(choice)) {
		notify("usage: /echs agree | ignore | fight");
		return;
	}
	// Under already: the choice becomes her stance for the rest of the trance (v0.96.0). It is what
	// "sink deeper" rolls against, and fighting can bring her back up.
	if (session.phase === "Hypnotized") {
		setTranceStance(choice);
		return;
	}
	// Mid-window: her mind changes before the roll. Mostly for auto-stance (v0.97.0), which answers
	// before she has seen anything; private, as the first answer was.
	// Between attempts too (v1.16.29): a retry reuses her choice without asking again, so this is
	// the only way to change it for the next try, as the wiki has always said she can.
	if (session.phase === "InductionInProgress" || session.phase === "AttemptFailed") {
		// Toy mode has no roll for a change of heart to move (rule 5: say so, don't pretend).
		if (session.toy) {
			notify("Toy mode: it takes you whatever you do now. /echs safeword stops it.");
			return;
		}
		session.choice = choice;
		const next = session.phase === "AttemptFailed" ? " If they try again, that is how you meet it." : "";
		notify((choice === "agree" ? "You let yourself go along with it after all." : choice === "fight" ? "You brace against it after all." : "You stop pushing either way.") + next);
		return;
	}
	if (session.phase !== "AttemptMade") {
		notify("Nobody is attempting to hypnotize you right now.");
		return;
	}
	if (promptTimer) {
		clearTimeout(promptTimer);
		promptTimer = null;
	}
	session.choice = choice;
	notify(
		choice === "agree"
			? "You let yourself go along with it."
			: choice === "fight"
				? "You brace against it."
				: "You neither help nor resist.",
	);
	beginInductionWindow();
}

export function selfWake(): void {
	if (session.phase !== "Hypnotized") {
		notify("You aren't in a trance.");
		return;
	}
	// "Wake now" on the check-in, typed or from the popup (v1.38.0): her answer, at any depth.
	if (getPendingExtend()) {
		answerExtend("wake");
		return;
	}
	// She already chose to wake, so "wake now" mid-count needs no depth check (v1.38.0).
	if (session.depth > SELF_WAKE_MAX_DEPTH && !rising) {
		// Deliberately not a hard refusal: the safeword below is always available, and the
		// player is told so, so "can't wake" is a game state and never an actual trap.
		notify("You're too far under to surface on your own. (/echs safeword always works.)");
		return;
	}
	endSession("you woke yourself");
}

/** Hard floor from the design doc: always works, in any state, no permission checks, no
 * way for anyone to take it away. Deliberately the simplest path in this file. */
export function safeword(): void {
	// v1.27.0 (DW): she, her owner or a full keyholder turned it off. Said, never silent (rule 5).
	if (safewordIsOff()) {
		log("safeword refused: it is turned off");
		tellPlayer(safewordOffRefusal());
		return;
	}
	totalStop(
		// Deliberately unambiguous on the hypnotist's screen. A safeword is an OOC stop
		// signal, not an in-fiction escape — the other player needs to read it as "back
		// off now", not wonder whether their subject cleverly broke the trance.
		"They used their safeword. Stop.",
		"Safeword. Trance cleared, all effects released, everything back under your control.",
	);
}

/** The HYPNOTIST'S safeword (v1.51.0, DW 2026-12-13): "rewire the safeword button on the hypnotist to
 * issue a safeword to the subject. Something they can maybe do if they have to leave suddenly." The
 * same total stop as her own, plus the restraints this trance put on her (session-items.ts: only the
 * hypnotist's and her own while under). Not gated by her safeword being off: it releases, and nothing
 * that lets go is ever gated. Returns whether it ran. */
export function safewordByHypnotist(sender: number): boolean {
	if (session.hypnotistId !== sender || session.phase === "Idle") return false;
	// Not under (v1.66.8): nothing to release, and the total stop would hand them fresh tries and end
	// the cooldown. An induction ends as a lapse, which keeps both.
	if (session.phase !== "Hypnotized") return letGoOfInduction("lets go of you");
	const name = roomName(sender);
	// Before the teardown: the record belongs to the trance.
	const off = session.phase === "Hypnotized" ? releaseSessionRestraints() : 0;
	const count = off === 1 ? "1 restraint" : `${off} restraints`;
	totalStop(
		`Released. Trance cleared and every effect gone${off ? `, ${count} taken off` : ""}.`,
		`${name} used the safeword for you: the trance is over and every effect is released${off ? `, and ${count} they put on you came off` : ""}.`,
	);
	log(`hypnotist safeword from ${sender}: released, ${off} restraint(s) off`);
	return true;
}

/** The other total stop: the subject switched hypnosis off entirely.
 *
 * Same teardown as the safeword, different wording — it is not an OOC panic signal, it is a
 * consent setting being withdrawn, and the hypnotist should read it as such.
 *
 * This exists because the hard floor was not one. onToggle() stripped every effect and left
 * the SESSION running: phase stayed Hypnotized, the hypnotist stayed attached, the timer kept
 * counting and the depths stayed in depth.ts. Two consequences, both found in one evening —
 * re-ticking the switch resumed the trance with no new induction, and the next induction
 * attempt was refused "Already under." by a subject who had turned the add-on off and back on.
 * The doc's wording is "clears active trance, suspends all effects"; only the second half was
 * happening. */
export function hardFloorStop(): void {
	totalStop(
		"They turned hypnosis off. Everything has been released.",
		"Hypnosis disabled. Trance cleared and every effect released.",
	);
}

/** The third total stop: a full settings reset (Known Bug #4).
 *
 * Reset used to replace the settings object and nothing else, which left a subject who had
 * just typed "wipe everything" frozen, still under, and now reading hypnoEnabled false — the
 * exact half-working the safeword exists to make impossible. design.md pressure-tested
 * refuse-and-instruct against this and rejected it: nobody types "wipe everything" and wants
 * to stay frozen, and a second refusal path is how Bug #3 happened. So reset stops first,
 * through the same teardown as the other two, and says so.
 *
 * Returns what it actually ended, so the reply can name it rather than guess. Nothing is
 * spoken locally here: the reset path says the release and the wipe in one line, in that
 * order, because the release is the half the subject needs to trust immediately. */
export function stopForReset(): "trance" | "induction" | null {
	const ended = session.phase === "Hypnotized" ? "trance" : session.phase === "Idle" ? null : "induction";
	totalStop("They reset the add-on. Everything has been released.", "");
	return ended;
}

/** Stop everything, keep nothing. The one path in this file no feature may make conditional.
 *
 * Shared rather than duplicated on purpose: the safeword's list had already drifted from the
 * hard floor's once, and the half that drifted was the half nobody tests. */
function totalStop(hypnotistMessage: string, localMessage: string): void {
	clearTimers();
	clearTrustGift();
	if (trustAsked) answerAsk("decline");
	// Nothing survives a safeword, and that must include the copy on disk — otherwise the
	// next reload would faithfully restore the very thing the safeword was used to escape.
	// Explicit rather than relying on pushUpdate below, which is skipped entirely when there
	// is no hypnotist to tell.
	clearCurrentDepth();
	stopWaiting();
	stopPersistHeartbeat();
	clearSaved();
	clearSessionEffects();
	clearOrgasmDenial();
	clearIllusion();
	// Nothing survives — that is the whole point, and carried suggestions are the ones most
	// likely to creep back, since carryThroughWake() re-applies them on an ordinary session
	// end. A total stop is not an ordinary session end.
	releaseCarried("total stop");
	clearAllTimers();
	// Same as endSession: abort any in-progress trigger recording. A safeword must leave nothing
	// half-built, and the recording path records some lines before the session gate.
	runTeardown();
	// And nothing left waiting for a wake may go off after it (rule 2) — trigger-conditions.ts.
	runTotalStop();
	resetAndTell(hypnotistMessage);
	// Empty means the caller is saying it instead, in its own wording — only stopForReset
	// does that. It is never a silent stop: the subject is told either way.
	if (localMessage) notify(localMessage);
}

/** "Everything I said is gone" (v1.69.0, job17 item 8; DW 2026-12-18): what the safeword clears, live and
 * carried, waiting and "after you wake", but she stays under, as deep as she was. Planted triggers stay, and
 * so does what the trance itself puts on her (her trance settings), put back after the clear as she went
 * under, walking or still, and with the same frozen clothes. Either of the voices she obeys may say it. */
export function releaseAll(): boolean {
	if (session.phase !== "Hypnotized") return false;
	const f = getFeatures();
	const walking = isWalkingTrance();
	// The trance's own frozen view, from when she went under; a "you cannot tell what you are wearing" on
	// top of it froze nothing new (freezeAppearance keeps the first snapshot).
	const frozen = f.tranceClothingFreeze ? illusionSnapshot() : null;
	clearWhatWasSaid("released all");
	if (frozen) restoreIllusion(frozen);
	if (!walking && f.tranceCannotMove && applyEffect("Freeze")) setHoldFully(f.tranceNoOneMoves);
	if (f.tranceCannotSpeak) setSpeechBlocked(true);
	if (f.tranceScreenFade) setScreenFade(walking ? WALKING_FADE_OPACITY : TRANCE_FADE_OPACITY);
	if (walking) setWalkingTrance(true);
	applyTranceEyes();
	log("release all: everything said is gone, still under");
	pushUpdate();
	return true;
}

/** What release all and the boop wake-up clear: everything said, live, carried and waiting; not the planted
 * triggers, nor the trance itself. */
function clearWhatWasSaid(reason: string): void {
	clearSessionEffects();
	clearOrgasmDenial();
	clearIllusion();
	releaseCarried(reason);
	clearAllTimers();
	runTeardown();
	runTotalStop(true);
}

/** Is there anything for a boop to end (v1.80.0): a trance, an induction, or something holding her? */
export function somethingHoldsHer(): boolean {
	return session.phase !== "Idle" || anythingHeld();
}

/** The boop wake-up (v1.80.0, boop.ts): she wakes, and what holds her lets go; her triggers stay planted, and
 * her trust and stats are not touched. Less than the safeword (DW), and not gated by it being off. */
export function boopRelease(byName: string): void {
	const was = session.phase;
	if (was === "Hypnotized") endSession(`${byName} booped you awake`, true);
	else if (was === "AttemptMade" || was === "InductionInProgress") lapseInduction(`${byName} booped you`);
	clearWhatWasSaid("boop");
	persistState();
	notify(`${byName} boops your nose. You blink${was === "Hypnotized" ? " awake" : ""}, and whatever held you lets go. (Your triggers are still planted.)`);
}

export function describeSession(): string {
	// Permissions are reported alongside the session because a suggestion needs BOTH, and
	// "nothing happened" never says which one was missing.
	const f = getFeatures();
	const granted = (Object.keys(f) as (keyof typeof f)[]).filter((k) => f[k]).join(", ") || "none";
	const perms = `permissions: ${granted}`;
	// Both of these can be true with no session at all — that's the point of them — so they
	// are reported unconditionally, including on the Idle line.
	const lasting = `${describeIllusion()} | ${describeCarry()}`;
	if (session.phase === "Idle") return `session: Idle | ${lasting} | ${perms}`;
	const bits = [`session: ${session.phase}`];
	if (session.hypnotistId != null) bits.push(`hypnotist=${session.hypnotistId}`);
	if (session.choice) bits.push(`choice=${session.choice}`);
	if (session.attempts) bits.push(`attempts=${session.attempts}/${maxAttempts()}`);
	// The Extreme lock hides the numbers (DW, 2026-11-05): she still sees that she is under.
	if (session.phase === "Hypnotized" && !extremeLocked()) bits.push(`depth=${session.depth} (${depthBand(session.depth)})`);
	if (session.phase === "AttemptFailed" && !extremeLocked()) bits.push(`progress=${session.progress.toFixed(1)}`);
	if (session.cooldownUntil > Date.now())
		bits.push(`cooldown=${Math.ceil((session.cooldownUntil - Date.now()) / 1000)}s`);
	return `${bits.join(" ")} | ${lasting} | ${perms}`;
}

/** She blocked this person (v1.17.0): a trance or induction of theirs on her ends now, as an
 * ordinary end. Returns whether one did. */
export function endSessionWith(member: number): boolean {
	if (session.hypnotistId !== member || session.phase === "Idle") return false;
	endSession("you blocked them");
	return true;
}

/** Spoken wake-up keyword, per the design doc's "wake-up keyword (spoken in chat) or a
 * Wake Up button — always available". Same effect as the button.
 *
 * Deliberately ungated by any permission: ending a trance is always allowed, the same
 * principle that makes a remote release always honored. Works from any live phase, so
 * waking someone mid-induction cancels the attempt rather than being ignored.
 * Returns false if this person isn't running a session on us. */
export function wakeByHypnotist(sender: number): boolean {
	if (session.hypnotistId !== sender || session.phase === "Idle") return false;
	// Not under (v1.66.8): "Missy, wake up" after a miss used to end the session, which gave them fresh
	// tries, and in the cooldown ended the wait. An induction ends as a lapse, which keeps both.
	if (session.phase !== "Hypnotized") return letGoOfInduction("stops the induction");
	endSession("they woke you", false, undefined, true);
	return true;
}

/** Her hypnotist ends an induction, or wakes or safewords her while she is not under. A running one
 * lapses (its count and cooldown stand); after a miss or in the cooldown nothing changes. */
function letGoOfInduction(reason: string): boolean {
	if (session.phase === "AttemptMade" || session.phase === "InductionInProgress") lapseInduction(reason);
	else log(`session: ${reason} ignored in ${session.phase}, the count and the cooldown stand`);
	return true;
}

/** The tier of the depth reached. Read by every depth gate; zero with no session,
 * which is the correct answer since every gated feature needs a trance. */
export function currentTier(): DepthTier {
	return tierOf(session.phase === "Hypnotized" ? session.depth : 0);
}

/** Who else her hypnotist has opened her to (v1.32.0, others.ts). A copy. */
export function openRecord(): { everyone: boolean; members: number[]; except: number[] } {
	return { everyone: session.openToEveryone, members: [...session.openTo], except: [...session.openExcept] };
}

/** Open her to everyone in the room, or to one more person (others.ts decides who may). */
export function openToOthers(who: "everyone" | number): void {
	if (who === "everyone") {
		session.openToEveryone = true;
		return;
	}
	if (!session.openTo.includes(who)) session.openTo.push(who);
	session.openExcept = session.openExcept.filter((m) => m !== who);
}

/** Close her again: to everyone but the hypnotist, or to one person. One person closed while she
 * is open to everyone stays shut out until named again. */
export function closeToOthers(who: "all" | number): void {
	if (who === "all") {
		session.openToEveryone = false;
		session.openTo = [];
		session.openExcept = [];
		return;
	}
	session.openTo = session.openTo.filter((m) => m !== who);
	if (!session.openExcept.includes(who)) session.openExcept.push(who);
}

/** The hand-over on offer (v1.33.0, others.ts), or null. */
export function handOffer(): { to: number; at: number } | null {
	return session.handOffer ? { ...session.handOffer } : null;
}

export function setHandOffer(offer: { to: number; at: number } | null): void {
	session.handOffer = offer;
}

/** Hand the trance to `to` (v1.33.0, DW 2026-12-01): they are her only hypnotist from now on, and
 * whoever had her keeps nothing. Her depth and the trance's clock carry over; what was this
 * hypnotist's alone (whom they opened her to, their searches and claims) starts fresh. The old
 * hypnotist's client is told the session is over for them; the new one's learns it has her. Returns
 * who had her, or null when she is not under. */
export function handOver(to: number): number | null {
	if (session.phase !== "Hypnotized" || session.hypnotistId == null) return null;
	const from = session.hypnotistId;
	// A new hypnotist starts no chain of their own from the old one's cycles (v1.42.0).
	resetFractionation();
	sendBareUpdate(from, { phase: "Idle", attempts: 0, cooldownRemaining: 0, refusedReason: null, handedOver: true });
	session.hypnotistId = to;
	// Their name now, while they are here: it named the old hypnotist once the new one left (v1.66.8).
	const named = roomName(to);
	session.promptName = named.startsWith("#") ? "" : named;
	session.handOffer = null;
	session.openToEveryone = false;
	session.openTo = [];
	session.openExcept = [];
	session.lastProbeAt = 0;
	session.probeFound = false;
	session.probesSinceFind = 0;
	session.revealedIds = [];
	session.lastClaimAt = 0;
	hypnotistGoneSince = 0;
	handingOver = true;
	try {
		pushUpdate();
	} finally {
		handingOver = false;
	}
	log(`handed over from ${from} to ${to}`);
	return from;
}

/** Who currently has us, or null. Exists for the `/bot` test command, which needs somewhere
 * to send a message from inside a trance — the one moment when the answer is not "ask them",
 * because being unable to speak is exactly the state it is there to work around. */
export function currentHypnotistId(): number | null {
	return session.phase === "Idle" ? null : session.hypnotistId;
}

/** Where an induction on us stands, for the popup's Me tab (v1.16.29): her own phase, her own
 * choice and the attempts so far. Never sent anywhere; the hypnotist gets bands only. Null when
 * no induction is running (idle, under, or cooling down). */
export function inductionStanding(): { phase: "AttemptMade" | "InductionInProgress" | "AttemptFailed"; choice: SessionChoice | null; attempts: number; maxAttempts: number; toy: boolean } | null {
	const p = session.phase;
	if (p !== "AttemptMade" && p !== "InductionInProgress" && p !== "AttemptFailed") return null;
	return { phase: p, choice: session.choice, attempts: session.attempts, maxAttempts: maxAttempts(), toy: !!session.toy };
}

/** Trigger discovery's bookkeeping for this trance (discovery.ts decides; this only keeps it). */
export function probeRecord(): { lastProbeAt: number; found: boolean; sinceFind: number } {
	return { lastProbeAt: session.lastProbeAt, found: session.probeFound, sinceFind: session.probesSinceFind };
}

/** A probe ran at `at`; `found` is whether it turned anything up; `words` are the ids of the
 * triggers whose word it let slip. */
export function noteProbe(at: number, found: boolean, words: string[] = []): void {
	if (session.probeFound) session.probesSinceFind++;
	session.lastProbeAt = at;
	if (found) session.probeFound = true;
	for (const id of words) if (!session.revealedIds.includes(id)) session.revealedIds.push(id);
}

/** Removing or taking someone else's trigger (v1.31.0): when this trance's last try was, and which
 * words a probe gave away in it. */
export function claimRecord(): { lastClaimAt: number; revealed: string[] } {
	return { lastClaimAt: session.lastClaimAt, revealed: [...session.revealedIds] };
}

export function noteClaim(at: number): void {
	session.lastClaimAt = at;
}

/** Being searched brings her up one level (DW 2026-11-30: "brings her up a level each other time.
 * Even in toy mode it can bring the subject up and eventualy awake"). Blank goes to the top of Deep,
 * and so on; from Drifting she wakes. */
export function liftOneTier(): { kind: "lifted"; tier: DepthTier } | { kind: "woke" } {
	const at = TIER_ORDER.indexOf(tierOf(session.depth));
	if (at <= 0) {
		endSession("being searched brought you up and out");
		return { kind: "woke" };
	}
	moveTo(tierMinimum(TIER_ORDER[at]) - 1);
	return { kind: "lifted", tier: tierOf(session.depth) };
}

/** When the running trance began, or 0 with none: "you will forget all of this" reaches back to here
 * (forget.ts, v1.39.0). */
export function tranceStartedAt(): number {
	return session.phase === "Hypnotized" ? session.hypnotizedAt || Date.now() : 0;
}

/** Are we in trance at all, regardless of who put us there? Used by the settings screen's
 * lock, which doesn't care which hypnotist is responsible. */
export function isHypnotized(): boolean {
	return session.phase === "Hypnotized";
}

/** Is anything running on us at all — an attempt underway as well as a trance?
 *
 * Added v0.65.1 for the settings lock, which had always DESCRIBED itself as holding "until
 * the session ends" and in fact only held while `isHypnotized()`. The gap is the whole
 * induction: prompt, roleplay window and the misses between attempts are a live session in
 * every sense, and a subject who has ticked the lock could still edit their own permissions
 * and their own attempt limit throughout — raising it to hand a hypnotist more tries, or
 * dropping it to cut them off mid-sequence. DW's call, 2026-09-12.
 *
 * CooldownRequired is deliberately NOT live. The attempts are spent, nothing can reach the
 * subject until the cooldown expires, and a lock that outlasts what it is protecting against
 * is just a setting nobody can change. `/echs safeword` clears the session from any of these
 * phases, so the lock can never be a trap — same reasoning the lock has always carried. */
export function isSessionLive(): boolean {
	return session.phase !== "Idle" && session.phase !== "CooldownRequired";
}

/** Is this person running a live session on us, in any phase? Broader than
 * isSessionActiveWith, which means specifically "in trance". */
export function hasLiveSessionWith(memberNumber: number): boolean {
	return session.hypnotistId === memberNumber && session.phase !== "Idle";
}

/** The gate for every session-scoped remote feature: is this specific person currently
 * running a session on us? Read by remote.ts before honoring any effect request. */
export function isSessionActiveWith(memberNumber: number): boolean {
	return session.phase === "Hypnotized" && session.hypnotistId === memberNumber;
}

// --- Wiring --------------------------------------------------------------------------

/** Put a saved trance back on. Called by recovery.ts once it has decided the scene is still
 * live — the decision is entirely there, and the mechanics entirely here. */
function restoreSavedSession(saved: SavedSession): boolean {
	// Her hypnotist came back while someone else was still trying: the trance she is in wins.
	const other = session.phase !== "Idle" && session.hypnotistId !== saved.hypnotistId ? session.hypnotistId : null;
	clearTimers();
	newSession();
	if (other != null) refuse(other, "They have gone back under for someone else.");
	session.phase = "Hypnotized";
	session.hypnotistId = saved.hypnotistId;
	session.depth = Number(saved.depth) || 0;
	// Her stance survives the reload (v0.96.1): a fight chosen at the prompt must not quietly turn
	// into Ignore because the page reloaded.
	session.choice = saved.choice === "agree" || saved.choice === "ignore" || saved.choice === "fight" ? saved.choice : null;
	setCurrentDepth(session.depth);
	// Still the same trance (v1.107.0): how long she has been under helps "sink deeper", and says which holds
	// were there before it.
	const began = Number(saved.hypnotizedAt);
	session.hypnotizedAt = began > 0 && began <= Date.now() ? began : Date.now();
	// The session keeps the time it had left, not a fresh allowance. Reconnecting is not a way
	// to extend a trance, and a stale deadline that has already passed ends it immediately.
	const remaining = (saved.sessionEndsAt || 0) - Date.now();
	if (sessionTimer) clearTimeout(sessionTimer);
	if (remaining > 0) {
		armSessionTimer(remaining);
	} else {
		expireSession("away");
		return false;
	}
	// recovery.ts has already established the hypnotist is in the room — that is its own
	// resume condition. From here on it is this watcher's question, so the two do not both
	// have to be running.
	startPresenceWatch();
	pushUpdate();
	log(`recovery: session restored, depth ${session.depth}, ${Math.round(remaining / 60_000)} min left`);
	return true;
}

function takeAttempt(sender: number, message: Record<string, any>, group: boolean): void {
	// A group call is told its refusals privately, for the hypnotist's one summary (job9 §12).
	const decline = group ? (to: number, reason: string) => groupAnswer(to, "skipped", reason) : refuse;
	if (!getFeatures().hypnoEnabled) {
		decline(sender, "They aren't open to hypnosis.");
		return;
	}
	// Blocked on her own list (v1.17.0, DW): beats every setting, toy mode and Extreme included.
	// Told only what hypnosis being off tells them, so the list stays private. She is told.
	if (accessLevelOf(sender) === "blocked") {
		decline(sender, "They aren't open to hypnosis.");
		notify(`${roomName(sender)} tried to hypnotize you. You have them blocked, so nothing happened.`);
		log(`refused session-attempt from ${sender}: blocked`);
		return;
	}
	// You have to be in the room to reach for someone. The hidden channel rides
	// ChatRoomChat, so in ordinary play the sender is present by construction and this
	// never fires — it is here because "never fires in ordinary play" is exactly the
	// assumption a modified client exists to break, and because the roster is the one
	// source this client can check for itself. `false` only, never `null`: an unreadable
	// roster means we cannot tell, and the message did physically arrive.
	if (memberInRoom(sender) === false) {
		decline(sender, "You aren't in the room with them.");
		log(`refused session-attempt from ${sender} — not on our roster`);
		return;
	}
	// Their name as this room has it, never the one the message gives: she decides by it, and a message
	// can say anything (exploit, report F11).
	const who = roomName(sender);
	// Toy mode and auto-stance answer without asking her (v0.97.0), so first: is she here?
	const answer = answerWithoutAsking(sender);
	if (answer.kind === "away") {
		decline(sender, "They're away from the keyboard.");
		// Told for when she is back: someone tried, and her setting turned them away. If she
		// forgot she was marked away, this is how she finds out (declared-skill-proposal §6).
		notify(`${who} tried to hypnotize you while you were away. Your setting turned them away.`);
		log(`refused session-attempt from ${sender} — away for ${idleMinutes()} min`);
		return;
	}
	// Toy mode has no attempt limit and no cooldown (DW). Everything else still applies.
	if (answer.kind !== "toy" && session.cooldownUntil > Date.now() && session.hypnotistId === sender) {
		decline(sender, "Not yet — try again later.");
		return;
	}
	if (session.phase === "Hypnotized") {
		decline(sender, session.hypnotistId === sender ? (group ? "Already under you." : "Already under.") : "They're already in a trance.");
		return;
	}
	if (session.phase !== "Idle" && session.hypnotistId !== sender) {
		decline(sender, "Someone else is already working on them.");
		return;
	}
	// The same hypnotist again while she is still being asked, or while it runs (v1.95.3, security, DW 2026-12-20):
	// it used to start over, with another line on her screen and a fresh minute on her box, so a modified client
	// could keep the box up, and fill her chat, as long as it liked. Now it waits.
	if (!group && session.hypnotistId === sender && (session.phase === "AttemptMade" || session.phase === "InductionInProgress")) {
		decline(sender, session.phase === "AttemptMade" ? "They are already being asked: wait for their answer." : "The attempt is still running — wait for it to land or miss.");
		return;
	}
	// A group call must not wipe a one-on-one induction this hypnotist already has going, nor the
	// tries it has spent (v1.52.0): the fresh session below would.
	if (group && session.phase !== "Idle" && !(session.phase === "CooldownRequired" && answer.kind === "toy")) {
		decline(sender, session.phase === "CooldownRequired" ? "Not yet — try again later." : "You are already working on them one-on-one.");
		return;
	}
	// A fresh attempt after a miss by the same hypnotist keeps her count of tries (v1.95.3): ECHS sends a retry
	// there, and a fresh one used to reset the count, so the cooldown never came.
	const triesSoFar = session.phase === "AttemptFailed" && session.hypnotistId === sender ? session.attempts : 0;
	clearTimers();
	newSession();
	session.hypnotistId = sender;
	session.attempts = triesSoFar;
	session.phase = "AttemptMade";
	session.groupCall = group;
	// Honour the claim HERE, once, against trust as it stands at the attempt — the rung and
	// the relationship are the subject's, and the far side never learns the result.
	session.honouredSkill = honourSkill(getSkillHonour(), Number(message.skill ?? 0), trustWith(sender));
	session.promptName = who;
	// Reached for while still reaching for someone else: theirs fails (v1.16.6).
	dropOwnInductions(who);
	if (answer.kind === "toy") {
		toyInduction(who);
		return;
	}
	pushUpdate();
	// She said she trusts them (v0.94.0): no box, it goes ahead as Agree.
	if (trustGiftWaiting(sender)) {
		spendTrustGift();
		session.choice = "agree";
		notify(`${who} reaches for you, and you let them. You told them you trust them.`);
		beginInductionWindow();
		return;
	}
	if (answer.kind === "stance") {
		session.choice = answer.stance;
		notify(
			`${who} reaches for you, and you ${answer.stance === "agree" ? "go along with it" : answer.stance === "fight" ? "brace against it" : "neither help nor resist"}` +
				`, as you set yourself to${answer.wasAway ? " while you are away" : ""}. (/echs agree, ignore or fight changes it for this one.)`,
		);
		beginInductionWindow();
		return;
	}
	showPrompt(who);
}

/** The group's answers, to the hypnotist's summary (v1.52.0). */
function groupAnswer(to: number, outcome: "under" | "resisted" | "skipped", reason = ""): void {
	sendHiddenMessage({ type: "group-answer", outcome, ...(reason ? { reason } : {}) }, to);
	log(`group-answer to ${to}: ${outcome}${reason ? ` (${reason})` : ""}`);
}

/** She went under in a group call. */
function joinedGroup(): void {
	session.inGroup = true;
	if (session.hypnotistId != null) groupAnswer(session.hypnotistId, "under");
}

/** A group call missed her: nothing used up, no retry, no cooldown. Back to no session at all. */
function missedGroup(): void {
	stopPresenceWatch();
	if (session.hypnotistId != null) groupAnswer(session.hypnotistId, "resisted");
	resetAndTell();
}

/** Is she in this hypnotist's group? (v1.52.0) */
export function inGroupOf(member: number): boolean {
	return session.inGroup && session.phase === "Hypnotized" && session.hypnotistId === member;
}

/** Her group's name if she is in this hypnotist's group ("" while it has none), else null (v1.53.0). */
export function groupNameFrom(member: number): string | null {
	return inGroupOf(member) ? session.groupName : null;
}

/** Her hypnotist added her to their group, removed her, or named it (v1.53.0). Only her own
 * hypnotist, only while she is under them. Each returns whether it changed anything. */
export function joinGroupOf(member: number, name: string): boolean {
	if (session.phase !== "Hypnotized" || session.hypnotistId !== member) return false;
	const was = session.inGroup;
	session.inGroup = true;
	session.groupName = name;
	if (!was) notify(`${hypnotistLabel()} makes you one of their group${name ? `: you answer to "${name}" now, with the others` : ", and what they say to everyone now reaches you"}.`);
	return true;
}

export function leaveGroupOf(member: number, dismissed: boolean): boolean {
	if (!inGroupOf(member)) return false;
	session.inGroup = false;
	session.groupName = "";
	notify(dismissed ? "The group is dismissed. You are still under, theirs alone." : "You are no longer one of the group. You are still under, theirs alone.");
	return true;
}

export function nameGroupOf(member: number, name: string): boolean {
	if (!inGroupOf(member)) return false;
	session.groupName = name;
	notify(name ? `You answer to "${name}" now, with the others.` : "Your group has no name now.");
	return true;
}

export function installSession(): void {
	installSessionView();
	registerRecoveryHandlers({
		restoreSession: restoreSavedSession,
		restoreCarried: (saved) => {
			restoreActiveSuggestions(saved.applied ?? []);
			restoreUnheard(saved.unheard);
			if (saved.carried?.length) {
				restoreCarried(saved.carried, saved.carriedUntil, saved.carrierId, saved.carrierName);
				// Nothing else would: past the window the saved copy has just been cleared.
				persistState();
			}
		},
		current: currentState,
		// One reading of the roster for both sides of the same question. recovery.ts wants a
		// plain boolean and treats "cannot tell" as "not here" — which is right for a resume
		// decision, where the default is to keep waiting rather than to restore a trance.
		inRoom: (memberId: number) => memberInRoom(memberId) === true,
	});
	startRecovery();
	registerTranceSource(() =>
		session.phase === "Hypnotized" && session.hypnotistId != null ? { hypnotist: session.hypnotistId, since: session.hypnotizedAt } : null,
	);
	// Incoming, as the SUBJECT.

	// Always answered (v1.16.29, UI lab review F3): the remote waits on this. If the full report
	// cannot be built, the bare phase still goes, so the hypnotist is never left on "Checking…".
	registerHiddenHandler("session-query", (sender) => {
		try {
			if (session.hypnotistId === sender) pushUpdate();
			else refuse(sender, "");
		} catch (e) {
			log(`session-query from ${sender}: the full report failed (${String(e)}), sending the phase alone`);
			refuse(sender, "");
		}
	});

	registerHiddenHandler("session-attempt", (sender, message) => takeAttempt(sender, message, false));
	// A group call (v1.52.0): the same attempt, answered privately to the hypnotist's summary.
	registerHiddenHandler("group-call", (sender, message) => takeAttempt(sender, message, true));
	// The group itself (v1.53.0): added, removed, dismissed, named. Never deeper or anything else.
	const groupNameIn = (message: Record<string, any>) => (typeof message.name === "string" ? message.name.slice(0, 24).toLowerCase() : "");
	registerHiddenHandler("group-join", (sender, message) => {
		joinGroupOf(sender, groupNameIn(message));
	});
	registerHiddenHandler("group-leave", (sender, message) => {
		leaveGroupOf(sender, message.dismissed === true);
	});
	registerHiddenHandler("group-name", (sender, message) => {
		nameGroupOf(sender, groupNameIn(message));
	});

	// THE TEST BOT'S OWN WORDS MUST NOT BE SPOKEN IN THE ROOM.
	//
	// They were, and it corrupted a run. The bot narrated its step guidance as ordinary chat —
	// "FAIL IF: Still frozen", "'Undressing would require moving' means step 2 did not take" —
	// and this client parses every word of ordinary chat from the hypnotist. Trigger phrases
	// are matched before the name check and before the session check, so guidance quoting
	// hypnosis wording can fire a stored trigger. In run 7 something re-applied kneel and a
	// freeze 15ms after the release that was supposed to clear it, twice, and the only thing
	// spoken in between was the bot's own instructions.
	//
	// So the harness gets its own channel. Instructions arrive as private text and never touch
	// the speech pipeline; only the lines that are deliberately under test are spoken aloud.
	// Registered unconditionally so it exists the moment you enter the testing room; the gate
	// is the isTestingMode() check inside, since this one relays raw text rather than calling a
	// core function that would refuse on its own.
	registerHiddenHandler("test-note", (sender, message) => {
		// Only from someone she let test with her (v1.95.1): otherwise anyone could print lines that look like ECHS's.
		if (!isTestingMode() || !testAllowed.has(sender)) return;
		const text = typeof message.text === "string" ? message.text : "";
		if (text) tellPlayer(text);
	});

	// TESTING ONLY. Registered unconditionally — it has to exist before you are in the room —
	// but forceTrance refuses unless testing mode is live, so outside the testing room a stray
	// message just gets refused back. Lets the test bot set up the precondition every depth
	// scenario needs — a live session at a known depth — in one message instead of a handshake,
	// a 60-second window, a dice roll and a plea to the RNG for the tier you wanted.
	//
	// v1.95.1 (security, DW 2026-12-20): the testing room is only a room name, and anyone can call a room that. So
	// she is asked first, once per person: a box, and "Allow" lets them until she leaves the room or reloads.
	registerHiddenHandler("test-trance", (sender, message) => {
		if (!isTestingMode()) {
			refuse(sender, "not available outside the testing room");
			return;
		}
		const asked = Number(message.depth ?? 80);
		const depth = Number.isFinite(asked) ? Math.max(0, Math.min(100, asked)) : 80;
		const go = () => {
			const refused = forceTrance(sender, depth);
			if (refused) {
				refuse(sender, refused);
				return;
			}
			notify(`TESTING: forced under by ${roomName(sender)} at depth ${depth}.`);
		};
		if (testAllowed.has(sender)) return go();
		if (memberInRoom(sender) === false) {
			refuse(sender, "You aren't in the room with them.");
			return;
		}
		const who = roomName(sender);
		const answer = askPlayer({
			title: "Put under for testing?",
			lines: [
				`${who} wants to put you under for testing, at depth ${depth}, with no roll and no box each time.`,
				"Allow lets them do it again until you leave this room or reload. Your safeword still works.",
			],
			accept: "Allow",
			decline: "No",
			timeoutMs: 60_000,
		});
		if (!answer) {
			refuse(sender, "They have another question open. Try again in a moment.");
			return;
		}
		answer.then((a) => {
			if (a !== "accept") {
				refuse(sender, a === "timeout" ? "No answer: not put under." : "They said no.");
				return;
			}
			if (!isTestingMode()) return;
			testAllowed.add(sender);
			log(`testing: ${sender} may put her under until she leaves the room`);
			go();
		});
	});

	registerHiddenHandler("session-continue", (sender) => {
		if (session.hypnotistId !== sender) return;
		// Same gate as the attempt. This is the one that matters for AttemptFailed, which the
		// presence watcher deliberately leaves alone: the spent count survives the hypnotist
		// walking out, and the price of that is that the retry has to be refused here instead.
		if (memberInRoom(sender) === false) {
			refuse(sender, "You aren't in the room with them.");
			return;
		}
		// A retry only means something after an attempt has actually missed. Sent mid-window it
		// used to return in silence, which read on the hypnotist's screen as the retry having
		// been ignored — DW hit exactly this, asked for a retry twenty seconds into a running
		// 60-second window, and got no second prompt and no explanation. Say which it is.
		if (session.phase !== "AttemptFailed") {
			refuse(
				sender,
				session.phase === "InductionInProgress"
					? "The attempt is still running — wait for it to land or miss."
					: session.phase === "Hypnotized"
						? "They are already under."
						: "There is no failed attempt to retry.",
			);
			return;
		}
		// Retry reuses the choice already made — the subject decided their stance for this
		// encounter once, and re-prompting on every retry would be nagging, not consent.
		notify("They try again.");
		beginInductionWindow();
	});

	// DELIBERATELY NOT PRESENCE-GATED, unlike attempt and continue above. This one RELEASES.
	// Gating a release on the hypnotist being present would mean the one message that ends a
	// trance is the one that stops working the moment they are gone — the exact trap the
	// safeword exists to make impossible. Nothing that lets go is ever gated in this file.
	registerHiddenHandler("session-wake", (sender, message) => {
		if (session.hypnotistId !== sender) return;
		if (session.phase === "Idle") return;
		// Their own induction dropped because someone is hypnotizing them (v1.16.6): it ends as a
		// lapse, and never touches a trance.
		if (message?.inductionOnly) {
			if (session.phase === "AttemptMade" || session.phase === "InductionInProgress") lapseInduction("is being hypnotized themselves, and lets go of you");
			return;
		}
		wakeByHypnotist(sender);
	});

	// The hypnotist's safeword (v1.51.0). Not presence-gated, like the wake above, and not gated by
	// her own safeword being off.
	registerHiddenHandler("session-safeword", (sender) => {
		safewordByHypnotist(sender);
	});
}
