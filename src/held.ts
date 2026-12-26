// Everything that can hold her, each described once (v1.63.0): what a reconnect saves, how it comes back,
// how it lets go, which permission it answers to, and its line in /echs effects. recovery.ts (the save, the
// restore, letting go of everything), session.ts (the end of a trance, the safeword) and menu-toggle.ts (a
// permission unticked) all read this table. Until then each kept its own list by hand, and a state missing
// from one was stuck on her, or lost in a reload (v1.62.1: pet speech, sight and four more).
//
// A new one is an entry here and its field on SavedHeld. test/held.mjs fails for one that a trance's end
// leaves on her, or that does not come back from its own save.
//
// The order is the one they are listed, restored and let go of in. It matters in two places: an effect
// before what rides on it (the full hold), and her face before her eyes (what the face puts back may be
// her trance eyes).
//
// NOT here: triggers and carried suggestions. They hold nothing themselves, only put these on.
import { log } from "./log";
import { tellPlayer } from "./notify";
import { getFeatures, type FeatureToggles } from "./storage";
import * as fx from "./effects";
import * as poses from "./poses";
import * as screen from "./screen-effects";
import * as senses from "./suppression";
import { selfTouchSnapshot, restoreSelfTouch, clearSelfTouchBlocks, describeSelfTouchBlocks, othersTouchBlocked, setOthersTouchBlocked } from "./selftouch";
import {
	clearIllusion, isIllusionActive, illusionSnapshot, illusionHeldBy, currentSees, showSee, restoreIllusion, describeIllusion, type FrozenItem,
} from "./illusion";
import { seeActionId, parseSeeId } from "./see";
import { REAL_EFFECT_NAMES } from "./real-effects";
import { isReal, makeReal, ownedSharedList, adoptOwnedShared } from "./feel-real";
import { clearOrgasmDenial } from "./arousal";
import { applyFollow, releaseFollow, isFollowActive, followTargetId } from "./follow";
import { applyStay, releaseStay, isStayActive, stayRoom } from "./stay";
import { applyAnonymous, releaseAnonymous, isAnonymousActive, anonymousLabels } from "./anonymous";
import { isForgetPending, pendingForget, startForget, foldPending, rememberAll } from "./forget";
import { currentMustSay, restoreMustSay, clearMustSay } from "./must-say";
import { currentRules, restoreRules, clearRules, describeRule } from "./speech-rules";
import { currentMantra, restoreMantra, stopMantra, describeMantra } from "./mantra";
import { currentPet, applyPet, releasePet, describePet, petActionId, parsePetId } from "./pet-speech";
import { restoreTranceEyes } from "./eyes";
import { clearFace } from "./face";

