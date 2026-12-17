// What unticking a permission lets go of at once (split from menu.ts, v1.58.0). Which permission a state
// answers to is on its entry in held.ts since v1.63.0; only what is not a state on her is here.
import { setHoldFully } from "./poses";
import { dropRealFor } from "./feel-real";
import { revokeHeld } from "./held";
import { hardFloorStop } from "./session";
import { type FeatureToggles, getFeatures } from "./storage";
import { abandonRecording } from "./trigger-record";

// These are PERMISSION settings, not self-triggers — "do I allow someone else to do this
// to me", checked when a remote request or spoken suggestion arrives. Checking a box never
// applies an effect to yourself; unchecking one DOES immediately release that effect if
// it's currently active (revoking consent mid-effect should end it, not merely block future
// requests), and hypnoEnabled off is a hard floor that releases everything regardless of
// the individual flags — matching the design doc's "clears active trance, suspends all
// effects". Turning hypnoEnabled back on does NOT restore what was released.
export function onToggle(key: keyof FeatureToggles, enabled: boolean): void {
	if (enabled) return;
	// The hard floor ends the SESSION, not only its effects. Delegated to the safeword's own teardown,
	// because a second everything-off list here had already drifted from it once: the trance went on with
	// the switch off, and the illusion and the denial lock were missing from it.
	if (key === "hypnoEnabled") {
		hardFloorStop();
		return;
	}
	// What imagined ropes hold her with under this permission (v1.62.1).
	dropRealFor(key);
	revokeHeld(key);
	// Unticked mid-trance: the hold she is in eases to the ordinary one. Ticking it waits for the next trance.
	if (key === "tranceNoOneMoves") setHoldFully(false);
	// One being set up stops too (v1.61.2): "remember trigger" still saved it. Planted ones stay, unable
	// to fire (triggersArmed) until it is ticked again.
	if (key === "triggerControl") abandonRecording();
}

/** The settings were replaced as a whole (an import, a newer save from another device): lets go of whatever
 * was allowed `before` and no longer is, as unticking it by hand does. */
export function releaseSwitchedOff(before: FeatureToggles): void {
	const now = getFeatures();
	const off = (Object.keys(before) as (keyof FeatureToggles)[]).filter((k) => before[k] && !now[k]);
	for (const key of off.includes("hypnoEnabled") ? (["hypnoEnabled"] as const) : off) onToggle(key, false);
}
