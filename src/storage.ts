import { compressToBase64, decompressFromBase64 } from "lz-string";
import { log, warn } from "./log";
import { COMPULSION_ACT_KEYS } from "./compulsion-acts";
import { valueFromCount, countFromValue, H_TRUST, H_EXPERIENCE } from "./curve";
import type { ChainStep, ChainRun } from "./chain";
// A deliberate cycle: session.ts imports this module, and this module imports it back. DW's
// call, made 2026-09-12 with the cost stated — see the Known Bug #4 note in design.md. It is
// safe because nothing here calls into session.ts at module-init time; stopForReset() is
// reached only from inside resetSettings(), long after both modules have finished loading,
// and both sides are hoisted `function` declarations rather than const bindings.
// If anything in this module ever needs session.ts at TOP LEVEL, this breaks — go back to
// the registration hook rather than reordering imports and hoping.
import { stopForReset } from "./session";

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
export type DecayRate = "never" | "veryslow" | "slow" | "typical" | "fast" | "veryfast";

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

export const DECAY_RATES: { key: DecayRate; label: string }[] = [
	{ key: "never", label: "Never" },
	{ key: "veryslow", label: "Very slowly" },
	{ key: "slow", label: "Slowly" },
	{ key: "typical", label: "Typical" },
	{ key: "fast", label: "Fast" },
	{ key: "veryfast", label: "Very fast" },
];

/** How many times one hypnotist may try an induction before the cooldown shuts them out.
 *
 * Two values, not a range. design.md records the decision as *"default 2, with 3 available
 * as a player setting"*, so this offers exactly what was decided and nothing more — a 1 or a
 * 5 would be re-deciding it in code rather than implementing it. Stored as the NUMBER rather
 * than as a name, unlike the decay rates, because unlike "Slowly" the number is the whole
 * meaning: what a player picks here is literally how many tries someone gets, and there is
 * nothing behind it left to retune.
 *
 * It is the SUBJECT's setting and nobody else's. A hypnotist is shown the subject's limit
 * only because the subject's own client sends it; see session.ts's push. */
export const ATTEMPT_LIMITS = [2, 3];

/** How much of a hypnotist's CLAIMED skill the subject's client lets reach the roll. A ladder,
 * not a switch — the subject decides in advance how much to believe a number that arrives from
 * someone else's machine, which is the whole of what makes "declared and visible" skill obey
 * the subject-authoritative rule (declared-skill-proposal.md §1). The LAST rung ("full") is
 * defined here so the honour function and the test sweep are complete, but it is NOT offered by
 * the settings cycle: it is the CNC rung, and the proposal gates OFFERING it on dual fatigue
 * existing (§4). SKILL_HONOUR_OFFERED is what the button walks, and is every rung but that one.
 *
 * Ordered by how much they let through, so the button's cycle reads as a ladder. "floored" is
 * `max(trusted, capped)` and therefore sits above both — see DEFAULT_SKILL_HONOUR below. */
export const SKILL_HONOUR_RUNGS: { key: string; label: string }[] = [
	{ key: "ignore", label: "Ignore it" },
	{ key: "trusted", label: "Only from people I trust" },
	{ key: "capped", label: "Honour, capped" },
	{ key: "floored", label: "Full from people I trust, capped otherwise" },
	{ key: "full", label: "Skill can beat my resistance" },
];
export const SKILL_HONOUR_OFFERED = SKILL_HONOUR_RUNGS.slice(0, 4);
/** Rung 3b, and the default since v0.75.0 — `max(trusted, capped)`.
 *
 * Rung 2 was the default before, and it is worth EXACTLY ZERO to a stranger by construction:
 * it scales the claim by existing trust, and a new pair has none. So the whole skill ladder
 * was invisible on a first meeting, which is the one meeting where a practised hypnotist most
 * needs to read as practised. DW, 2026-09-17: make skill count, and make sure little or no
 * skill never LOWERS the chance.
 *
 * `max()` is what buys the second half. Rung 2 alone under-serves a stranger; rung 3 alone
 * under-serves an established pair (`min(v, 30)` is BELOW `v * trust/100` for any trust above
 * the ceiling, so defaulting everyone to rung 3 would have cut a trusted expert from +35 to
 * +10.5). Taking the larger of the two can only ever raise the honoured value relative to
 * either rung, and at a claim of zero both are zero, so the floor is free.
 *
 * This is deliberately the same shape as `effectiveAccess()`: a FLOOR, not a multiplier, for
 * the same settled reason — a multiplier on zero trust is still zero, and the stranger is the
 * case the mechanic exists to serve.
 *
 * Rung 2 is KEPT and still offered. Someone who chose "only from people I trust" meant
 * strangers get nothing, and quietly loosening a consent setting they picked on purpose is not
 * ours to do; only the default moves, and the setting is stored SPARSELY — written only when
 * the player changes it — so an existing explicit choice is untouched. See §2. */
export const DEFAULT_SKILL_HONOUR = "floored";

/** The starter set offered on first launch (proposal §9). Deliberately the mildest, most
 * obviously-reversible five: enough to show what the add-on does, nothing that persists past
 * the session or deceives the subject. Kept here as the single source so the button and its
 * test agree on exactly which. */
export const STARTER_FEATURES: (keyof FeatureToggles)[] = [
	"hypnoEnabled",
	"movementRestriction",
	"speechRestriction",
	"postureControl",
	"clothingRestriction",
];

/** The decided default. Read by anyone who has to name a limit without one to read —
 * notably the hypnotist's view of a subject who has not told us theirs. */
export const DEFAULT_MAX_ATTEMPTS = 2;

/** Cycle to the next allowed limit, wrapping. The settings screen advances by clicking,
 * the way the depth tiers do — a two-value choice does not earn a dropdown. */
export function nextAttemptLimit(current: number): number {
	const i = ATTEMPT_LIMITS.indexOf(current);
	return ATTEMPT_LIMITS[(i + 1) % ATTEMPT_LIMITS.length];
}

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
	// --- decay, added v0.60.0. See triggers.ts for the arithmetic. -------------------------
	/** How deep the subject was when this was planted, which is also its starting strength
	 * and its ceiling. The doc's rule that "a trigger planted at Blank decays more slowly
	 * than one at Drifting" needs the planting depth kept, not just the fact it was allowed. */
	plantedDepth: number;
	/** Planted on a chemically-elevated floor: it would NOT have been permitted on earned
	 * depth alone. Such triggers use the fixed fast rate whatever tier they were planted at —
	 * the price of the shortcut, and deliberately not configurable.
	 *
	 * Today this is always false, because triggerControl is earned-only and the chemical half
	 * cannot reach it at all. It is recorded rather than assumed because the earned-only
	 * default is becoming player-adjustable, and on that day a trigger planted at 80 full /
	 * 20 earned has to already know what it was. */
	plantedChemical: boolean;
	/** Last FULL reinforcement — a re-induction by the installer. Decay is measured from
	 * here, not from installedAt. */
	reinforcedAt: number;
	/** Firings since the last full reinforcement. Passive reinforcement: each one buys back
	 * some of the elapsed time, so use slows decay without ever resetting the clock. */
	firings: number;
	// --- per-trigger options, added v0.87.0 (design.md, "Trigger Overhaul"). All optional: ---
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
	 * `wake`: `delayMs` after the subject wakes from a trance with its installer.
	 * `arrive`: when the watched person enters the room. `speak`: when they speak.
	 * These have `phrase: ""` and a synthetic `key` — design.md, "Trigger Storage". */
	fireOn?: "wake" | "arrive" | "speak" | "act" | "clock";
	/** `clock` (v1.49.0, clock.ts): the time of day on HER clock, minutes after midnight (0..1439). */
	clockMinute?: number;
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
	/** "even after you wake": a chain started in its planter's trance keeps going after it. */
	chainKeep?: true;
	/** A chain on its way. Saved, so a reload carries on (at most a minute late, never early). */
	chainRun?: ChainRun;
}

