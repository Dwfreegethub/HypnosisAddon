import { log, warn } from "./log";
import { announce, announceBodyPart } from "./flavor";
import { tellPlayer } from "./notify";
import { heldByUs } from "./effects";
import { getFeatures } from "./storage";

// Blocking the subject from touching THEMSELVES — either at all (while frozen) or on
// named body parts ("you cannot touch your breasts").
//
// This hooks ActivityRun rather than joining the message-handler chain, and the difference
// matters. ActivityRun (Activity.js) is the single entry point for performing an activity,
// and it does three things in order: applies arousal via ActivityEffect, runs the actor's
// own self-effect, then sends the ChatRoomChat message. Not calling next() therefore stops
// all three — the activity genuinely doesn't happen, rather than happening invisibly.
//
// That's the opposite of suppression.ts, which deliberately lets everything happen and only
// hides the message. Here the point is that nothing occurs at all, so no arousal, and
// nobody else sees an activity message either.
//
// Scope: SELF-touch only. ActivityRun runs on the actor's own client, so this can only
// govern what the player does to themselves — which is exactly what was asked for. Someone
// else touching them runs on THEIR client and is out of reach here by construction.

/** Spoken body-part words -> the BC asset groups they cover.
 *
 * The right-hand side is BC's AROUSAL ZONE list, not a guess — every name here appears in
 * Screens/Character/Preference/Text_Preference.csv as an ArousalZoneItem* row, which is
 * also the complete set of groups any activity can target. That list is worth reading
 * before adding an entry, because BC's zone names do not line up with anatomy the way you
 * would expect:
 *
 *   ItemVulva            "Pussy & Vagina"
 *   ItemVulvaPiercings   "Clitoris"     <- NOT a piercing slot for activity purposes
 *   ItemFeet             "Lower Legs"
 *   ItemBoots            "Feet & Toes"
 *   ItemLegs             "Upper Legs"
 *   ItemPelvis           "Pelvis & Belly"
 *   ItemTorso            "Torso & Ribs"
 *
 * There is no ItemPenis or ItemGlans group. A character with a penis uses ItemVulva and
 * ItemVulvaPiercings like everyone else — the penis wording exists only in ActivityRun's
 * chat tag (ActivityBuildChatTag maps ItemVulva->ItemPenis, ItemVulvaPiercings->ItemGlans
 * purely to pick the message). So the anatomy words below deliberately share slots.
 *
 * Plural and singular both present because people say both. */
export const BODY_PARTS: Record<string, string[]> = {
	breasts: ["ItemBreast", "ItemNipples"],
	breast: ["ItemBreast", "ItemNipples"],
	chest: ["ItemBreast", "ItemNipples"],
	tits: ["ItemBreast", "ItemNipples"],
	boobs: ["ItemBreast", "ItemNipples"],
	nipples: ["ItemNipples"],
	nipple: ["ItemNipples"],
	// The broad words cover the clitoris too; the specific ones don't reach back.
	pussy: ["ItemVulva", "ItemVulvaPiercings"],
	vulva: ["ItemVulva", "ItemVulvaPiercings"],
	cunt: ["ItemVulva", "ItemVulvaPiercings"],
	clit: ["ItemVulvaPiercings"],
	clitoris: ["ItemVulvaPiercings"],
	// Same two slots as above — see the note on ItemPenis not existing.
	cock: ["ItemVulva", "ItemVulvaPiercings"],
	penis: ["ItemVulva", "ItemVulvaPiercings"],
	dick: ["ItemVulva", "ItemVulvaPiercings"],
	tip: ["ItemVulvaPiercings"],
	crotch: ["ItemVulva", "ItemVulvaPiercings", "ItemPelvis"],
	butt: ["ItemButt"],
	ass: ["ItemButt"],
	bottom: ["ItemButt"],
	bum: ["ItemButt"],
	mouth: ["ItemMouth"],
	lips: ["ItemMouth"],
	face: ["ItemHead"],
	head: ["ItemHead"],
	hair: ["ItemHead"],
	ears: ["ItemEars"],
	ear: ["ItemEars"],
	nose: ["ItemNose"],
	neck: ["ItemNeck"],
	throat: ["ItemNeck"],
	// "Legs" as spoken means the whole leg, so it takes both of BC's leg zones.
	legs: ["ItemLegs", "ItemFeet"],
	leg: ["ItemLegs", "ItemFeet"],
	thighs: ["ItemLegs"],
	thigh: ["ItemLegs"],
	feet: ["ItemBoots"],
	foot: ["ItemBoots"],
	toes: ["ItemBoots"],
	hands: ["ItemHands"],
	arms: ["ItemArms"],
	arm: ["ItemArms"],
	shoulders: ["ItemArms"],
	shoulder: ["ItemArms"],
	belly: ["ItemPelvis", "ItemTorso"],
	stomach: ["ItemPelvis", "ItemTorso"],
	tummy: ["ItemPelvis", "ItemTorso"],
	waist: ["ItemTorso"],
	ribs: ["ItemTorso"],
	hips: ["ItemPelvis"],
};

