// A tiny registry of cleanups to run whenever a trance is torn down — safeword, the hard floor,
// a normal wake, or a timeout.
//
// It exists to break a cycle, exactly like timers.ts. The trigger RECORDING state lives in
// trigger-record.ts, which imports session.ts; so session.ts's teardown cannot reach in to cancel a
// half-built recording without importing it back and making the two circular — the same
// trap the pose helpers and the auto-release timer hit. Instead the owning module registers a
// cleanup here, and session.ts runs them all when it stops a trance. Imports nothing but the log,
// for the same reason timers.ts does.
import { warn } from "./log";

const cleanups = new Set<() => void>();
const wakeListeners = new Set<(hypnotistId: number | null) => void>();
const totalStopListeners = new Map<() => void, boolean>();

/** Run on an ORDINARY end of a trance — a wake, a timeout — and not on the safeword or the hard
 * floor, which have their own hook below. Delayed compulsions arm here (trigger-conditions.ts). */
export function onWake(listener: (hypnotistId: number | null) => void): void {
	wakeListeners.add(listener);
}
export function runWake(hypnotistId: number | null): void {
	for (const listener of wakeListeners) {
		try {
			listener(hypnotistId);
		} catch (err) {
			warn("a wake listener failed:", err);
			// As runTeardown: a listener is a small state change and must not break a wake.
		}
	}
}

const wakeKeepers = new Set<(hypnotizedAt: number) => (() => void) | void>();

/** Asked BEFORE an ordinary wake clears everything, while what is holding her can still be read.
 * What the keeper returns runs AFTER the clear, to put back what should outlive the trance. Not asked
 * on the safeword or the hard floor, which clear everything and mean it. */
export function onWakeKeep(keeper: (hypnotizedAt: number) => (() => void) | void): void {
	wakeKeepers.add(keeper);
}
export function captureWakeKeeps(hypnotizedAt: number): (() => void)[] {
	const restores: (() => void)[] = [];
	for (const keeper of wakeKeepers) {
		try {
			const restore = keeper(hypnotizedAt);
			if (restore) restores.push(restore);
		} catch (err) {
			warn("a hold could not be kept through the wake:", err);
			// As runWake: nothing here may break a wake. At worst the hold ends, as it used to.
		}
	}
	return restores;
}

/** Run on the safeword and the hard floor only. Nothing that was waiting for a wake may go off
 * after someone has said stop (rule 2). */
/** `aboutTrance`: it is about the trance itself, not what was said in it, so "everything I said is gone"
 * (release all, v1.69.0), which clears the rest and leaves her under, skips it. */
export function onTotalStop(listener: () => void, aboutTrance = false): void {
	totalStopListeners.set(listener, aboutTrance);
}
export function runTotalStop(keepTrance = false): void {
	for (const [listener, aboutTrance] of totalStopListeners) {
		if (keepTrance && aboutTrance) continue;
		try {
			listener();
		} catch (err) {
			warn("a total-stop listener failed:", err);
			// Never let a listener stand between the safeword and finishing.
		}
	}
}

/** Register a cleanup to run on every trance teardown. Registered at module load, so it is
 * always in force. The callback must be a trivial state reset — see runTeardown on why. */
export function onTeardown(cleanup: () => void): void {
	cleanups.add(cleanup);
}

/** Run every registered cleanup. Guarded so one throwing cleanup cannot stop the rest or the
 * teardown around it — the safeword must always finish (rule 2), and a cleanup here is only
 * ever a small state reset that should not throw in the first place. */
export function runTeardown(): void {
	for (const cleanup of cleanups) {
		try {
			cleanup();
		} catch (err) {
			warn("a teardown cleanup failed:", err);
			// Deliberately goes no further than the log: a cleanup is a trivial reset, and nothing it could throw is
			// worth leaving the trance half torn down over.
		}
	}
}