/** The non-phrase conditions a trigger can fire on. */
export const TRIGGER_CONDITIONS = ["wake", "arrive", "speak", "act", "clock"] as const;

export type TriggerScope =
	| "hypnotist"
	| "owner"
	| "lovers"
	| "friends"
	| "whitelist"
	| "dominants"
	| "notblack"
	| "everyone";

/** Every scope, tightest first — the same order as TRIGGER_SCOPES in triggers.ts, which carries
 * the labels. Here so normalise can validate a stored per-trigger scope without importing
 * triggers.ts, which imports this module. "Narrower" means earlier in this list. */
export const TRIGGER_SCOPE_KEYS: TriggerScope[] = [
	"hypnotist",
	"owner",
	"lovers",
	"friends",
	"whitelist",
	"dominants",
	"notblack",
	"everyone",
];

export interface FeatureToggles {
	/** Master switch — see menu.ts's onToggle for the "turning this off suspends the
	 * others" behavior, matching the design doc's hard-floor philosophy. */
	hypnoEnabled: boolean;
	/** Freeze effect. */
	movementRestriction: boolean;
	/** BlockWardrobe effect only. Message suppression used to ride on this flag too — the
	 * design doc groups both under "Clothing Confusion" — but that made granting a
	 * permission silently eat Action messages during ordinary play, outside any session,
	 * with nothing in the settings admitting to it. Suppression is getting its own explicit
	 * toggles; this is now just the wardrobe block. */
	clothingRestriction: boolean;
	/** Posture suggestions: every leg and arm pose (kneel, stand, sit, hands behind back...). Separate from movementRestriction because
	 * being posed and being unable to move are quite different things to consent to. */
	postureControl: boolean;
	/** Follow / leash: a compulsion to trail the hypnotist, including across room changes.
	 * Its own permission rather than a corner of movementRestriction — being unable to move
	 * and being unable to leave someone's side are opposite kinds of restriction (one roots
	 * you, the other drags you), and are different things to consent to. Session-only: it
	 * makes the subject leashable via BC's own leash while entranced and cuts the leash on
	 * waking. See follow.ts. */
	followControl: boolean;
	/** Stay in the room (v1.36.0): "you cannot leave this room" blocks BC's Leave button while she
	 * is in that room, without freezing her. Its own permission beside followControl (DW). See stay.ts. */
	stayControl: boolean;
	/** Blocking the subject from touching themselves, or named body parts. */
	selfTouchControl: boolean;
	/** May a hypnotist make the subject PERFORM activities (touch themselves, on command).
	 * The mirror of selfTouchControl, which only ever BLOCKS: this compels. Separate consent,
	 * because being driven to act is a different thing from being stopped. */
	compelActivity: boolean;
	/** May a hypnotist make the subject act on SOMEONE ELSE in the room — "kiss Rei", "pinch
	 * Rei's nipples" (v0.84.0). Needs compelActivity as well. Its own consent because being
	 * made to act is not the same as being made to act on a stranger. Aiming at the hypnotist
	 * ("kiss me") does NOT need this: they asked for it, and compelActivity already covers it
	 * (DW, 2026-09-23). The TARGET's consent is BC's own — see handleTargetedActivityCommand. */
	compelTouchOthers: boolean;
	/** May a planted trigger make the subject SAY something aloud (v0.90.0, trigger overhaul Build 5).
	 * Its own consent: words in the subject's mouth, in front of the room, are a different thing from
	 * a restriction on them. Sent through BC's own chat path, so a gag still garbles it. */
	forcedSpeech: boolean;
	/** May a hypnotist narrow what the subject HEARS to one voice, or to lines that use her name
	 * (v0.93.0). Its own consent, as the design has it: being blinded is not being deafened, and
	 * neither is being made to speak. Everything else said in the room is hidden from her. */
	hearingControl: boolean;
	/** May a hypnotist take the subject's sight: dim, very dark, or blind (v0.93.0). BC's own
	 * blindness levels, capped by her own Sensory Deprivation setting exactly as BC caps a blindfold. */
	sightControl: boolean;
	/** Anonymous (v1.37.0, DW): "you don't know who anyone is". Everyone else in the room is
	 * "Someone" on her own screen; OOC keeps names. See anonymous.ts. */
	anonymousControl: boolean;
	/** "You will forget this" (v1.39.0, DW): when she wakes, that stretch of her chat folds into one
	 * gap line on her own screen; OOC stays. See forget.ts. */
	forgetControl: boolean;
	/** The clothing illusion: the subject's own screen keeps showing how they looked when
	 * it was applied, while everyone else sees the truth. Carries a trust threshold of 65
	 * on top of this permission — the same number as triggers and carry-forward, and the
	 * same number as the owner floor, so ownership alone reaches all three. Deceptive
	 * rather than restricting, so the arousal floor never counts toward it. */
	illusionControl: boolean;
	/** Taking the subject's own clothes off, one garment at a time.
	 *
	 * Its own permission rather than a corner of clothingRestriction, which is only the
	 * wardrobe BLOCK. Being undressed by somebody and being unable to open your wardrobe are
	 * quite different things to agree to, and this one is the only effect in the add-on that
	 * changes what the whole room can see rather than only what the subject experiences. */
	undressControl: boolean;
	/** Come back CLEAR after a disconnect instead of resuming where you left off.
	 *
	 * Off by default, because BC drops people constantly and losing a scene to a thirty-second
	 * network blip is the worse outcome. On, nothing survives a reconnect — no trance, no
	 * carried suggestion, and no remaining trigger time. The escape hatch for anyone who does
	 * not want a technical failure to be a way of being held. */
	releaseOnDisconnect: boolean;
	/** Whether `/echs triggers` shows you the phrases that fire your own triggers.
	 *
	 * OFF by default, which is the design doc's "trigger words hidden by default, with a
	 * player setting to show them". Hiding is the interesting default — you cannot decide
	 * not to react to a word you have not read — but it is a preference rather than a
	 * protection, and it is the subject's own to set. Anyone determined to see their
	 * triggers can tick this, which is the same "feels locked, isn't literally" layer the
	 * doc describes everywhere else. */
	showTriggerWords: boolean;
	/** Whether being silenced ALSO gags out-of-character asides — text in parentheses,
	 * BC's own OOC convention: "(brb, dog needs out)".
	 *
	 * OFF by default (DW, 2026-09-16): stepping out of a scene to say something practical is
	 * not part of the fiction, and silencing it strands people mid-scene with no way to say
	 * "back in five" short of the safeword. So while the subject cannot speak, a message that
	 * is ENTIRELY OOC still goes through; a line with any in-character content left after the
	 * asides are stripped is blocked as before, so this cannot be used to smuggle real speech
	 * past the block. Someone who wants total silence — no lifeline — ticks this. Governs both
	 * the speechRestriction permission and the tranceCannotSpeak default, since both silence
	 * the same way. */
	blockOOC: boolean;
	/** Every trigger matches whole words only, whatever the installer chose — so a trigger
	 * cannot go off in the middle of an ordinary word. Off by default: substring matching is
	 * what every trigger did before v0.87.0. */
	strictTriggerMatch: boolean;
	/** Whether YOU may fire triggers planted in you, by saying the phrase yourself.
	 *
	 * Its own setting rather than a rung on the scope ladder, because the ladder answers
	 * "which OTHER people may fire this" and evaluating it against yourself gave answers
	 * nobody chose: `everyone` and `notblack` trivially include you, and `dominants`
	 * compared your own reputation against itself plus 25, which is always true. So three
	 * scopes allowed self-firing and four did not, for no reason a player could predict.
	 *
	 * Off by default. A trigger's whole fiction is that someone else put it there and it
	 * fires outside your control; someone who wants to reinforce their own conditioning can
	 * tick this, while someone who does not would otherwise have to discover it happening. */
	selfTrigger: boolean;
	/** Letting a suggestion given under trance survive waking. Separate from triggerControl
	 * because they are different bargains: a trigger lies dormant until someone says a word,
	 * while a carried suggestion is simply still true when you wake up. Same trust
	 * threshold (65) for the same reason — both outlive the session, so neither may be
	 * reached by the arousal floor. */
	carryForward: boolean;
	/** Letting a hypnotist plant persistent triggers. Separate from everything else
	 * because a trigger outlives the session that created it — the individual actions a
	 * trigger fires still answer to their own permissions when it goes off. */
	triggerControl: boolean;
	/** Silencing suggestions ("you cannot speak"). */
	speechRestriction: boolean;
	/** Arousal level, forced orgasm and orgasm denial — one permission for all six, per
	 * DW. They're deliberately NOT split the way kneel was split out of movement: kneeling
	 * and being frozen are different things to consent to, whereas "someone may move my
	 * arousal around" covers the whole set as one decision. Drives BC's own arousal system,
	 * so it does nothing at all for a player whose meter is set to Inactive. */
	arousalControl: boolean;
	/** Permission to hide messages about clothing changes done to you. */
	suppressClothing: boolean;
	/** Permission to hide messages about restraints applied to or removed from you. */
	suppressBondage: boolean;
	/** v1.29.5: while she does not notice bondage, her own screen leaves her restraints out too
	 * (keeping the pose they force). Off by default. illusion.ts restraintsHidden. */
	hideBondageSight: boolean;
	/** Hide the hypnotist's trigger-setup lines while a trigger is being planted, so the
	 * subject knows something is being given but not what, and never sees the phrase.
	 * Lives with the other awareness settings because it is the same kind of thing:
	 * choosing not to be shown something that is happening to you. */
	suppressTriggerSetup: boolean;
	/** Permission to hide messages about activities done to you (touching, kissing).
	 * Hides the message only — arousal still applies. */
	suppressActivities: boolean;
	/** Freeze this settings screen for the duration of a session: every checkbox greys out
	 * and clicks are ignored until it ends. Replaced a "Hidden Activities" toggle that ended
	 * up gating nothing (see messaging.ts).
	 *
	 * THE WHOLE SESSION, not only the trance — widened in v0.65.1 on DW's call. It used to
	 * bite only once the subject was actually under, which left the induction itself editable:
	 * a hypnotist could be mid-attempt and the subject could still grant the permission they
	 * were about to reach for, or move `maxAttempts` to hand them another try. The field keeps
	 * its old name because renaming a stored key costs a migration for nothing.
	 *
	 * Deliberately locks ITSELF too — being able to switch the lock off mid-session would
	 * make it decorative. `/echs safeword` is the way out, and it's a chat command rather
	 * than a menu action, so this can never trap anyone. */
	lockedWhileHypnotized: boolean;

