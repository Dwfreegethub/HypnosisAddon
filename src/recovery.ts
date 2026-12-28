import { log, warn } from "./log";
import { tellPlayer } from "./notify";
import { getFeatures } from "./storage";
import { saveHeld, restoreHeld, letGoOfAll, hasOrphanedEffects, describeHeld, type SavedHeld } from "./held";
import { restoreTranceEyes } from "./eyes";
import { clearFace } from "./face";

// Its part of the surface stays here: the tests and session.ts read these from recovery.
export { hasOrphanedEffects };

// Surviving a disconnect.
//
// BC drops people constantly, and a subject who reconnects inside a minute should walk back
// into the scene they left rather than have it end for a technical reason. What must NOT
// happen is the opposite failure: somebody left frozen and silent with nothing running that
// would ever release them.
//
// What can be on her, and how each is saved, restored and let go of, is the table in held.ts (v1.63.0).
// This file decides WHEN.
//
// WHAT THIS FIXES IS NOT "state is lost" — it is worse than that today. The local half of a
// trance (speech block, screen fade, suppression, numbness, self-touch blocks, the session
// itself) lives in memory and dies with the page. But Freeze, BlockWardrobe and DenialMode
// are BC effects riding on the Emoticon item in Player.Appearance, which is SERVER-SIDE and
// comes back on reload. So the actual behaviour before this module was: reconnect still
// frozen and still wardrobe-blocked, with no session, no timers, and nothing that knows why
// — only the safeword gets you out, and a subject who does not know that is simply stuck.
// Whatever else happens here, hasOrphanedEffects() below must never stop running.
//
// The rules, per DW:
//   under 5 minutes, hypnotist present or returning  -> resume where it left off
//   over 5 minutes                                   -> the hypnosis breaks
//   a fired trigger with time left                   -> serves out its REMAINDER, always,
//                                                       because a trigger was never part of
//                                                       the session to begin with
//   "Release on disconnect" setting                  -> skip all of it and come back clear

/** How long a disconnect can last and still be the same scene. DW's number. */
export const RECOVERY_WINDOW_MS = 5 * 60_000;
/** How often to look for the hypnotist while waiting inside that window. */
const WAIT_POLL_MS = 3_000;
/** How often to check, at startup, whether we can act yet.
 *
 * Quick, because this interval is what a reconnecting subject SEES. Recovery cannot run
 * until login and the room exist, and until it does the real appearance is what draws — so
 * on a reload with a clothing illusion running there is a flash of the truth, whose length
 * is BC's load time plus however long we then wait to notice. The second half is ours, and
 * a quarter second of it is barely a frame or two rather than up to a full second.
 *
 * Cheap: two property reads, and the interval stops the moment it succeeds. DW confirmed in
 * play that a ROOM CHANGE has no flash at all — module state survives it, so nothing needs
 * restoring — which leaves the page reload as the only case this affects. */
const STARTUP_POLL_MS = 250;
/** Act on what we can once identity is known, even with no room yet. Time-based rather than
 * a tick count, so changing the poll rate cannot silently change the deadline. */
const NO_ROOM_FALLBACK_MS = 20_000;
const GIVE_UP_MS = 120_000;
/** Storage key, per account.
 *
 * Deliberately its OWN localStorage key rather than a field in the synced settings blob.
 * Three reasons, in order of weight: the design doc's standing "Per-Account Storage Risk"
 * note says anything new written near `Player.ExtensionSettings` is a red flag and this
 * changes many times per session; a disconnect is a THIS-DEVICE event, so device-local
 * storage is the honest scope; and it keeps a chatty write off the server entirely.
 *
 * Per-account for the reason v0.17.0 learned the hard way: localStorage is per-ORIGIN, so
 * two characters in two tabs of one browser share it and would restore each other's trance. */
function stateKey(): string | null {
	const member = Player?.MemberNumber;
	return typeof member === "number" && member > 0 ? `HypnosisAddon_Session_${member}` : null;
}

export interface SavedTrigger {
	/** When it took hold (v1.107.0), for the wake rule. Absent in older saves. */
	since?: number;
	key: string;
	/** Suggestion ids the trigger applied, so they can be undone when the remainder expires. */
	actions: string[];
	/** Absolute ms, or 0 for "holds until released" — the duration-0 case. */
	until: number;
}

