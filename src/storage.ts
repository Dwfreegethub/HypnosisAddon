import { cleanOptions } from "./trigger-options";
import { compressToBase64, decompressFromBase64 } from "lz-string";
import { log, warn } from "./log";
import { tellPlayer } from "./notify";
import { cleanCompulsion, type CompulsionKind } from "./compulsion-kinds";
import { valueFromCount, countFromValue, H_TRUST, H_EXPERIENCE } from "./curve";
import {
	ATTEMPT_LIMITS,
	DEFAULT_MAX_ATTEMPTS,
	DEFAULT_INDUCTION_SECONDS,
	type DecayRate,
	type DropMode,
	MIN_INDUCTION_SECONDS,
	type OnOff,
	type OpenToOthers,
	PULSE_COLORS,
	type ReportWithout,
	SETTINGS,
	type Setting,
	type SettingKey,
	type ChemicalStrength,
	type TriggerProbe,
	type TriggerRemoval,
	type TriggerScope,
	type TriggerSetMode,
	type TriggerView,
	settingAllows,
	settingOf,
} from "./settings";
import { type FeatureToggles, PERMISSION_KEYS, standardToggles } from "./permissions";
import { cleanEndRule, type ChainStep, type ChainRun } from "./chain";
import { cleanChoices } from "./trigger-choices";
import { cleanBuilds } from "./trigger-builds";
import type { TriggerMoment } from "./trigger-moment";
import type { EndRule } from "./end-cue";
import { MAX_ROUTINE_LINES, spokenCount, trimRoutine } from "./routine";
// A deliberate cycle: session.ts imports this module, and this module imports it back. DW's
// call, made 2026-09-12 with the cost stated — see the Known Bug #4 note in design.md. It is
// safe because nothing here calls into session.ts at module-init time; stopForReset() is
// reached only from inside resetSettings(), long after both modules have finished loading,
// and both sides are hoisted `function` declarations rather than const bindings.
// If anything in this module ever needs session.ts at TOP LEVEL, this breaks — go back to
// the registration hook rather than reordering imports and hoping.
import { stopForReset } from "./session";
// The lists and their types, for everyone who reads them from here.
export * from "./settings";
export * from "./permissions";

const SETTINGS_KEY = "HypnosisAddon";
// The old un-keyed `HypnosisAddon_Backup` is abandoned rather than migrated: it was shared
// by every account in the browser, so there is no way to tell whose data is in it. Left in
// place rather than deleted, in case it's ever needed for forensics.

/** The localStorage backup key for THIS account.
 *
 * localStorage is per-ORIGIN, not per-tab or per-account, so two characters open in two
 * tabs of the same browser share it completely. With one fixed key they overwrote each
 * other's stats and, worse, a tab reading before login would fall back to whatever the
 * other character had just written and could then save that into its own account data.
 * DW hit exactly this: both characters showed identical stats.
 *
 * Returns null before we know who we are — callers must then neither read nor write the
 * backup, because a guess here silently corrupts real data. */
function backupKey(): string | null {
	const member = Player?.MemberNumber;
	return typeof member === "number" && member > 0 ? `${SETTINGS_KEY}_Backup_${member}` : null;
}

/** Decay speed, stored as a NAME rather than a number.
 *
 * DW's call, and the right one: the player picks "Slowly", not "1.0 interactions per day",
 * so the numbers behind these can be retuned freely without anyone's saved choice changing
 * meaning. Same reasoning as triggerScope — a stored index or a stored magnitude both go
 * quietly wrong the moment the scale is edited. */

/** Interactions lost per day of no contact.
 *
 * Subtracting a flat count from `n` gives a decay shape for free, and it is the opposite of
 * the intuitive one — worth writing down, because the first version of this comment had it
 * backwards. Since `trust = 100n/(n+25)`, the curve is steep at the bottom and flat at the
 * top, so a fixed number of lost interactions costs a casual acquaintance far more than an
 * established relationship. A month at "typical" (60 interactions):
 *
 *     trust 30 -> 0      an acquaintance is simply forgotten
 *     trust 50 -> 0
 *     trust 75 -> 37     a real relationship is halved
 *     trust 90 -> 87     a deep one barely notices
 *
 * That is the right shape and needs no second curve: out of sight, out of mind applies to
 * people you barely know, while someone you have spent months with does not fade in a
 * month. It also means the low end can hit zero quickly, which is what the relationship
 * floors are for. */
export const DECAY_PER_DAY: Record<DecayRate, number> = {
	never: 0,
	veryslow: 0.25,
	slow: 1,
	typical: 2,
	fast: 5,
	veryfast: 12,
};





/** A BC relationship, as it bears on trust. */
export type RelationKind = "none" | "friend" | "lover" | "owner";

export interface TrustEntry {
	memberId: number;
	memberName: string;
	/** Their account name, when it was seen, because `memberName` holds the nickname they go by.
	 * So the Stats tab's search can find someone by either after they have left (Senge, 2026-10-20). */
	accountName?: string;
	/** Interaction COUNT, not a 0-100 value — see curve.ts for why. Derive the trust
	 * value with `trustWith()`; never store one. */
	interactions: number;
	/** Decay's clock: when the count last moved, decay included. Never shown (v1.16.14). */
	lastUpdated: number;
	/** When this person last interacted with her directly: a whisper, a line with her name, an
	 * induction (v1.16.14, DW). Ambient room chat and decay never move it. The Stats tab shows it
	 * as a date. Missing on entries saved before it existed: they show a dash until next time. */
	lastInteracted?: number;
}

/** A planted trigger. Persistent — this is the first thing the add-on stores that outlives
 * a session, which is why the doc gates it on relationship trust alone. */
export interface Trigger {
	/** The trigger's identity, unique per subject: whatever fires it. For a phrase trigger it IS
	 * the phrase. Stored rather than computed so that a trigger with no phrase (touch-fired,
	 * delayed) can exist later without deletion and de-duplication each growing a branch —
	 * design.md, "Trigger Storage". Back-filled from `phrase` in normalise. */
	key: string;
	/** Normalised phrase, matched against normalised chat. */
	phrase: string;
	/** Suggestion ids to run, in the order they were spoken. */
	actions: string[];
	installedBy: number;
	installedByName: string;
	installedAt: number;
	// --- decay, added v0.60.0. See trigger-strength.ts for the arithmetic. -------------------------
	/** How deep the subject was when this was planted, which is also its starting strength
	 * and its ceiling. The doc's rule that "a trigger planted at Blank decays more slowly
	 * than one at Drifting" needs the planting depth kept, not just the fact it was allowed. */
	plantedDepth: number;
	/** Planted with arousal's help before v1.60.0, when that was a shortcut paid for in fast fading
	 * (CHEMICAL_DECAY_PER_DAY). Those keep their fast rate (DW 2026-12-16); none are made now. */
	plantedChemical: boolean;
	/** Last FULL reinforcement — a re-induction by the installer. Decay is measured from
	 * here, not from installedAt. */
	reinforcedAt: number;
	/** Firings since the last full reinforcement. Passive reinforcement: each one buys back
	 * some of the elapsed time, so use slows decay without ever resetting the clock. */
	firings: number;
	// --- per-trigger options, added v0.87.0 (trigger-options.ts describes each). All optional: ---
	// --- absent is exactly the behaviour every trigger had before, so none needs migrating. ---
	/** Who the INSTALLER asked to be able to fire it. Never wider than the subject's own global
	 * scope — the narrower of the two applies at fire time. Absent = follow the global. */
	scope?: TriggerScope;
	/** Hard end, as wall-clock ms, independent of decay: the trigger ends at whichever comes
	 * first. Set from what the installer asked for, clamped to the subject's lifespan ceiling.
	 * Absent = no hard end. */
	expiresAt?: number;
	/** Fires once, then removes itself. */
	oneShot?: boolean;
	/** A one-shot that has fired. It fires no more, and is deleted the moment it stops holding
	 * the subject — not before, or its effects would be left with nothing to release them. */
	spent?: boolean;
	/** Match the phrase only as whole words ("sleepy" does not fire on "sleepyhead"). The
	 * subject's `strictTriggerMatch` forces this on for every trigger. */
	strict?: boolean;
	// --- delayed compulsions (trigger overhaul Build 6, inside v0.90.0) ---------------------
	/** What fires it, when it is not a phrase. Absent = a phrase trigger, as every trigger was.
	 * Each kind is an entry in compulsion-kinds.ts, which also checks the fields below on load.
	 * These have `phrase: ""` and a synthetic `key` — design.md, "Trigger Storage". */
	fireOn?: CompulsionKind;
	/** `clock` (v1.49.0, clock.ts): the time of day on HER clock, minutes after midnight (0..1439). */
	clockMinute?: number;
	/** `often` (v1.94.0): how long between, in ms; absent with `oftenFew`. */
	oftenMs?: number;
	/** `often`: no number said: "few" (3 to 5 minutes) or "often" (15 to 30), a fresh pick each time. */
	oftenFew?: "few" | "often";
	/** `often`: when it is next due, wall-clock. */
	oftenNext?: number;
	/** `clock`: the moment after which its next slot counts (planting, then the last slot used). */
	clockFrom?: number;
	/** `wake` only: how long after waking. */
	delayMs?: number;
	/** `wake` only: wall-clock time it is due, set when the trance ends. Absent = dormant. */
	dueAt?: number;
	/** `arrive`/`speak`: whose arrival or voice. "*" = anyone but the subject. */
	watchName?: string;
	/** `arrive`/`speak`/`act`: their member number, when they could be identified at planting. */
	watchMember?: number;
	/** `act` (v1.16.9): what they do to her, a compulsion-acts.ts key ("kiss", "spank", "any"). */
	act?: string;
	/** A touch compulsion's body part (v1.68.2), the word as said: "neck". Absent = any part. */
	actPart?: string;
	/** A compulsion (any kind since v1.98.0, DW): "sometimes when anyone kisses you": goes off about 1 time in 3. */
	sometimes?: true;
	/** v1.98.0 (DW job18 item 9): "every third time anyone kisses you": 2 to 99. With oneShot, "the third time". */
	nthTime?: number;
	/** How many times what it waits for has happened since it last went off. */
	nthCount?: number;
	/** v1.77.0 (DW job17 item 11, trigger-options.ts): times left to work; at nought it is used up. */
	usesLeft?: number;
	/** v1.77.0: the times asked for, to say "3 times, 2 left" to the hypnotist. */
	maxUses?: number;
	/** v1.77.0: how long it rests after each firing, in ms. */
	restBetweenMs?: number;
	/** v1.77.0: when it last fired, for the rest (trigger-strength.ts noteTriggerFired). */
	lastFiredAt?: number;
	/** v1.77.0: a word trigger that works only when whispered to her. */
	whisperOnly?: true;
	/** v1.87.0 (DW job17 item 9, trigger-moment.ts): a word trigger that works only in this moment: a pose, something
	 * she has on, or a time of day. */
	moment?: TriggerMoment;
	/** `enter` (v1.76.0): the room she must come into, as compulsion-kinds.ts roomKey keeps it ("dungeon").
	 * Absent = any room. */
	roomName?: string;
	/** `say` (v1.76.0): the word or words she must say, as wordKey keeps them ("thank you"). */
	sayWord?: string;
	/** `back` (v1.95.0): "login" (she logs in after time offline) or "away" (she comes back to the keyboard). */
	backHow?: "login" | "away";
	/** `theirs` (v1.102.0): what someone else does, as their-doings.ts keeps it ("pose:kneel", "does:kiss"). */
	seen?: string;
	/** `theirs`: who they do it to, kept as watchName is; "@self" is themselves. */
	otherName?: string;
	otherMember?: number;
	/** `emote` (v1.79.0): the gesture an emote must have, as compulsion-kinds.ts keeps it ("snap ~ fingers"). */
	emote?: string;
	/** `worn` (v1.82.0): what she must have on, as worn-states.ts keeps it ("blind", "tag:pet", "item:leather collar"). */
	worn?: string;
	/** With `worn`: when it comes off, not on. */
	wornOff?: true;
	/** A REACTION (v1.16.13; DW 2026-11-22, "sensitive"): this compulsion belongs to the word trigger
	 * whose key this is (same installer), and is switched on only while that trigger holds her. */
	gate?: string;
	/** v1.16.20 (DW): an item compulsion that holds while the item stays on ("this trigger holds
	 * while you wear it"): no duration timer; it lets go when the item comes off, and its arousal
	 * and orgasm repeat meanwhile, slowing down (voice.ts WORN_REPEAT_MINUTES). */
	whileWorn?: true;
	/** v1.19.4 (DW): with whileWorn, she can't take the item off herself while it holds (remove,
	 * struggle, escape, swap). Others still can; the release words and the safeword end it. */
	noRemove?: true;
	/** While a whileWorn trigger holds: the slot and item it is waiting on (and, for a lock compulsion,
	 * that the lock stays on). Saved, so a reload keeps waiting. Cleared when it lets go. `off`
	 * (v1.18.0): a garment taken off, held while the slot stays empty. `pose` (v1.19.8): a pose state
	 * (pose-states.ts), held while she stays in it; group and asset are "" then. */
	wornHold?: { group: string; asset: string; lock?: true; off?: true; pose?: string };
	// --- delay chains (v1.43.0; DW 2026-12-11, job7) ------------------------------------------
	/** Later steps, each a wait after the one before. The trigger's own `actions` are step 1. */
	then?: ChainStep[];
	/** How long step 1 holds, when the hypnotist said ("kneel for 10 minutes"). Absent = her setting. */
	holdMs?: number;
	/** "until I snap my fingers" on step 1 (v1.68.1): its hold ends on the cue, or at its time. */
	until?: EndRule;
	/** "even after you wake": a chain started in its planter's trance keeps going after it. */
	chainKeep?: true;
	/** A chain on its way. Saved, so a reload carries on (at most a minute late, never early). */
	chainRun?: ChainRun;
	// --- random choices (v1.83.0; DW 2026-12-18, job17 item 28 A; trigger-choices.ts) -------------
	/** Step 1's choices: each firing applies ONE of them (2..5), as well as `actions`. */
	choices?: string[][];
	/** Which choice the last firing picked: what its hold applied, and never picked twice in a row. */
	lastPick?: number;
	/** Others its planter lets use it, with her yes (v1.84.0, trigger-share.ts): they can set it off and
	 * release it by name. Word triggers only; at most 3. */
	sharedWith?: { id: number; name: string }[];
	/** It builds each time (v1.85.0, trigger-builds.ts): "it grows each time". */
	grows?: true;
	/** When its count starts over: "wake" (each time she comes out of a trance) or "forever" (never). Absent:
	 * after an hour with no firing. */
	buildReset?: "wake" | "forever";
	/** Actions that join in from a firing on: "the third time you will also go quiet". */
	atCount?: { n: number; actions: string[] }[];
	/** The count so far, when it last fired, and whether she has woken since (an "until you wake" reset due). */
	buildCount?: number;
	buildAt?: number;
	buildWoke?: true;
}