	// --- Trance state defaults -------------------------------------------------------
	// A different KIND of setting from the permissions above, and the defaults are
	// inverted for a reason. The permissions answer "may someone else do this to me",
	// so they start off. These answer "what is being under actually like for me" — the
	// baseline experience of a trance the player already consented to by accepting an
	// induction — so per the design doc they start ON.
	//
	// They gate on hypnoEnabled only, NOT on the matching permission above: the
	// permissions govern what a hypnotist can reach for on demand, while these describe
	// the state itself. A player who wants trance to feel like nothing can switch them off.

	/** Freeze on entering trance. */
	tranceCannotMove: boolean;
	/** With tranceCannotMove: the trance's freeze is the full hold, so no one else can move her either
	 * (v1.12.0, DW 2026-11-14). Off by default: under, others may still adjust her. */
	tranceNoOneMoves: boolean;
	/** Block outgoing room chat while under. */
	tranceCannotSpeak: boolean;
	/** Dreamlike veil over the screen while under. */
	tranceScreenFade: boolean;
	/** Whether the room sees your reactions, as emotes.
	 *
	 * On by default: without it the add-on narrates a great deal that nobody but you can
	 * read, so a scene that is rich from the inside is silent from the outside. Only things
	 * somebody standing there could actually observe are ever emoted — perception effects
	 * stay private by construction, since nobody can watch you fail to notice something.
	 *
	 * Worth being able to switch off all the same: emoting in a public room tells everyone
	 * present that you are running this, and describes fairly intimate behaviour while it
	 * does so. */
	roomSeesReactions: boolean;
	/** A glow and a light wash of colour over the room view when a spoken command lands or a trigger
	 * fires (JAX, 2026-11-02; DW 2026-11-05): something for the eyes to follow besides text. Hers alone. */
	commandPulse: boolean;
	/** Let other ECHS players see a spiral over you in a room (v1.7.0; Biker, Lianne; DW 2026-11-08:
	 * on by default). Off, your client still answers their panel, but says not to draw the icon. */
	showEchsIcon: boolean;
	/** Freeze-frame the subject's own view of their clothes on entering trance.
	 *
	 * DELIBERATELY OFF by default, unlike the three above. Those three are things the
	 * subject *feels* happening to them; this one makes their own screen tell them
	 * something untrue, which is a larger step and should not arrive unannounced on an
	 * upgrade. Opt in. */
	tranceClothingFreeze: boolean;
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
	/** Which earned-only features the subject has chosen to let CHEMICAL depth reach — the
	 * per-feature toggle decided 2026-09-08. Sparse and true-only: a key present with `true`
	 * means "arousal may take me here"; absence means the earned-only default. Only the two
	 * chemically-toggleable gates (`illusionControl`, `triggerControl`) are ever written here;
	 * carry-forward stays earned-only until it has a decay clock of its own. The safeguard for
	 * anything seeded this way is that it fades fast — which for triggers is `plantedChemical`
	 * driving `CHEMICAL_DECAY_PER_DAY`, and for the session-scoped illusion is simply that it
	 * does not outlive the trance. */
	chemicalReach: Record<string, boolean>;
	/** How much of another hypnotist's claimed skill this subject's client honours. Absent means
	 * "never chose" and resolves to DEFAULT_SKILL_HONOUR in code — stored only on change, so the
	 * default stays reversible (§2, and the same reasoning as depthGates). One of
	 * SKILL_HONOUR_RUNGS; an invalid stored value is dropped on load. */
	skillHonour?: string;
	/** The deepest a spoken "sink deeper" may take her (v0.95.0), one of DEEPEST_TIERS. Absent means
	 * "never chose" and resolves to DEFAULT_DEEPEST in code, the same sparse pattern as skillHonour. */
	deepestTier?: string;
	/** Auto-stance, away rule, toy mode and who toy mode is for (v0.97.0). All sparse: absent means
	 * "never chose" and resolves to the DEFAULT_ in code, the same pattern as deepestTier. */
	defaultStance?: string;
	awayStance?: string;
	toyMode?: boolean;
	toyScope?: string;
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
	/** Where the popup window and its launcher were last dragged to, in page pixels. Absent means
	 * the default spot. Clamped back on screen when drawn, so a smaller window never loses them. */
	popupPos?: { x: number; y: number };
	popupLauncherPos?: { x: number; y: number };
	/** The popup window's size once the player has resized it (v1.13.2). Absent means the default. */
	popupSize?: { w: number; h: number };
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
	/** Hers: what happens when someone plants a set in her (v1.26.0). Absent = "ask". */
	triggerSetMode?: TriggerSetMode;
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

function defaultFeatures(): FeatureToggles {
	return {
		hypnoEnabled: false,
		movementRestriction: false,
		clothingRestriction: false,
		postureControl: false,
		followControl: false,
		stayControl: false,
		speechRestriction: false,
		selfTouchControl: false,
		compelActivity: false,
		compelTouchOthers: false,
		forcedSpeech: false,
		hearingControl: false,
		sightControl: false,
		anonymousControl: false,
		forgetControl: false,
		arousalControl: false,
		illusionControl: false,
		undressControl: false,
		releaseOnDisconnect: false,
		carryForward: false,
		showTriggerWords: false,
		// Off by default — OOC asides pass even while silenced. See the interface note.
		blockOOC: false,
		selfTrigger: false,
		strictTriggerMatch: false,
		triggerControl: false,
		suppressClothing: false,
		suppressBondage: false,
		hideBondageSight: false,
		suppressActivities: false,
		suppressTriggerSetup: false,
		lockedWhileHypnotized: false,
		// On by default — see the note on the interface.
		tranceCannotMove: true,
		// Off: the trance holds her, and others may still adjust her (v1.12.0).
		tranceNoOneMoves: false,
		tranceCannotSpeak: true,
		tranceScreenFade: true,
		commandPulse: true,
		showEchsIcon: true,
		roomSeesReactions: true,
		// The one trance default that starts off — see the note on the interface.
		tranceClothingFreeze: false,
	};
}

function defaultSettings(): HypnoAddonSettings {
	return {
		version: "0.4.0",
		trust: [],
		experience: 0,
		skill: 0,
		triggers: [],
		triggerScope: "hypnotist",
		// A new or reset save already has the Friends rung, so nothing it later chooses is moved.
		friendsRung: true,
		usingSince: Date.now(),
		triggerDurationMinutes: 5,
		triggerLifespanMinutes: 0,
		dropTriggers: "off",
		maxAttempts: DEFAULT_MAX_ATTEMPTS,
		// OFF by default, deliberately. Every existing entry carries a `lastUpdated` from
		// whenever it was last touched, so shipping this switched on would decay months of
		// stored trust the first time someone loaded the new build. Opt in.
		decayRate: "never",
		// OFF by default for the same reason trust decay is: every stored trigger carries a
		// reinforcedAt from whenever it was planted, so shipping this switched on would fade
		// triggers that were planted under a promise they would not. Opt in.
		triggerDecayRate: "never",
		depthGates: {},
		chemicalReach: {},
		chemicalScope: "arousal",
		relationshipOverride: {},
		features: defaultFeatures(),
	};
}

let cached: HypnoAddonSettings | null = null;
/** Did the cache come from the account's own server-synced data, or only from the
 * localStorage backup / defaults? See loadSettings. */
let cachedFromAccount = false;
/** Set when a load fell over, so /echs storage can report it rather than it being a
 * console line nobody saw. */
let lastLoadError = "";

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
	const merged = defaultFeatures();
	for (const key of Object.keys(merged) as (keyof FeatureToggles)[]) {
		if (typeof stored[key] === "boolean") merged[key] = stored[key];
	}
	s.features = merged;
	// v1.9.0 (dev only) stored the spiral as a tick box, which the reconcile above just dropped. Read
	// it from what was stored: ticked becomes Medium, since DW found v1.9.0's one strength too dark.
	if ((stored as any).tranceSpiral === true && s.spiralStrength === undefined) s.spiralStrength = "medium";
	if (s.spiralStrength !== undefined && !SPIRAL_STRENGTHS.includes(s.spiralStrength)) delete s.spiralStrength;
	if (s.tranceEyes !== undefined && OLD_TRANCE_EYES[s.tranceEyes]) s.tranceEyes = OLD_TRANCE_EYES[s.tranceEyes];
	if (s.tranceEyes !== undefined && !TRANCE_EYES.some((e) => e.key === s.tranceEyes && e.key)) delete s.tranceEyes;
	if (s.tranceEyeColor !== undefined && !TRANCE_EYE_COLORS.some((c) => c.key === s.tranceEyeColor && c.key)) delete s.tranceEyeColor;
	if (s.eyesSaved !== undefined && (typeof s.eyesSaved !== "object" || s.eyesSaved === null || typeof s.eyesSaved.eyes !== "object")) delete s.eyesSaved;
	if (s.faceSaved !== undefined && (typeof s.faceSaved !== "object" || s.faceSaved === null || typeof s.faceSaved.groups !== "object" || s.faceSaved.groups === null)) delete s.faceSaved;
	s.experience ??= 0;
	s.triggers ??= [];
	s.triggerScope ??= "hypnotist";
	if (typeof s.triggerDurationMinutes !== "number") s.triggerDurationMinutes = 5;
	// Absent means "never chose", which takes the default — the same rule the depth gates and
	// the chemical scope already follow, and the reason defaults live in code at all. So a
	// blob saved before this setting existed moves from the old hardcoded 3 to the decided 2.
	// Deliberately NOT the decay rates' treatment: those ship "never" because switching them
	// on would have eaten stored trust, and there is no equivalent loss here — one fewer try
	// per cooldown is a pace change, and it is the pace that was decided.
	if (!ATTEMPT_LIMITS.includes(s.maxAttempts)) s.maxAttempts = DEFAULT_MAX_ATTEMPTS;
	if (!TRIGGER_LIFESPANS.some((l) => l.minutes === s.triggerLifespanMinutes)) s.triggerLifespanMinutes = 0;
	if (!DROP_MODES.some((m) => m.key === s.dropTriggers)) s.dropTriggers = "off";
	if (s.triggerView !== undefined && !TRIGGER_VIEWS.some((m) => m.key === s.triggerView)) delete s.triggerView;
	if (typeof s.skill !== "number" || !(s.skill >= 0)) s.skill = 0;
	// An invalid rung is DELETED, not defaulted, so the code default keeps governing it — a
	// stored "trusted" would freeze today's default into that install forever.
	if (s.skillHonour !== undefined && !SKILL_HONOUR_RUNGS.some((r) => r.key === s.skillHonour)) {
		delete s.skillHonour;
	}
	if (s.deepestTier !== undefined && !DEEPEST_TIERS.some((r) => r.key === s.deepestTier)) delete s.deepestTier;
	if (s.defaultStance !== undefined && !DEFAULT_STANCES.some((r) => r.key === s.defaultStance)) delete s.defaultStance;
	if (s.awayStance !== undefined && !AWAY_STANCES.some((r) => r.key === s.awayStance)) delete s.awayStance;
	if (s.toyMode !== undefined && typeof s.toyMode !== "boolean") delete s.toyMode;
	if (s.inductionSeconds !== undefined && (typeof s.inductionSeconds !== "number" || !Number.isFinite(s.inductionSeconds))) delete s.inductionSeconds;
	if (s.toyScope !== undefined && OLD_TOY_SCOPES[s.toyScope]) s.toyScope = OLD_TOY_SCOPES[s.toyScope];
	if (s.toyScope !== undefined && !TOY_SCOPES.some((r) => r.key === s.toyScope)) delete s.toyScope;
	// Not a time, or in the future: dropped, and it starts again from when it is next read.
	if (s.reportWithout !== undefined && !REPORT_WITHOUT.some((m) => m.key === s.reportWithout)) delete s.reportWithout;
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
	if (s.pulseColor !== undefined && !PULSE_COLORS.some((c) => c.key === s.pulseColor)) delete s.pulseColor;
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
	if (s.triggerSetMode !== undefined && !TRIGGER_SET_MODES.some((m) => m.key === s.triggerSetMode)) delete s.triggerSetMode;
	if (s.hardLimits !== undefined && !(Array.isArray(s.hardLimits) && s.hardLimits.every((k: unknown) => typeof k === "string"))) delete s.hardLimits;
	if (s.chainStepLimit !== undefined && !CHAIN_STEP_LIMITS.some((m) => m.key === String(s.chainStepLimit))) delete s.chainStepLimit;
	if (s.chainWaitLimitMinutes !== undefined && !CHAIN_WAIT_LIMITS.some((m) => m.key === String(s.chainWaitLimitMinutes))) delete s.chainWaitLimitMinutes;
	if (s.triggerRemoval !== undefined && !TRIGGER_REMOVALS.some((m) => m.key === s.triggerRemoval)) delete s.triggerRemoval;
	if (s.lastRemovalTry !== undefined && !(typeof s.lastRemovalTry === "number" && s.lastRemovalTry > 0)) delete s.lastRemovalTry;
	if (s.triggerProbe !== undefined && !TRIGGER_PROBES.some((m) => m.key === s.triggerProbe)) delete s.triggerProbe;
	if (s.triggerClaim !== undefined && !TRIGGER_PROBES.some((m) => m.key === s.triggerClaim)) delete s.triggerClaim;
	if (s.openToOthers !== undefined && !OPEN_TO_OTHERS.some((m) => m.key === s.openToOthers)) delete s.openToOthers;
	if (s.fractionation !== undefined && !ON_OFF.some((m) => m.key === s.fractionation)) delete s.fractionation;
	if (s.foundNotes !== undefined && (typeof s.foundNotes !== "object" || s.foundNotes === null || Array.isArray(s.foundNotes))) delete s.foundNotes;
	if (s.safewordOff !== undefined) {
		const o: any = s.safewordOff;
		if (o && typeof o === "object" && typeof o.by === "number" && typeof o.at === "number") s.safewordOff = { by: o.by, byName: typeof o.byName === "string" ? o.byName.slice(0, 60) : "", at: o.at };
		else delete s.safewordOff;
	}
	if (s.extremeLockUntil !== undefined && !(typeof s.extremeLockUntil === "number" && s.extremeLockUntil > 0)) {
		delete s.extremeLockUntil;
	}
	if (s.extremeLockUntil === undefined) delete s.extremeLockStage;
	else if (s.extremeLockStage !== "trial" && s.extremeLockStage !== "month") s.extremeLockStage = "trial";
	if (!DECAY_RATES.some((r) => r.key === s.decayRate)) s.decayRate = "never";
	if (!DECAY_RATES.some((r) => r.key === s.triggerDecayRate)) s.triggerDecayRate = "never";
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
			if (t.scope !== undefined && !TRIGGER_SCOPE_KEYS.includes(t.scope)) delete t.scope;
			if (t.expiresAt !== undefined && !(typeof t.expiresAt === "number" && t.expiresAt > 0)) delete t.expiresAt;
			if (typeof t.oneShot !== "boolean") delete t.oneShot;
			if (typeof t.spent !== "boolean") delete t.spent;
			if (typeof t.strict !== "boolean") delete t.strict;
			if (t.fireOn !== undefined && !TRIGGER_CONDITIONS.includes(t.fireOn)) delete t.fireOn;
			if (t.delayMs !== undefined && !(typeof t.delayMs === "number" && t.delayMs >= 0)) delete t.delayMs;
			if (t.dueAt !== undefined && !(typeof t.dueAt === "number" && t.dueAt > 0)) delete t.dueAt;
			if (t.clockMinute !== undefined && !(Number.isInteger(t.clockMinute) && t.clockMinute >= 0 && t.clockMinute < 1440)) delete t.clockMinute;
			if (t.clockFrom !== undefined && !(typeof t.clockFrom === "number" && t.clockFrom > 0)) delete t.clockFrom;
			if (t.watchName !== undefined && typeof t.watchName !== "string") delete t.watchName;
			if (t.watchMember !== undefined && typeof t.watchMember !== "number") delete t.watchMember;
			if (t.act !== undefined && !COMPULSION_ACT_KEYS.includes(t.act)) delete t.act;
			if (t.gate !== undefined && typeof t.gate !== "string") delete t.gate;
			if (t.whileWorn !== undefined && t.whileWorn !== true) delete t.whileWorn;
			if (t.noRemove !== undefined && t.noRemove !== true) delete t.noRemove;
			if (t.wornHold !== undefined && (typeof t.wornHold?.group !== "string" || typeof t.wornHold?.asset !== "string")) delete t.wornHold;
			if (t.wornHold?.pose !== undefined && typeof t.wornHold.pose !== "string") delete t.wornHold;
			// Delay chains (v1.43.0): a malformed step is dropped, and with it any run past the end.
			if (t.then !== undefined) {
				t.then = Array.isArray(t.then)
					? t.then
							.filter((st: any) => st && typeof st.waitMs === "number" && st.waitMs > 0 && Array.isArray(st.actions))
							.map((st: any) => ({
								waitMs: st.waitMs,
								actions: st.actions.filter((a: unknown) => typeof a === "string"),
								...(typeof st.holdMs === "number" && st.holdMs > 0 ? { holdMs: st.holdMs } : {}),
							}))
					: [];
				if (!t.then.length) delete t.then;
			}
			if (t.holdMs !== undefined && !(typeof t.holdMs === "number" && t.holdMs > 0)) delete t.holdMs;
			if (t.chainKeep !== undefined && t.chainKeep !== true) delete t.chainKeep;
			if (t.chainRun !== undefined) {
				const r: any = t.chainRun;
				const ok = t.then && r && Number.isInteger(r.next) && r.next >= 1 && r.next <= t.then.length && typeof r.leftMs === "number";
				if (!ok) delete t.chainRun;
				else if (r.session !== undefined && typeof r.session !== "number") delete r.session;
			}
		}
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
	s.trust ??= [];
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
	if (cached) return cached;

	const key = backupKey();
	const raw: string = accountRaw ?? (key ? (localStorage.getItem(key) ?? "") : "");
	cachedFromAccount = haveAccount;
	if (!raw) {
		cached = defaultSettings();
		return cached;
	}
	try {
		const json = decompressFromBase64(raw);
		cached = json ? JSON.parse(json) : defaultSettings();
	} catch (err) {
		lastLoadError = String(err);
		warn("failed to parse stored settings, resetting", err);
		cached = defaultSettings();
	}
	cached = normaliseSettings(cached);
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
	localStorage.setItem(key, encoded);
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
		ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
	} catch (err) {
		warn("could not send ECHS settings to the server; they are kept on this device and go with the next save", err);
	}
}