/** The whole save: what is on her (held.ts), and the trance and the lasting things around it. */
export interface SavedSession extends SavedHeld {
	savedAt: number;
	/** What she did not catch (v1.98.2, on-now.ts). */
	unheard?: [string, number][];
	/** Was a trance actually running? Carried suggestions and triggers can be in force
	 * with no session at all — that is what they are for. */
	sessionLive: boolean;
	/** When she went under (v1.107.0). Absent in older saves: the trance then counts from the reconnect. */
	hypnotizedAt?: number;
	hypnotistId: number | null;
	hypnotistName: string;
	depth: number;
	/** Not read since v1.60.0 (one depth). Written for a stable build that still does. */
	depthEarned: number;
	/** Absolute deadline of the session timeout, so a resume does not get a fresh 30 minutes. */
	sessionEndsAt: number;
	/** Her stance for the trance (agree / ignore / fight), which "sink deeper" rolls against and
	 * fighting back up reads (v0.96.1). Absent in saves from before it; restored as no stance. */
	choice?: string | null;
	/** Suggestions given this session, in order — what "that will stay with you" points at.
	 * Holds no effect itself, which is exactly why it was missed the first time. */
	applied: string[];
	carried: string[];
	carriedUntil: number;
	carrierId: number | null;
	carrierName: string;
	triggers: SavedTrigger[];
}

function read(): SavedSession | null {
	const key = stateKey();
	if (!key) return null;
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as SavedSession) : null;
	} catch (err) {
		warn("could not read saved session:", err);
		return null;
	}
}

export function clearSaved(): void {
	const key = stateKey();
	if (!key) return;
	try {
		localStorage.removeItem(key);
	} catch {
		/* a failed clear is not worth breaking anything over */
	}
}

/** Write the current state down. Cheap enough to call on every meaningful change; the whole
 * point is that the last write before a crash is recent. */
export function persist(state: Omit<SavedSession, "savedAt">, savedAt: number = Date.now()): void {
	const key = stateKey();
	if (!key) return;
	try {
		localStorage.setItem(key, JSON.stringify({ ...state, savedAt }));
	} catch (err) {
		warn("could not save session state:", err);
	}
}

/** Everything currently in force on this client, gathered for persist(). Session-owned
 * fields are passed in, since session.ts holds them and this module must not import it —
 * session.ts already imports plenty and a cycle here would be easy to create. */
export function snapshotLocalState(): SavedHeld {
	return saveHeld();
}

/** Take everything off, for the paths where recovery is refused or has run out of time.
 *
 * This is the "never leave anybody helpless" half, and it has to cover the BC effects as
 * well as the local ones precisely because those are the ones that survived on their own. */
export function releaseEverything(reason: string): void {
	letGoOfAll();
	clearSaved();
	log(`recovery: released everything — ${reason}`);
}

/** Everything on her now, for /echs effects. From the same table the save is written from, so this
 * readout and what a reconnect would restore cannot drift apart. */
export function describeCurrentState(): string[] {
	return describeHeld();
}

/** What a reconnect would find, for when the question is specifically about carry-over. */
export function describeSavedState(): string {
	const saved = read();
	if (!saved) return "saved for reconnect: nothing (no trance was running when last written)";
	const age = Math.round((Date.now() - (saved.savedAt || 0)) / 1000);
	const within = Date.now() - (saved.savedAt || 0) <= RECOVERY_WINDOW_MS;
	return (
		`saved for reconnect: ${age}s old (${within ? "inside" : "PAST"} the ` +
		`${RECOVERY_WINDOW_MS / 60_000}-minute window), hypnotist ${saved.hypnotistName || saved.hypnotistId}, ` +
		`depth ${saved.depth}, ${saved.triggers?.length ?? 0} trigger(s), ${saved.carried?.length ?? 0} carried` +
		`${isWaitingForHypnotist() ? " — WAITING for them to come back" : ""}`
	);
}

export type RecoveryOutcome =
	/** Nothing was saved and nothing was stranded. */
	| "nothing to do"
	/** Effects were left over with no session behind them; they have been taken off. */
	| "orphans cleared"
	/** The subject has asked to come back clear. */
	| "released by setting"
	/** Too long away; the trance is over, though triggers may still be serving time. */
	| "expired"
	/** Inside the window, waiting to see whether the hypnotist is still around. */
	| "waiting"
	/** No trance was running, but something durable was, and it is back. */
	| "durable only"
	/** Back in the scene. */
	| "resumed";