interface HypnoAddonSettings {
	version: string;
	trust: TrustEntry[];
	/** Single pool, per DW: practice with hypnosis is one skill, and which way you point
	 * it (cooperating or resisting) is a per-attempt choice rather than a separate stat.
	 * Also a count, not a value. */
	experience: number;
	triggers: Trigger[];
	/** Who besides the installer may fire a trigger. Stored as a NAME rather than an index
	 * so that reordering the dropdown can never silently change what someone chose. */
	triggerScope: TriggerScope;
	/** Minutes a fired trigger's effects last before releasing themselves. 0 means no
	 * limit — they stay until released by name or by the safeword. */
	triggerDurationMinutes: number;
	/** The longest a newly planted trigger may LIVE, in minutes; 0 = no ceiling. One of
	 * TRIGGER_LIFESPANS. Different from triggerDurationMinutes, which is how long a FIRED
	 * trigger's effects hold. Applies at planting only: lowering it does not shorten triggers
	 * already in place. */
	triggerLifespanMinutes: number;
	/** Drop triggers: off (the default — a drop is refused, planted or fired), once (every drop
	 * trigger works one time and is gone), or unlimited (it works until it fades, if its installer
	 * asked for that). One of DROP_MODES. */
	dropTriggers: DropMode;
	/** How much of her own triggers she sees (v1.16.30, DW): one of TRIGGER_VIEWS. */
	triggerView?: TriggerView;
	/** How many induction attempts one hypnotist gets before a cooldown. One of
	 * ATTEMPT_LIMITS; anything else is normalised back to the default on load. */
	maxAttempts: number;
	/** How fast trust fades without contact. */
	decayRate: DecayRate;
	/** How fast planted triggers fade without reinforcement. Deliberately a SEPARATE setting
	 * from trust's — the doc says so, and they are different relationships: trust is what
	 * someone has built with you, a trigger is a thing left inside you, and wanting one to
	 * persist says nothing about the other. */
	triggerDecayRate: DecayRate;
	/** Per-feature depth requirements, as NUMBERS 0-99 (tier names before v0.98.0, migrated on
	 * load), and ONLY where the player has changed one. The defaults live in depth.ts, so retuning them moves everyone who has not made a
	 * choice — the same principle as the decay rates. A stored copy of every default would
	 * freeze the design at whatever it was the day somebody first opened the screen. */
	depthGates: Record<string, number>;
	/** Which of the earned-depth features arousal could reach, until v1.60.0 took earned depth out. Not
	 * read or changed any more; kept as saved, so going back to an older build finds it. */
	chemicalReach: Record<string, boolean>;
	/** How much of another hypnotist's claimed skill this subject's client honours. Absent means
	 * "never chose" and resolves to DEFAULT_SKILL_HONOUR in code — stored only on change, so the
	 * default stays reversible (§2, and the same reasoning as depthGates). One of
	 * SKILL_HONOUR_RUNGS; an invalid stored value is dropped on load. */
	skillHonour?: string;
	/** The deepest a spoken "sink deeper" may take her (v0.95.0), one of DEEPEST_TIERS. Absent means
	 * "never chose" and resolves to its standard (settings.ts), the same sparse pattern as skillHonour. */
	deepestTier?: string;
	/** Auto-stance, away rule, toy mode and who toy mode is for (v0.97.0). All sparse: absent means
	 * "never chose" and resolves to the DEFAULT_ in code, the same pattern as deepestTier. */
	defaultStance?: string;
	awayStance?: string;
	toyMode?: boolean;
	toyScope?: string;
	/** Who may use illusions, triggers and suggestions that outlive the trance on her (v1.60.0,
	 * lasting.ts). Absent = owner, lovers and friends. */
	lastingFor?: string;
	/** The fade drawn as a turning spiral, at this strength (v1.9.1): one of SPIRAL_STRENGTHS. Absent
	 * means the plain grey fade. Only drawn while features.tranceScreenFade is on; the two together are
	 * the Trance Defaults tab's one "Screen effect" choice (getScreenEffect). Off by default: moving
	 * pictures over the screen are hers to ask for. */
	spiralStrength?: string;
	/** Her eyes while under (v1.10.0, DW 2026-11-08): one of TRANCE_EYES' expression keys, and one of
	 * TRANCE_EYE_COLORS' colours. Both sparse: absent means her eyes are left as they are. */
	tranceEyes?: string;
	tranceEyeColor?: string;
	/** What her eyes were before a trance changed them, kept until they are put back (eyes.ts). Here,
	 * not in memory, so a crash mid-trance can still be undone on the next load. */
	eyesSaved?: EyesSaved;
	/** Her face before a spoken face command changed it (v1.11.0, face.ts), kept until it is put
	 * back. Here, not in memory, for the same reason as eyesSaved. */
	faceSaved?: FaceSaved;
	/** When this save began (v1.16.8; a player's request, DW 2026-11-22: just the date, just for
	 * the player, only since a reset). Shown on her own Stats tab. A reset makes a fresh save, so it
	 * starts again; a save from before this has none and starts the first time it is read. */
	usingSince?: number;
	/** Who hears that she played without ECHS (v1.20.0, DW): one of REPORT_WITHOUT. Off by default. */
	reportWithout?: ReportWithout;
	/** Reports waiting to reach someone (without-echs.ts). */
	withoutReports?: WithoutReport[];
	/** Set once the v1.8.0 Friends rung has been applied to this save. Before it, "whitelist" did
	 * not include friends; from it, it does. So a save without this mark that says "whitelist" is
	 * moved down to "friends" once, and nobody's circle widens without their choosing (DW,
	 * 2026-11-08). The mark is what stops a later, deliberate choice of whitelist being moved again. */
	friendsRung?: boolean;
	/** How long an induction runs before it lands or misses, in seconds (v1.6.0, DW 2026-11-08).
	 * One of INDUCTION_TIMES; absent means DEFAULT_INDUCTION_SECONDS. Toy mode uses it too. */
	inductionSeconds?: number;
	/** The Extreme progressive lock (v0.99.0, job2.md §4): settings are read-only until this
	 * wall-clock time, and stay read-only after it until the player answers the renewal prompt.
	 * Absent = no lock. Only ever written by confirming the new wizard's Extreme warning: builds
	 * before v0.99.0 never recorded which preset was chosen, so nobody is locked by upgrading. */
	extremeLockUntil?: number;
	/** The command pulse's colour, one of PULSE_COLORS. Absent means the default. */
	pulseColor?: string;
	/** Where she sees OTHER players' ECHS icons, one of ECHS_ICON_SPOTS (v1.7.0). Absent means "top". */
	echsIconSpot?: string;
	/** The ECHS popup (job4.md, DW 2026-11-21): on by default, so only switching it OFF is stored. */
	popupOff?: boolean;
	/** Lines the popup types to someone are typed as whispers (v1.99.0). Only ON is stored. */
	popupWhisper?: boolean;
	/** Where the popup window and its launcher were last dragged to, in page pixels. Absent means
	 * the default spot. Clamped back on screen when drawn, so a smaller window never loses them. */
	popupPos?: { x: number; y: number };
	popupLauncherPos?: { x: number; y: number };
	/** The popup window's size once the player has resized it (v1.13.2). Absent means the default. */
	popupSize?: { w: number; h: number };
	/** The Suggestions tab's quick lines (v1.90.0, job17 item 17): what the hypnotist pinned, and the
	 * last lines they clicked there, newest first. A line is its popup id and the wording clicked. */
	popupPins?: QuickLine[];
	popupRecent?: QuickLine[];
	/** Per-person hypnosis access (v1.17.0, DW 2026-11-26): Blocked or Toy. Absent = Normal for all. */
	access?: AccessEntry[];
	/** Who may change her settings remotely (v1.14.0, job5.md). Absent = nobody. */
	keyholders?: { owner?: KeyMode; named?: NamedKeyholder[] };
	/** The last remote changes made to her settings, newest last, for the Stats tab and the popup. */
	remoteLog?: RemoteChange[];
	/** The keyholder lock (v1.16.2, job6.md §5): a full keyholder locked her settings, with her
	 * consent. `seenAt` is the last time they were in a room with her. Absent = no lock. */
	keyLock?: KeyLockState;
	/** The keys lock (v1.16.3, DW 2026-11-22): she can't give or take back keys. Set by her BC owner
	 * outright, or by a full keyholder she agreed to. Same shape and expiry as keyLock. */
	keysLock?: KeyLockState;
	/** Her own colour for it, as "#RRGGBB", used while pulseColor is "custom". Kept when she picks
	 * another, so going back finds it. */
	pulseCustom?: string;
	/** A hypnotist's own notes on the triggers they planted, by subject's member number (v1.4.0).
	 * Only ever displayed: the subject's client alone decides what is really planted (rule 1). */
	plantedNotes?: Record<string, PlantedNote>;
	/** A hypnotist's trigger sets (v1.26.0, trigger-sets.ts): named lists of planting lines. */
	triggerSets?: TriggerSet[];
	/** Hers: release words planted in her (v1.81.0, release-word.ts), one per hypnotist. */
	releaseWords?: ReleaseWord[];
	/** A hypnotist's triggers, in the words they were planted with (v1.72.0, trigger-sets.ts), newest last. */
	rememberedTriggers?: RememberedTrigger[];
	/** Hers: what happens when someone plants a set in her (v1.26.0). Absent = "ask". */
	triggerSetMode?: TriggerSetMode;
	/** Hers: what happens when someone runs a routine on her (v1.78.0). Absent = "ask". */
	routineMode?: TriggerSetMode;
	/** Her hard limits (v1.50.0, hard-limits.ts): acts she never does. Hers alone: no keyholder,
	 * owner, setup or lock changes them. Absent = none. */
	hardLimits?: string[];
	/** Hers (v1.47.0, job7 decision 9): the most later steps a new chain may have. Absent = no limit of
	 * her own (ECHS's own caps still apply). Only ever tightens them, for everyone, her owner included. */
	chainStepLimit?: number;
	/** Hers (v1.47.0): the longest wait between two steps of a new chain, in minutes. Absent = none of her own. */
	chainWaitLimitMinutes?: number;
	/** Her safeword is off (v1.27.0, safeword-off.ts): who turned it off and when. Absent = it works. */
	safewordOff?: SafewordOff;
	/** What happens when she tries to remove a trigger planted in her (v1.29.0, removal.ts). Absent = legacy. */
	triggerRemoval?: TriggerRemoval;
	/** When she last tried, in Struggle mode: one try every 30 minutes, whichever trigger. */
	lastRemovalTry?: number;
	/** Hers: may a hypnotist who has her under find out what is planted in her (v1.30.0,
	 * discovery.ts)? Absent = yes. */
	triggerProbe?: TriggerProbe;
	/** Hers: may a hypnotist who has her under remove, or take over, a trigger someone else planted
	 * (v1.31.0)? Absent = yes. */
	triggerClaim?: TriggerProbe;
	/** Hers: may her hypnotist open her to commands from others in the room (v1.32.0, others.ts)?
	 * Absent = no. */
	openToOthers?: OpenToOthers;
	/** Hers: does a quick re-drop by the hypnotist who woke her take hold harder (v1.42.0,
	 * fractionation.ts)? Absent = on. */
	fractionation?: OnOff;
	/** A hypnotist's notes on what they found in others by asking (v1.30.0), by subject. Only ever
	 * displayed, like plantedNotes. */
	foundNotes?: Record<string, FoundNote>;
	/** Which period is running: the first-week "trial", or a 30-day "month". */
	extremeLockStage?: "trial" | "month";
	/** First-launch starter offer: absent = new (show it), "applied" = show the undo, "done" =
	 * dismissed. Sparse, so a fresh install is "new" with nothing stored. */
	starterState?: string;
	/** First-run notice shown once per install (the discovery notice, distinct from the starter
	 * offer above — that asks "have they configured?", this asks "have we told them the add-on is
	 * here and silent by default?"). Absent = not yet shown; set true the first time it fires, so
	 * it can never nag. `normaliseSettings()` back-fills it true for anyone already configured, so an
	 * upgrade does not greet every existing user. Sparse, like the other reversible defaults. */
	welcomeShown?: boolean;
	/** The last ECHS version this account loaded (v1.15.0, update.ts): a newer stable one gets the
	 * update notice once. Absent on accounts from before the notice existed. */
	lastSeenVersion?: string;
	/** The player's OWN practice as a hypnotist, as an interaction COUNT through the shared
	 * curve — never a stored value — exactly like `experience`. Transmitted (derived) on every
	 * induction this player attempts; what the far side then does with it is their setting. */
	skill: number;
	/** What may contribute the chemical half of depth.
	 *
	 * The doc says wizard-skippers get "Neither". There is no wizard yet, and shipping that
	 * default would silently switch off the arousal floor that has worked since v0.18.0 — a
	 * regression dressed as a default. "Arousal only" IS the current behaviour; the wizard can
	 * set it to something else the day it exists. */
	chemicalScope: string;
	/** How strongly each one that counts does (v1.56.0), when it is not the usual Medium. Beside the
	 * scope rather than replacing it, so nothing had to be converted and an older build, stable
	 * included, still reads the part it knows. */
	chemicalLevels?: { arousal?: "low" | "high"; drugs?: "low" | "high" };
	/** TESTING ONLY: pretend a relationship exists, keyed by member number as a string
	 * because JSON object keys always are. Set with `/echs relate`. Lets the relationship
	 * floors be exercised without actually collaring anyone. */
	relationshipOverride: Record<string, RelationKind>;
	features: FeatureToggles;
}


/** The settings that are in every save, at their standard (settings.ts `always`). */
function alwaysSaved(): Record<string, unknown> {
	return Object.fromEntries((SETTINGS as Setting[]).filter((x) => x.always).map((x) => [x.field!, toSaved(x, x.standard)]));
}