/** Telling her BC owner and/or full keyholders that she played without ECHS (v1.20.0, DW 2026-11-26:
 * "leave everything off by default"). Read-only under the settings locks like her other settings;
 * full keyholders can change it. See without-echs.ts. */
export type ReportWithout = "off" | "owner" | "full" | "both";
export const REPORT_WITHOUT: { key: ReportWithout; label: string }[] = [
	{ key: "off", label: "Nobody (off)" },
	{ key: "owner", label: "My BC owner" },
	{ key: "full", label: "My full keyholders" },
	{ key: "both", label: "Owner and full keyholders" },
];
export type WithoutReport = { to: number; name: string; text: string; at: number; beeped?: number };

export function getReportWithout(): ReportWithout {
	return loadSettings().reportWithout ?? "off";
}
/** Hooks run on a change (without-echs.ts starts or ends its record); set by main so storage stays a leaf. */
let reportWithoutListener: ((v: ReportWithout) => void) | null = null;
export function onReportWithoutChange(fn: (v: ReportWithout) => void): void {
	reportWithoutListener = fn;
}
export function setReportWithout(mode: ReportWithout): ReportWithout {
	const value = REPORT_WITHOUT.some((m) => m.key === mode) ? mode : "off";
	const s = loadSettings();
	const was = s.reportWithout ?? "off";
	if (value === "off") delete s.reportWithout;
	else s.reportWithout = value;
	saveSettings();
	if (was !== value) reportWithoutListener?.(value);
	return value;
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

/** Whether the subject has opened this feature to chemical depth. True-only + sparse: setting
 * it false DELETES the key so the earned-only default keeps governing, the same reversibility
 * the depth-gate overrides have. */
export function getChemicalReach(key: string): boolean {
	return loadSettings().chemicalReach[key] === true;
}
export function setChemicalReach(key: string, allowed: boolean): void {
	const reach = loadSettings().chemicalReach;
	if (allowed) reach[key] = true;
	else delete reach[key];
	saveSettings();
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
export type ChemicalStrength = "off" | "low" | "medium" | "high";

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
	return loadSettings().triggerDecayRate;
}

export function setTriggerDecayRate(rate: DecayRate): void {
	loadSettings().triggerDecayRate = rate;
	saveSettings();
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
	return loadSettings().decayRate;
}

export function setDecayRate(rate: DecayRate): void {
	loadSettings().decayRate = rate;
	saveSettings();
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
	cached = normaliseSettings(parsed as HypnoAddonSettings);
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
 * beside it. Whether an override is *allowed* is decided upstream in triggers.ts; by the time a
 * trigger reaches here, it has been. */
export function saveTrigger(trigger: Trigger): void {
	const settings = loadSettings();
	// A record built without a key is a phrase trigger; say so here too, not only in normalise,
	// or a key-less save would match every other key-less record and delete them all.
	if (!trigger.key) trigger.key = trigger.phrase;
	// A replaced trigger takes its reactions with it (v1.16.13): they belonged to the old one.
	const replaced = settings.triggers.find((t) => t.key === trigger.key);
	settings.triggers = settings.triggers.filter((t) => t.key !== trigger.key && !(replaced && isReactionOf(t, replaced)));
	settings.triggers.push(trigger);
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
	return loadSettings().triggerScope;
}

export function setTriggerScope(scope: TriggerScope): void {
	loadSettings().triggerScope = scope;
	saveSettings();
}

/** The subject's own attempt limit. Read live at every point that needs it rather than
 * captured once — changing it mid-session should take effect on the next roll, not the next
 * login, and the subject is the only authority on it. */
export function getMaxAttempts(): number {
	return loadSettings().maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
}

/** The subject's honour rung — the code default when they have never chosen. */
export function getSkillHonour(): string {
	return loadSettings().skillHonour ?? DEFAULT_SKILL_HONOUR;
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

/** The permissions that let a hypnotist actually DO something to the subject — everything on
 * the Permissions tab except the master switch and the settings-lock, plus the two persistent
 * grants that live on the Lasting tab. Excludes subject-preference/awareness toggles (trance
 * defaults, suppression, showTriggerWords, selfTrigger…): granting none of these is what makes
 * a fresh install silent. KEEP IN STEP with the Permissions/Lasting tabs when a permission is
 * added — a new one omitted here would only mean the first-run notice greets a configured user. */
const PERMISSION_KEYS: (keyof FeatureToggles)[] = [
	"movementRestriction",
	"clothingRestriction",
	"postureControl",
	"followControl",
	"stayControl",
	"speechRestriction",
	"selfTouchControl",
	"compelActivity",
	"compelTouchOthers",
	"forcedSpeech",
	"hearingControl",
	"sightControl",
	"anonymousControl",
	"forgetControl",
	"arousalControl",
	"illusionControl",
	"undressControl",
	"triggerControl",
	"carryForward",
];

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
export const DEEPEST_TIERS: { key: string; label: string }[] = [
	{ key: "never", label: "Never deeper" },
	{ key: "yielding", label: "Yielding" },
	{ key: "entranced", label: "Entranced" },
	{ key: "deep", label: "Deep" },
	{ key: "blank", label: "Blank" },
];
export const DEFAULT_DEEPEST = "entranced";
export function getDeepestTier(): string {
	return loadSettings().deepestTier ?? DEFAULT_DEEPEST;
}
export function setDeepestTier(key: string): void {
	if (DEEPEST_TIERS.some((r) => r.key === key)) loadSettings().deepestTier = key;
	saveSettings();
}
export function nextDeepestTier(current: string): string {
	const i = DEEPEST_TIERS.findIndex((r) => r.key === current);
	return DEEPEST_TIERS[(i + 1) % DEEPEST_TIERS.length].key;
}

// --- Auto-stance, being away, and toy mode (v0.97.0, trust.md §12, DW 2026-09-27) ------------
//
// Auto-stance answers the induction box for her: Agree, Ignore or Fight without being asked, and
// the hypnotist is never told which. "When I'm away" says what happens to that answer, and to toy
// mode, after ten minutes with no input from her: refused outright (the AFK backstop in
// declared-skill-proposal.md §6), treated as Ignore, or kept. Toy mode skips the roll altogether
// for the people she chooses: it lands at her "sink deeper" ceiling, full and earned alike.
export const DEFAULT_STANCES: { key: string; label: string }[] = [
	{ key: "prompt", label: "Ask me" },
	{ key: "agree", label: "Agree" },
	{ key: "ignore", label: "Ignore" },
	{ key: "fight", label: "Fight" },
];
export const DEFAULT_DEFAULT_STANCE = "prompt";
export const AWAY_STANCES: { key: string; label: string }[] = [
	{ key: "refuse", label: "Refuse" },
	{ key: "ignore", label: "Ignore" },
	{ key: "keep", label: "Keep my answer" },
];
export const DEFAULT_AWAY_STANCE = "refuse";
/** Who toy mode is for (v0.97.3): the Triggers tab's ladder, tightest first, without its
 * "Hypnotist only" rung, which means nothing here. Keys are TriggerScope keys, decided by
 * allowedByLadder() in ladder.ts, so BC's whitelist, blacklist and Dominant reputation count here
 * exactly as they do for triggers (DW: "use the same format as the one used on the triggers tab"). */
export const TOY_SCOPES: { key: TriggerScope; label: string }[] = [
	{ key: "owner", label: "Owner only" },
	{ key: "lovers", label: "Owner and Lovers" },
	{ key: "friends", label: "Owner, Lovers and friends" },
	{ key: "whitelist", label: "Owner, Lovers, friends and whitelist" },
	{ key: "dominants", label: "Owner, Lovers, friends, whitelist & Dominants" },
	{ key: "notblack", label: "Everyone, except blacklist" },
	{ key: "everyone", label: "Everyone, no exceptions" },
];
export const DEFAULT_TOY_SCOPE: TriggerScope = "lovers";
/** v0.97.0-v0.97.2's keys, only ever saved by testers on the branch. Friends has had its own
 * rung since v1.8.0. */
const OLD_TOY_SCOPES: Record<string, TriggerScope> = { lover: "lovers", friend: "friends", anyone: "everyone" };

const cycle = (list: { key: string }[], current: string): string =>
	list[(list.findIndex((r) => r.key === current) + 1) % list.length].key;

export function getDefaultStance(): string {
	return loadSettings().defaultStance ?? DEFAULT_DEFAULT_STANCE;
}
export function setDefaultStance(key: string): void {
	if (DEFAULT_STANCES.some((r) => r.key === key)) loadSettings().defaultStance = key;
	saveSettings();
}
export function nextDefaultStance(current: string): string {
	return cycle(DEFAULT_STANCES, current);
}
export function getAwayStance(): string {
	return loadSettings().awayStance ?? DEFAULT_AWAY_STANCE;
}
export function setAwayStance(key: string): void {
	if (AWAY_STANCES.some((r) => r.key === key)) loadSettings().awayStance = key;
	saveSettings();
}
export function nextAwayStance(current: string): string {
	return cycle(AWAY_STANCES, current);
}
/** The induction lengths she can pick (v1.6.0, DW 2026-11-08): 60 is the default and the most,
 * 10 the least, so even toy mode always shows an induction rather than landing at once. */
export const INDUCTION_TIMES: readonly number[] = [60, 45, 30, 20, 10];
export const DEFAULT_INDUCTION_SECONDS = 60;
export const MIN_INDUCTION_SECONDS = 10;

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
/** The next step down the list, wrapping from 10 back to 60. A value off the list goes to 60. */
export function nextInductionSeconds(current: number): number {
	const i = INDUCTION_TIMES.indexOf(current);
	return INDUCTION_TIMES[(i + 1) % INDUCTION_TIMES.length];
}

export function getToyMode(): boolean {
	return loadSettings().toyMode === true;
}
export function setToyMode(on: boolean): void {
	loadSettings().toyMode = on;
	saveSettings();
}
export function getToyScope(): TriggerScope {
	return (loadSettings().toyScope as TriggerScope | undefined) ?? DEFAULT_TOY_SCOPE;
}
export function setToyScope(key: string): void {
	if (TOY_SCOPES.some((r) => r.key === key)) loadSettings().toyScope = key;
	saveSettings();
}


/** Back to the code default, stored as absence (the sparse rule), for the wizard's templates. */
export function resetSkillHonour(): void {
	delete loadSettings().skillHonour;
	saveSettings();
}

// --- The command pulse's colour (v1.4.0) --------------------------------------------------------
export const PULSE_COLORS: { key: string; label: string; rgb: string }[] = [
	{ key: "pink", label: "Pink", rgb: "255, 105, 180" },
	{ key: "purple", label: "Purple", rgb: "170, 90, 255" },
	{ key: "blue", label: "Blue", rgb: "80, 160, 255" },
	{ key: "white", label: "White", rgb: "255, 255, 255" },
	/** Whatever hex code she typed: see getPulseCustom. */
	{ key: "custom", label: "Custom", rgb: "" },
];
export const DEFAULT_PULSE_CUSTOM = "#FF69B4";

/** Her eyes while under (v1.10.0). Keys are BC's own eye expression names (R133 Female3DCG, Eyes
 * AllowExpression); "" leaves them as they are. */
export const TRANCE_EYES: { key: string; label: string }[] = [
	{ key: "", label: "Unchanged" },
	{ key: "Dazed", label: "Dazed" },
	{ key: "Dizzy", label: "Spirals" },
	{ key: "Heart", label: "Hearts" },
];
/** v1.10.0's choices that v1.10.1 dropped (DW: no Daydream, one Hearts). Pink hearts becomes Hearts;
 * Daydream has no near match, so it goes back to Unchanged. */
const OLD_TRANCE_EYES: Record<string, string> = { HeartPink: "Heart" };
/** Her eye colour while under. Grey is the dulled look LSCG uses by default. "" leaves it as it is. */
export const TRANCE_EYE_COLORS: { key: string; label: string }[] = [
	{ key: "", label: "Unchanged" },
	{ key: "#A2A2A2", label: "Grey" },
	{ key: "#FF69B4", label: "Pink" },
	{ key: "#AA5AFF", label: "Purple" },
	{ key: "#50A0FF", label: "Blue" },
];
export type EyesSaved = {
	at: number;
	eyes: Partial<Record<"Eyes" | "Eyes2", { color: unknown; expression: string | null; setColor?: string[]; setExpression?: string }>>;
	/** Her eye shadow before the spiral eyes hid it. Faded (v1.10.1): its opacity before, null if none
	 * was set. Taken off (v1.10.2, for a shadow BC will not fade all the way, such as Wings): the item
	 * as it was, to put back exactly. */
	shadow?: { opacity?: unknown; removed?: { name: string; color: unknown; property: unknown; craft: unknown; difficulty: unknown } };
};
export function getTranceEyes(): string {
	return loadSettings().tranceEyes ?? "";
}
export function setTranceEyes(key: string): void {
	if (!TRANCE_EYES.some((e) => e.key === key)) return;
	const s = loadSettings();
	if (key) s.tranceEyes = key;
	else delete s.tranceEyes;
	saveSettings();
}
export function getTranceEyeColor(): string {
	return loadSettings().tranceEyeColor ?? "";
}
export function setTranceEyeColor(key: string): void {
	if (!TRANCE_EYE_COLORS.some((c) => c.key === key)) return;
	const s = loadSettings();
	if (key) s.tranceEyeColor = key;
	else delete s.tranceEyeColor;
	saveSettings();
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

/** The spiral's strengths (v1.9.1). Their opacities are effects.ts's SPIRAL_ALPHAS. */
export const SPIRAL_STRENGTHS = ["light", "medium", "heavy"];
/** What the screen does in a trance (v1.9.1, DW: "a selector box that has none, fade, and the 3
 * spiral options"). One choice over two stored values: the fade switch, and the spiral strength. */
export const SCREEN_EFFECTS: { key: string; label: string }[] = [
	{ key: "none", label: "None" },
	{ key: "fade", label: "Grey fade" },
	{ key: "light", label: "Spiral, light" },
	{ key: "medium", label: "Spiral, medium" },
	{ key: "heavy", label: "Spiral, heavy" },
];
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
	if (!SCREEN_EFFECTS.some((e) => e.key === key)) return;
	const s = loadSettings();
	s.features.tranceScreenFade = key !== "none";
	if (SPIRAL_STRENGTHS.includes(key)) s.spiralStrength = key;
	else delete s.spiralStrength;
	saveSettings();
}

/** Where the ECHS icon goes over other players (v1.7.0). The viewer's choice, because a clash
 * depends on which add-ons the VIEWER runs (docs/addon-icon-survey.md). */
export const ECHS_ICON_SPOTS: { key: string; label: string }[] = [
	{ key: "top", label: "Top row" },
	{ key: "left", label: "Below, on the left" },
	{ key: "off", label: "Off" },
];
export function getEchsIconSpot(): string {
	const v = loadSettings().echsIconSpot;
	return ECHS_ICON_SPOTS.some((s) => s.key === v) ? (v as string) : "top";
}
export function setEchsIconSpot(key: string): void {
	const s = loadSettings();
	if (key === "top") delete s.echsIconSpot;
	else if (ECHS_ICON_SPOTS.some((r) => r.key === key)) s.echsIconSpot = key;
	saveSettings();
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
	return loadSettings().pulseColor ?? PULSE_COLORS[0].key;
}
export function setPulseColor(key: string): void {
	if (PULSE_COLORS.some((c) => c.key === key)) loadSettings().pulseColor = key;
	saveSettings();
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

export function setSkillHonour(rung: string): void {
	if (SKILL_HONOUR_RUNGS.some((r) => r.key === rung)) loadSettings().skillHonour = rung;
	saveSettings();
}
/** The next rung the settings button should show — walks the OFFERED rungs only, so the cycle
 * can never land a player on rung 4 by clicking. */
export function nextSkillHonour(current: string): string {
	const i = SKILL_HONOUR_OFFERED.findIndex((r) => r.key === current);
	// If they are somehow on rung 4 (set by an older build or by hand), the next click brings
	// them back to a safe offered rung rather than leaving them stuck there.
	return SKILL_HONOUR_OFFERED[(i + 1) % SKILL_HONOUR_OFFERED.length].key;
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
	const value = ATTEMPT_LIMITS.includes(limit) ? limit : DEFAULT_MAX_ATTEMPTS;
	loadSettings().maxAttempts = value;
	saveSettings();
	return value;
}

/** The lifespan ceiling's choices. Named by minutes, stored by minutes; 0 is "no ceiling" and
 * the default, so nobody who leaves it alone sees any change. */
export const TRIGGER_LIFESPANS: { minutes: number; label: string }[] = [
	{ minutes: 0, label: "No limit" },
	{ minutes: 15, label: "15 minutes" },
	{ minutes: 30, label: "30 minutes" },
	{ minutes: 60, label: "1 hour" },
	{ minutes: 120, label: "2 hours" },
	{ minutes: 360, label: "6 hours" },
	{ minutes: 1440, label: "1 day" },
];

/** Whether a trigger may drop the subject straight into trance (v0.90.0, design.md "Trigger
 * Overhaul", decision 10). The subject's ceiling on what an installer asks for. */
export type DropMode = "off" | "once" | "unlimited";
export const DROP_MODES: { key: DropMode; label: string }[] = [
	{ key: "off", label: "Off" },
	{ key: "once", label: "One time" },
	{ key: "unlimited", label: "Unlimited" },
];

export function getDropMode(): DropMode {
	return loadSettings().dropTriggers;
}

export function setDropMode(mode: DropMode): DropMode {
	const value = DROP_MODES.some((m) => m.key === mode) ? mode : "off";
	loadSettings().dropTriggers = value;
	saveSettings();
	return value;
}

/** How much of her own triggers the subject sees (v1.16.30, DW 2026-11-24: "let people choose if
 * they want to make it harder to see what triggers you have. Even to the point of turning off that
 * tab"). full: who, what sets it off and what it does. who: who planted each and how strong, the
 * rest one step away in the detail view (the v0.88.0 list). hidden: a count only, no Planted tab,
 * no detail. Her own choice; read-only under the Extreme lock like every setting (DW), where her
 * keyholders can still change it. The safeword and forgettrigger work in every mode. */
export type TriggerView = "full" | "who" | "hidden";
export const TRIGGER_VIEWS: { key: TriggerView; label: string }[] = [
	{ key: "full", label: "Full" },
	{ key: "who", label: "Who only" },
	{ key: "hidden", label: "Hidden" },
];

export function getTriggerView(): TriggerView {
	return loadSettings().triggerView ?? "full";
}

export function setTriggerView(mode: TriggerView): TriggerView {
	const value = TRIGGER_VIEWS.some((m) => m.key === mode) ? mode : "full";
	loadSettings().triggerView = value;
	saveSettings();
	return value;
}

export function getTriggerLifespan(): number {
	return loadSettings().triggerLifespanMinutes;
}

export function setTriggerLifespan(minutes: number): number {
	const value = TRIGGER_LIFESPANS.some((l) => l.minutes === minutes) ? minutes : 0;
	loadSettings().triggerLifespanMinutes = value;
	saveSettings();
	return value;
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
	const triggers: SetTrigger[] = (Array.isArray(s.triggers) ? s.triggers : [])
		.slice(0, MAX_SET_TRIGGERS)
		.map((t: any) => ({
			label: setText(t?.label, 100),
			lines: (Array.isArray(t?.lines) ? t.lines : []).map((l: unknown) => setText(l, MAX_SET_LINE_LENGTH)).filter(Boolean).slice(0, MAX_SET_TRIGGER_LINES),
		}))
		.filter((t: SetTrigger) => t.lines.length > 0);
	if (!triggers.length) return null;
	const from = setText(s.from, 60);
	return { name, triggers, madeAt: typeof s.madeAt === "number" && s.madeAt > 0 ? s.madeAt : Date.now(), ...(from ? { from } : {}) };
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

/** Hers (DW 2026-11-28): "Trigger sets: Ask me each time / Accept them / Refuse them". Extreme sets
 * Accept and its lock holds it there; her keyholders can change it. */
export type TriggerSetMode = "ask" | "accept" | "refuse";
export const TRIGGER_SET_MODES: { key: TriggerSetMode; label: string }[] = [
	{ key: "ask", label: "Ask me each time" },
	{ key: "accept", label: "Accept them" },
	{ key: "refuse", label: "Refuse them" },
];

export function getTriggerSetMode(): TriggerSetMode {
	return loadSettings().triggerSetMode ?? "ask";
}

export function setTriggerSetMode(mode: TriggerSetMode): TriggerSetMode {
	const value = TRIGGER_SET_MODES.some((m) => m.key === mode) ? mode : "ask";
	loadSettings().triggerSetMode = value;
	saveSettings();
	return value;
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
export const CHAIN_STEP_LIMITS: { key: string; label: string }[] = [
	{ key: "max", label: "No limit of my own" },
	{ key: "10", label: "10" },
	{ key: "5", label: "5" },
	{ key: "3", label: "3" },
	{ key: "1", label: "1" },
	{ key: "0", label: "None (no later steps)" },
];
export const CHAIN_WAIT_LIMITS: { key: string; label: string }[] = [
	{ key: "max", label: "No limit of my own" },
	{ key: "240", label: "4 hours" },
	{ key: "60", label: "1 hour" },
	{ key: "30", label: "30 minutes" },
	{ key: "10", label: "10 minutes" },
];

export function getChainStepLimit(): string {
	const v = loadSettings().chainStepLimit;
	return v === undefined ? "max" : String(v);
}

export function setChainStepLimit(key: string): string {
	const settings = loadSettings();
	if (key !== "max" && CHAIN_STEP_LIMITS.some((m) => m.key === key)) settings.chainStepLimit = Number(key);
	else delete settings.chainStepLimit;
	saveSettings();
	return getChainStepLimit();
}

export function getChainWaitLimit(): string {
	const v = loadSettings().chainWaitLimitMinutes;
	return v === undefined ? "max" : String(v);
}

export function setChainWaitLimit(key: string): string {
	const settings = loadSettings();
	if (key !== "max" && CHAIN_WAIT_LIMITS.some((m) => m.key === key)) settings.chainWaitLimitMinutes = Number(key);
	else delete settings.chainWaitLimitMinutes;
	saveSettings();
	return getChainWaitLimit();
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
/** DW 2026-11-28: Legacy (it is removed, as before; the default) / Struggle (one of four things
 * happens) / Can't (only its planter or a full keyholder can). Extreme sets Can't. */
export type TriggerRemoval = "legacy" | "struggle" | "cant";
export const TRIGGER_REMOVALS: { key: TriggerRemoval; label: string }[] = [
	{ key: "legacy", label: "It is removed" },
	{ key: "struggle", label: "Struggle (it may not go)" },
	{ key: "cant", label: "I can't remove them" },
];

export function getTriggerRemoval(): TriggerRemoval {
	return loadSettings().triggerRemoval ?? "legacy";
}

export function setTriggerRemoval(mode: TriggerRemoval): TriggerRemoval {
	const value = TRIGGER_REMOVALS.some((m) => m.key === mode) ? mode : "legacy";
	loadSettings().triggerRemoval = value;
	saveSettings();
	return value;
}

export function getLastRemovalTry(): number {
	return loadSettings().lastRemovalTry ?? 0;
}

export function setLastRemovalTry(at: number): void {
	loadSettings().lastRemovalTry = at;
	saveSettings();
}

// --- Trigger discovery (v1.30.0, discovery.ts) ------------------------------------------------------
/** DW 2026-11-30: "Hypnotists can find my triggers", Yes by default; Extreme sets Yes and its lock
 * holds it there; her keyholders can change it. */
export type TriggerProbe = "yes" | "no";
export const TRIGGER_PROBES: { key: TriggerProbe; label: string }[] = [
	{ key: "yes", label: "Yes" },
	{ key: "no", label: "No" },
];

export function getTriggerProbe(): TriggerProbe {
	return loadSettings().triggerProbe ?? "yes";
}

export function setTriggerProbe(mode: TriggerProbe): TriggerProbe {
	const value = TRIGGER_PROBES.some((m) => m.key === mode) ? mode : "yes";
	loadSettings().triggerProbe = value;
	saveSettings();
	return value;
}

/** DW 2026-11-30: "Other hypnotists can remove or take my triggers", Yes by default; Extreme sets
 * Yes; her keyholders can change it. Same Yes / No as finding them. */
export function getTriggerClaim(): TriggerProbe {
	return loadSettings().triggerClaim ?? "yes";
}

export function setTriggerClaim(mode: TriggerProbe): TriggerProbe {
	const value = TRIGGER_PROBES.some((m) => m.key === mode) ? mode : "yes";
	loadSettings().triggerClaim = value;
	saveSettings();
	return value;
}

/** DW 2026-12-01: "Others can command me when my hypnotist allows", No by default (it lets strangers
 * in); her keyholders can change it. Three ways since v1.33.1 (DW, after a review note that a
 * hand-over goes far past "suggestions only"): No, suggestions only ("yes", the v1.32.0 key, so a
 * saved Yes keeps meaning what it meant), or suggestions and hand-over. Extreme sets the last. */
export type OpenToOthers = "no" | "yes" | "handover";
export const OPEN_TO_OTHERS: { key: OpenToOthers; label: string }[] = [
	{ key: "no", label: "No" },
	{ key: "yes", label: "Suggestions only" },
	{ key: "handover", label: "Suggestions and hand-over" },
];

export function getOpenToOthers(): OpenToOthers {
	return loadSettings().openToOthers ?? "no";
}

export function setOpenToOthers(mode: OpenToOthers): OpenToOthers {
	const value = OPEN_TO_OTHERS.some((m) => m.key === mode) ? mode : "no";
	loadSettings().openToOthers = value;
	saveSettings();
	return value;
}

/** DW 2026-12-11 (job13.md): fractionation, on by default; Extreme holds it on (the lock), keyholders
 * can change it. */
export type OnOff = "on" | "off";
export const ON_OFF: { key: OnOff; label: string }[] = [
	{ key: "on", label: "On" },
	{ key: "off", label: "Off" },
];

export function getFractionation(): OnOff {
	return loadSettings().fractionation ?? "on";
}

export function setFractionation(mode: OnOff): OnOff {
	const value = ON_OFF.some((m) => m.key === mode) ? mode : "on";
	loadSettings().fractionation = value;
	saveSettings();
	return value;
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