/** Handlers the session layer supplies, so this module can restore without importing it. */
export interface RecoveryHandlers {
	/** Put the session back — phase, hypnotist, depth, and the remaining timeout. Returns false
	 * when the timeout had already passed and the trance was ended instead; it has said so. */
	restoreSession: (saved: SavedSession) => boolean | void;
	/** Re-apply a carried suggestion by id, and re-arm its remaining time. */
	restoreCarried: (saved: SavedSession) => void;
	/** What is in force now, as it would be saved (v1.62.1). Read when a wait for the hypnotist ends:
	 * what was let go of during the wait must not come back from the older copy. */
	current?: () => Omit<SavedSession, "savedAt">;
	/** Is this member number in the room right now? */
	inRoom: (memberId: number) => boolean;
}

let handlers: RecoveryHandlers | null = null;
let waitTimer: ReturnType<typeof setInterval> | null = null;
/** The trance being held for a hypnotist who is not here. session.ts saves it on, so a second reload
 * during the wait still finds it (v1.62.1: any save in that time wrote "no trance" over it). */
let waitingFor: SavedSession | null = null;

export function waitingTrance(): SavedSession | null {
	return waitingFor;
}

export function registerRecoveryHandlers(h: RecoveryHandlers): void {
	handlers = h;
}

/** The trigger half registers ITSELF, from voice.ts.
 *
 * Not passed through session.ts, which is where the rest of this is wired: voice.ts already
 * imports session.ts, so session.ts cannot import voice.ts back to ask what is in force.
 * Both sides depend on this module instead, which imports neither — the same leaf-module
 * trick timers.ts exists for. */
let triggerSnapshot: (() => SavedTrigger[]) | null = null;
let triggerRestore: ((t: SavedTrigger) => void) | null = null;
let triggerExpire: ((t: SavedTrigger) => void) | null = null;

/** `expire`: undo what a trigger holds, its time having run out while she was away. */
export function registerTriggerRecovery(
	snapshot: () => SavedTrigger[],
	restore: (t: SavedTrigger) => void,
	expire?: (t: SavedTrigger) => void,
): void {
	triggerSnapshot = snapshot;
	triggerRestore = restore;
	triggerExpire = expire ?? null;
}

/** The trance is coming back, and with it everything that was on her, whoever put it there. What a
 * trigger put on comes off again if its time ran out while she was away, as it would have had she
 * stayed (v1.62.1: its freeze came back with nothing left to end it). Before the live ones are put
 * back, so one of those can still hold the same thing. */
function expireTriggers(saved: SavedSession): void {
	for (const t of saved.triggers ?? []) {
		if (!t.until || t.until > Date.now()) continue;
		try {
			triggerExpire?.(t);
		} catch (err) {
			warn(`could not end trigger ${t.key}:`, err);
		}
	}
}

/** Fired triggers currently in force, with their absolute deadlines. */
export function snapshotTriggers(): SavedTrigger[] {
	try {
		return triggerSnapshot?.() ?? [];
	} catch (err) {
		warn("could not snapshot triggers:", err);
		return [];
	}
}

/** Triggers are NOT session state and never were — the whole point of one is that it fires
 * outside a session. So a fired trigger with time left serves out its remainder regardless
 * of the 5-minute window and regardless of whether the hypnotist ever comes back. */
function restoreTriggers(saved: SavedSession): number {
	let restored = 0;
	for (const t of saved.triggers ?? []) {
		// until === 0 means "holds until released" — no clock, still applied.
		if (t.until && t.until <= Date.now()) continue;
		try {
			triggerRestore?.(t);
			restored += 1;
		} catch (err) {
			warn(`could not restore trigger ${t.key}:`, err);
		}
	}
	return restored;
}

/** Everything that outlives a session: fired triggers and carried suggestions, each on the
 * time it had LEFT. Returns whether anything came back. */
function restoreDurable(saved: SavedSession): boolean {
	const triggers = restoreTriggers(saved);
	let carried = 0;
	// Same rule restoreTriggers applies: a clock that ran out while they were away has ended.
	// restoreCarried() reads a remainder at or below zero as "no clock", so without this an
	// expired carry came back holding them with nothing that would ever let go.
	if (saved.carriedUntil && saved.carriedUntil <= Date.now()) {
		log("recovery: carried suggestions ran out while away, not restoring them");
	} else if (saved.carried?.length) {
		try {
			// Nothing said in the trance is still in force once only this is left.
			handlers?.restoreCarried({ ...saved, applied: [] });
			carried = saved.carried.length;
		} catch (err) {
			warn("could not restore carried suggestions:", err);
		}
	}
	return triggers > 0 || carried > 0;
}