function defaultSettings(): HypnoAddonSettings {
	return {
		...(alwaysSaved() as Pick<HypnoAddonSettings, "triggerScope" | "triggerLifespanMinutes" | "dropTriggers" | "maxAttempts" | "decayRate" | "triggerDecayRate">),
		version: "0.4.0",
		trust: [],
		experience: 0,
		skill: 0,
		triggers: [],
		// A new or reset save already has the Friends rung, so nothing it later chooses is moved.
		friendsRung: true,
		usingSince: Date.now(),
		triggerDurationMinutes: 5,
		depthGates: {},
		chemicalReach: {},
		chemicalScope: "arousal",
		relationshipOverride: {},
		features: standardToggles(),
	};
}

let cached: HypnoAddonSettings | null = null;
/** Did the cache come from the account's own server-synced data, or only from the
 * localStorage backup / defaults? See loadSettings. */
let cachedFromAccount = false;
/** Whose backup the cache was read with; null when it was read before login, so from nothing. */
let cachedKey: string | null = null;
/** Set when a load fell over, so /echs storage can report it rather than it being a
 * console line nobody saw. */
let lastLoadError = "";
/** What she should be told about it, once there is a chat to say it in (welcome.ts). */
let loadProblem = "";
export function takeLoadProblem(): string {
	const said = loadProblem;
	loadProblem = "";
	return said;
}

// --- Settings picked from a list (settings.ts) ----------------------------------------------------------
const toSaved = (x: Setting, value: string): unknown => (x.number ? Number(value) : value);

/** What a setting is now. Its standard, if she never chose. */
export function getChoice(key: SettingKey): string {
	if (OWN_WAY[key]) return OWN_WAY[key].get();
	const x = settingOf(key);
	const v = (loadSettings() as unknown as Record<string, unknown>)[x.field!];
	return v === undefined ? x.standard : String(v);
}

/** Change a setting. A value it cannot hold is never stored: what was chosen before stays. Returns what it
 * is afterwards. */
export function setChoice(key: SettingKey, value: string): string {
	const x = settingOf(key);
	const was = getChoice(key);
	if (x.range ? !Number.isFinite(Number(value)) : !OWN_WAY[key] && !settingAllows(x, value)) return was;
	if (OWN_WAY[key]) OWN_WAY[key].set(value);
	else {
		const s = loadSettings() as unknown as Record<string, unknown>;
		if (x.sparse && value === x.standard) delete s[x.field!];
		else s[x.field!] = toSaved(x, value);
		saveSettings();
	}
	const now = getChoice(key);
	if (now !== was) changeHooks[key]?.(now);
	return now;
}

/** Run something whenever a setting changes, whoever changes it. A hook, so storage stays a leaf. */
const changeHooks: Partial<Record<SettingKey, (value: string) => void>> = {};
export function onChoiceChange(key: SettingKey, fn: (value: string) => void): void {
	changeHooks[key] = fn;
}

/** Settings that are not simply one field in the save, each read and changed by its own functions below. */
const OWN_WAY: Partial<Record<SettingKey, { get: () => string; set: (value: string) => void }>> = {
	inductionSeconds: { get: () => String(getInductionSeconds()), set: (v) => setInductionSeconds(Number(v)) },
	toyMode: { get: () => (getToyMode() ? "on" : "off"), set: (v) => setToyMode(v === "on") },
	arousalStrength: { get: () => getChemicalStrength("arousal"), set: (v) => setChemicalStrength("arousal", v as ChemicalStrength) },
	drugStrength: { get: () => getChemicalStrength("drugs"), set: (v) => setChemicalStrength("drugs", v as ChemicalStrength) },
	screenEffect: { get: getScreenEffect, set: setScreenEffect },
	triggerDuration: { get: () => String(getTriggerDuration()), set: (v) => setTriggerDuration(Number(v)) },
	popup: { get: () => (getPopupEnabled() ? "on" : "off"), set: (v) => setPopupEnabled(v === "on") },
};

/** On load: a saved setting that is not on its list is dropped, so the standard governs again, rather than
 * saved as today's standard, which would freeze it into that install forever. The `always` ones are in
 * every save, so those do get their standard. */
function checkChoices(s: HypnoAddonSettings): void {
	const all = s as unknown as Record<string, unknown>;
	for (const x of SETTINGS as Setting[]) {
		if (!x.field) continue;
		const v = all[x.field];
		const good = typeof v === (x.number ? "number" : "string") && settingAllows(x, String(v));
		if (good && !(x.sparse && String(v) === x.standard)) continue;
		if (x.always) all[x.field] = toSaved(x, x.standard);
		else delete all[x.field];
	}
}

/** Bring a settings blob up to the current schema. Shared by load and import, so a blob
 * exported from an older version is migrated on the way in rather than later.
 *
 * Reconciles toggles by starting from the defaults and copying across only keys that still
 * exist. That does three jobs at once: a blob saved before `features` existed (0.2.x) gets
 * one; a newly-added toggle reads as a real `false` rather than `undefined`; and toggles
 * from an older schema are dropped rather than riding along forever. A plain spread of
 * stored-over-defaults kept dead keys, which then surfaced as granted permissions in
 * diagnostics — confusing in exactly the place you go to read the truth. */
function normaliseSettings(settings: HypnoAddonSettings | null): HypnoAddonSettings {
	const s = settings ?? defaultSettings();
	const stored = (s.features ?? {}) as Partial<FeatureToggles>;
	const merged = standardToggles();
	for (const key of Object.keys(merged) as (keyof FeatureToggles)[]) {
		if (typeof stored[key] === "boolean") merged[key] = stored[key];
	}
	s.features = merged;
	// v1.9.0 (dev only) stored the spiral as a tick box, which the reconcile above just dropped. Read
	// it from what was stored: ticked becomes Medium, since DW found v1.9.0's one strength too dark.
	if ((stored as any).tranceSpiral === true && s.spiralStrength === undefined) s.spiralStrength = "medium";
	if (s.spiralStrength !== undefined && !SPIRAL_STRENGTHS.includes(s.spiralStrength)) delete s.spiralStrength;
	if (s.tranceEyes !== undefined && OLD_TRANCE_EYES[s.tranceEyes]) s.tranceEyes = OLD_TRANCE_EYES[s.tranceEyes];
	if (s.eyesSaved !== undefined && (typeof s.eyesSaved !== "object" || s.eyesSaved === null || typeof s.eyesSaved.eyes !== "object")) delete s.eyesSaved;
	if (s.faceSaved !== undefined && (typeof s.faceSaved !== "object" || s.faceSaved === null || typeof s.faceSaved.groups !== "object" || s.faceSaved.groups === null)) delete s.faceSaved;
	s.experience ??= 0;
	// One bad entry is dropped, rather than taking the whole save down with it (v1.66.4).
	s.triggers = Array.isArray(s.triggers) ? s.triggers.filter((t) => t && typeof t === "object") : [];
	if (typeof s.triggerDurationMinutes !== "number") s.triggerDurationMinutes = 5;
	if (typeof s.skill !== "number" || !(s.skill >= 0)) s.skill = 0;
	if (s.toyMode !== undefined && typeof s.toyMode !== "boolean") delete s.toyMode;
	if (s.inductionSeconds !== undefined && (typeof s.inductionSeconds !== "number" || !Number.isFinite(s.inductionSeconds))) delete s.inductionSeconds;
	if (s.toyScope !== undefined && OLD_TOY_SCOPES[s.toyScope]) s.toyScope = OLD_TOY_SCOPES[s.toyScope];
	// After the renamed keys are read, and before anything below looks at a choice.
	checkChoices(s);
	// Not a time, or in the future: dropped, and it starts again from when it is next read.
	if (s.withoutReports !== undefined) {
		s.withoutReports = Array.isArray(s.withoutReports)
			? s.withoutReports.filter((r: any) => r && Number.isInteger(r.to) && r.to > 0 && typeof r.text === "string" && typeof r.at === "number" && typeof r.name === "string").slice(-20)
			: [];
		if (!s.withoutReports.length) delete s.withoutReports;
	}
	if (s.usingSince !== undefined && (typeof s.usingSince !== "number" || !Number.isFinite(s.usingSince) || s.usingSince > Date.now() + 86_400_000)) delete s.usingSince;
	if (s.friendsRung !== true) {
		if (s.triggerScope === "whitelist") s.triggerScope = "friends";
		if (s.toyScope === "whitelist") s.toyScope = "friends";
		s.friendsRung = true;
	}
	// A lock with no valid end is no lock: dropped, never invented.
	// Read back into the canvas's colour string, so an imported blob must not bring junk with it.
	if (s.pulseCustom !== undefined) {
		const hex = typeof s.pulseCustom === "string" ? parsePulseHex(s.pulseCustom) : null;
		if (hex) s.pulseCustom = hex;
		else delete s.pulseCustom;
	}
	if (s.plantedNotes !== undefined && (typeof s.plantedNotes !== "object" || s.plantedNotes === null || Array.isArray(s.plantedNotes))) {
		delete s.plantedNotes;
	}
	if (s.triggerSets !== undefined) {
		const sets = cleanTriggerSets(s.triggerSets);
		if (sets.length) s.triggerSets = sets;
		else delete s.triggerSets;
	}
	if (s.rememberedTriggers !== undefined) {
		const kept = cleanRemembered(s.rememberedTriggers);
		if (kept.length) s.rememberedTriggers = kept;
		else delete s.rememberedTriggers;
	}
	if (s.releaseWords !== undefined) {
		const kept = cleanReleaseWords(s.releaseWords);
		if (kept.length) s.releaseWords = kept;
		else delete s.releaseWords;
	}
	if (s.hardLimits !== undefined && !(Array.isArray(s.hardLimits) && s.hardLimits.every((k: unknown) => typeof k === "string"))) delete s.hardLimits;
	if (s.lastRemovalTry !== undefined && !(typeof s.lastRemovalTry === "number" && s.lastRemovalTry > 0)) delete s.lastRemovalTry;
	if (s.foundNotes !== undefined && (typeof s.foundNotes !== "object" || s.foundNotes === null || Array.isArray(s.foundNotes))) delete s.foundNotes;
	if (s.safewordOff !== undefined) {
		const o: any = s.safewordOff;
		if (o && typeof o === "object" && typeof o.by === "number" && typeof o.at === "number") s.safewordOff = { by: o.by, byName: typeof o.byName === "string" ? o.byName.slice(0, 60) : "", at: o.at };
		else delete s.safewordOff;
	}
	if (s.extremeLockUntil !== undefined && !(typeof s.extremeLockUntil === "number" && s.extremeLockUntil > 0)) {
		delete s.extremeLockUntil;
	}
	// Extreme holds this one wide open, and its lock is already on: without this she would be stuck on
	// the new default (v1.60.0) with no way to change it. Only while nothing is chosen.
	if (s.extremeLockUntil !== undefined && s.lastingFor === undefined) s.lastingFor = "notblack";
	if (s.extremeLockUntil === undefined) delete s.extremeLockStage;
	else if (s.extremeLockStage !== "trial" && s.extremeLockStage !== "month") s.extremeLockStage = "trial";
	// Triggers planted before v0.60.0 have no strength history. Planting has always required
	// Deep, so that is the honest floor to assume — generous readings would have old triggers
	// outliving new ones, and a stricter one would quietly weaken work already done.
	if (Array.isArray(s.triggers)) {
		for (const t of s.triggers as Trigger[]) {
			if (typeof t.plantedDepth !== "number") t.plantedDepth = 60;
			if (typeof t.plantedChemical !== "boolean") t.plantedChemical = false;
			// From installedAt, not from now: a trigger planted three weeks ago and never
			// reinforced has not just been reinforced. Decay is off by default, so nothing
			// fades until the subject opts in — but when they do, the clock must be honest.
			if (typeof t.reinforcedAt !== "number") t.reinforcedAt = t.installedAt ?? Date.now();
			if (typeof t.firings !== "number") t.firings = 0;
			// v0.87.0. Every trigger before it was a phrase trigger, so its key is its phrase.
			if (typeof t.key !== "string" || !t.key) t.key = t.phrase;
			// Invalid optional values are DELETED, so the absent default governs — the
			// skillHonour rule.
			cleanOptions(t);
			if (typeof t.spent !== "boolean") delete t.spent;
			if (!(Number.isInteger(t.maxUses) && t.maxUses! >= 1 && t.maxUses! <= 20)) delete t.maxUses;
			if (!(typeof t.lastFiredAt === "number" && t.lastFiredAt > 0)) delete t.lastFiredAt;
			cleanCompulsion(t);
			if (t.gate !== undefined && typeof t.gate !== "string") delete t.gate;
			if (t.wornHold !== undefined && (typeof t.wornHold?.group !== "string" || typeof t.wornHold?.asset !== "string")) delete t.wornHold;
			if (t.wornHold?.pose !== undefined && typeof t.wornHold.pose !== "string") delete t.wornHold;
			// Delay chains (v1.43.0): a malformed step is dropped, and with it any run past the end.
			if (t.then !== undefined) {
				t.then = Array.isArray(t.then)
					? t.then
							.filter((st: any) => st && typeof st.waitMs === "number" && (st.waitMs > 0 || (st.afterEnd === true && st.waitMs === 0)) && Array.isArray(st.actions))
							.map((st: any) => ({
								waitMs: st.waitMs,
								...(st.afterEnd === true ? { afterEnd: true as const } : {}),
								actions: st.actions.filter((a: unknown) => typeof a === "string"),
								...(typeof st.holdMs === "number" && st.holdMs > 0 ? { holdMs: st.holdMs } : {}),
								...(cleanEndRule(st.until) ? { until: cleanEndRule(st.until) } : {}),
							}))
					: [];
				if (!t.then.length) delete t.then;
			}
			if (t.holdMs !== undefined && !(typeof t.holdMs === "number" && t.holdMs > 0)) delete t.holdMs;
			if (t.until !== undefined) {
				const rule = cleanEndRule(t.until);
				if (rule) t.until = rule;
				else delete t.until;
			}
			if (t.chainKeep !== undefined && t.chainKeep !== true) delete t.chainKeep;
			cleanChoices(t);
			cleanBuilds(t);
			if (t.sharedWith !== undefined) {
				const ok = Array.isArray(t.sharedWith) ? t.sharedWith.filter((s: any) => s && Number.isInteger(s.id) && s.id > 0 && typeof s.name === "string").slice(0, 3) : [];
				if (ok.length && !t.fireOn) t.sharedWith = ok.map((s) => ({ id: s.id, name: s.name.slice(0, 60) }));
				else delete t.sharedWith;
			}
			if (t.chainRun !== undefined) {
				const r: any = t.chainRun;
				const ok = t.then && r && Number.isInteger(r.next) && r.next >= 1 && r.next <= t.then.length && typeof r.leftMs === "number";
				if (!ok) delete t.chainRun;
				else if (r.session !== undefined && typeof r.session !== "number") delete r.session;
				if (ok && r.waiting !== undefined && r.waiting !== true) delete r.waiting;
			}
		}
		// Reactions left behind by a take-over before v1.61.2: they follow their word to its new planter,
		// and one whose word is gone goes too, since nothing else could ever set it off or remove it.
		s.triggers = (s.triggers as Trigger[]).filter((t) => {
			if (!t.gate) return true;
			const word = (s.triggers as Trigger[]).find((p) => p.key === t.gate);
			if (!word) return false;
			t.installedBy = word.installedBy;
			t.installedByName = word.installedByName;
			return true;
		});
	}
	// Anyone with evidence of having been through setup has already met the add-on, so mark the
	// first-run notice as shown for them — otherwise every existing user gets greeted on the next
	// load after this ships. Only a real signal counts: `starterState` is set precisely when
	// someone has taken or waved off the starter offer or finished the wizard.
	if (s.starterState === "done" || s.starterState === "applied") s.welcomeShown = true;
	if (!s.depthGates || typeof s.depthGates !== "object") s.depthGates = {};
	migrateDepthGates(s.depthGates);
	if (!s.chemicalReach || typeof s.chemicalReach !== "object") s.chemicalReach = {};
	if (typeof s.chemicalScope !== "string") s.chemicalScope = "arousal";
	if (s.chemicalLevels !== undefined && (!s.chemicalLevels || typeof s.chemicalLevels !== "object")) delete s.chemicalLevels;
	if (!s.relationshipOverride || typeof s.relationshipOverride !== "object") s.relationshipOverride = {};
	s.trust = Array.isArray(s.trust) ? s.trust.filter((t) => t && typeof t === "object" && typeof t.memberId === "number") : [];
	// No usable date (an edited or broken export): from today, or its decay sum comes out as NaN (v1.106.0).
	for (const t of s.trust) if (!Number.isFinite(t.lastUpdated)) t.lastUpdated = Date.now();
	// Purge any entry for ourselves. Nothing should ever have created one — see the guard in
	// noteConversation — but entries written before that guard was tightened are still in
	// people's saved data, and "how much do I trust me" is noise in every list it appears in.
	if (typeof Player?.MemberNumber === "number") {
		s.trust = s.trust.filter((t) => t.memberId !== Player.MemberNumber);
	}
	// And anyone who has decayed away to nothing. Kept separate from the self purge above
	// because they are different problems: that one is data that should never have existed,
	// this one is data that has simply run out.
	s.trust = s.trust.filter((t) => typeof t.interactions !== "number" || t.interactions > 0);
	// Migrate entries written before trust was stored as a count. The old field held a
	// 0-100 value; convert it back through the curve so existing data survives rather than
	// silently resetting to zero.
	for (const entry of s.trust) {
		// v1.15.1's lastTogether, taken back out in v1.15.2 (DW): drop it from saved data.
		delete (entry as unknown as { lastTogether?: number }).lastTogether;
		const legacy = (entry as unknown as { relationshipTrust?: number }).relationshipTrust;
		if (typeof entry.interactions !== "number" && typeof legacy === "number") {
			entry.interactions = countFromValue(legacy, H_TRUST);
			delete (entry as unknown as { relationshipTrust?: number }).relationshipTrust;
			log(`migrated trust for ${entry.memberName}: value ${legacy} → ${entry.interactions.toFixed(1)} interactions`);
		}
		entry.interactions ??= 0;
		if (entry.lastInteracted !== undefined && typeof entry.lastInteracted !== "number") delete entry.lastInteracted;
	}
	return s;
}