/** What is on her, as the reconnect save has it. Optional ones are absent when off, and in older saves. */
export interface SavedHeld {
	/** Which of our BC effects were applied. These ride on the Emoticon item and usually survive a
	 * reload on their own — but an appearance sync that lands before the AllowEffect patch strips them,
	 * so re-asserting is the difference between usually and always. */
	effects: string[];
	/** The Freeze is the full hold: no one else can move her either. */
	holdFully?: true;
	/** The follow compulsion (v1.1.0), with who it follows. It holds no BC effect any more, so nothing on
	 * the appearance would bring it back. Saves from v1.0.1 and earlier carry "Leash" in `effects`
	 * instead, which the restore converts. */
	follow?: { leader: number | null };
	/** The stay-in-the-room hold (v1.36.0), with the room it is for. */
	stay?: { room: string };
	/** Anonymous (v1.37.0): everyone else is "Someone" to her. */
	anonymous?: boolean;
	/** Anonymous labels (v1.45.0): member number -> the label she knows them by, kept over a reload. */
	anonymousLabels?: Record<string, string>;
	/** "You will forget this", waiting for her to wake. */
	forget?: { hypnotist: number; from: number };
	/** Pet speech (v1.40.0), as its action id "pet:<animal>:<level>". */
	pet?: string;
	/** Words she must say, with the count she had left. */
	mustSay?: { text: string; left: number; from: number };
	/** Speech rules (v1.75.0), with who set each. */
	speechRules?: { kind: "must" | "ban"; text: string; from: number | null }[];
	/** A mantra (v1.92.0): said for her on a clock. 0 minutes is "every few". */
	mantra?: { text: string; minutes: number; from: number | null };
	/** Poses a suggestion put them in, so waking still knows to undo them. A single string in
	 * saves written before v0.85.0. */
	pose: string[] | string | null;
	selfTouch: { all: boolean; groups: [string, string][]; others?: boolean };
	speechBlocked: boolean;
	/** "You cannot see", as its level 1 to 3. */
	sight?: fx.SightLevel;
	screenFade: number;
	/** Walking trance: without it "be still" did nothing after a reload. */
	walking?: true;
	numb: boolean;
	/** Hearing only one voice or only her name (v1.24.1: a player's report, it was not saved, so a
	 * reload let her hear everyone while everything else held). */
	hearing?: senses.HearingMode;
	/** "My words slip past you" (v1.24.1), as the member number whose words she can't catch. */
	veiled?: number;
	suppressed: senses.SuppressionCategory[];
	/** The frozen garments themselves, so the ORIGINAL lie comes back rather than a fresh
	 * snapshot of the truth. Null when no illusion was running. */
	illusion: FrozenItem[] | null;
	/** Who froze it (illusion.ts illusionHeldBy), so the right words still end it. */
	illusionBy?: string;
	/** A seeing illusion (v1.21.0), as its action id ("see:naked"). Read only: v1.22.1 saves `sees`. */
	see?: string;
	/** The seeing illusions (v1.22.1: strip and bind can run together), as action ids. */
	sees?: string[];
	/** "The ropes feel real" was on (v1.22.0). */
	seeReal?: true;
	/** Which of Freeze / BlockWardrobe it put on itself (v1.23.1), so letting go still takes them off. */
	seeRealOwned?: string[];
}

/** One line of /echs effects: what it says, whether it is on, and what to add when it is. */
interface Readout {
	about: "body" | "perception";
	label: string;
	on: () => boolean;
	detail?: () => string;
}

export interface HeldState {
	name: string;
	/** A BC effect of ours that is this state: saved, restored and (unless `release` says more) let go of
	 * by name. */
	effect?: string;
	/** Effects of ours that ride her item and so outlive the page. Found with nothing to explain them,
	 * they are a crash's orphans. `effect` counts by itself. */
	onItem?: readonly string[];
	save?: () => Partial<SavedHeld>;
	/** Put back what the save has. Checks for itself whether the state was on, and whether she still allows
	 * it where that can have changed while she was away. `hypnotistId`: whose trance it was. */
	restore?: (saved: SavedHeld, hypnotistId: number | null) => void;
	/** Let go of it. Must be safe when it is off. Left out: takes `effect` off. */
	release?: () => void;
	/** Permissions that let go of it when unticked, any of them. */
	permissions?: readonly (keyof FeatureToggles)[];
	/** ...and how, where unticking means something other than `release`. */
	revoke?: () => void;
	/** The end of a trance has its own rule for it (session.ts): see `letGoOfTrance`. */
	ownEnd?: true;
	says?: Readout[];
}

const body = (label: string, on: () => boolean, detail?: () => string): Readout => ({ about: "body", label, on, detail });
const sense = (label: string, on: () => boolean, detail?: () => string): Readout => ({ about: "perception", label, on, detail });

/** A category of chat message she is not told about. These hide the MESSAGE and nothing else: she is not
 * told her shirt came off, but she can still look down. Not seeing it is the illusion, another entry. */
const untold = (category: senses.SuppressionCategory, permission: keyof FeatureToggles, label: string): HeldState => ({
	name: `untold-${category}`,
	save: () => ({}), // all three share one list: see saveHeld
	restore: (s) => { if (s.suppressed?.includes(category)) senses.setSuppressed(category, true); },
	release: () => senses.setSuppressed(category, false),
	permissions: [permission],
	says: [sense(label, () => senses.isSuppressed(category))],
});