/** Blocked group name → the word the subject was told, so the flavor text can use their
 * hypnotist's own wording ("your breasts") rather than a raw group name. */
const blockedGroups = new Map<string, string>();
/** Set by "you cannot touch yourself" — everything, without naming a part. */
let blockAllSelfTouch = false;
/** "you cannot touch others" (v1.44.0, DW 2026-12-11): her own hands on anyone else, activities and
 * items both. Our Freeze does the same while it holds ("frozen means frozen", now for others too). */
let blockOthers = false;

// A commanded activity is INVOLUNTARY — the hypnotist is driving it — so it must pierce the
// self-touch block, which only ever meant to stop the subject's OWN hand (DW's rule, 2026-09-12).
// The command resolver in voice.ts wraps its ActivityRun in begin/endCommandedActivity, and this
// hook then stands aside. It does NOT weaken the physical checks: the resolver vets Freeze itself
// before it ever runs, and BC's own ActivityAllowedForGroup still filters chastity/bound/distance.
let commandInProgress = false;
export function beginCommandedActivity(): void {
	commandInProgress = true;
}
export function endCommandedActivity(): void {
	commandInProgress = false;
}

export function setBodyPartBlocked(word: string, groups: string[], on: boolean): void {
	for (const g of groups) {
		if (on) blockedGroups.set(g, word);
		else blockedGroups.delete(g);
	}
}

export function setAllSelfTouchBlocked(on: boolean): void {
	blockAllSelfTouch = on;
}

export function setOthersTouchBlocked(on: boolean): void {
	blockOthers = on;
}

export function othersTouchBlocked(): boolean {
	return blockOthers;
}

export function clearSelfTouchBlocks(): void {
	blockedGroups.clear();
	blockAllSelfTouch = false;
	blockOthers = false;
}

/** Why her own hands may not reach someone else right now, or null. OUR Freeze only, never a real
 * restraint's (the v0.81.1 lesson below); the master switch is a floor (rule 2). */
function othersRefusal(): "touchothers-frozen" | "touchothers-blocked" | null {
	if (!getFeatures().hypnoEnabled) return null;
	if (heldByUs("Freeze")) return "touchothers-frozen";
	if (blockOthers) return "touchothers-blocked";
	return null;
}

const ITEM_NOTICE_GAP_MS = 10_000;
let lastItemNotice = 0;
/** Reaching for someone's items: said privately, at most every 10 s (each click on a body area asks). */
function tellItemRefused(why: "touchothers-frozen" | "touchothers-blocked"): void {
	const now = Date.now();
	if (now - lastItemNotice < ITEM_NOTICE_GAP_MS) return;
	lastItemNotice = now;
	tellPlayer(why === "touchothers-frozen" ? "You reach for them, and nothing of you moves." : "Your hands stay off them. You cannot touch anyone else right now.");
}

/** Everything currently blocked, in a form that survives being written to storage and read
 * back. Group -> word, plus the blanket flag; see recovery.ts. */
export function selfTouchSnapshot(): { all: boolean; groups: [string, string][]; others?: boolean } {
	return { all: blockAllSelfTouch, groups: [...blockedGroups.entries()], ...(blockOthers ? { others: true } : {}) };
}

/** Put back exactly what selfTouchSnapshot() recorded. */
export function restoreSelfTouch(snap: { all: boolean; groups: [string, string][]; others?: boolean }): void {
	clearSelfTouchBlocks();
	blockAllSelfTouch = !!snap?.all;
	blockOthers = !!snap?.others;
	for (const [group, word] of snap?.groups ?? []) blockedGroups.set(group, word);
}

export function describeSelfTouchBlocks(): string {
	const parts = [...new Set(blockedGroups.values())];
	return `${blockOthers ? "touching others blocked; " : ""}${blockAllSelfTouch ? "all self-touch blocked; " : ""}${parts.length ? `parts: ${parts.join(", ")}` : "no parts blocked"}`;
}