/** Kick recovery off, waiting until we know who we are.
 *
 * attemptRecovery() cannot run at install time. The add-on loads before login, so
 * Player.MemberNumber is undefined, the per-account key cannot be built, and the settings
 * are not readable either — it would find nothing every single time and quietly do nothing,
 * which is the worst possible failure for a safety mechanism. The same window that made the
 * add-on track trust with itself in v0.38.0.
 *
 * Also waits to be in a room, since the whole question is whether the hypnotist is present
 * and the answer is meaningless before ChatRoomCharacter exists. */
export function startRecovery(): void {
	const startedAt = Date.now();
	const since = () => Date.now() - startedAt;
	const tick = () => {
		const known = typeof Player?.MemberNumber === "number" && Player.MemberNumber > 0;
		const inRoom = typeof ChatRoomCharacter !== "undefined" && ChatRoomCharacter?.length > 0;
		if (known && inRoom) {
			clearInterval(poll);
			log(`recovery: ${attemptRecovery()}`);
			// The first-run notice used to ride this branch, and so almost never fired: this poll
			// stops for good at the no-room fallback below, 20 s after load, and logging in then
			// browsing the room list takes longer than that. It now rides the startup banner's
			// poll in welcome.ts, which waits for a room for up to ten minutes (v0.84.2).
			return;
		}
		// Identity without a room still means orphaned effects can be dealt with, and being
		// stuck frozen in the lobby is no better than being stuck frozen in a room.
		if (known && since() > NO_ROOM_FALLBACK_MS) {
			clearInterval(poll);
			log(`recovery (no room): ${attemptRecovery()}`);
			return;
		}
		if (since() > GIVE_UP_MS) {
			clearInterval(poll);
			log("recovery: gave up waiting to learn who we are");
		}
	};
	const poll = setInterval(tick, STARTUP_POLL_MS);
	tick();
}

/** Called once identity is known. Returns what it decided, for logging and tests. */
export function attemptRecovery(): RecoveryOutcome {
	const outcome = decideRecovery();
	// Her trance eyes (v1.10.0) are on her real eye items, which BC saved with her character. Unless
	// the trance is coming back, or may yet, put them back: a crash mid-trance must not leave them.
	// Her face (v1.11.0) the same way, and first, since it may put back her trance eyes.
	if (outcome !== "resumed" && outcome !== "waiting") {
		clearFace();
		restoreTranceEyes();
	}
	return outcome;
}

function decideRecovery(): RecoveryOutcome {
	const saved = read();

	if (!saved) {
		// No saved state. If effects are nevertheless hanging off us, they are orphans from a
		// crash and must come off — this is the case that used to leave people frozen.
		if (hasOrphanedEffects()) {
			releaseEverything("effects left over with no session behind them");
			tellPlayer("Something was still holding you from before. It has let go.");
			return "orphans cleared";
		}
		return "nothing to do";
	}

	if (getFeatures().releaseOnDisconnect) {
		releaseEverything("the subject has asked to come back clear after a disconnect");
		tellPlayer("You come back to yourself, clear. Nothing followed you.");
		return "released by setting";
	}

	const away = Date.now() - (saved.savedAt || 0);

	// The five-minute window belongs to the TRANCE. Carried suggestions and fired triggers
	// carry their own clocks and are meant to outlive a session entirely, so they come back
	// on their remaining time regardless of how long the subject was away or whether the
	// hypnotist is anywhere nearby.
	if (!saved.sessionLive) {
		// Our BC effects survive a reload on their own, riding the Emoticon item, so a trigger
		// whose clock ran out while they were away would leave its Freeze behind — and because
		// something WAS saved, the orphan check above never sees it. Take them all off and let
		// the restore put back only what still has time on it. The saved copy is kept: the
		// restore re-saves what comes back, and nothing else here reads it.
		const stranded = hasOrphanedEffects();
		letGoOfAll();
		const durable = restoreDurable(saved);
		if (durable) {
			tellPlayer("Something that was already true of you is still true.");
			return "durable only";
		}
		clearSaved();
		if (stranded) {
			// Said, not silent: they logged back in held and are now free, and should know why.
			tellPlayer("Whatever was holding you ran its course while you were away.");
			return "expired";
		}
		return "nothing to do";
	}

	if (away > RECOVERY_WINDOW_MS) {
		releaseEverything(`away ${Math.round(away / 60_000)} min, past the ${RECOVERY_WINDOW_MS / 60_000}-minute window`);
		// Released FIRST, then the durable half put back — otherwise the release would take
		// with it the very things that were supposed to survive the trance ending.
		if (restoreDurable(saved)) {
			tellPlayer("The trance did not survive being away that long. Something else still has not let go.");
		} else {
			tellPlayer("You were gone long enough that whatever held you has ended.");
		}
		return "expired";
	}

	return waitForHypnotist(saved);
}