export const HELD_STATES: readonly HeldState[] = [
	{
		name: "freeze",
		effect: "Freeze",
		save: () => (poses.isHeldFully() ? { holdFully: true } : {}),
		restore: (s) => { if (s.holdFully && fx.heldByUs("Freeze")) poses.setHoldFully(true); },
		permissions: ["movementRestriction", "tranceCannotMove"],
		says: [body("frozen", () => fx.hasOwnEffect("Freeze"), () => (poses.isHeldFully() ? "no one else can move you" : ""))],
	},
	{
		name: "wardrobe",
		effect: "BlockWardrobe",
		permissions: ["clothingRestriction"],
		says: [body("wardrobe blocked", () => fx.hasOwnEffect("BlockWardrobe"))],
	},
	{
		name: "denial",
		effect: "DenialMode",
		// The LOCK only. The arousal LEVEL is a number she now carries, not something still being done to her.
		release: clearOrgasmDenial,
		permissions: ["arousalControl"],
		ownEnd: true,
		says: [body("orgasm denied", () => fx.hasOwnEffect("DenialMode"))],
	},
	{
		name: "follow",
		// What it was before v1.1.0, which no longer puts any effect on.
		onItem: ["Leash"],
		save: () => (isFollowActive() ? { follow: { leader: followTargetId() } } : {}),
		// In follow.ts's memory, so it comes back from the save, with its leader. A save from v1.0.1 or earlier
		// has only the "Leash" effect, and its leader was the hypnotist. Quiet: the leader's ECHS is told again
		// once they are seen in the room. With leashing since switched off, applyFollow refuses it.
		restore: (s, hypnotistId) => {
			if (!s.follow && !s.effects?.includes("Leash") && !fx.hasOwnEffect("Leash")) return;
			const why = applyFollow(s.follow ? s.follow.leader : hypnotistId, { quiet: true });
			if (why) log(`recovery: follow not restored, ${why}`);
			if (fx.hasOwnEffect("Leash")) fx.removeEffect("Leash");
		},
		release: releaseFollow,
		permissions: ["followControl"],
		says: [body("compelled to follow", () => isFollowActive() || fx.hasOwnEffect("Leash"))],
	},
	{
		name: "stay",
		save: () => (isStayActive() && stayRoom() ? { stay: { room: stayRoom() as string } } : {}),
		// For the room it was for, usually the one the reload rejoins; anywhere else it waits, as it does when
		// she is led out.
		restore: (s) => { if (s.stay?.room) applyStay(s.stay.room); },
		release: releaseStay,
		permissions: ["stayControl"],
		says: [body("cannot leave the room", isStayActive, () => stayRoom() ?? "")],
	},
	{
		name: "anonymous",
		save: () => (isAnonymousActive() ? { anonymous: true, anonymousLabels: anonymousLabels() } : {}),
		restore: (s) => { if (s.anonymous) applyAnonymous(s.anonymousLabels); },
		release: releaseAnonymous,
		permissions: ["anonymousControl"],
		says: [body("nobody has a name (anonymous)", isAnonymousActive)],
	},
	{
		name: "forget",
		save: () => (isForgetPending() ? { forget: pendingForget()! } : {}),
		restore: (s) => { if (s.forget && getFeatures().forgetControl) startForget(s.forget.hypnotist, s.forget.from); },
		// A trance that ends with no wake (nobody came back): what she was to forget of it folds all the same.
		release: () => { foldPending(); },
		permissions: ["forgetControl"],
		revoke: () => { rememberAll(); },
		ownEnd: true, // folds at the wake; the safeword brings everything back (forget.ts)
		says: [body("will forget this trance on waking", isForgetPending)],
	},
	{
		name: "pet",
		save: () => (currentPet() ? { pet: petActionId(currentPet()!.animal, currentPet()!.level) } : {}),
		restore: (s) => {
			const pet = typeof s.pet === "string" ? parsePetId(s.pet) : null;
			if (pet) applyPet(pet.animal, pet.level);
		},
		release: () => { releasePet(); },
		permissions: ["speechRestriction"],
		says: [body("pet speech", () => !!currentPet(), () => describePet(currentPet()!))],
	},
	{
		name: "speech-rules",
		save: () => (currentRules().length ? { speechRules: currentRules() } : {}),
		restore: (s) => { if (s.speechRules && getFeatures().speechRestriction) restoreRules(s.speechRules); },
		release: () => { clearRules(); },
		permissions: ["speechRestriction"],
		says: [body("speech rules", () => currentRules().length > 0, () => currentRules().map(describeRule).join("; "))],
	},
	{
		name: "must-say",
		save: () => (currentMustSay() ? { mustSay: currentMustSay()! } : {}),
		restore: (s) => { if (s.mustSay && getFeatures().forcedSpeech) restoreMustSay(s.mustSay); },
		release: () => { clearMustSay(); },
		permissions: ["forcedSpeech"],
		says: [body("words you must say", () => !!currentMustSay(), () => `"${currentMustSay()!.text}"`)],
	},
	{
		name: "mantra",
		save: () => (currentMantra() ? { mantra: { ...currentMantra()! } } : {}),
		restore: (s) => { if (s.mantra && getFeatures().forcedSpeech) restoreMantra(s.mantra); },
		release: () => { stopMantra(); },
		permissions: ["forcedSpeech"],
		says: [body("a mantra", () => !!currentMantra(), () => describeMantra(currentMantra()!))],
	},
	{
		name: "pose",
		save: () => ({ pose: poses.suggestedPose() }),
		restore: (s) => { if (s.pose) poses.restoreSuggestedPose(s.pose); },
		release: () => poses.clearSuggestedPose(),
		permissions: ["postureControl"],
		says: [body("posed by suggestion", () => !!poses.suggestedPose(), () => String(poses.suggestedPose()))],
	},
	{
		name: "self-touch",
		save: () => ({ selfTouch: selfTouchSnapshot() }),
		restore: (s) => restoreSelfTouch(s.selfTouch ?? { all: false, groups: [] }),
		release: clearSelfTouchBlocks,
		permissions: ["selfTouchControl"],
				says: [body("self-touch blocked", () => selfTouchSnapshot().all || selfTouchSnapshot().groups.length > 0, describeSelfTouchBlocks)],
	},
	// "You cannot touch others" on its own (job19 bug 2, v1.96.5): saved with self-touch above, but never read
	// out, so /echs effects said nothing held her and heldNow() missed it. Its own line, so its own release.
	{
		name: "touch-others",
		release: () => setOthersTouchBlocked(false),
		permissions: ["selfTouchControl"],
		says: [body("cannot touch others", othersTouchBlocked)],
	},
	{
		name: "silence",
		save: () => ({ speechBlocked: fx.isSpeechBlocked() }),
		restore: (s) => fx.setSpeechBlocked(!!s.speechBlocked),
		release: () => fx.setSpeechBlocked(false),
		permissions: ["speechRestriction", "tranceCannotSpeak"],
		says: [sense("cannot speak", fx.isSpeechBlocked)],
	},
	{
		name: "sight",
		save: () => (fx.getSight() ? { sight: fx.getSight() } : {}),
		restore: (s) => { if (getFeatures().sightControl && (s.sight === 1 || s.sight === 2 || s.sight === 3)) fx.setSight(s.sight); },
		release: () => { if (fx.getSight()) fx.setSight(0); },
		permissions: ["sightControl"],
		says: [sense("cannot see", () => fx.getSight() > 0, () => ["", "dim", "very dark", "black"][fx.getSight()])],
	},
	{
		name: "fade",
		save: () => ({ screenFade: screen.getScreenFade() }),
		restore: (s) => screen.setScreenFade(Number(s.screenFade) || 0),
		release: () => screen.setScreenFade(0),
		permissions: ["tranceScreenFade"],
		says: [sense("screen faded", () => screen.getScreenFade() > 0, () => `${Math.round(screen.getScreenFade() * 100)}%${fx.isWalkingTrance() ? ", walking trance" : ""}`)],
	},
	{
		// A MODE of a trance, so it cannot outlive one: a woken subject would still be "walking under".
		name: "walking",
		save: () => (fx.isWalkingTrance() ? { walking: true } : {}),
		restore: (s) => { if (s.walking) fx.setWalkingTrance(true); },
		release: () => fx.setWalkingTrance(false),
	},
	{
		name: "numb",
		save: () => ({ numb: senses.isNumb() }),
		restore: (s) => senses.setNumb(!!s.numb),
		release: () => senses.setNumb(false),
		// The permission is arousal's: see suppression.ts for why.
		permissions: ["arousalControl"],
		says: [sense("numb to touch", senses.isNumb)],
	},
	{
		name: "hearing",
		save: () => (senses.hearingMode() ? { hearing: senses.hearingMode()! } : {}),
		restore: (s) => {
			const h = s.hearing;
			if (h && getFeatures().hearingControl && (h.kind === "name" || (h.kind === "voice" && typeof h.member === "number"))) senses.setHearing(h);
		},
		release: () => senses.setHearing(null),
		permissions: ["hearingControl"],
		says: [
			sense("hearing only one voice", () => senses.hearingMode()?.kind === "voice"),
			sense("hearing only your name", () => senses.hearingMode()?.kind === "name"),
		],
	},
	{
		name: "veiled",
		save: () => (senses.veiledBy() !== null ? { veiled: senses.veiledBy()! } : {}),
		restore: (s) => { if (typeof s.veiled === "number" && getFeatures().hearingControl) senses.setVeiled(s.veiled); },
		release: () => senses.setVeiled(null),
		permissions: ["hearingControl"],
		says: [sense("someone's words slip past you", () => senses.veiledBy() !== null)],
	},
	untold("clothing", "suppressClothing", "not told about clothing changes"),
	untold("bondage", "suppressBondage", "not told about bondage changes"),
	untold("activity", "suppressActivities", "not told about touches"),
	{
		// The clothes freeze, the seeing illusions, and what "they feel real" put on her for them.
		name: "illusion",
		onItem: REAL_EFFECT_NAMES,
		save: () => ({
			illusion: illusionSnapshot(),
			...(illusionHeldBy() ? { illusionBy: illusionHeldBy()! } : {}),
			...(currentSees().length ? { sees: currentSees().map(seeActionId) } : {}),
			...(isReal() ? { seeReal: true as const, seeRealOwned: ownedSharedList() } : {}),
		}),
		restore: restoreIllusions,
		release: () => {
			clearIllusion();
			// Left on her item by a page that is gone, clearIllusion knows nothing of them.
			for (const e of REAL_EFFECT_NAMES) fx.removeEffect(e);
		},
		permissions: ["illusionControl"],
		ownEnd: true, // carried past a wake, the original picture has to stay rather than be taken again
		says: [sense("clothing illusion (cannot SEE the change)", isIllusionActive, () => describeIllusion().replace(/^clothing illusion: (ON, |off; )?/, ""))],
	},
	{ name: "face", release: () => { clearFace(); }, permissions: ["postureControl"] },
	// On her real eye items, which BC saves with her character: recovery.ts puts them back on every load that
	// is not resuming.
	{ name: "eyes", release: () => { restoreTranceEyes(); } },
];