function isSelfActivity(actor: any, acted: any): boolean {
	return !!actor?.IsPlayer?.() && !!acted?.IsPlayer?.();
}

/** Resolve the group the activity actually lands on, following BC's mirror mapping —
 * ItemNipples mirrors to ItemBreast for activity purposes, so blocking one has to
 * cover the other or the block is trivially sidestepped. */
function groupNamesFor(targetGroup: any): string[] {
	const names = [targetGroup?.Name].filter(Boolean) as string[];
	try {
		const mirrored = ActivityGetGroupOrMirror?.(Player?.AssetFamily ?? "Female3DCG", targetGroup?.Name);
		if (mirrored?.Name && !names.includes(mirrored.Name)) names.push(mirrored.Name);
	} catch {
		/* mirror lookup is a nicety, not a requirement */
	}
	return names;
}



export function installSelfTouch(modApi: any): void {
	modApi.hookFunction(
		"ActivityRun",
		10,
		((args: any[], next: (args: any[]) => any) => {
			try {
				// A commanded activity was already vetted by the resolver; the voluntary-touch
				// block must not stop it. Physical limits are handled elsewhere, not here.
				if (commandInProgress) return next(args);
				// The master switch is a floor for this hook itself, not only for the state it
				// reads (rule 2). hardFloorStop() already clears that state, but whatever is left
				// behind, an add-on that is switched off must never stop anyone's hand.
				if (!getFeatures().hypnoEnabled) return next(args);
				const [actor, acted, targetGroup] = args;
				// Her own hand on someone else (v1.44.0, DW): frozen, or "you cannot touch others".
				if (actor?.IsPlayer?.() && acted && !acted.IsPlayer?.()) {
					const why = othersRefusal();
					if (why) {
						announce(why);
						return undefined;
					}
				}
				if (isSelfActivity(actor, acted)) {
					// Frozen means frozen. Reaching for yourself is still moving, so OUR Freeze
					// covers it rather than needing its own setting — anyone who consented to
					// being frozen consented to this.
					//
					// OURS, not any Freeze. Player.HasEffect("Freeze") is also true for a real
					// device that freezes, and reading it here was the "permanent self-touch
					// lockout" (v0.81.1): a restraint kept tripping this block with no session,
					// no permission and no add-on behind it, surviving the safeword and the master
					// switch, and narrating the restraint to the room as hypnosis. What a real
					// restraint allows is BC's decision (ActivityAllowedForGroup), not ours — the
					// same our-versus-real split voice.ts draws for commanded touch.
					if (heldByUs("Freeze")) {
						announce("selftouch-frozen");
						return undefined;
					}
					if (blockAllSelfTouch) {
						announce("selftouch-blocked");
						return undefined;
					}
					for (const name of groupNamesFor(targetGroup)) {
						const word = blockedGroups.get(name);
						if (word) {
							announceBodyPart(word);
							return undefined;
						}
					}
				}
			} catch (err) {
				// A bug here must never make activities impossible — fall through to normal.
				warn("self-touch check failed:", err);
			}
			return next(args);
		}) as any,
	);
	log("self-touch hook installed on ActivityRun");

	// Items on someone else (v1.44.0, DW: "touching plus items"). R134 Dialog.js: every item action on
	// another character (use, swap, remove, lock, an option change) starts from one of their body
	// areas being focused, DialogChangeFocusToGroup(C, Group) with C that character; refusing that
	// keeps her out of their item and activity menus. DialogItemClick(ClickItem, C) is guarded too,
	// for a menu already open when the hold began. Her own body (C = Player) is never stopped here.
	modApi.hookFunction(
		"DialogChangeFocusToGroup",
		10,
		((args: any[], next: (args: any[]) => any) => {
			try {
				const [C, group] = args;
				if (group && C && !C.IsPlayer?.()) {
					const why = othersRefusal();
					if (why) {
						tellItemRefused(why);
						return undefined;
					}
				}
			} catch (err) {
				warn("touch-others focus check failed:", err);
			}
			return next(args);
		}) as any,
	);
	modApi.hookFunction(
		"DialogItemClick",
		10,
		((args: any[], next: (args: any[]) => any) => {
			try {
				const C = args[1];
				if (C && !C.IsPlayer?.()) {
					const why = othersRefusal();
					if (why) {
						tellItemRefused(why);
						return undefined;
					}
				}
			} catch (err) {
				warn("touch-others item check failed:", err);
			}
			return next(args);
		}) as any,
	);
}
