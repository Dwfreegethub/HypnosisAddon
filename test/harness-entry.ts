// Single entry so every module shares one instance graph — bundling them separately gave
// each its own copy of storage, so state set in one wasn't visible to another.
// Rule 2 (DW 2026-12-21, CLAUDE.md "Two rules for every test"): never assume her Trance Defaults.
// ECHS ships with can't move, can't speak and the screen fade ON; the suites start with all three OFF, so a
// suite that needs one turns it on itself (storage.setFeature) and says so. Set here, before any suite
// reads settings: every module is evaluated before this body runs, and settings load lazily.
import { TOGGLES as __toggles } from "../src/permissions";
export const TRANCE_DEFAULTS_OFF = ["tranceCannotMove", "tranceCannotSpeak", "tranceScreenFade"] as const;
const __shipped = new Map<string, boolean>();
for (const t of __toggles as any[]) if ((TRANCE_DEFAULTS_OFF as readonly string[]).includes(t.key)) { __shipped.set(t.key, !!t.on); t.on = false; }
/** For a suite about the shipped defaults themselves (the wizard's templates reset to them): put them back. */
export function restoreShippedDefaults(): void {
	for (const t of __toggles as any[]) if (__shipped.has(t.key)) t.on = __shipped.get(t.key);
}

export * as build from "../src/log";
export * as depth from "../src/depth";
export * as voice from "../src/voice";
export * as storage from "../src/storage";
export * as triggers from "./harness-triggers";
export * as triggerActions from "../src/trigger-actions";
export * as compulsionActs from "../src/compulsion-acts";
export * as compulsionKinds from "../src/compulsion-kinds";
export * as session from "./harness-session";
export * as selftouch from "../src/selftouch";
export * as denial from "../src/denial";
export * as carry from "../src/carry";
export * as lasting from "../src/lasting";
export * as suppression from "../src/suppression";
export * as timers from "../src/timers";
export * as notify from "../src/notify";
export * as flavor from "../src/flavor";
export * as remote from "../src/remote";
export * as messaging from "../src/messaging";
export * as trust from "../src/trust";
export * as illusion from "../src/illusion";
export * as undress from "../src/undress";
export * as menu from "./harness-menu";
export * as panel from "../src/panel";
export * as prompt from "../src/prompt";
export * as wizard from "../src/wizard";
export * as extreme from "../src/extreme";
export * as arousal from "../src/arousal";
export * as effects from "./harness-effects";
export * as held from "../src/held";
export * as recovery from "../src/recovery";
export * as eyes from "../src/eyes";
export * as face from "../src/face";
export * as welcome from "../src/welcome";
export * as commands from "../src/commands";
export * as conceal from "../src/conceal";
export * as away from "../src/away";
export * as drugs from "../src/drugs";
export * as follow from "../src/follow";
export * as stay from "../src/stay";
export * as anonymous from "../src/anonymous";
export * as forget from "../src/forget";
export * as pet from "../src/pet-speech";
export * as rules from "../src/speech-rules";
export * as mustSay from "../src/must-say";
export * as mantra from "../src/mantra";
export * as planted from "../src/planted";
export * as badge from "../src/badge";
export * as popup from "./harness-popup";
export * as popupSuggest from "../src/popup-suggest";
export * as popupTriggers from "../src/popup-triggers";
export * as help from "../src/help";
export * as keyholder from "../src/keyholder";
export * as keylock from "../src/keylock";
export * as ask from "../src/ask";
export * as update from "../src/update";
export * as access from "../src/access";
export * as outfitWatch from "../src/outfit-watch";
export * as poseWatch from "../src/pose-watch";
export * as phantom from "../src/phantom";
export * as touches from "../src/touches";
export * as popupTouch from "../src/popup-touch";
export * as withoutEchs from "../src/without-echs";
export * as see from "../src/see";
export * as feelReal from "../src/feel-real";
export * as popupItems from "../src/popup-items";
export * as triggerSets from "../src/trigger-sets";
export * as routine from "../src/routine";
export * as boop from "../src/boop";
export * as waysOut from "../src/ways-out";
export * as releaseWord from "../src/release-word";
export * as wornStates from "../src/worn-states";
export * as safewordOff from "../src/safeword-off";
export * as removal from "../src/removal";
export * as discovery from "../src/discovery";
export * as others from "../src/others";
export * as fraction from "../src/fractionation";
export * as chain from "../src/chain";
export * as countWake from "../src/count-wake";
export * as clock from "../src/clock";
export * as hardLimits from "../src/hard-limits";
export * as sessionItems from "../src/session-items";
export * as group from "../src/group";
export * as gagged from "../src/gagged";
export * as onNow from "../src/on-now";
export * as loopGuard from "../src/loop-guard";
export * as theirWatch from "../src/their-watch";
export * as failedTry from "../src/failed-try";
export * as struggleWatch from "../src/struggle-watch";
export * as groupWords from "../src/group-words";
export * as triggerOptions from "../src/trigger-options";
export * as relogin from "../src/relog";
export * as endCue from "../src/end-cue";
export * as endWatch from "../src/end-watch";
export * as orgasmSeen from "../src/orgasm-seen";
export * as choices from "../src/trigger-choices";
export * as triggerWords from "../src/trigger-words";
export * as triggerShare from "../src/trigger-share";
export * as builds from "../src/trigger-builds";
export * as depthCheck from "../src/depth-check";
export * as sessionState from "../src/session-state";