/** The illusion comes back as the ORIGINAL frozen clothes, rebuilt from their stored identities.
 * Re-freezing instead would snapshot whatever is worn at this moment — the truth — which is the same
 * trap carry.ts documents for waking, and would quietly turn the illusion into a lie about nothing.
 *
 * Only if the assets still resolve. They normally will; a BC release that removed one is the case that
 * would not, and there the honest thing is to say so rather than to show something else. */
function restoreIllusions(saved: SavedHeld): void {
	const sees = (Array.isArray(saved.sees) ? saved.sees : typeof saved.see === "string" ? [saved.see] : [])
		.map((id) => (typeof id === "string" ? parseSeeId(id) : null))
		.filter((x): x is NonNullable<typeof x> => !!x);
	let lost = false;
	for (const see of sees) if (!showSee(see)) lost = true;
	// The hold comes back with the picture, under her permissions as they are now.
	if (saved.seeReal && sees.some((x) => x.kind === "bind")) {
		makeReal((k) => (getFeatures()[k] ? null : "not enabled"));
		adoptOwnedShared(saved.seeRealOwned);
	}
	if (saved.illusion && !restoreIllusion(saved.illusion, saved.illusionBy)) lost = true;
	if (lost) tellPlayer("Coming back, you catch sight of yourself as you actually are.");
}