/** A saved copy, brought up to date, or null if it can't be read. */
function readSaved(raw: string): HypnoAddonSettings | null {
	try {
		const parsed = JSON.parse(decompressFromBase64(raw) || "null");
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not a settings save");
		return normaliseSettings(parsed);
	} catch (err) {
		lastLoadError = String(err);
		warn("failed to read a settings save", err);
		return null;
	}
}

function loadSettings(): HypnoAddonSettings {
	const accountRaw = Player?.ExtensionSettings?.[SETTINGS_KEY];
	const haveAccount = typeof accountRaw === "string" && accountRaw.length > 0;

	// Re-read once the account's real data becomes available.
	//
	// This is a data-loss trap, not a nicety. `Player` is a placeholder until login and
	// gets wholesale-replaced then (see CharacterCreatePlayer). If anything reads settings
	// before that, we'd cache localStorage-or-defaults and keep them forever — and the
	// next save would write that stale copy straight over the good server-side data. It
	// bites hardest exactly when localStorage is empty but the account has data: a
	// different browser, cleared site data, or a DIFFERENT BC HOST, since localStorage is
	// per-origin and each mirror BC is served from (bondage-europe.com, bondageeurope.com,
	// bondage-asia.com) is a separate origin from bondageprojects. Every one of them is in the
	// @match list in meta.txt; arriving on a host for the first time is exactly this case.
	if (cached && !cachedFromAccount && haveAccount) {
		log("account settings became available after an early read — reloading");
		cached = null;
	}
	const key = backupKey();
	// The same trap for the backup (v1.66.4): the popup reads settings on the login screen, every time,
	// so without this an account with nothing saved never got as far as its backup.
	if (cached && !cachedFromAccount && cachedKey !== key) cached = null;
	if (cached) return cached;

	cachedFromAccount = haveAccount;
	cachedKey = key;
	if (haveAccount) noteOwnCopy(accountRaw);
	const fromAccount = haveAccount ? readSaved(accountRaw) : null;
	if (fromAccount) return (cached = fromAccount);
	const backupRaw = key ? localStorage.getItem(key) : null;
	const fromBackup = backupRaw ? readSaved(backupRaw) : null;
	if (haveAccount || (backupRaw && !fromBackup)) {
		loadProblem = fromBackup
			? "Your saved ECHS settings were damaged, so the backup on this device was used. Please check your settings."
			: "Your saved ECHS settings were damaged and there is no backup on this device, so ECHS started again from its defaults. If you kept an export, /echs import brings it back.";
	}
	cached = fromBackup ?? defaultSettings();
	return cached;
}

function saveSettings(): void {
	if (!cached) return;
	// Refuse to save before we know which account we are. Saving here would write whatever
	// was loaded from the shared/default state into a real account's data — the corruption
	// path that made two characters share stats.
	const key = backupKey();
	if (!key) {
		log("not saving — no MemberNumber yet, so this could belong to the wrong account");
		return;
	}
	const encoded = compressToBase64(JSON.stringify(cached));
	if (!Player.ExtensionSettings) Player.ExtensionSettings = {};
	Player.ExtensionSettings[SETTINGS_KEY] = encoded;
	// A full browser must not stop the account's copy, which is the one that counts (v1.66.4).
	try {
		localStorage.setItem(key, encoded);
	} catch (err) {
		warn("could not keep the backup on this device; the account still gets it", err);
	}
	syncToAccountSoon();
}

/** One account sync for every save made in this frame (v1.12.9).
 *
 * Each sync is an AccountUpdate carrying the whole settings blob, and BC sends 14 messages per
 * 1.2 s and queues the rest (R134 Server.js, ServerSendRateLimit), behind which chat waits. Several
 * saves in a row are ordinary: a trigger firing saves twice, each face command saves, faded triggers
 * are cleared one save each. The local copies above are still written at once, so every read in
 * this frame sees the change; only the send waits for the frame to finish, and BC's sync reads
 * Player.ExtensionSettings when it runs, so it carries the last state. Nothing in ECHS reloads or
 * logs out straight after a save, so nothing is lost by the wait. */
let accountSyncPending = false;

function syncToAccountSoon(): void {
	if (accountSyncPending) return;
	accountSyncPending = true;
	setTimeout(flushAccountSync, 0);
}

/** Sends the pending account sync now, if there is one. The tests call it to stand in for the timer. */
export function flushAccountSync(): void {
	if (!accountSyncPending) return;
	accountSyncPending = false;
	try {
		noteOwnCopy(Player.ExtensionSettings[SETTINGS_KEY]);
		ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
		warnIfNearlyFull(String(Player.ExtensionSettings[SETTINGS_KEY] ?? "").length);
	} catch (err) {
		warn("could not send ECHS settings to the server; they are kept on this device and go with the next save", err);
	}
}

/** Who was told this login that their settings are nearly too big to save (v1.107.0, DW: a message, once a
 * login; nothing is blocked or deleted). */