/** Put the trance itself back. Everything on her is already in force by now. */
function resume(saved: SavedSession): void {
	// Read first: a trance whose time ran out is ended by restoreSession, which clears everything.
	const lasting = handlers?.current?.() ?? saved;
	let live = true;
	try {
		live = handlers?.restoreSession(saved) !== false;
	} catch (err) {
		warn("could not restore the session:", err);
	}
	if (live) {
		// Only when it is true. A trance whose thirty minutes ran out while they were gone has
		// just been ended, and said so; following that with "you are still under" contradicted it.
		tellPlayer("You were gone for a moment. You are still under, and it is as though you never left.");
	} else {
		// What has its own clock was never the trance's to end (v1.62.1: it went with it).
		restoreDurable({ ...lasting, savedAt: saved.savedAt });
	}
	log(live ? "recovery: resumed" : "recovery: the trance had run out while away");
}

function waitForHypnotist(saved: SavedSession): RecoveryOutcome {
	const here = !!saved.hypnotistId && !!handlers?.inRoom(saved.hypnotistId);
	// Before anything below can save: a save while waiting keeps this trance (session.ts).
	waitingFor = saved;
	restoreHeld(saved, saved.hypnotistId ?? null);
	// Their clocks run whether or not the hypnotist comes back.
	expireTriggers(saved);
	try {
		// Unconditional: the tracker of what has been said needs restoring even when nothing
		// was carried, and that is the common case — most sessions carry nothing, which is
		// exactly when the phrase is about to be used for the first time.
		handlers?.restoreCarried(saved);
	} catch (err) {
		warn("could not restore carried suggestions:", err);
	}
	restoreTriggers(saved);

	if (here) {
		waitingFor = null;
		resume(saved);
		return "resumed";
	}

	// Inside the window but nobody to be under. Hold the effects and keep looking: DW's rule
	// is that a hypnotist who comes BACK inside the five minutes still counts.
	tellPlayer(
		`You are still somewhere under. If ${saved.hypnotistName || "they"} is not back within a few minutes, it will fade.`,
	);
	if (waitTimer) clearInterval(waitTimer);
	waitTimer = setInterval(() => {
		const away = Date.now() - (saved.savedAt || 0);
		if (saved.hypnotistId && handlers?.inRoom(saved.hypnotistId)) {
			stopWaiting();
			resume(saved);
			return;
		}
		if (away > RECOVERY_WINDOW_MS) {
			giveUpWaiting("the hypnotist did not come back inside the window");
			tellPlayer("They did not come back. Whatever was holding you loosens and lets go.");
		}
	}, WAIT_POLL_MS);
	return "waiting";
}

/** The trance being waited for is over: it lets go, and what has its own clock stays. Also when
 * someone else takes her under during the wait (session.ts goUnder, v1.62.1: the old wait went on
 * under the new trance, and either took it over or stripped it). Returns whether one was waiting. */
export function giveUpWaiting(reason: string): boolean {
	if (!waitingFor) return false;
	const lasting = { ...(handlers?.current?.() ?? waitingFor), savedAt: waitingFor.savedAt };
	stopWaiting();
	releaseEverything(reason);
	restoreDurable(lasting);
	return true;
}

export function stopWaiting(): void {
	if (waitTimer) clearInterval(waitTimer);
	waitTimer = null;
	waitingFor = null;
}

/** For tests and `/echs session`. */
export function isWaitingForHypnotist(): boolean {
	return waitTimer !== null;
}