/** Everything on her now, for the reconnect save. */
export function saveHeld(): SavedHeld {
	const out: SavedHeld = {
		// Our record, not the shared item (v0.100.4): the restore re-adopts whatever is saved here as
		// ours, so saving another add-on's Freeze would make it ours after a reload.
		effects: HELD_STATES.flatMap((h) => (h.effect && fx.heldByUs(h.effect) ? [h.effect] : [])),
		suppressed: (["clothing", "bondage", "activity"] as senses.SuppressionCategory[]).filter(senses.isSuppressed),
		pose: null, selfTouch: { all: false, groups: [] }, speechBlocked: false, screenFade: 0, numb: false, illusion: null,
	};
	for (const h of HELD_STATES) Object.assign(out, h.save?.());
	return out;
}

/** Put back everything a save has. */
export function restoreHeld(saved: SavedHeld, hypnotistId: number | null): void {
	for (const h of HELD_STATES) {
		// ALWAYS applied, not only when missing from the item (v0.100.4): applyEffect is idempotent, and is
		// also what puts the effect back in our own record, which the code that acts on "our" freeze reads.
		if (h.effect && saved.effects?.includes(h.effect)) fx.applyEffect(h.effect);
		h.restore?.(saved, hypnotistId);
	}
}

function letGo(h: HeldState): void {
	if (h.release) h.release();
	else if (h.effect) fx.removeEffect(h.effect);
}