let toldNearlyFull: number | null = null;
function warnIfNearlyFull(size: number): void {
	if (size <= SETTINGS_SAFE_SIZE || toldNearlyFull === Player.MemberNumber) return;
	// Outside a room there is no chat to say it in: the next save tries again.
	if (typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return;
	toldNearlyFull = Player.MemberNumber;
	tellPlayer(
		`Your ECHS settings are nearly too big for the game to save (${Math.round(size / 1000)} KB; it stops at about 180). ` +
			"Past that, changes could be lost. To make room, forget triggers or trigger sets you no longer need.",
	);
}

/** The account copies this page loaded or sent, newest last: how a reconnect tells another device's save from
 * an older one of its own. Only what a dropped connection can lose matters, so a few dozen are plenty. */
const ownCopies = new Set<string>();
const OWN_COPIES_KEPT = 50;
function noteOwnCopy(raw: string): void {
	ownCopies.delete(raw);
	ownCopies.add(raw);
	if (ownCopies.size > OWN_COPIES_KEPT) ownCopies.delete(ownCopies.values().next().value!);
}

/** On a reconnect (relog.ts): what the account holds now, against what this page has. A save made somewhere else
 * since is taken over, and true comes back. Otherwise this page's copy stands, and is sent again if the account
 * does not have it: the connection can drop with a save on its way. */
export function takeAccountSave(raw: unknown): boolean {
	const mine = loadSettings();
	const current = Player?.ExtensionSettings?.[SETTINGS_KEY];
	if (raw === current) return false;
	const theirs = typeof raw === "string" && raw && !ownCopies.has(raw) ? readSaved(raw) : null;
	if (!theirs) {
		if (current) syncToAccountSoon();
		return false;
	}
	// What ECHS changed on her here is put back from here, so this page's note of it stays.
	theirs.eyesSaved = mine.eyesSaved ?? theirs.eyesSaved;
	theirs.faceSaved = mine.faceSaved ?? theirs.faceSaved;
	cached = theirs;
	cachedFromAccount = true;
	saveSettings();
	return true;
}

export type WithoutReport = { to: number; name: string; text: string; at: number; beeped?: number };

export function getReportWithout(): ReportWithout {
	return getChoice("reportWithout") as ReportWithout;
}
export function setReportWithout(key: ReportWithout): void {
	setChoice("reportWithout", key);
}
export function getWithoutReports(): WithoutReport[] {
	const list = loadSettings().withoutReports;
	return Array.isArray(list) ? list.map((r) => ({ ...r })) : [];
}
export function setWithoutReports(list: WithoutReport[]): void {
	const s = loadSettings();
	if (list.length) s.withoutReports = list.slice(-20);
	else delete s.withoutReports;
	saveSettings();
}

/** Since when she has used ECHS, counted from her last reset (v1.16.8). A save from before this
 * version has no date: it starts now, and is saved so it stays put. */
export function getUsingSince(): number {
	const s = loadSettings();
	if (typeof s.usingSince !== "number") {
		s.usingSince = Date.now();
		saveSettings();
	}
	return s.usingSince;
}

export function getTrust(memberId: number): TrustEntry | undefined {
	return loadSettings().trust.find((t) => t.memberId === memberId);
}

/** The floor of each tier, for turning a pre-v0.98.0 saved tier name into its number. Spelt out
 * here rather than imported from depth.ts so storage.ts stays a leaf that depth.ts can import;
 * test/depth.mjs checks the two agree. */
export const LEGACY_GATE_TIERS: Record<string, number> = { drifting: 0, yielding: 20, entranced: 40, deep: 60, blank: 80 };

/** Depth gates became numbers in v0.98.0. A stored tier name becomes that tier's floor, so every
 * choice a player made means exactly what it did before; a number is rounded into 0-99; anything
 * else is deleted so the default governs, the skillHonour rule. */
export function migrateDepthGates(gates: Record<string, unknown>): void {
	for (const [key, value] of Object.entries(gates)) {
		const n =
			typeof value === "string" && value in LEGACY_GATE_TIERS
				? LEGACY_GATE_TIERS[value]
				: typeof value === "number" && Number.isFinite(value)
					? Math.min(99, Math.max(0, Math.round(value)))
					: null;
		if (n === null) delete gates[key];
		else gates[key] = n;
	}
}

/** A player's depth override for one feature, or undefined if they have not set one. */
export function getDepthOverride(key: string): number | undefined {
	const value = loadSettings().depthGates[key];
	return typeof value === "number" ? value : undefined;
}

/** Returns what was saved, after rounding and clamping to 0-99. */
export function setDepthOverride(key: string, depth: number): number {
	const n = Number.isFinite(depth) ? Math.min(99, Math.max(0, Math.round(depth))) : 0;
	loadSettings().depthGates[key] = n;
	saveSettings();
	return n;
}

export function clearDepthOverrides(): void {
	const settings = loadSettings();
	settings.depthGates = {};
	saveSettings();
}

export function getChemicalScope(): any {
	return loadSettings().chemicalScope ?? "arousal";
}

/** Sets what counts, each at Medium. The setup wizard's way in; her own dropdowns are below. */
export function setChemicalScope(scope: string): void {
	const settings = loadSettings();
	settings.chemicalScope = scope;
	delete settings.chemicalLevels;
	saveSettings();
}

export type Chemical = "arousal" | "drugs";

/** How strongly arousal or drugs affect her (v1.56.0): off when the scope leaves it out. */
export function getChemicalStrength(which: Chemical): ChemicalStrength {
	const scope = getChemicalScope();
	if (scope !== "both" && scope !== which) return "off";
	const level = loadSettings().chemicalLevels?.[which];
	return level === "low" || level === "high" ? level : "medium";
}

export function setChemicalStrength(which: Chemical, strength: ChemicalStrength): void {
	const other: Chemical = which === "arousal" ? "drugs" : "arousal";
	const otherOn = getChemicalStrength(other) !== "off";
	const settings = loadSettings();
	const on = strength !== "off";
	settings.chemicalScope = on && otherOn ? "both" : on ? which : otherOn ? other : "none";
	const levels = { ...(settings.chemicalLevels ?? {}) };
	if (strength === "low" || strength === "high") levels[which] = strength;
	else delete levels[which];
	if (Object.keys(levels).length) settings.chemicalLevels = levels;
	else delete settings.chemicalLevels;
	saveSettings();
}

export function getTriggerDecayRate(): DecayRate {
	return getChoice("triggerDecay") as DecayRate;
}

export function setTriggerDecayRate(key: DecayRate): void {
	setChoice("triggerDecay", key);
}

/** Write a trigger back after its strength history changed. Kept beside saveTrigger rather
 * than reusing it: saveTrigger REPLACES by phrase, which is right for re-planting and
 * overriding but wrong for updating a record's strength history in place. */
export function updateTriggers(): void {
	saveSettings();
}

/** The saved blob's size in characters, as it is sent to BC (v1.43.0). One message carries all of
 * it, and BC's socket refuses any message past ~180 KB (Bondage-Club-Server maxHttpBufferSize), so
 * a chain that would push it past SETTINGS_SAFE_SIZE is refused rather than risk a save BC drops. */
export function settingsSize(): number {
	return compressToBase64(JSON.stringify(loadSettings())).length;
}
export const SETTINGS_SAFE_SIZE = 120_000;

export function getDecayRate(): DecayRate {
	return getChoice("trustDecay") as DecayRate;
}

export function setDecayRate(key: DecayRate): void {
	setChoice("trustDecay", key);
}

/** Charge an entry for the time since it was last touched.
 *
 * Applied LAZILY, on read, rather than from a timer: there is nothing to schedule, nothing
 * to miss while the game is closed, and it stays correct across reloads on its own. The
 * catch a timer would not have is that the clock must be advanced when it is charged —
 * otherwise every subsequent read bills the same elapsed days again. Hence the write-back,
 * which also only happens once a whole interaction has accrued, so ordinary reads do not
 * touch storage.
 *
 * The write-back is DEFERRED and shared (v1.12.8, Senge 11-18). It used to save on the spot, and
 * the Stats tab and /echs logtrust read every entry at once: a long list left untouched for days
 * sent one AccountUpdate per person in a single frame, each carrying the whole settings blob. BC
 * sends 14 messages per 1.2 s (R134 Server.js, ServerSendRateLimit) and queues the rest, so chat
 * and every click behind them waited, which read as being rate-limited without end. Now the
 * entries change in memory at once and one save follows. Losing that save (a closed tab) loses
 * nothing: the old values and old clock give the same answer next time. */
function applyDecay(entry: TrustEntry | undefined): number {
	if (!entry) return 0;
	const perDay = DECAY_PER_DAY[loadSettings().decayRate] ?? 0;
	if (perDay <= 0 || entry.interactions <= 0) return entry?.interactions ?? 0;
	const days = (Date.now() - entry.lastUpdated) / 86_400_000;
	const lost = days * perDay;
	if (lost < 1) return entry.interactions; // not yet worth a write
	entry.interactions = Math.max(0, entry.interactions - lost);
	entry.lastUpdated = Date.now();
	saveDecaySoon();
	return entry.interactions;
}

let decaySavePending = false;

/** One save for every entry decay charged in this frame. Exported for the tests only. */
export function saveDecaySoon(): void {
	if (decaySavePending) return;
	decaySavePending = true;
	setTimeout(flushDecaySave, 0);
}

/** Runs the pending decay save now, if there is one. The tests call it to stand in for the timer. */
export function flushDecaySave(): void {
	if (!decaySavePending) return;
	decaySavePending = false;
	saveSettings();
}

/** Trust with this person as a 0-100 value, derived from their interaction count. */
export function trustWith(memberId: number): number {
	return valueFromCount(applyDecay(getTrust(memberId)), H_TRUST);
}

/** A name worth storing against a trust entry: not empty, and not the bare "#123456" older code
 * wrote when the character could not be found — storing that over a real name lost it. */
function isRealName(name: string): boolean {
	return !!name && !/^#\d+$/.test(name);
}

/** The stored trust entry for this member, made (at zero) if there is none yet. */
function trustEntryFor(memberId: number, memberName: string): TrustEntry {
	const settings = loadSettings();
	let entry = settings.trust.find((t) => t.memberId === memberId);
	if (!entry) {
		entry = { memberId, memberName, interactions: 0, lastUpdated: Date.now() };
		settings.trust.push(entry);
	}
	return entry;
}

/** Add (or with a negative delta, remove) interactions. The only way trust moves —
 * conversation, the induction accelerator and decay all come through here. */
export function addInteractions(
	memberId: number,
	memberName: string,
	delta: number,
	accountName?: string,
	/** True for a direct interaction (whisper, her name, induction): moves `lastInteracted`. */
	direct: boolean = false,
): TrustEntry {
	const entry = trustEntryFor(memberId, memberName);
	// The time away first: this moves the clock, and the days before it would never be charged (v1.66.4).
	applyDecay(entry);
	entry.interactions = Math.max(0, entry.interactions + delta);
	if (isRealName(memberName)) entry.memberName = memberName;
	if (accountName) entry.accountName = accountName;
	entry.lastUpdated = Date.now();
	if (direct) entry.lastInteracted = entry.lastUpdated;
	saveSettings();
	return entry;
}

/** Set trust to an absolute 0-100 VALUE by back-solving the count it implies. Kept for
 * testing — it's how you get to a given trust level without playing to it. */
export function setTrustValue(memberId: number, memberName: string, value: number): TrustEntry {
	const entry = trustEntryFor(memberId, memberName);
	entry.interactions = countFromValue(value, H_TRUST);
	if (isRealName(memberName)) entry.memberName = memberName;
	entry.lastUpdated = Date.now();
	saveSettings();
	return entry;
}

export function getRelationshipOverride(memberId: number): RelationKind | null {
	const value = loadSettings().relationshipOverride[String(memberId)];
	return value === "friend" || value === "lover" || value === "owner" || value === "none" ? value : null;
}

export function setRelationshipOverride(memberId: number, kind: RelationKind | null): void {
	const settings = loadSettings();
	if (kind === null) delete settings.relationshipOverride[String(memberId)];
	else settings.relationshipOverride[String(memberId)] = kind;
	saveSettings();
}

export function listRelationshipOverrides(): { memberId: number; kind: RelationKind }[] {
	const settings = loadSettings();
	return Object.entries(settings.relationshipOverride).map(([id, kind]) => ({ memberId: Number(id), kind }));
}

export function listTrust(): TrustEntry[] {
	// Filtered as well as purged on load: the purge only runs once the member number is
	// known, and a stale self entry should not show in the meantime.
	const self = Player?.MemberNumber;
	return loadSettings().trust.filter(
		// Someone decayed to nothing is not a relationship, they are a row taking up space.
		// DW's call. The entry is dropped rather than shown at 0.0 — talking again simply
		// creates a fresh one, so nothing is lost by forgetting a person you no longer know.
		(t) => t.memberId !== self && t.interactions > 0,
	);
}

/** Delete a stored relationship outright.
 *
 * The escape hatch that was missing: a junk entry could only be got rid of by resetting
 * everything. Returns whether anything was removed. */
export function forgetTrust(memberId: number): boolean {
	const settings = loadSettings();
	const before = settings.trust.length;
	settings.trust = settings.trust.filter((t) => t.memberId !== memberId);
	if (settings.trust.length === before) return false;
	saveSettings();
	log(`forgot trust entry for ${memberId}`);
	return true;
}

/** Every stored entry INCLUDING the ones listTrust hides, for diagnostics. When a row shows
 * up that should not exist, the first question is what its member number actually is — and a
 * list that has already filtered the answer out cannot say. */
export function listTrustRaw(): TrustEntry[] {
	return loadSettings().trust;
}

/** Subject experience as a 0-100 value. One pool: cooperating and resisting both build it,
 * and the roll decides which direction it points based on the choice made. */
export function experienceValue(): number {
	return valueFromCount(loadSettings().experience, H_EXPERIENCE);
}

export function addExperience(delta: number): number {
	const settings = loadSettings();
	settings.experience = Math.max(0, settings.experience + delta);
	saveSettings();
	return experienceValue();
}

export function setExperienceValue(value: number): number {
	const settings = loadSettings();
	settings.experience = countFromValue(value, H_EXPERIENCE);
	saveSettings();
	return experienceValue();
}

/** Where the current settings actually came from, and what each source holds. Exists
 * because "my data vanished" has too many candidate causes to guess between — account vs
 * localStorage vs a parse failure vs an early read — and each looks identical from the
 * outside. */
export function describeStorage(): string[] {
	// Force the load FIRST. Without this the "loaded from" line below read the flag before
	// the later lines' listTrust() call triggered the account re-read, so it reported the
	// state from before its own diagnostic ran — reliably one step out of date.
	loadSettings();
	const accountRaw = Player?.ExtensionSettings?.[SETTINGS_KEY];
	const key = backupKey();
	const backupRaw = key ? localStorage.getItem(key) : null;
	const summarise = (raw: unknown): string => {
		if (typeof raw !== "string" || !raw) return "absent";
		try {
			const parsed = JSON.parse(decompressFromBase64(raw) || "{}");
			const people = (parsed.trust ?? []).length;
			const total = (parsed.trust ?? []).reduce((s: number, t: any) => s + (t.interactions ?? 0), 0);
			return `${raw.length} chars, ${people} people, ${total.toFixed(1)} interactions, exp ${parsed.experience ?? 0}`;
		} catch (err) {
			return `${raw.length} chars but UNREADABLE (${err})`;
		}
	};
	return [
		`account:      #${Player?.MemberNumber ?? "unknown"} (backup key ${backupKey() ?? "NONE — not saving yet"})`,
		`loaded from: ${cachedFromAccount ? "account (ExtensionSettings)" : "localStorage backup or defaults"}`,
		`account:      ${summarise(accountRaw)}`,
		`localStorage: ${summarise(backupRaw)}`,
		`in memory:    ${listTrust().length} people, exp ${experienceValue().toFixed(1)}`,
		lastLoadError ? `LAST LOAD ERROR: ${lastLoadError}` : "no load errors",
	];
}

// --- Export / import / reset ---------------------------------------------------------
// The compressed blob IS the export format — it's exactly what's stored, so a round trip
// can't lose anything, and there's no second serialiser to drift out of step.

export function exportSettings(): string {
	return compressToBase64(JSON.stringify(loadSettings()));
}

/** Replace everything with a previously exported blob. Validated before it's applied:
 * a bad paste must fail cleanly rather than half-import and leave a mess. */
export function importSettings(blob: string): { ok: boolean; message: string } {
	// /echs export is shown as "[blob]" and wraps over lines, so a copied line can bring those along.
	// None of them can be part of a blob.
	const trimmed = (blob ?? "").replace(/[\s[\]]/g, "");
	if (!trimmed) return { ok: false, message: "nothing to import" };
	// v1.27.0 (DW): with her safeword off, only her owner or a full keyholder brings it back. An import
	// would replace it, so it is refused. /echs reset confirm still works.
	if (loadSettings().safewordOff) return { ok: false, message: "your safeword is off, and an import would turn it back on. Only your BC owner or a full keyholder can do that (or /echs reset confirm)" };
	let parsed: any;
	try {
		const json = decompressFromBase64(trimmed);
		if (!json) return { ok: false, message: "not a valid export (could not decompress)" };
		parsed = JSON.parse(json);
	} catch (err) {
		return { ok: false, message: `not a valid export (${err})` };
	}
	if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.trust)) {
		return { ok: false, message: "not a valid export (missing trust data)" };
	}
	// What her eyes and face were before ECHS changed them is about her now, never about the backup.
	const { eyesSaved, faceSaved } = loadSettings();
	parsed.eyesSaved = eyesSaved;
	parsed.faceSaved = faceSaved;
	try {
		cached = normaliseSettings(parsed as HypnoAddonSettings);
	} catch (err) {
		return { ok: false, message: `not a valid export (${err})` };
	}
	cachedFromAccount = true;
	saveSettings();
	return {
		ok: true,
		message: `imported ${listTrust().length} people, experience ${experienceValue().toFixed(1)}`,
	};
}

/** Back to factory defaults for this account. Trust, experience and every toggle — and any
 * trance that was running, because a subject who typed "wipe everything" must not be left
 * frozen by the command that told her it had. */
export function resetSettings(): string {
	// Stop BEFORE the wipe. The teardown reads the live session rather than the settings, but
	// it also has to know what it is ending in order to say so, and it clears the recovery key
	// — which lives in its own localStorage entry, so wiping ExtensionSettings cannot reach it.
	let ended: "trance" | "induction" | null = null;
	let stopFailed = false;
	try {
		ended = stopForReset();
	} catch (err) {
		// Reported rather than swallowed: a reset that quietly skipped the teardown is the bug.
		stopFailed = true;
		warn("reset: could not end the session:", err);
	}
	cached = defaultSettings();
	cachedFromAccount = true;
	saveSettings();
	if (stopFailed) {
		return "Settings reset to defaults — but the trance could not be ended. Use /echs safeword.";
	}
	// Release first, wipe second, in the wording as well as the order: the release is the half
	// she needs to trust immediately.
	if (ended === "trance") return "Trance ended and every effect released. Settings reset to defaults.";
	if (ended === "induction") return "Induction stopped and every effect released. Settings reset to defaults.";
	return "settings reset to defaults";
}

export function getFeatures(): FeatureToggles {
	return loadSettings().features;
}

export function setFeature(key: keyof FeatureToggles, value: boolean): void {
	loadSettings().features[key] = value;
	saveSettings();
}

/** The stored experience COUNT, not the derived value. Shown on the Stats tab alongside
 * the value so the pace is legible — 1.25 per session says more about speed than "4.8". */
export function rawExperience(): number {
	return loadSettings().experience;
}

// --- Triggers ------------------------------------------------------------------------

export function listTriggers(): Trigger[] {
	return loadSettings().triggers;
}

/** Store a trigger, replacing any existing one with the SAME KEY (for a phrase trigger, the
 * same phrase). A phrase is unique per
 * subject (the uniqueness decision in design.md), so at most one record can hold a given word.
 * De-dupe is on the phrase alone — NOT phrase+installer, which is what used to let two people
 * coexist on one word: an override by a different hypnotist must replace the record, not sit
 * beside it. Whether an override is *allowed* is decided upstream in trigger-record.ts; by the time a
 * trigger reaches here, it has been. */
export function saveTrigger(trigger: Trigger): void {
	saveTriggers([trigger]);
}

/** Store several as one change (a word and its reactions). With `maxSize`, all or nothing: when the
 * settings would come out bigger than that, nothing changes, so a trigger that would have been
 * replaced is still there, and the answer is false. */
