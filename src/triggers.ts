// Planted triggers: who may set one off, and which a line sets off. The rest of it, split out in
// v1.63.1: trigger-record.ts sets one up, trigger-strength.ts is how it fades, trigger-conditions.ts is
// what a compulsion waits for, trigger-words.ts reads the lines, trigger-notes.ts tells the hypnotist.
// voice.ts runs a trigger once it is set off.
import { optionWords, scopeWithin, type HerLimits } from "./trigger-options";
import { getFeatures, listTriggers, getTriggerScope, getTriggerLifespan, getDropMode, accessLevelOf, type Trigger, type TriggerScope } from "./storage";
import { isSessionActiveWith } from "./session";
import { allowedByLadder } from "./ladder";
import { triggerCanFire } from "./trigger-strength";
// Persistent triggers: a word planted during a trance that fires afterwards.
//
// The flow DW described, and why each piece is where it is:
//
//   "Missy, your trigger word is sleepy time"   -> starts recording
//   "Missy, you cannot move"                    -> recorded, NOT executed
//   "Missy, you cannot speak"                   -> recorded
//   "Missy, remember trigger"                   -> committed
//   ...later, out of trance...
//   "sleepy time"                               -> both actions fire
//
// Recording does NOT execute. Setting a "you cannot move" trigger would otherwise freeze
// the subject in the middle of setting it up, which is both confusing and something the
// hypnotist then has to undo before continuing.
//
// THREE GATES, and they're deliberately different from everything else in the add-on:
//
// 1. Planting needs DEPTH — the tier set for `triggerControl`, Deep by default — and someone she
//    lets use lasting effects (lasting.ts). A trigger outlives the state that created it, so who
//    leaves it there is hers to choose. Until v1.60.0 this was a second, "earned" depth instead.
// 2. Each action re-checks its OWN permission when the trigger fires, not when it was
//    planted. Revoking movement permission has to disarm the movement half of a trigger
//    planted last week.
// 3. A trigger fires for the person who installed it and whoever the subject's "who can fire" setting
//    adds, never more; the installer can narrow that for one trigger, not widen it (effectiveScope).

/** Does this line fire this trigger? Phrase and line are both already normalised (lower case,
 * words separated by single spaces), so a whole-word match is the phrase with a space or the
 * end of the line on either side. */
export function phraseMatches(t: Trigger, normalisedText: string): boolean {
	if (!t.phrase) return false;
	if (!(t.strict || getFeatures().strictTriggerMatch)) return normalisedText.includes(t.phrase);
	return ` ${normalisedText} `.includes(` ${t.phrase} `);
}

/** Her settings that cap a trigger's options (trigger-options.ts). */
export function herLimits(): HerLimits {
	return {
		scope: getTriggerScope(),
		lifespanMs: getTriggerLifespan() * 60_000,
		dropOnce: getDropMode() === "once",
		strictAll: getFeatures().strictTriggerMatch,
	};
}

/** A trigger's options beyond its actions, in words, or "" for a plain trigger. Used by the list
 * and the hypnotist's SAVED line. Never names the phrase. */
export function describeOptions(t: Trigger, side: "hypnotist" | "her" = "hypnotist"): string {
	return [...(t.spent ? ["used up, letting go"] : []), ...optionWords(t, herLimits(), false, side)].join(", ");
}

/** The scope a trigger actually fires under: the narrower of what its installer asked for and
 * what the subject allows. The installer can narrow it; they can never widen it (rule 1). */
export function effectiveScope(t: Trigger): TriggerScope {
	return scopeWithin(t.scope, getTriggerScope());
}

/** Does this speaker clear the subject's chosen scope? The ladder itself is in ladder.ts, shared
 * with toy mode since v0.97.3. */
function speakerAllowedByScope(speaker: number, scope: TriggerScope): boolean {
	return allowedByLadder(speaker, scope);
}

/** Triggers this speaker could fire with this line. Matched on the normalised text so
 * punctuation and case don't matter, same as suggestions.
 *
 * No name gate here, unlike suggestions — "reacts without thinking" means the word itself
 * is the key. What narrows it is who may fire it (effectiveScope). */
export function triggersFiredBy(speaker: number, normalisedText: string): Trigger[] {
	if (!normalisedText) return [];
	const matching = listTriggers().filter((t) => triggerCanFire(t) && phraseMatches(t, normalisedText));
	// Yourself is decided by one setting and nothing else — including the installedBy
	// shortcut below, which would otherwise let a trigger you somehow planted in yourself
	// fire regardless of the setting.
	if (speaker === Player?.MemberNumber) return getFeatures().selfTrigger ? matching : [];
	return matching.filter((t) => t.installedBy === speaker || sharedUser(t, speaker) || speakerAllowedByScope(speaker, effectiveScope(t)));
}

/** Someone its planter shares it with (v1.84.0, trigger-share.ts), and whom she still allows: her yes
 * covers the scope, but someone she has since blocked or blacklisted is out. */
function sharedUser(t: Trigger, speaker: number): boolean {
	return !!t.sharedWith?.some((s) => s.id === speaker) && accessLevelOf(speaker) !== "blocked" && allowedByLadder(speaker, "notblack");
}

/** Triggers this speaker may RELEASE by name: the planter, or whoever the trigger's scope lets
 * use it. Never the subject herself (v1.35.1, DW: a player releasing her own "helper" by saying
 * the line was a bug); her ways out are the safeword and the trigger's own time limit. */
export function triggersReleasableBy(speaker: number, normalisedText: string): Trigger[] {
	if (!normalisedText) return [];
	// v1.2.2 (DW 2026-11-02, "not stopping triggers always"): a compulsion has NO phrase, and
	// "anything".includes("") is true, so a compulsion listed first was released in place of the
	// trigger actually named, and the named one kept holding her. Phrase triggers only, and the
	// longest phrase first, so "released from sleepy time" picks "sleepy time" over "sleep".
	const matching = listTriggers()
		.filter((t) => !t.fireOn && !!t.phrase && normalisedText.includes(t.phrase))
		.sort((a, b) => b.phrase.length - a.phrase.length);
	if (speaker === Player?.MemberNumber) return [];
	return matching.filter((t) => t.installedBy === speaker || sharedUser(t, speaker) || speakerAllowedByScope(speaker, effectiveScope(t)));
}

/** Can this hypnotist still reach us at all? Firing needs Hypnosis Enabled and the trigger
 * permission — revoking either disarms every trigger they planted, without needing to hunt
 * them down individually. */
export function triggersArmed(): boolean {
	const features = getFeatures();
	return features.hypnoEnabled && features.triggerControl;
}

/** True while the trigger's installer has a live trance on us. Used only to keep a trigger
 * from double-firing the suggestions the hypnotist is already speaking directly. */
export function installerHasSession(trigger: Trigger): boolean {
	return isSessionActiveWith(trigger.installedBy);
}
