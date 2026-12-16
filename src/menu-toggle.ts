// What unticking a permission lets go of at once (split from menu.ts, v1.58.0).
import { releaseAnonymous } from "./anonymous";
import { clearOrgasmDenial } from "./arousal";
import { clearSuggestedPose, removeEffect, setHoldFully, setScreenFade, setSight, setSpeechBlocked } from "./effects";
import { clearFace } from "./face";
import { dropRealFor } from "./feel-real";
import { releaseFollow } from "./follow";
import { rememberAll } from "./forget";
import { clearIllusion } from "./illusion";
import { clearMustSay } from "./must-say";
import { releasePet } from "./pet-speech";
import { clearSelfTouchBlocks } from "./selftouch";
import { hardFloorStop } from "./session";
import { releaseStay } from "./stay";
import { FeatureToggles } from "./storage";
import { setHearing, setNumb, setSuppressed, setVeiled } from "./suppression";
import { abandonRecording } from "./triggers";

// These are PERMISSION settings, not self-triggers — "do I allow someone else to do this
// to me", checked when a remote request or spoken suggestion arrives. Checking a box never
// applies an effect to yourself; unchecking one DOES immediately release that effect if
// it's currently active (revoking consent mid-effect should end it, not merely block future
// requests), and hypnoEnabled off is a hard floor that releases everything regardless of
// the individual flags — matching the design doc's "clears active trance, suspends all
// effects". Turning hypnoEnabled back on does NOT restore what was released.
export function onToggle(key: keyof FeatureToggles, enabled: boolean): void {
	// What imagined ropes hold her with under this permission (v1.62.1).
	if (!enabled) dropRealFor(key);
	switch (key) {
		case "hypnoEnabled":
			// The hard floor, and it now ends the SESSION rather than only stripping effects.
			//
			// The old list cleared eight things and left the session running — phase still
			// Hypnotized, hypnotist still attached, timer still counting, depths still set.
			// So turning the master switch off and back on resumed the trance with no new
			// induction, and the next attempt was refused "Already under." by someone who had
			// switched the add-on off. The doc says "clears active trance, suspends all
			// effects"; only the second half was happening.
			//
			// Delegated rather than extended, because keeping a second copy of the
			// everything-off list in step with the safeword's is what failed here before: the
			// illusion and the denial lock had already gone missing from this one once.
			if (!enabled) hardFloorStop();
			break;
		case "movementRestriction":
			if (!enabled) removeEffect("Freeze");
			break;
		case "clothingRestriction":
			if (!enabled) removeEffect("BlockWardrobe");
			break;
		case "postureControl":
			if (!enabled) {
				clearSuggestedPose();
				clearFace();
			}
			break;
		// Both were missing until v1.60.2: the tick went, and she stayed leashed, or kept in the room.
		case "followControl":
			if (!enabled) releaseFollow();
			break;
		case "stayControl":
			if (!enabled) releaseStay();
			break;
		case "forcedSpeech":
			if (!enabled) clearMustSay();
			break;
		case "speechRestriction":
			if (!enabled) releasePet();
			if (!enabled) setSpeechBlocked(false);
			break;
		case "tranceCannotSpeak":
			if (!enabled) setSpeechBlocked(false);
			break;
		case "tranceCannotMove":
			if (!enabled) removeEffect("Freeze");
			break;
		// Unticked mid-trance: the hold she is in eases to the ordinary one. Ticking it waits for the next trance.
		case "tranceNoOneMoves":
			if (!enabled) setHoldFully(false);
			break;
		case "tranceScreenFade":
			if (!enabled) setScreenFade(0);
			break;
		case "selfTouchControl":
			if (!enabled) clearSelfTouchBlocks();
			break;
		case "hearingControl":
			if (!enabled) {
				setHearing(null);
				setVeiled(null);
			}
			break;
		case "sightControl":
			if (!enabled) setSight(0);
			break;
		case "anonymousControl":
			if (!enabled) releaseAnonymous();
			break;
		case "forgetControl":
			if (!enabled) rememberAll();
			break;
		// One being set up stops too (v1.61.2): "remember trigger" still saved it. Planted ones stay, unable
		// to fire (triggersArmed) until it is ticked again.
		case "triggerControl":
			if (!enabled) abandonRecording();
			break;
		case "suppressClothing":
			if (!enabled) setSuppressed("clothing", false);
			break;
		case "suppressBondage":
			if (!enabled) setSuppressed("bondage", false);
			break;
		case "suppressActivities":
			if (!enabled) setSuppressed("activity", false);
			break;
		case "arousalControl":
			// Two lasting states answer to this permission. Numbness lives with the
			// suppression state (see suppression.ts for why, despite the permission); the
			// denial LOCK is a BC effect we applied. The arousal LEVEL is deliberately NOT
			// reset — that is a number they now carry, not something still being done to
			// them, exactly as endSession already reasons about it.
			if (!enabled) {
				setNumb(false);
				clearOrgasmDenial();
			}
			break;
		case "illusionControl":
			// The one that mattered most and was missing longest: revoking this left the
			// subject still unable to see their own clothes, with the setting that caused it
			// switched off. A permission that cannot be withdrawn is not a permission.
			if (!enabled) clearIllusion();
			break;
		case "lockedWhileHypnotized":
			// No immediate effect — it only matters while a trance is running, and
			// settingsLocked() reads it live at draw and click time.
			break;
	}
}