export function saveTriggers(added: Trigger[], maxSize = Infinity): boolean {
	const settings = loadSettings();
	const before = settings.triggers;
	for (const trigger of added) {
		// A record built without a key is a phrase trigger; say so here too, not only in normalise,
		// or a key-less save would match every other key-less record and delete them all.
		if (!trigger.key) trigger.key = trigger.phrase;
		// A replaced trigger takes its reactions with it (v1.16.13): they belonged to the old one.
		const replaced = settings.triggers.find((t) => t.key === trigger.key);
		settings.triggers = [...settings.triggers.filter((t) => t.key !== trigger.key && !(replaced && isReactionOf(t, replaced))), trigger];
	}
	if (maxSize !== Infinity && settingsSize() > maxSize) {
		settings.triggers = before;
		return false;
	}
	saveSettings();
	return true;
}

/** Someone else is this trigger's planter now, and its reactions' (v1.61.2: they used to stay behind,
 * where nothing could set them off or remove them). */
export function reassignTrigger(trigger: Trigger, member: number, name: string): void {
	for (const t of [...listTriggers().filter((r) => isReactionOf(r, trigger)), trigger]) {
		t.installedBy = member;
		t.installedByName = name;
	}
	// Whom the old planter shared it with was theirs to choose (v1.84.0); the new planter starts clean.
	delete trigger.sharedWith;
	saveSettings();
}

/** Is `t` a reaction belonging to `parent` (v1.16.13)? */
export function isReactionOf(t: Trigger, parent: Trigger): boolean {
	return !!t.gate && t.gate === parent.key && t.installedBy === parent.installedBy && t.key !== parent.key;
}

/** Remove by key. Returns how many went. */
export function forgetTrigger(key: string): number {
	const settings = loadSettings();
	const before = settings.triggers.length;
	// Its reactions go with it (v1.16.13).
	const gone = settings.triggers.filter((t) => t.key === key);
	settings.triggers = settings.triggers.filter((t) => t.key !== key && !gone.some((g) => isReactionOf(t, g)));
	saveSettings();
	return before - settings.triggers.length;
}

export function forgetAllTriggers(): number {
	const settings = loadSettings();
	const count = settings.triggers.length;
	settings.triggers = [];
	saveSettings();
	return count;
}

export function getTriggerScope(): TriggerScope {
	return getChoice("triggerScope") as TriggerScope;
}

export function setTriggerScope(key: TriggerScope): void {
	setChoice("triggerScope", key);
}

/** The subject's own attempt limit. Read live at every point that needs it rather than
 * captured once — changing it mid-session should take effect on the next roll, not the next
 * login, and the subject is the only authority on it. */
export function getMaxAttempts(): number {
	return Number(getChoice("maxAttempts"));
}

/** The subject's honour rung — the code default when they have never chosen. */
export function getSkillHonour(): string {
	return getChoice("skillHonour");
}

/** First-launch starter state: "new" until the subject either takes the offer or waves it off. */
export function getStarterState(): "new" | "applied" | "done" {
	const s = loadSettings().starterState;
	return s === "applied" || s === "done" ? s : "new";
}
export function setStarterState(state: "new" | "applied" | "done"): void {
	// "new" is the ABSENCE of a choice, so it is stored as absence — the same sparse pattern as
	// every other reversible default here.
	if (state === "new") delete loadSettings().starterState;
	else loadSettings().starterState = state;
	saveSettings();
}

/** Has the one-per-install first-run notice already been shown (or back-filled true for an
 * already-configured user)? */
export function wasWelcomeShown(): boolean {
	return loadSettings().welcomeShown === true;
}
export function markWelcomeShown(): void {
	loadSettings().welcomeShown = true;
	saveSettings();
}
export function getLastSeenVersion(): string | undefined {
	const v = loadSettings().lastSeenVersion;
	return typeof v === "string" && /^\d+(\.\d+)*$/.test(v) ? v : undefined;
}
export function setLastSeenVersion(version: string): void {
	loadSettings().lastSeenVersion = version;
	saveSettings();
}


/** True if the subject has granted any hypnotist-actionable permission — i.e. the add-on can
 * actually do something. `hypnoEnabled` is deliberately NOT counted: "enabled but nothing
 * granted" is the same silence as a fresh install, and the first-run notice fires for both. */
export function hasAnyPermissionGranted(): boolean {
	const f = loadSettings().features;
	return PERMISSION_KEYS.some((k) => f[k] === true);
}
// --- The deepest "sink deeper" goes (v0.95.0, DW 2026-09-26) -----------------------------
//
// In-session deepening moves her up one tier at a time; this is her own ceiling on it, for every
// hypnotist alike. It limits DEEPENING only: an induction still lands wherever its roll puts it, as
// it always has. Default Entranced (DW): deepening works out of the box but going to Deep or Blank
// this way is hers to open. "never" turns deepening off. Tier keys are spelt out here rather than
// imported from depth.ts, which imports this module.
export function getDeepestTier(): string {
	return getChoice("deepestTier");
}
export function setDeepestTier(key: string): void {
	setChoice("deepestTier", key);
}

// --- Auto-stance, being away, and toy mode (v0.97.0, trust.md §12, DW 2026-09-27) ------------
//
// Auto-stance answers the induction box for her: Agree, Ignore or Fight without being asked, and
// the hypnotist is never told which. "When I'm away" says what happens to that answer, and to toy
// mode, after ten minutes with no input from her: refused outright (the AFK backstop in
// declared-skill-proposal.md §6), treated as Ignore, or kept. Toy mode skips the roll altogether
// for the people she chooses: it lands at her "sink deeper" ceiling.
/** v0.97.0-v0.97.2's keys, only ever saved by testers on the branch. Friends has had its own
 * rung since v1.8.0. */
const OLD_TOY_SCOPES: Record<string, TriggerScope> = { lover: "lovers", friend: "friends", anyone: "everyone" };

export function getDefaultStance(): string {
	return getChoice("defaultStance");
}
export function setDefaultStance(key: string): void {
	setChoice("defaultStance", key);
}
export function getAwayStance(): string {
	return getChoice("awayStance");
}
export function setAwayStance(key: string): void {
	setChoice("awayStance", key);
}

export function getInductionSeconds(): number {
	const v = loadSettings().inductionSeconds;
	return typeof v === "number" && Number.isFinite(v)
		? Math.max(MIN_INDUCTION_SECONDS, Math.min(DEFAULT_INDUCTION_SECONDS, Math.round(v)))
		: DEFAULT_INDUCTION_SECONDS;
}
/** Clamped into 10-60 rather than refused, as the trigger duration is. Returns what was saved. */
export function setInductionSeconds(seconds: number): number {
	const value = Number.isFinite(seconds) ? Math.max(MIN_INDUCTION_SECONDS, Math.min(DEFAULT_INDUCTION_SECONDS, Math.round(seconds))) : DEFAULT_INDUCTION_SECONDS;
	const s = loadSettings();
	if (value === DEFAULT_INDUCTION_SECONDS) delete s.inductionSeconds;
	else s.inductionSeconds = value;
	saveSettings();
	return value;
}

export function getToyMode(): boolean {
	return loadSettings().toyMode === true;
}
export function setToyMode(on: boolean): void {
	loadSettings().toyMode = on;
	saveSettings();
}
export function getToyScope(): TriggerScope {
	return getChoice("toyScope") as TriggerScope;
}
export function setToyScope(key: string): void {
	setChoice("toyScope", key);
}
export function getLastingFor(): TriggerScope {
	return getChoice("lastingFor") as TriggerScope;
}
export function setLastingFor(key: string): void {
	setChoice("lastingFor", key);
}


// --- The command pulse's colour (v1.4.0) --------------------------------------------------------
export const DEFAULT_PULSE_CUSTOM = "#FF69B4";

/** v1.10.0's choices that v1.10.1 dropped (DW: no Daydream, one Hearts). Pink hearts becomes Hearts;
 * Daydream has no near match, so it goes back to Unchanged. */
const OLD_TRANCE_EYES: Record<string, string> = { HeartPink: "Heart" };
export type EyesSaved = {
	at: number;
	eyes: Partial<Record<"Eyes" | "Eyes2", { color: unknown; expression: string | null; setColor?: string[]; setExpression?: string }>>;
	/** Her eye shadow before the spiral eyes hid it. Faded (v1.10.1): its opacity before, null if none
	 * was set. Taken off (v1.10.2, for a shadow BC will not fade all the way, such as Wings): the item
	 * as it was, to put back exactly. */
	shadow?: { opacity?: unknown; removed?: { name: string; color: unknown; property: unknown; craft: unknown; difficulty: unknown } };
};
export function getTranceEyes(): string {
	return getChoice("tranceEyes");
}
export function setTranceEyes(key: string): void {
	setChoice("tranceEyes", key);
}
export function getTranceEyeColor(): string {
	return getChoice("tranceEyeColor");
}
export function setTranceEyeColor(key: string): void {
	setChoice("tranceEyeColor", key);
}
export function getEyesSaved(): EyesSaved | undefined {
	return loadSettings().eyesSaved;
}
export function setEyesSaved(saved: EyesSaved | undefined): void {
	const s = loadSettings();
	if (saved) s.eyesSaved = saved;
	else delete s.eyesSaved;
	saveSettings();
}

/** Her face before spoken face commands (v1.11.0, face.ts): per group, what it was and what we set. */
export type FaceSaved = {
	at: number;
	groups: Partial<Record<"Eyes" | "Mouth" | "Blush" | "Eyebrows" | "Fluids", { was: string | null; set: string }>>;
};
export function getFaceSaved(): FaceSaved | undefined {
	return loadSettings().faceSaved;
}
export function setFaceSaved(saved: FaceSaved | undefined): void {
	const s = loadSettings();
	if (saved && Object.keys(saved.groups).length) s.faceSaved = saved;
	else delete s.faceSaved;
	saveSettings();
}

/** The spiral's strengths (v1.9.1). Their opacities are screen-effects.ts's SPIRAL_ALPHAS. */
export const SPIRAL_STRENGTHS = ["light", "medium", "heavy"];
export function getScreenEffect(): string {
	const s = loadSettings();
	if (!s.features.tranceScreenFade) return "none";
	return s.spiralStrength && SPIRAL_STRENGTHS.includes(s.spiralStrength) ? s.spiralStrength : "fade";
}
/** The spiral strength to draw, or "" for the plain fade (or none). */
export function getSpiralStrength(): string {
	const e = getScreenEffect();
	return SPIRAL_STRENGTHS.includes(e) ? e : "";
}
export function setScreenEffect(key: string): void {
	if (!settingAllows(settingOf("screenEffect"), key)) return;
	const s = loadSettings();
	s.features.tranceScreenFade = key !== "none";
	if (SPIRAL_STRENGTHS.includes(key)) s.spiralStrength = key;
	else delete s.spiralStrength;
	saveSettings();
}

export function getEchsIconSpot(): string {
	return getChoice("echsIconSpot");
}
export function setEchsIconSpot(key: string): void {
	setChoice("echsIconSpot", key);
}

/** The ECHS popup (job4.md). A display choice for the viewer alone, so no lock applies to it. */
export function getPopupEnabled(): boolean {
	return loadSettings().popupOff !== true;
}
export function setPopupEnabled(on: boolean): void {
	const s = loadSettings();
	if (on) delete s.popupOff;
	else s.popupOff = true;
	saveSettings();
}
/** The popup's whisper switch (v1.99.0): how a line to someone is typed. */
export function getPopupWhisper(): boolean {
	return loadSettings().popupWhisper === true;
}
export function setPopupWhisper(on: boolean): void {
	const s = loadSettings();
	if (on) s.popupWhisper = true;
	else delete s.popupWhisper;
	saveSettings();
}
export type PopupSpot = "window" | "launcher";
export function getPopupPos(which: PopupSpot): { x: number; y: number } | null {
	const p = which === "window" ? loadSettings().popupPos : loadSettings().popupLauncherPos;
	return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null;
}
export function setPopupPos(which: PopupSpot, x: number, y: number): void {
	const s = loadSettings();
	const p = { x: Math.round(x), y: Math.round(y) };
	if (which === "window") s.popupPos = p;
	else s.popupLauncherPos = p;
	saveSettings();
}
/** A line kept at the top of the Suggestions tab (v1.90.0): its popup id and the wording clicked. */
export type QuickLine = { id: string; phrase: string };
const QUICK_MAX = 12;
/** The last 9 (v1.96.1, DW: "keep the last 9 recent"; was 5). */
export const RECENT_MAX = 9;
function quickList(v: unknown): QuickLine[] {
	return Array.isArray(v) ? v.filter((q) => q && typeof q.id === "string" && typeof q.phrase === "string") : [];
}
export function getPopupPins(): QuickLine[] {
	return quickList(loadSettings().popupPins);
}
/** Pin or unpin a line. Returns whether it is pinned now. At most 12; the oldest pin goes first. */
export function togglePopupPin(line: QuickLine): boolean {
	const s = loadSettings();
	const pins = quickList(s.popupPins);
	const at = pins.findIndex((p) => p.id === line.id && p.phrase === line.phrase);
	if (at >= 0) pins.splice(at, 1);
	else pins.push({ id: line.id, phrase: line.phrase });
	s.popupPins = pins.slice(-QUICK_MAX);
	saveSettings();
	return at < 0;
}
export function getPopupRecent(): QuickLine[] {
	return quickList(loadSettings().popupRecent);
}
/** A line was clicked on the Suggestions tab: it goes to the front of the recent lines. */
export function notePopupRecent(line: QuickLine): void {
	const s = loadSettings();
	const recent = quickList(s.popupRecent).filter((r) => !(r.id === line.id && r.phrase === line.phrase));
	s.popupRecent = [{ id: line.id, phrase: line.phrase }, ...recent].slice(0, RECENT_MAX);
	saveSettings();
}

/** The popup window's size after the player resized it (v1.13.2), or null for the default. */
export function getPopupSize(): { w: number; h: number } | null {
	const z = loadSettings().popupSize;
	return z && Number.isFinite(z.w) && Number.isFinite(z.h) && z.w > 0 && z.h > 0 ? z : null;
}
export function setPopupSize(size: { w: number; h: number } | null): void {
	const s = loadSettings();
	if (size) s.popupSize = { w: Math.round(size.w), h: Math.round(size.h) };
	else delete s.popupSize;
	saveSettings();
}