/** Is anything holding her now (v1.80.0, the boop wake-up)? */
export function anythingHeld(): boolean {
	return HELD_STATES.some((h) => (h.says ?? []).some((r) => r.on()));
}

/** Her pose first (v1.109.1). Letting go of the freeze sends her whole look, pose included, and the server sends that
 * back to her own game: sent while she still knelt, it put her on her knees again just after she stood up. */
function lettingGoOrder(): HeldState[] {
	return [...HELD_STATES].sort((a, b) => Number(b.name === "pose") - Number(a.name === "pose"));
}

/** Let go of everything there is. */
export function letGoOfAll(): void {
	for (const h of lettingGoOrder()) letGo(h);
}

/** What a trance's end takes off her. The ones with an end of their own (denial, the illusion, a pending
 * forget) are the caller's: an ordinary wake and the safeword treat them differently (session.ts). */
export function letGoOfTrance(): void {
	for (const h of lettingGoOrder()) if (!h.ownEnd) letGo(h);
}

/** She unticked a permission: what answers to it lets go at once. */
export function revokeHeld(key: keyof FeatureToggles): void {
	for (const h of HELD_STATES) {
		if (!h.permissions?.includes(key)) continue;
		if (h.revoke) h.revoke();
		else letGo(h);
	}
}

/** Do we appear to be wearing our OWN effects with nothing to explain them?
 *
 * Asked even when there is no saved state, and that is the point: an orphaned Freeze from a crash we
 * never got to write down is exactly the case that leaves somebody stuck. */
export function hasOrphanedEffects(): boolean {
	return HELD_STATES.some((h) => [...(h.effect ? [h.effect] : []), ...(h.onItem ?? [])].some(fx.hasOwnEffect));
}

/** Everything in force, in the order a subject would think of it: what my body is doing, then what I
 * can perceive. Reports the OFF states too: "Nothing is holding you" is the answer most worth being
 * able to trust, and a readout that only ever lists problems cannot give it. */
/** What holds her now, by state name, read live (v1.96.2, on-now.ts): whatever put it on, her trance
 * defaults included. The freeze says "+full" when no one else can move her either. */
export function heldNow(): string[] {
	return HELD_STATES.filter((h) => h.says?.some((r) => { try { return r.on(); } catch { return false; } })).map((h) =>
		h.name === "freeze" && poses.isHeldFully() ? "freeze+full" : h.name,
	);
}

export function describeHeld(): string[] {
	const said = HELD_STATES.flatMap((h) => h.says ?? []).map((r) => ({ ...r, isOn: r.on() }));
	if (!said.some((r) => r.isOn)) return ["Nothing is holding you right now."];
	const lines = (about: Readout["about"]) =>
		said.filter((r) => r.about === about).map((r) => {
			const detail = r.isOn ? r.detail?.() : "";
			return `  ${r.isOn ? "ON " : "-  "} ${r.label}${detail ? ` (${detail})` : ""}`;
		});
	return ["Currently in force:", "body:", ...lines("body"), "perception:", ...lines("perception")];
}