// --- Keyholders (v1.14.0, job5.md) ------------------------------------------------------------
// Who may change her settings remotely, and how far. Her BC owner counts only while ownerMode is set.
// Sparse: absent = nobody.
//
// LEVELS (v1.16.0, job6.md §1, DW 2026-11-22). Three replace v1.14's two: minimal may only switch
// things off; moderate may also shape the trance (Trance Defaults, Awareness, the look of it, the
// induction's pace and how deep "sink deeper" goes); full may do everything. Saved "take" reads as
// minimal and "grant" as MODERATE (DW: full grows a lot, so a subject gives it again on purpose).
export type KeyMode = "minimal" | "moderate" | "full";
export type NamedKeyholder = { id: number; name: string; mode: KeyMode };
export type RemoteChange = { at: number; by: number; byName: string; what: string };
export type KeyLockState = { by: number; byName: string; at: number; seenAt: number };
/** Which keyholder lock: her settings (job6.md §5), or who holds her keys (v1.16.3). */
export type LockKind = "settings" | "keys";
const lockField = (kind: LockKind): "keyLock" | "keysLock" => (kind === "settings" ? "keyLock" : "keysLock");
const MAX_KEYHOLDERS = 10;
const MAX_REMOTE_LOG = 20;
export const KEY_LEVELS: readonly KeyMode[] = ["minimal", "moderate", "full"];
/** A saved or typed level, v1.14's words included; null for anything else. */
export function toKeyMode(m: unknown): KeyMode | null {
	if (m === "minimal" || m === "moderate" || m === "full") return m;
	if (m === "take") return "minimal";
	if (m === "grant") return "moderate";
	return null;
}
/** 0, 1, 2: minimal < moderate < full. */
export function keyRank(m: KeyMode): number {
	return KEY_LEVELS.indexOf(m);
}

export function getOwnerKeyMode(): KeyMode | null {
	return toKeyMode(loadSettings().keyholders?.owner);
}
export function setOwnerKeyMode(mode: KeyMode | null): void {
	const s = loadSettings();
	const k = { ...(s.keyholders ?? {}) };
	if (mode) k.owner = mode;
	else delete k.owner;
	s.keyholders = k;
	saveSettings();
}
export function listKeyholders(): NamedKeyholder[] {
	const named = loadSettings().keyholders?.named;
	if (!Array.isArray(named)) return [];
	return named
		.filter((k: any) => k && Number.isInteger(k.id) && k.id > 0 && toKeyMode(k.mode))
		.slice(0, MAX_KEYHOLDERS)
		.map((k: any) => ({ id: k.id, name: typeof k.name === "string" ? k.name.slice(0, 60) : `#${k.id}`, mode: toKeyMode(k.mode)! }));
}
/** Adds or updates one. Returns false when the list is full. */
export function setKeyholder(id: number, name: string, mode: KeyMode): boolean {
	const list = listKeyholders().filter((k) => k.id !== id);
	if (list.length >= MAX_KEYHOLDERS) return false;
	const s = loadSettings();
	s.keyholders = { ...(s.keyholders ?? {}), named: [...list, { id, name: name.slice(0, 60), mode }] };
	saveSettings();
	return true;
}
export function removeKeyholder(id: number): boolean {
	const list = listKeyholders();
	if (!list.some((k) => k.id === id)) return false;
	const s = loadSettings();
	s.keyholders = { ...(s.keyholders ?? {}), named: list.filter((k) => k.id !== id) };
	saveSettings();
	return true;
}
// --- Per-person access (v1.17.0, DW 2026-11-26) ---------------------------------------------------
// ECHS's own list, beside BC's blacklist (which blocks far more than hypnosis). Blocked: nobody on it
// may hypnotize her, command her, plant in her or set off anything planted; it wins over every other
// setting, toy mode and Extreme included. Toy: toy mode for them even when her toy mode is off or
// "Toy mode is for" leaves them out. Everyone not listed is Normal: her other settings decide.

export type AccessLevel = "blocked" | "normal" | "toy";
export type AccessEntry = { id: number; name: string; level: "blocked" | "toy"; at: number };
export const ACCESS_LEVELS: readonly AccessLevel[] = ["blocked", "normal", "toy"];
/** Kept small: settings sync to the server, and a keyholder's snapshot carries the list. */
export const MAX_ACCESS = 40;

export function toAccessLevel(v: unknown): AccessLevel | null {
	return v === "blocked" || v === "normal" || v === "toy" ? v : null;
}
export function listAccess(): AccessEntry[] {
	const list = loadSettings().access;
	if (!Array.isArray(list)) return [];
	return list
		.filter((e: any) => e && Number.isInteger(e.id) && e.id > 0 && (e.level === "blocked" || e.level === "toy"))
		.slice(0, MAX_ACCESS)
		.map((e: any) => ({ id: e.id, name: typeof e.name === "string" ? e.name.slice(0, 40) : `#${e.id}`, level: e.level, at: Number.isFinite(e.at) ? e.at : 0 }));
}
/** This member's level: Normal unless she has listed them. */
export function accessLevelOf(id: number): AccessLevel {
	return listAccess().find((e) => e.id === id)?.level ?? "normal";
}
/** Sets one; Normal takes them off the list. Returns false when the list is full. */
export function setAccessLevel(id: number, name: string, level: AccessLevel, now: number = Date.now()): boolean {
	const rest = listAccess().filter((e) => e.id !== id);
	if (level !== "normal" && rest.length >= MAX_ACCESS) return false;
	const s = loadSettings();
	s.access = level === "normal" ? rest : [...rest, { id, name: name.slice(0, 40), level, at: now }];
	saveSettings();
	return true;
}

export function listRemoteChanges(): RemoteChange[] {
	const log = loadSettings().remoteLog;
	return Array.isArray(log) ? log.filter((e: any) => e && Number.isFinite(e.at) && typeof e.what === "string").slice(-MAX_REMOTE_LOG) : [];
}
export function noteRemoteChange(change: RemoteChange): void {
	const s = loadSettings();
	s.remoteLog = [...listRemoteChanges(), change].slice(-MAX_REMOTE_LOG);
	saveSettings();
}

export function getPulseColor(): string {
	return getChoice("pulseColor");
}
export function setPulseColor(key: string): void {
	setChoice("pulseColor", key);
}

/** A hex code in the forms BC uses, as "#RRGGBB", or null if it isn't one. R132 CommonIsColor takes
 * #RGB and #RRGGBB, and with allowAlpha up to 8 digits, which is what BC's colour picker copies when an
 * item has opacity. So a code copied from there works: its alpha is dropped, as the pulse sets its own
 * strength. Its own check rather than BC's so storage needs no game global. The # may be left off. */
export function parsePulseHex(value: string): string | null {
	const m = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec((value ?? "").trim());
	if (!m) return null;
	const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1].slice(0, 6);
	return `#${hex.toUpperCase()}`;
}

export function getPulseCustom(): string {
	return loadSettings().pulseCustom ?? DEFAULT_PULSE_CUSTOM;
}

/** Save a typed code. Returns what was saved, or null if it was refused and nothing changed. */
export function setPulseCustom(value: string): string | null {
	const hex = parsePulseHex(value);
	if (!hex) return null;
	loadSettings().pulseCustom = hex;
	saveSettings();
	return hex;
}

/** The pulse's colour as "r, g, b", for the canvas. */
export function getPulseRgb(): string {
	const key = getPulseColor();
	if (key !== "custom") return (PULSE_COLORS.find((c) => c.key === key) ?? PULSE_COLORS[0]).rgb;
	const hex = getPulseCustom().slice(1);
	return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ");
}

// --- A hypnotist's notes on what they planted (v1.4.0) -------------------------------------------
export interface PlantedEntry {
	/** The trigger word; empty for a compulsion, which has `when` instead. */
	word: string;
	when: string;
	does: string[];
	/** In words, never the number: a hypnotist only ever gets the band. */
	strength: string;
	once: boolean;
	holding: boolean;
	/** v1.77.0: "2 of 3 uses left", for a trigger that works N times. */
	uses?: string;
}
export interface PlantedNote {
	name: string;
	updatedAt: number;
	triggers: PlantedEntry[];
}
/** Notes on this many subjects at most; the longest unseen goes first. */
const MAX_PLANTED_SUBJECTS = 50;

export function listPlantedNotes(): Record<string, PlantedNote> {
	return loadSettings().plantedNotes ?? {};
}
/** Replace what we know about one subject. Nothing planted any more means no note at all. */
export function savePlantedNote(subject: number, note: PlantedNote | null): void {
	const settings = loadSettings();
	const notes = { ...(settings.plantedNotes ?? {}) };
	if (note) notes[subject] = note;
	else delete notes[subject];
	const oldestFirst = Object.keys(notes).sort((a, b) => notes[a].updatedAt - notes[b].updatedAt);
	while (oldestFirst.length > MAX_PLANTED_SUBJECTS) delete notes[oldestFirst.shift()!];
	settings.plantedNotes = notes;
	saveSettings();
}

// --- The Extreme progressive lock (v0.99.0, job2.md §4 and §5) ---------------------------------
export const EXTREME_TRIAL_DAYS = 7;
export const EXTREME_MONTH_DAYS = 30;

export interface ExtremeLock {
	until: number;
	stage: "trial" | "month";
}

/** The lock, if one is set — running, or run out and waiting for the player's answer. */
export function getExtremeLock(): ExtremeLock | null {
	const s = loadSettings();
	return typeof s.extremeLockUntil === "number" ? { until: s.extremeLockUntil, stage: s.extremeLockStage ?? "trial" } : null;
}

export function startExtremeLock(stage: "trial" | "month", now: number = Date.now()): ExtremeLock {
	const s = loadSettings();
	s.extremeLockUntil = now + (stage === "trial" ? EXTREME_TRIAL_DAYS : EXTREME_MONTH_DAYS) * 86_400_000;
	s.extremeLockStage = stage;
	saveSettings();
	return { until: s.extremeLockUntil, stage };
}

export function clearExtremeLock(): void {
	const s = loadSettings();
	delete s.extremeLockUntil;
	delete s.extremeLockStage;
	saveSettings();
}

/** Extend the Extreme lock (v1.16.3, job6.md §6): 30 more days from when it would end (or from now,
 * if it has run out), as a 30-day period. */
export function extendExtremeLock(now: number = Date.now()): ExtremeLock {
	const s = loadSettings();
	const from = typeof s.extremeLockUntil === "number" && s.extremeLockUntil > now ? s.extremeLockUntil : now;
	s.extremeLockUntil = from + EXTREME_MONTH_DAYS * 86_400_000;
	s.extremeLockStage = "month";
	saveSettings();
	return { until: s.extremeLockUntil, stage: "month" };
}

/** A keyholder lock, or null. A malformed one (hand-edited, or from a bad import) reads as none. */
export function getKeyLock(kind: LockKind = "settings"): KeyLockState | null {
	const l = loadSettings()[lockField(kind)];
	if (!l || typeof l.by !== "number" || typeof l.seenAt !== "number" || typeof l.at !== "number") return null;
	return { by: l.by, byName: typeof l.byName === "string" ? l.byName.slice(0, 60) : `#${l.by}`, at: l.at, seenAt: l.seenAt };
}
export function setKeyLock(by: number, byName: string, now: number = Date.now(), kind: LockKind = "settings"): void {
	loadSettings()[lockField(kind)] = { by, byName, at: now, seenAt: now };
	saveSettings();
}
/** The locking keyholder was in a room with her. */
export function touchKeyLock(now: number = Date.now(), kind: LockKind = "settings"): void {
	const l = loadSettings()[lockField(kind)];
	if (!l) return;
	l.seenAt = now;
	saveSettings();
}
export function clearKeyLock(kind: LockKind = "settings"): void {
	delete loadSettings()[lockField(kind)];
	saveSettings();
}

export function setSkillHonour(key: string): void {
	setChoice("skillHonour", key);
}

/** The player's own derived skill, 0-100, and the count that feeds it. Mirrors experience
 * exactly, through the same curve — the comment on `skill` says why. */
export function addSkill(delta: number): number {
	const settings = loadSettings();
	settings.skill = Math.max(0, settings.skill + delta);
	saveSettings();
	return skillValue();
}
export function skillValue(): number {
	return valueFromCount(loadSettings().skill, H_EXPERIENCE);
}
export function skillCount(): number {
	return loadSettings().skill;
}

/** Clamped to the allowed set rather than rejected: the only caller is a button that cycles
 * through that set, so a value outside it is a bug here and not a player's typo. */
export function setMaxAttempts(limit: number): number {
	return Number(setChoice("maxAttempts", String(ATTEMPT_LIMITS.includes(limit) ? limit : DEFAULT_MAX_ATTEMPTS)));
}



export function getDropMode(): DropMode {
	return getChoice("dropTriggers") as DropMode;
}

export function setDropMode(key: DropMode): void {
	setChoice("dropTriggers", key);
}


export function getTriggerView(): TriggerView {
	return getChoice("triggerView") as TriggerView;
}

export function setTriggerView(key: TriggerView): void {
	setChoice("triggerView", key);
}

export function getTriggerLifespan(): number {
	return Number(getChoice("triggerLifespan"));
}

export function setTriggerLifespan(minutes: number): number {
	return Number(setChoice("triggerLifespan", String(minutes)));
}

export function getTriggerDuration(): number {
	return loadSettings().triggerDurationMinutes;
}

/** Clamped rather than validated at the edges: a number box can be typed into, and a
 * negative or absurd duration should land somewhere sane rather than be rejected. */
export function setTriggerDuration(minutes: number): number {
	const value = Number.isFinite(minutes) ? Math.max(0, Math.min(1440, Math.round(minutes))) : 5;
	loadSettings().triggerDurationMinutes = value;
	saveSettings();
	return value;
}

// --- Trigger sets (v1.26.0, trigger-sets.ts) ------------------------------------------------------
// A hypnotist's named lists of planting lines, and the subject's choice of what happens when someone
// plants one in her. The lines are words only: planting a set is the same as typing them (rule 1).

/** One trigger in a set: its planting lines, her name taken out, "{me}" for the planter's own. */
export interface SetTrigger {
	label: string;
	lines: string[];
}
export interface TriggerSet {
	name: string;
	triggers: SetTrigger[];
	madeAt: number;
	/** Who taught it (v1.28.0), by name; absent for one she recorded herself. */
	from?: string;
	/** A routine (v1.78.0, routine.ts): `lines` said in order, waits included; `triggers` is empty. */
	routine?: true;
	lines?: string[];
}
/** DW 2026-11-28: ten triggers a set, about 40 lines. */
export const MAX_SET_TRIGGERS = 10;
export const MAX_SET_TRIGGER_LINES = 16;
export const MAX_SET_LINE_LENGTH = 400;
export const MAX_SET_NAME_LENGTH = 40;
export const MAX_TRIGGER_SETS = 30;

const setText = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Cleaned and capped: sets travel between players (PR 2) and come back from imports. */
export function cleanTriggerSets(raw: unknown): TriggerSet[] {
	if (!Array.isArray(raw)) return [];
	const out: TriggerSet[] = [];
	for (const s of raw) {
		const set = cleanTriggerSet(s);
		if (set && !out.some((o) => o.name.toLowerCase() === set.name.toLowerCase())) out.push(set);
		if (out.length >= MAX_TRIGGER_SETS) break;
	}
	return out;
}

export function cleanTriggerSet(s: any): TriggerSet | null {
	if (!s || typeof s !== "object") return null;
	const name = setText(s.name, MAX_SET_NAME_LENGTH);
	if (!name) return null;
	const from = setText(s.from, 60);
	const madeAt = typeof s.madeAt === "number" && s.madeAt > 0 ? s.madeAt : Date.now();
	if (s.routine === true) {
		const lines = trimRoutine((Array.isArray(s.lines) ? s.lines : []).map((l: unknown) => setText(l, MAX_SET_LINE_LENGTH)).filter(Boolean).slice(0, MAX_ROUTINE_LINES));
		if (!spokenCount(lines)) return null;
		return { name, triggers: [], madeAt, routine: true, lines, ...(from ? { from } : {}) };
	}
	const triggers: SetTrigger[] = (Array.isArray(s.triggers) ? s.triggers : [])
		.slice(0, MAX_SET_TRIGGERS)
		.map((t: any) => ({
			label: setText(t?.label, 100),
			lines: (Array.isArray(t?.lines) ? t.lines : []).map((l: unknown) => setText(l, MAX_SET_LINE_LENGTH)).filter(Boolean).slice(0, MAX_SET_TRIGGER_LINES),
		}))
		.filter((t: SetTrigger) => t.lines.length > 0);
	if (!triggers.length) return null;
	return { name, triggers, madeAt, ...(from ? { from } : {}) };
}

/** A trigger you finished planting, in the words you said (v1.72.0; DW 2026-12-18, job17 8b part 3): kept so it
 * can go into a set later. Only ever words: nothing here says what is planted in her (rule 1). */
export interface RememberedTrigger {
	subject: number;
	subjectName: string;
	label: string;
	lines: string[];
	at: number;
}
/** DW 2026-12-18: the last 30, oldest dropped first. */
export const MAX_REMEMBERED = 30;

function cleanRemembered(raw: unknown): RememberedTrigger[] {
	if (!Array.isArray(raw)) return [];
	const out: RememberedTrigger[] = [];
	for (const r of raw) {
		if (!r || typeof r !== "object") continue;
		const lines = (Array.isArray(r.lines) ? r.lines : []).map((l: unknown) => setText(l, MAX_SET_LINE_LENGTH)).filter(Boolean).slice(0, MAX_SET_TRIGGER_LINES);
		const at = typeof r.at === "number" && r.at > 0 ? r.at : 0;
		if (!lines.length || !at || out.some((o) => o.at === at)) continue;
		out.push({ subject: typeof r.subject === "number" ? r.subject : 0, subjectName: setText(r.subjectName, 60), label: setText(r.label, 100) || lines[0].slice(0, 60), lines, at });
	}
	return out.slice(-MAX_REMEMBERED);
}

export function listRemembered(): RememberedTrigger[] {
	return loadSettings().rememberedTriggers ?? [];
}

/** Keep one more; the oldest goes past the cap. `at` must be new (it is the key). */
export function rememberTrigger(r: RememberedTrigger): void {
	const settings = loadSettings();
	const list = [...(settings.rememberedTriggers ?? [])];
	while (list.some((o) => o.at === r.at)) r = { ...r, at: r.at + 1 };
	list.push(r);
	settings.rememberedTriggers = cleanRemembered(list);
	saveSettings();
}

/** Forget one, by its time. */
export function forgetRemembered(at: number): boolean {
	const settings = loadSettings();
	const list = settings.rememberedTriggers ?? [];
	const left = list.filter((o) => o.at !== at);
	if (left.length === list.length) return false;
	if (left.length) settings.rememberedTriggers = left;
	else delete settings.rememberedTriggers;
	saveSettings();
	return true;
}

export function listTriggerSets(): TriggerSet[] {
	return loadSettings().triggerSets ?? [];
}

export function findTriggerSet(name: string): TriggerSet | undefined {
	const n = name.trim().toLowerCase();
	return listTriggerSets().find((s) => s.name.toLowerCase() === n);
}

/** Saved, or why not. A set with the same name is replaced only when `replace`. */
export function saveTriggerSet(set: TriggerSet, replace = false): string | null {
	const clean = cleanTriggerSet(set);
	if (!clean) return "There is nothing in it to keep.";
	const settings = loadSettings();
	const sets = [...(settings.triggerSets ?? [])];
	const at = sets.findIndex((s) => s.name.toLowerCase() === clean.name.toLowerCase());
	if (at >= 0 && !replace) return `You already have a set called "${sets[at].name}".`;
	if (at < 0 && sets.length >= MAX_TRIGGER_SETS) return `You have ${MAX_TRIGGER_SETS} sets, the most there can be. Forget one first.`;
	if (at >= 0) sets[at] = clean;
	else sets.push(clean);
	settings.triggerSets = sets;
	saveSettings();
	return null;
}

/** Renamed, or why not. */
export function renameTriggerSet(name: string, to: string): string | null {
	const settings = loadSettings();
	const sets = settings.triggerSets ?? [];
	const set = sets.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
	if (!set) return `You have no set called "${name}".`;
	const clean = setText(to, MAX_SET_NAME_LENGTH);
	if (!clean) return "Give it a name.";
	const clash = sets.find((s) => s !== set && s.name.toLowerCase() === clean.toLowerCase());
	if (clash) return `You already have a set called "${clash.name}".`;
	set.name = clean;
	saveSettings();
	return null;
}

/** A free name for a set being learned: its own, or "Name (from Kay)", or numbered after that. */
export function freeSetName(name: string, from: string): string {
	const taken = (n: string) => listTriggerSets().some((s) => s.name.toLowerCase() === n.toLowerCase());
	if (!taken(name)) return name;
	const base = `${name} (from ${from})`.slice(0, MAX_SET_NAME_LENGTH);
	if (!taken(base)) return base;
	for (let i = 2; i < 100; i++) {
		const n = `${name.slice(0, MAX_SET_NAME_LENGTH - 5)} (${i})`;
		if (!taken(n)) return n;
	}
	return name;
}

export function forgetTriggerSet(name: string): boolean {
	const settings = loadSettings();
	const n = name.trim().toLowerCase();
	const sets = (settings.triggerSets ?? []).filter((s) => s.name.toLowerCase() !== n);
	if (sets.length === (settings.triggerSets ?? []).length) return false;
	if (sets.length) settings.triggerSets = sets;
	else delete settings.triggerSets;
	saveSettings();
	return true;
}


/** A release word (v1.81.0, release-word.ts): anyone who says it wakes her from `by`'s trance and lets go of
 * what `by`'s triggers hold. Kept as compulsion-kinds.ts wordKey keeps words ("pineapple"). */
export interface ReleaseWord {
	by: number;
	byName: string;
	word: string;
	at: number;
}
/** One a hypnotist; at most this many hypnotists' words are kept, the oldest dropped. */
export const MAX_RELEASE_WORDS = 10;

function cleanReleaseWords(raw: unknown): ReleaseWord[] {
	if (!Array.isArray(raw)) return [];
	const out: ReleaseWord[] = [];
	for (const r of raw) {
		if (!r || typeof r !== "object" || typeof r.by !== "number" || typeof r.word !== "string") continue;
		const word = r.word.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
		if (!word || out.some((o) => o.by === r.by)) continue;
		out.push({ by: r.by, byName: typeof r.byName === "string" ? r.byName.slice(0, 60) : `#${r.by}`, word, at: typeof r.at === "number" && r.at > 0 ? r.at : Date.now() });
	}
	return out.slice(-MAX_RELEASE_WORDS);
}

export function listReleaseWords(): ReleaseWord[] {
	return [...(loadSettings().releaseWords ?? [])];
}

/** Keep a hypnotist's release word, in place of their last one. */
export function setReleaseWord(r: ReleaseWord): void {
	const settings = loadSettings();
	const list = (settings.releaseWords ?? []).filter((x) => x.by !== r.by);
	list.push(r);
	settings.releaseWords = cleanReleaseWords(list);
	saveSettings();
}

/** Forget a hypnotist's release word. True when there was one. */
export function forgetReleaseWord(by: number): boolean {
	const settings = loadSettings();
	const list = settings.releaseWords ?? [];
	const left = list.filter((x) => x.by !== by);
	if (left.length === list.length) return false;
	if (left.length) settings.releaseWords = left;
	else delete settings.releaseWords;
	saveSettings();
	return true;
}

export function getTriggerSetMode(): TriggerSetMode {
	return getChoice("triggerSetMode") as TriggerSetMode;
}

export function setTriggerSetMode(key: TriggerSetMode): void {
	setChoice("triggerSetMode", key);
}

export function getRoutineMode(): TriggerSetMode {
	return getChoice("routineMode") as TriggerSetMode;
}

export function setRoutineMode(key: TriggerSetMode): void {
	setChoice("routineMode", key);
}

// --- Her hard limits (v1.50.0, hard-limits.ts holds the list and the checks) ----------------------
export function getHardLimitKeys(): string[] {
	const v = loadSettings().hardLimits;
	return Array.isArray(v) ? [...v] : [];
}

export function setHardLimitKeys(keys: string[]): void {
	const settings = loadSettings();
	if (keys.length) settings.hardLimits = [...keys];
	else delete settings.hardLimits;
	saveSettings();
}

// --- Her own delay chain limits (v1.47.0, job7 decision 9) ---------------------------------------------
// They only tighten ECHS's own caps (chain.ts: 10 later steps and 4 hours between, or 25 steps and no
// wait limit for her BC owner and full keyholders), and they hold for everyone, those two included.
// Checked when a chain is planted, like "Longest a new trigger lasts": chains already in her keep going.

export function getChainStepLimit(): string {
	return getChoice("chainSteps");
}

export function setChainStepLimit(key: string): void {
	setChoice("chainSteps", key);
}

export function getChainWaitLimit(): string {
	return getChoice("chainWait");
}

export function setChainWaitLimit(key: string): void {
	setChoice("chainWait", key);
}

/** Her own limits as chain.ts takes them: absent = none of her own. */
export function ownChainLimits(): { steps?: number; waitMs?: number } {
	const s = loadSettings();
	return {
		...(s.chainStepLimit !== undefined ? { steps: s.chainStepLimit } : {}),
		...(s.chainWaitLimitMinutes !== undefined ? { waitMs: s.chainWaitLimitMinutes * 60_000 } : {}),
	};
}

// --- Safeword off (v1.27.0, safeword-off.ts) ---------------------------------------------------------
export interface SafewordOff {
	/** Who turned it off: her own member number, or her owner's or a full keyholder's. */
	by: number;
	byName: string;
	at: number;
}

export function getSafewordOff(): SafewordOff | null {
	return loadSettings().safewordOff ?? null;
}

export function setSafewordOff(by: number, byName: string, at: number = Date.now()): SafewordOff {
	const value = { by, byName: byName.slice(0, 60), at };
	loadSettings().safewordOff = value;
	saveSettings();
	return value;
}

export function clearSafewordOff(): void {
	const s = loadSettings();
	if (!s.safewordOff) return;
	delete s.safewordOff;
	saveSettings();
}

// --- Removing her own triggers (v1.29.0, removal.ts) ---------------------------------------------------

export function getTriggerRemoval(): TriggerRemoval {
	return getChoice("triggerRemoval") as TriggerRemoval;
}

export function setTriggerRemoval(key: TriggerRemoval): void {
	setChoice("triggerRemoval", key);
}

export function getLastRemovalTry(): number {
	return loadSettings().lastRemovalTry ?? 0;
}

export function setLastRemovalTry(at: number): void {
	loadSettings().lastRemovalTry = at;
	saveSettings();
}

// --- Trigger discovery (v1.30.0, discovery.ts) ------------------------------------------------------

export function getTriggerProbe(): TriggerProbe {
	return getChoice("triggerProbe") as TriggerProbe;
}

export function setTriggerProbe(key: TriggerProbe): void {
	setChoice("triggerProbe", key);
}

/** DW 2026-11-30: "Other hypnotists can remove or take my triggers", Yes by default; Extreme sets
 * Yes; her keyholders can change it. Same Yes / No as finding them. */
export function getTriggerClaim(): TriggerProbe {
	return getChoice("triggerClaim") as TriggerProbe;
}

export function setTriggerClaim(key: TriggerProbe): void {
	setChoice("triggerClaim", key);
}


export function getOpenToOthers(): OpenToOthers {
	return getChoice("openToOthers") as OpenToOthers;
}

export function setOpenToOthers(key: OpenToOthers): void {
	setChoice("openToOthers", key);
}


export function getFractionation(): OnOff {
	return getChoice("fractionation") as OnOff;
}

export function setFractionation(key: OnOff): void {
	setChoice("fractionation", key);
}

/** One trigger a hypnotist has found in someone, as far as they know it. `id` is the subject's
 * scrambled name for it, so later finds add to the same row and the word itself never travels. */
export interface FoundEntry {
	id: string;
	/** The word, once she has let it slip (Blank); else "". */
	word: string;
	/** The hint ("a short word starting with S"), or "". */
	hint: string;
	/** What it does, once that has surfaced; else empty. */
	does: string[];
}
export interface FoundNote {
	name: string;
	updatedAt: number;
	/** How many triggers she has that are not this hypnotist's, when last counted; -1 = not known. */
	count: number;
	/** "Something is there" surfaced, with nothing more. */
	sensed: boolean;
	found: FoundEntry[];
}

export function listFoundNotes(): Record<string, FoundNote> {
	return loadSettings().foundNotes ?? {};
}

export function saveFoundNote(subject: number, note: FoundNote | null): void {
	const settings = loadSettings();
	const notes = { ...(settings.foundNotes ?? {}) };
	if (note) notes[subject] = note;
	else delete notes[subject];
	const oldestFirst = Object.keys(notes).sort((a, b) => notes[a].updatedAt - notes[b].updatedAt);
	while (oldestFirst.length > MAX_PLANTED_SUBJECTS) delete notes[oldestFirst.shift()!];
	settings.foundNotes = notes;
	saveSettings();
}
