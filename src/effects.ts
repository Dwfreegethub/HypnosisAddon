import { log, warn, isDebugLogging } from "./log";
import { tellPlayer, tellRoom, fillTokens } from "./notify";
import { REAL_EFFECT_NAMES } from "./real-effects";

// Same technique LSCG uses (verified in their src/utils.ts): piggyback the always-worn,
// invisible "Emoticon" appearance item's Property.Effect array rather than depending on
// a real physical restraint. Works for a suggestion-driven effect with no item involved.
const EMOTICON_ASSET_NAME = "Emoticon";

// Every effect we inject onto the Emoticon item must be listed here. BC's own validation
// (ValidationSanitizeEffects in Validation.js) filters an item's Property.Effect down to
// what the *asset* permits, dropping anything not in Asset.Effect or Asset.AllowEffect.
// "Leash" is no longer put on (v1.1.0): follow.ts now answers BC's leash checks itself, since
// a client without ECHS strips an injected Leash. It stays listed so a Leash left on the item by
// v1.0.1 or earlier is still recognised as ours and can be taken off.
// v1.22.0: and the ones "the ropes feel real" takes from imagined items (real-effects.ts).
const MANAGED_EFFECTS = ["Freeze", "BlockWardrobe", "DenialMode", "Leash", ...REAL_EFFECT_NAMES];

function findEmoticonItem(character: any): any {
	return character?.Appearance?.find((a: any) => a?.Asset?.Name === EMOTICON_ASSET_NAME);
}

/** Add our effects to the shared Emoticon asset definition. Returns false if BC's assets
 * aren't loaded yet (so the caller can retry).
 *
 * This has to happen on EVERY client, not just one applying an effect. Traced through the
 * live client source: an incoming appearance sync runs ChatRoomSyncCharacter ->
 * CharacterLoadOnline -> CharacterOnlineRefresh -> ServerAppearanceLoadFromBundle ->
 * ValidationResolveAppearanceDiff -> ValidationSanitizeProperties -> ValidationSanitizeEffects,
 * which strips any Property.Effect entry missing from that client's own copy of the
 * asset's AllowEffect. Asset.AllowEffect is a client-local definition and is NOT part of
 * the synced appearance bundle, so a sender patching it locally (as applyEffect used to do
 * on its own) only ever fixed their own view: the subject felt the effect, but every
 * *viewer* silently dropped it, leaving HasEffect() false for them forever. That's what
 * made the remote panel's buttons never flip to "Release" (back then; the panel now asks her
 * client over ECHS messages, see below).
 *
 * Checked 2026-12-13 (v1.42.1 side finding): under live R134 other clients don't receive the
 * Emoticon's effects at all. ItemPropertiesCompress bundles Effect only for assets whose
 * AllowEffect has IsLeashed, and the Emoticon's doesn't. Nothing in ECHS needs them to: the leash
 * is answered on her side (follow.ts hooks ChatRoomCanBeLeashedBy), "no one else can move you" is
 * enforced by her own client, and the popup, panel and test bot learn her state from ECHS's own
 * state messages. The allow-list still matters for her OWN client's validation of her appearance.
 *
 * Patching the asset is safe for the room at large — the sanitize-and-correct path in
 * ServerAppearanceLoadFromBundle only rebroadcasts for `C.IsPlayer()`, so players without
 * this add-on drop the effect from their local copy without correcting it back for anyone. */
export function ensureEffectsAllowed(): boolean {
	if (typeof Asset === "undefined" || !Array.isArray(Asset) || Asset.length === 0) return false;
	// Item.Asset points into this shared global array, so patching the definition here
	// covers the Emoticon item on every character at once, including remote ones.
	const assets = Asset.filter((a: any) => a?.Name === EMOTICON_ASSET_NAME);
	if (assets.length === 0) return false;
	for (const asset of assets) {
		asset.AllowEffect ??= [];
		for (const effect of MANAGED_EFFECTS) {
			if (!asset.AllowEffect.includes(effect)) asset.AllowEffect.push(effect);
		}
	}
	return true;
}

/** Patch the allow-list as early as possible, retrying until BC's assets exist. Must win
 * this race before the first appearance sync arrives, or that sync's effects get stripped
 * on the way in (a later sync re-delivers them, so a slow patch self-corrects). */
export function installEffectAllowList(): void {
	if (ensureEffectsAllowed()) {
		log("Emoticon effect allow-list patched");
		return;
	}
	let tries = 0;
	const timer = setInterval(() => {
		tries += 1;
		if (ensureEffectsAllowed()) {
			clearInterval(timer);
			log(`Emoticon effect allow-list patched after ${tries} retries`);
		} else if (tries >= 60) {
			clearInterval(timer);
			warn("gave up patching Emoticon effect allow-list — BC assets never appeared");
		}
	}, 500);
}

// --- Pose ----------------------------------------------------------------------------
// Lives here rather than in voice.ts so session.ts can reset a suggested pose when a
// session ends without the two modules importing each other in a cycle (voice.ts already
// depends on session.ts for the session gate).

// Two groups, legs and arms, so that "hands behind your back" does not stand a kneeling
// subject up and "kneel" does not drop her arms. BC keeps both in the one ActivePose array.
//
// NAMES VERIFIED by DW against upstream Typedef.d.ts, 2026-09-23 (docs/bc-pose-reference.md).
// BC has 15 poses and these are the ones a spoken line can reach; TapedHands (BodyHands) and
// Suspension (BodyAddon) are item-driven and left out. The brief's Sit, CrossedArms and
// Surrender do not exist in BC, and its HandsBehindBack, OverHead and Yoke are really BackCuffs,
// OverTheHead and Yoked. Correct a name here and nowhere else.
//
// STILL UNCONFIRMED: that setting one named pose leaves the other category alone. That is what
// BC's categories are for, but the setter itself was not read. The read-back below logs a
// warning if the other group was lost, which is what to look for in a live run.

export type PoseGroup = "stance" | "arms";

/** The base pose names are in here so clearing a group also clears BC's explicit neutral
 * for it (BaseLower / BaseUpper). AllFours and Hogtied are BodyFull in BC, not BodyLower:
 * they sit in the stance group because they are what a leg command reaches, but setting
 * one is expected to take the arms with it. */
export const POSE_GROUPS: Record<PoseGroup, readonly string[]> = {
	stance: ["Kneel", "KneelingSpread", "Spread", "LegsClosed", "AllFours", "Hogtied", "BaseLower"],
	arms: ["BackCuffs", "BackBoxTie", "BackElbowTouch", "OverTheHead", "Yoked", "BaseUpper"],
};

/** BC's BodyFull poses: whole-body, so they displace an arm pose and an arm pose displaces them. */
const FULL_BODY_POSES: readonly string[] = ["AllFours", "Hogtied"];

export function poseGroupOf(pose: string): PoseGroup | null {
	if (POSE_GROUPS.stance.includes(pose)) return "stance";
	if (POSE_GROUPS.arms.includes(pose)) return "arms";
	return null;
}

/** The pose a suggestion put each group in, or null where the pose is the player's own. */
const ours: Record<PoseGroup, string | null> = { stance: null, arms: null };

/** ActivePose as a list, whatever shape it arrives in. */
function currentPoses(): string[] {
	const p = Player?.ActivePose;
	if (Array.isArray(p)) return p.filter((x: unknown): x is string => typeof x === "string");
	return typeof p === "string" && p ? [p] : [];
}

/** Set (or with null, clear) one group of the player's pose, following BC's own kneel/stand
 * sequence from ChatRoom.js: CharacterSetActivePose only changes the pose locally — the room
 * is told separately via ChatRoomCharacterPoseUpdate. Only the pose goes to the room, not the
 * whole appearance.
 *
 * Returns whether it took. Rule 5: bondage can refuse a pose, and so can a name BC does not
 * know, and before this the add-on announced the kneel either way.
 *
 * BONDAGE IS ASKED FIRST (v1.5.1). BC's PoseSetActive writes ActivePose WITHOUT checking any item
 * (R132 Pose.js:201); what is drawn is worked out afterwards by PoseRefresh, which filters ActivePose
 * through each item's AllowActivePose into Player.PoseMapping. So ActivePose always "took", the
 * room was told she knelt in a leg binder, and the kneel waited in ActivePose until the binder came
 * off and she knelt then (DW's live run of script_test D2, 2026-11-08). We now ask BC's own
 * PoseAvailable before writing, and judge "landed" by what is drawn, not by what was asked for. */
export function setSuggestedPose(pose: string | null, group: PoseGroup = poseGroupOf(pose ?? "") ?? "stance"): boolean {
	const target = pose ?? (group === "arms" ? "BaseUpper" : "BaseLower");
	if (!poseAllowedByItems(target)) {
		log(`pose: ${group} → ${pose ?? "neutral"} refused by items; AllowedActivePoseMapping=${JSON.stringify(Player?.AllowedActivePoseMapping)}`);
		return false;
	}
	const before = currentPoses();
	const otherGroup: PoseGroup = group === "stance" ? "arms" : "stance";
	const keep = before.filter((p) => poseGroupOf(p) === otherGroup);
	// OUR pose change: the hypnotist's spoken command still moves a held-still subject (DW,
	// 2026-09-26), so the PoseSetActive hold lets these through.
	// THE COMMAND WINS OVER OUR OWN FREEZE (v0.92.3), as it already does for undressing. Other
	// add-ons (WCE, LSCG) hook PoseSetActive AFTER our hold and can refuse to pose a character
	// who is frozen — and since v0.90.2 our Freeze really is on her, so DW found the hypnotist's
	// spoken pose commands refused. For the moment of our own change, OUR Freeze is left out of
	// her effects (the CharacterGetEffects hook reads ownPoseChange) and BC's cache rebuilt, so
	// whatever asks sees her as a real restraint would leave her. A real restraint's Freeze stays.
	// Local only: nothing is sent to the room, and the cache is rebuilt again straight after.
	const liftOwnFreeze = ownPoseChange === 0 && OWN_EFFECTS.has("Freeze");
	markOwnAction();
	ownPoseChange++;
	echsPoseDepth++;
	if (liftOwnFreeze) refreshOwnEffects();
	try {
		if (pose !== null) {
			CharacterSetActivePose(Player, pose);
		} else {
			// There is no "clear one group" call to rely on, so reset and put the other group back.
			CharacterSetActivePose(Player, null);
			for (const p of keep) CharacterSetActivePose(Player, p);
		}
	} finally {
		ownPoseChange--;
		echsPoseDepth--;
		if (liftOwnFreeze) refreshOwnEffects();
	}
	const after = currentPoses();
	// Judged by what is DRAWN (PoseMapping, rebuilt synchronously by CharacterRefresh inside
	// PoseSetActive), falling back to ActivePose where there is no mapping to read.
	const shown = drawnPoses() ?? after;
	// Cleared means nothing but the group's neutral is left in it.
	const landed = pose !== null
		? after.includes(pose) && shown.includes(pose)
		: !shown.some((p) => POSE_GROUPS[group].includes(p) && !p.startsWith("Base"));
	if (!landed) {
		// Asked for but not drawn: take the request back, so it does not wait in ActivePose and
		// land later, when the item that blocked it comes off. Nothing has gone to the room yet.
		if (!samePoses(after, before)) {
			Player.ActivePose = before;
			if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false);
		}
		log(`pose: ${group} → ${pose ?? "neutral"} did not take; ActivePose=${JSON.stringify(Player?.ActivePose)} PoseMapping=${JSON.stringify(Player?.PoseMapping)}`);
		return false;
	}
	// The hold now holds her HERE. Before the room is told, so the ServerSend guard knows this one.
	noteHeldPose();
	if (ServerPlayerIsInChatRoom()) {
		ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose });
	}
	// Losing the other group is expected when a whole-body pose is involved on either side.
	const lost = keep.filter((p) => !after.includes(p) && !FULL_BODY_POSES.includes(p));
	if (lost.length && !FULL_BODY_POSES.includes(pose ?? "")) warn(`pose: setting ${group} to ${pose ?? "neutral"} also lost ${lost.join(", ")}`);
	ours[group] = pose;
	return true;
}

/** BC's pose category for one of ours: PoseRecord where BC has it, else from our own groups. */
function poseCategory(pose: string): string {
	const rec = typeof PoseRecord === "object" && PoseRecord ? PoseRecord[pose] : undefined;
	if (rec && typeof rec.Category === "string") return rec.Category;
	if (FULL_BODY_POSES.includes(pose)) return "BodyFull";
	return poseGroupOf(pose) === "arms" ? "BodyUpper" : "BodyLower";
}

/** Do her items allow this pose at all? BC's PoseAvailable (R132 Pose.js:155), which only reads
 * AllowedActivePoseMapping, the intersection of every worn item's AllowActivePose. Deliberately NOT
 * PoseCanChangeUnaided: that also refuses for Freeze and the owner's BlockChangePose rule, and a
 * spoken command moves a held-still subject (DW, 2026-09-26). What bondage cannot draw, it cannot. */
function poseAllowedByItems(pose: string): boolean {
	const category = poseCategory(pose);
	if (typeof PoseAvailable === "function") return !!PoseAvailable(Player, category, pose);
	const list = Player?.AllowedActivePoseMapping?.[category];
	return !Array.isArray(list) || list.includes(pose);
}

/** The poses BC is drawing her in (Player.PoseMapping values), or null where there is none to read. */
function drawnPoses(): string[] | null {
	const m = Player?.PoseMapping;
	if (!m || typeof m !== "object") return null;
	return Object.values(m).filter((x: unknown): x is string => typeof x === "string");
}

/** The poses suggestions put the player in and that are still in place, or null. Saved
 * across a reconnect so that waking still knows it has something to undo — Player.ActivePose
 * itself survives on the server, but the knowledge that WE set it does not. */
export function suggestedPose(): string[] | null {
	const now = currentPoses();
	const list = (["stance", "arms"] as PoseGroup[]).map((g) => ours[g]).filter((p): p is string => !!p && now.includes(p));
	return list.length ? list : null;
}

/** Put saved poses back. Accepts the old single-string and whole-array shapes too, since a
 * save written by an earlier version can still be waiting in the browser. */
export function restoreSuggestedPose(saved: string | string[] | null | undefined): void {
	const list = Array.isArray(saved) ? saved : saved ? [saved] : [];
	for (const p of list) if (typeof p === "string" && p) setSuggestedPose(p);
}

/** Undo the poses a suggestion put the player in, one group or both. Deliberately leaves a
 * pose they chose themselves alone — ending a session shouldn't yank someone out of their own
 * kneel, and one they have since changed out of is theirs now. With `only`, clears the group
 * only while that exact pose is the one a suggestion set. */
export function clearSuggestedPose(group?: PoseGroup, only?: string): void {
	const now = currentPoses();
	for (const g of group ? [group] : (["stance", "arms"] as PoseGroup[])) {
		const p = ours[g];
		// `only`: a trigger undoing its own kneel must not also undo a spread said since.
		if (only && p !== only) continue;
		ours[g] = null;
		if (p && now.includes(p)) setSuggestedPose(null, g);
	}
}

// --- Trance states -------------------------------------------------------------------
// Unlike Freeze/BlockWardrobe these are NOT BC effects — they're purely local to this
// client, enforced by hooks in main.ts. Nothing about them syncs, and nothing about them
// is visible to anyone else. Kept here so session.ts and voice.ts can both reach them
// without importing each other.

let speechBlocked = false;
/** Opacity of the trance veil, 0 = off. */
let screenFade = 0;

/** The design doc asks for "a soft white or grey veil at ~30% opacity — dreamlike without
 * cutting off visual context". Player-adjustable later. */
export const TRANCE_FADE_OPACITY = 0.3;
/** Walking trance: the same veil dropped to near-nothing. Still under, still parsing
 * suggestions, but ambulatory — so the fade thins to a hint rather than lifting, and the
 * movement lock comes off. The doc's "~5-10% opacity (near-invisible)". */
export const WALKING_FADE_OPACITY = 0.08;

/** Whether the subject is in walking trance right now. Local-only, like the fade — nobody
 * else can see it, which is the point: to the room the subject looks awake. */
let walkingTrance = false;
export function setWalkingTrance(on: boolean): void {
	walkingTrance = on;
}
export function isWalkingTrance(): boolean {
	return walkingTrance;
}

export function setSpeechBlocked(blocked: boolean): void {
	speechBlocked = blocked;
}

export function isSpeechBlocked(): boolean {
	return speechBlocked;
}

/** True only while a trigger is speaking FOR the subject (v0.90.0). The speech-block hook lets
 * that one line through: being silenced stops the subject speaking of their own accord, and a
 * forced line is the hypnotist speaking through them. BC's own BlockTalk rule and gag still apply. */
let forcedSpeaking = false;
export function withForcedSpeech<T>(send: () => T): T {
	forcedSpeaking = true;
	try {
		return send();
	} finally {
		forcedSpeaking = false;
	}
}
export function isForcedSpeech(): boolean {
	return forcedSpeaking;
}

export function setScreenFade(opacity: number): void {
	screenFade = Math.max(0, Math.min(1, opacity));
}

export function getScreenFade(): number {
	return screenFade;
}

/** The part of the canvas the trance veil covers: the chat room's character half, x 0-1003
 * by the full height. That is the rect BC's own ChatRoomDrawArousalOverlay fills (verified
 * for prompt.ts against Screens/Online/ChatRoom/ChatRoom.js), so the veil lies over the
 * bodies and nothing else — the room's menu buttons, the chat log and any dialog on the
 * right half stay clear. */
export const VEIL_WIDTH = 1003;

/** Paints the veil, if there is one. Called from the ChatRoomRun hook in main.ts after the
 * room has drawn, so it is only ever painted on the chat room screen.
 *
 * It used to paint after DrawProcess across the whole canvas, which put a white wash over
 * every menu, the settings screens, the wardrobe and BC's own dialogs — whatever was on
 * screen. The design asked for a veil over the scene, not over the game.
 *
 * It steps aside while BC is darkening her screen for blindness (v0.93.1, DW: "the black and white
 * make the screen look gray"). A white wash over BC's dark lifts it towards grey, so "you cannot
 * see" looked like fog, not black. Asked of BC's own CharacterGetDarkFactor (R132 Character.js),
 * so it covers our sight suggestions and a real blindfold alike, and follows BC's own exceptions
 * (photo mode, VR avatars): wherever BC does not darken, the veil stays. It returns by itself the
 * frame her sight comes back. */
export function drawTranceVeil(opts: { spiral?: number; rgb?: string; now?: number } = {}): boolean {
	if (screenFade <= 0) return false;
	if (typeof CharacterGetDarkFactor === "function" && CharacterGetDarkFactor(Player) < 1) return false;
	if (opts.spiral && opts.spiral > 0 && opts.rgb) {
		const sprite = spiralSprite(opts.rgb);
		if (sprite) {
			drawSpiral(sprite, opts.spiral, opts.now ?? Date.now());
			return true;
		}
		// No canvas to build it on: the grey veil instead, and said once (rule 5).
		if (!spiralFailNoted) {
			spiralFailNoted = true;
			warn("trance spiral: could not build the spiral image, showing the plain fade instead");
		}
	}
	MainCanvas.save();
	MainCanvas.fillStyle = `rgba(255, 255, 255, ${screenFade})`;
	MainCanvas.fillRect(0, 0, VEIL_WIDTH, MainCanvasHeight);
	MainCanvas.restore();
	return false;
}

// --- The trance spiral (v1.9.0, JAX 2026-11-02, DW 2026-11-08) ---------------------------------
// Her choice, off by default: while the fade is on, a slowly turning spiral in her pulse colour
// takes the grey veil's place, and a landed command flashes the spiral instead of glowing at the
// edge. Technique reference only (rule 7): LSCG's hypno spiral overlay, a turning spiral drawn
// over the screen with a strength that follows a level. Nothing of its code; drawn here from
// scratch. Same rect as the veil, and the same step-aside while BC darkens her screen.
//
// v1.9.1, DW after seeing it: v1.9.0's one strength (0.36) was "a little too dark", so three to
// choose from, and the command's swell became a flash: "more sudden, more of a flash and less of a
// fade in and out". One sharp flash per command, never repeating on its own.
/** One turn, in ms. Slow, so it drifts rather than spins. */
export const SPIRAL_TURN_MS = 12_000;
/** The spiral's opacity in a full trance, per strength; a walking trance thins it in proportion,
 * as it thins the veil. Heavy is v1.9.0's only strength. */
export const SPIRAL_ALPHAS: Record<string, number> = { light: 0.15, medium: 0.25, heavy: 0.36 };
/** How much brighter the spiral gets at the peak of a command's flash. */
export const SPIRAL_FLASH_BOOST = 0.35;
/** The flash: up in this long... */
export const SPIRAL_FLASH_RISE_MS = 60;
/** ...and gone again in this long, falling fastest at first. */
export const SPIRAL_FLASH_FALL_MS = 450;
/** When the last command landed, for the flash. Unlike the glow, a second command re-flashes. */
let spiralFlashAt = 0;
const SPIRAL_SPRITE_SIZE = 1024;
const SPIRAL_ARMS = 3;
const SPIRAL_TURNS = 3.5;
/** Half the drawn size: past the corners of the 1003 x 1000 view from its centre (about 707). */
export const SPIRAL_RADIUS = 720;
let spiralCache: { rgb: string; canvas: any } | null = null;
let spiralFailNoted = false;

/** The spiral in this colour, built once per colour. Null if there is no canvas to build it on. */
function spiralSprite(rgb: string): any {
	if (spiralCache?.rgb === rgb) return spiralCache.canvas;
	if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
	const canvas: any = document.createElement("canvas");
	canvas.width = canvas.height = SPIRAL_SPRITE_SIZE;
	const ctx = canvas.getContext?.("2d");
	if (!ctx) return null;
	const c = SPIRAL_SPRITE_SIZE / 2;
	const end = SPIRAL_TURNS * 2 * Math.PI;
	const grow = c / end;
	ctx.strokeStyle = `rgb(${rgb})`;
	ctx.lineCap = "round";
	for (let arm = 0; arm < SPIRAL_ARMS; arm++) {
		const offset = (arm * 2 * Math.PI) / SPIRAL_ARMS;
		let px = c;
		let py = c;
		for (let t = 0.3; t <= end; t += 0.04) {
			const r = grow * t;
			const x = c + r * Math.cos(t + offset);
			const y = c + r * Math.sin(t + offset);
			// Thicker further out, so the arms read as bands, not threads.
			ctx.lineWidth = 2 + r * 0.16;
			ctx.beginPath();
			ctx.moveTo(px, py);
			ctx.lineTo(x, y);
			ctx.stroke();
			px = x;
			py = y;
		}
	}
	spiralCache = { rgb, canvas };
	return canvas;
}

/** 0 to 1: how much of the flash is showing. 0 when none, at once to 1, then quickly back to 0. */
function spiralFlash(now: number): number {
	if (!spiralFlashAt) return 0;
	const dt = now - spiralFlashAt;
	if (dt < 0 || dt >= SPIRAL_FLASH_RISE_MS + SPIRAL_FLASH_FALL_MS) return 0;
	if (dt < SPIRAL_FLASH_RISE_MS) return dt / SPIRAL_FLASH_RISE_MS;
	const left = 1 - (dt - SPIRAL_FLASH_RISE_MS) / SPIRAL_FLASH_FALL_MS;
	return left * left;
}

function spiralAlpha(strength: number, now: number): number {
	const base = strength * (screenFade / TRANCE_FADE_OPACITY);
	return Math.min(1, base + spiralFlash(now) * SPIRAL_FLASH_BOOST);
}

function drawSpiral(sprite: any, strength: number, now: number): void {
	const angle = ((now % SPIRAL_TURN_MS) / SPIRAL_TURN_MS) * 2 * Math.PI;
	MainCanvas.save();
	MainCanvas.beginPath();
	MainCanvas.rect(0, 0, VEIL_WIDTH, MainCanvasHeight);
	MainCanvas.clip();
	MainCanvas.globalAlpha = spiralAlpha(strength, now);
	MainCanvas.translate(VEIL_WIDTH / 2, MainCanvasHeight / 2);
	MainCanvas.rotate(angle);
	MainCanvas.drawImage(sprite, -SPIRAL_RADIUS, -SPIRAL_RADIUS, SPIRAL_RADIUS * 2, SPIRAL_RADIUS * 2);
	MainCanvas.restore();
}

/** Tests only. */
export function resetSpiralForTests(): void {
	spiralCache = null;
	spiralFailNoted = false;
	spiralFlashAt = 0;
}

// --- The command pulse (v1.4.0, JAX 2026-11-02, DW 2026-11-05) -----------------------------------
// A glow around the edge of the room view and a light wash of colour across it, when a command lands
// or a trigger fires. A slow swell and fade with no hard edge in time, so it never flashes. Over the
// same rect as the veil, and for the same reason steps aside while BC is darkening her screen: she
// cannot see, so nothing shows.
//
// v1.4.1, DW: the first version (42px wide, peak 0.55, one second) ran and nobody could see it. It
// has to read through the 30% white veil and from across the screen, with her eyes on the chat.
// v1.4.2, DW: 1.4 seconds was still a little fast.
const PULSE_MS = 1800;
const PULSE_PEAK = 0.8;
/** The wash across the whole view at the pulse's peak. Light enough to see the characters through. */
const PULSE_TINT_PEAK = 0.18;
const PULSE_BANDS = 12;
const PULSE_BAND_WIDTH = 10;
let pulseStartedAt = 0;
let pulseRgb = "";

/** Start a pulse in this colour ("r, g, b"). One already showing is left to finish: restarting it
 * would drop it to nothing in a single frame, which is the flash this is built not to have. */
export function startCommandPulse(rgb: string, now: number = Date.now()): void {
	// The spiral's flash restarts on every command: it is a flash, so a new one is no drop.
	spiralFlashAt = now;
	if (pulseStartedAt && now - pulseStartedAt < PULSE_MS) return;
	pulseStartedAt = now;
	pulseRgb = rgb;
}

/** Called each frame from the ChatRoomRun hook in main.ts. Nothing at all once it has faded.
 * `spiralShowing`: the trance spiral drew this frame and carries the command itself as a flash, so
 * the edge glow and wash stay off (DW, 2026-11-08). */
export function drawCommandPulse(now: number = Date.now(), spiralShowing = false): void {
	if (!pulseStartedAt) return;
	const t = (now - pulseStartedAt) / PULSE_MS;
	if (t >= 1 || t < 0) {
		pulseStartedAt = 0;
		return;
	}
	if (spiralShowing) return;
	if (typeof CharacterGetDarkFactor === "function" && CharacterGetDarkFactor(Player) < 1) return;
	const swell = Math.sin(Math.PI * t);
	const strength = swell * PULSE_PEAK;
	MainCanvas.save();
	MainCanvas.fillStyle = `rgba(${pulseRgb}, ${swell * PULSE_TINT_PEAK})`;
	MainCanvas.fillRect(0, 0, VEIL_WIDTH, MainCanvasHeight);
	for (let band = 0; band < PULSE_BANDS; band++) {
		// Each band further in is fainter, and falls away faster, so the glow has no inner edge.
		const falloff = (PULSE_BANDS - band) / PULSE_BANDS;
		MainCanvas.fillStyle = `rgba(${pulseRgb}, ${strength * falloff * falloff})`;
		const inset = band * PULSE_BAND_WIDTH;
		const w = VEIL_WIDTH - 2 * inset;
		const h = MainCanvasHeight - 2 * inset;
		MainCanvas.fillRect(inset, inset, w, PULSE_BAND_WIDTH);
		MainCanvas.fillRect(inset, MainCanvasHeight - inset - PULSE_BAND_WIDTH, w, PULSE_BAND_WIDTH);
		MainCanvas.fillRect(inset, inset + PULSE_BAND_WIDTH, PULSE_BAND_WIDTH, h - 2 * PULSE_BAND_WIDTH);
		MainCanvas.fillRect(VEIL_WIDTH - inset - PULSE_BAND_WIDTH, inset + PULSE_BAND_WIDTH, PULSE_BAND_WIDTH, h - 2 * PULSE_BAND_WIDTH);
	}
	MainCanvas.restore();
}

// --- Sight (v0.93.0, DW 2026-09-26) -------------------------------------------------------------
//
// "You cannot see", in BC's own three levels: 1 dim (screen at 30%), 2 very dark (15%), 3 black.
// DW: link into BC's blindness and never override its limits. Player.GetBlindLevel() counts
// BlindLight/BlindNormal/BlindHeavy from CharacterGetEffects and then clamps to 2 when her Sensory
// Deprivation setting is Light, else to 3. It once asked only about ItemHead, ItemHood, ItemNeck and
// ItemDevices; it now asks with an empty list, meaning every group (v1.11.1 fix). So our
// CharacterGetEffects hook adds the level's effect whenever the question covers those groups,
// named or by an empty/missing list: BC's own clamp still applies, and everything BC does with blindness (the dark screen,
// Blind Adjacent, Blind Disable Examine, name hiding under her SensDep setting, map sight range,
// harder struggling) follows her own settings. Nothing is written to the item, so the room sees no
// change: blindness is hers alone, as BC's is.
export type SightLevel = 0 | 1 | 2 | 3;
const BLIND_EFFECTS: Record<Exclude<SightLevel, 0>, string> = { 1: "BlindLight", 2: "BlindNormal", 3: "BlindHeavy" };
/** The item groups BC reads blindness from (R132 GetBlindLevel). */
const BLIND_GROUPS = ["ItemHead", "ItemHood", "ItemNeck", "ItemDevices"];
let sightLevel: SightLevel = 0;

/** Set how much she can see; 0 is normal. BC's blindness cache is rebuilt at once. Returns the level
 * BC actually reports afterwards, which her own settings may have capped lower. */
export function setSight(level: SightLevel): number {
	sightLevel = level;
	refreshOwnEffects();
	return typeof Player?.GetBlindLevel === "function" ? Player.GetBlindLevel() : level;
}

export function getSight(): SightLevel {
	return sightLevel;
}

/** Everything a trance turns on, turned back off. Called on every exit path. */
export function clearTranceStates(): void {
	speechBlocked = false;
	screenFade = 0;
	if (sightLevel) setSight(0);
	// Walking trance is a MODE of a trance, so it cannot outlive one — every exit path that
	// clears the veil clears this too, or a woken subject would keep a flag saying they are
	// still walking under.
	walkingTrance = false;
}

// --- Our effects, held by US, not only by the item (v0.90.2) ----------------------------------
//
// Found live by DW, 2026-09-26: "you cannot move" printed its flavour and did nothing. The Emoticon
// item's whole Property had been replaced with {} within seconds of our write — not by BC (its
// validator would have filtered the Effect array, not emptied the Property; our allow-list patch
// was verified in place), but by one of the ~20 other add-ons DW runs, several of which rewrite
// appearance or expressions. So the item cannot be the only place our effects live.
//
// OWN_EFFECTS is the truth for THIS client. The CharacterGetEffects hook (installEffectHooks) adds
// it to the player's computed effects, so Player.HasEffect / CanWalk / leaving the room honour our
// freeze whatever happens to the item. The item is still written, and re-written before every
// appearance sync from us, so a reload brings the effects back (recovery reads the item) and other
// add-ons on her own client that read her item see them. Other players' clients do NOT see them under
// R134 (see ensureEffectsAllowed above); nothing of ECHS's relies on that.
const OWN_EFFECTS = new Set<string>();
let effectsHooked = false;

/** Put every effect we hold back onto our Emoticon item, if another add-on took them off. Returns
 * true if anything had to be restored. Cheap, and safe to call often. */
function reassertItemEffects(): boolean {
	if (!OWN_EFFECTS.size) return false;
	const item = findEmoticonItem(Player);
	if (!item) return false;
	item.Property ??= {};
	item.Property.Effect ??= [];
	let restored = false;
	for (const effect of OWN_EFFECTS) {
		if (!item.Property.Effect.includes(effect)) {
			item.Property.Effect.push(effect);
			restored = true;
		}
	}
	if (restored) log(`restored our effects on the Emoticon item (something else had removed them): ${[...OWN_EFFECTS].join(", ")}`);
	return restored;
}

// --- Held still (v0.91.0, DW 2026-09-26) ------------------------------------------------------
//
// BC's own Freeze is weak: it blocks the Leave button and makes standing<->kneeling a struggle, and
// nothing else — arms and same-category poses stay free, and in a map room it only slows walking
// (ChatRoomMapViewCanEnterTile, R132: `!Player.CanWalk()` multiplies the time by 6). DW wanted
// "you cannot move" to mean what it says: held in the pose and the place she is in.
//
// While OUR Freeze is on (the spoken suggestion, a trigger, or the trance's own Cannot Move
// default — DW: yes to all three):
//   - her own pose changes are refused (PoseSetActive hook). Our calls pass (ownPoseChange), so the
//     hypnotist's spoken pose commands still move her (DW: yes);
//   - on a map, BC's own MapImmobile is added beside Freeze, which stops walking outright.
//
// TWO LEVELS OF HOLD (v1.12.0, DW 2026-11-14, re-deciding v0.91.0's "no to others"):
//   - HELD ("you cannot move"): she cannot move herself; anyone else may still adjust her.
//   - HELD FULLY ("no one can move you"): no one moves her either; another player's change is
//     undone on her client and re-synced, which was v0.91.0's only behaviour.
// Whose change is it? An add-on that poses her for someone else (BCX, LSCG, ...) calls PoseSetActive
// on HER client, exactly as her own click does, so the call alone cannot say. What can is the event
// being handled: her own change happens inside one of her clicks or key presses (window.event, set
// by the browser during dispatch; we run in the page, @grant none), and a remote one inside a socket
// message or a timer. DW's live report: the old hold refused such a remote change with her own
// "You try to shift" line.
// Items are NOT blocked: an item that forces a pose is applied by BC's item system under her item
// permissions, and refusing it would stop anyone restraining a held-still subject. Flagged to DW.
let ownPoseChange = 0;
/** Inside ECHS's own pose change (setSuggestedPose) only, unlike ownPoseChange, which also covers
 * another player's change let through the hold. Read by pose-watch.ts: ECHS moving her never sets off
 * a pose compulsion (v1.19.7, DW: "I dont think a echs action should trigger it"). */
let echsPoseDepth = 0;
export function isEchsPosing(): boolean {
	return echsPoseDepth > 0;
}
/** Whose pose change is this: her own click or key ("hers"), a socket message ("someone"), or
 * neither ("auto"). See changeSource. */
export function poseChangeSource(): "hers" | "someone" | "auto" {
	return changeSource();
}
let lastHeldNotice = 0;
/** The pose she is being held in, or null when she is not held. Set when the hold starts, and
 * after each of OUR pose changes; the ServerSend guard compares against it. */
let heldPose: string[] | null = null;

/** Hook priority for the hold (v0.91.2). The mod SDK runs hooks highest first, and DW's live check
 * showed WCE and LSCG both hooking PoseSetActive; at our old priority 5 one of them ran first,
 * applied the pose itself and never passed the call on, so our refusal was never reached. The
 * hold has to decide before anyone else acts. */
const HOLD_PRIORITY = 1000;

function noteHeldPose(): void {
	heldPose = isHeldStill() ? currentPoses() : null;
}
// 30 s (v0.91.3): DW saw the line "over and over" at 5 s. Mostly that was repeated no-op calls, now
// let through silently (poseWouldChange); this keeps any that remain from reading as spam.
const HELD_NOTICE_GAP_MS = 30_000;

/** Is our freeze holding her still? */
export function isHeldStill(): boolean {
	return heldByUs("Freeze");
}

/** The full hold: set by "no one can move you" and the trance default, cleared whenever our Freeze
 * comes off (removeEffect) or a plain "you cannot move" is said. Local only: after a reload the
 * Freeze that rides the item comes back as the ordinary hold, until recovery clears it. */
let holdFully = false;

/** Is the hold the full one, where no one else can move her either? */
export function isHeldFully(): boolean {
	return holdFully && isHeldStill();
}

/** Choose the level of the hold. Our Freeze is applied separately (applyEffect). */
export function setHoldFully(on: boolean): void {
	if (holdFully !== on) log(`hold level: ${on ? "no one can move her" : "others may still move her"}`);
	holdFully = on;
	markOwnAction();
}

/** The events her own hand or keyboard raises. A change made while one of these is being handled is
 * hers; one made inside a socket message, a timer or an animation frame is not. */
const OWN_INPUT_EVENTS = new Set([
	"click", "dblclick", "auxclick", "contextmenu", "mousedown", "mouseup", "pointerdown", "pointerup",
	"touchstart", "touchend", "keydown", "keyup", "keypress", "input", "change", "submit", "wheel",
]);

// --- Whose change, in three (v1.12.2, DW's live run of v1.12.1, 2026-11-14) ---------------------
// v1.12.1 called every change that was not her own input "someone", and the room was told "does not
// budge" six times for two real attempts: once straight after "no one can move you" before anyone
// acted, twice with nothing between, and once just before the hypnotist's own "legs closed" landed.
// Those came from her OWN client: another add-on reacting to our change in the same chat message's
// dispatch, or nudging her pose from a timer (WCE's animation engine re-applies on one). So:
//   - "hers": her own click or key (as before);
//   - "someone": a message from the server, which is how another player's request reaches her
//     (socket.io's WebSocket "message", or its polling fallback's XHR "load"/"readystatechange"),
//     and not the same dispatch that carried one of our own actions;
//   - "auto": anything else — a timer, an animation frame, or a side effect of our own action.
// The full hold refuses all three. The ordinary hold refuses only "hers", as in v1.12.0.
//
// v1.12.3, REVERTED the quiet "auto" (DW's live run of v1.12.2, 2026-11-14): the mover's add-on
// handles its request on her client AFTER the message (a timer or a promise), so its changes read as
// "auto". Refused quietly, nothing re-sent her pose, and the mover's screen kept showing her moved.
// And the "stray" lines of v1.12.1 were most likely real: in both runs the add-on's own room line
// reaches the chat AFTER her refusal. So every refusal that is not hers is told as someone's again,
// with the re-send. The three-way source stays for the log, with the calling code (when logging is
// on), so a truly stray refusal can be named from the console rather than guessed at.
const REMOTE_EVENTS = new Set(["message", "load", "readystatechange"]);
type ChangeSource = "hers" | "someone" | "auto";
/** The event that was being dispatched when we last acted (applied the hold, or posed her). A change
 * inside the same dispatch is another add-on reacting to us, not a player. */
let ownActionEvent: unknown = null;

/** Note that WE are acting now, so changes in this same dispatch are read as side effects. */
function markOwnAction(): void {
	ownActionEvent = (globalThis as any).event ?? null;
}

function changeSource(): ChangeSource {
	const e = (globalThis as any).event;
	if (!e || typeof e.type !== "string") return "auto";
	if (OWN_INPUT_EVENTS.has(e.type)) return "hers";
	if (e === ownActionEvent) return "auto";
	return REMOTE_EVENTS.has(e.type) ? "someone" : "auto";
}

/** A few frames of the calling code, for the log: which add-on asked. Only built when logging. */
function caller(): string {
	if (!isDebugLogging()) return "";
	const frames = (new Error().stack ?? "").split("\n").slice(3, 9).map((f) => f.trim());
	return frames.length ? `\n  from: ${frames.join("\n        ")}` : "";
}

const OWN_TRY_LINE = "You try to shift, and your body does not answer. You stay exactly as you are.";
const OTHERS_TRY_LINE = "Someone tries to move you, and your body will not be moved.";

// --- What the room is told when the full hold refuses someone (v1.12.1, DW 2026-11-14) ----------
// DW's live run: the mover's add-on (not BC: no such text in R132) posts its own room line, "(Biker
// raises Missy's hands.)", from THEIR client before the request reaches hers, and may show her
// moved on their screen. Neither is ours to stop. So her client answers: the room is told she did
// not move, once per burst (an add-on may change several pose categories in one go), and her real
// pose is sent again so every screen shows it. The room line answers to "Others See Your
// Reactions" (tellRoom), as every room line does.
const ROOM_REFUSAL_LINE = "{name} does not budge: {their} body stays exactly where it was.";
const ROOM_REFUSAL_GAP_MS = 5_000;
let lastRoomRefusal = 0;
let resyncPending = false;

/** Send her held pose to the room once the current burst of calls is over (a microtask, so the
 * several PoseSetActive calls of one request share one send). */
function resyncHeldPoseSoon(): void {
	if (resyncPending) return;
	resyncPending = true;
	// At most one send a second (v1.12.5): something re-trying on a timer must not make us flood the
	// server. The first goes at once (a microtask, so one request's several calls share it).
	const wait = Math.max(0, lastResync + RESYNC_GAP_MS - Date.now());
	const send = () => {
		resyncPending = false;
		lastResync = Date.now();
		if (!isHeldFully() || typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return;
		ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose });
		log("held fully: re-sent her pose after refusing someone else's change");
	};
	if (wait === 0) Promise.resolve().then(send);
	else setTimeout(send, wait);
}
const RESYNC_GAP_MS = 1_000;
let lastResync = 0;

// The same pose, asked again and again, is told once (v1.12.5, DW's live run of v1.12.4: "once she
// stops moving me the messages keep happening"). Something kept re-trying a pose it had been
// refused, every few seconds, and each refusal was told. A new pose is a new attempt and is told; a
// repeat of one told in the last minute is refused, and re-sent, without a word.
const REPEAT_QUIET_MS = 60_000;
const toldPoses = new Map<string, number>();

/** The full hold refused someone else's change: tell her, tell the room, and (when nothing else
 * already re-sent it) put her real pose back on every screen. `asked` is the pose that was asked for. */
function othersRefused(resync: boolean, asked: unknown): void {
	// One pose name (PoseSetActive) or a list (a sync): the same pose either way.
	const list = Array.isArray(asked) ? [...asked] : typeof asked === "string" ? [asked] : [];
	const key = JSON.stringify(list.sort());
	const now = Date.now();
	for (const [k, at] of toldPoses) if (now - at >= REPEAT_QUIET_MS) toldPoses.delete(k);
	if (toldPoses.has(key)) {
		log(`held fully: refused ${key} again; already told, so quietly`);
	} else {
		toldPoses.set(key, now);
		heldNotice(OTHERS_TRY_LINE);
		if (now - lastRoomRefusal >= ROOM_REFUSAL_GAP_MS) {
			lastRoomRefusal = now;
			tellRoom(fillTokens(ROOM_REFUSAL_LINE));
		}
	}
	if (resync) resyncHeldPoseSoon();
}

function heldNotice(line: string): void {
	const now = Date.now();
	if (now - lastHeldNotice < HELD_NOTICE_GAP_MS) return;
	lastHeldNotice = now;
	tellPlayer(line);
}

function samePoses(a: unknown, b: unknown): boolean {
	const norm = (p: unknown) => (Array.isArray(p) ? p : typeof p === "string" && p ? [p] : []).slice().sort().join(",");
	return norm(a) === norm(b);
}

/** Would PoseSetActive(Player, pose, force) actually change anything? BC and other add-ons call it
 * with the pose she is already in (DW, v0.91.2: the refusal line "over and over"); such calls change
 * nothing and are not an attempt to move, so they pass silently. */
function poseWouldChange(pose: unknown, force: unknown): boolean {
	const now = currentPoses();
	if (pose == null) return !now.every((p) => p.startsWith("Base"));
	if (typeof pose !== "string") return true;
	if (force) return !samePoses(now, [pose]);
	return !now.includes(pose);
}

/** Put her held pose back and tell the room, after something else moved her. */
function restoreHeldPose(held: string[]): void {
	Player.ActivePose = held;
	heldPose = held.slice();
	if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false);
	if (ServerPlayerIsInChatRoom()) ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose });
}

/** Hook BC so our effects count on this client even if the item loses them, and are put back on
 * the item before our appearance goes to the room. Called once from main.ts. */
export function installEffectHooks(modApi: any): void {
	// Her own pose change, from any of BC's paths (pose menu, kneel/stand button, the struggle
	// mini-game) — all end in PoseSetActive (R132 Pose.js).
	//
	// AND the deprecated alias CharacterSetActivePose (v0.92.5). In BC it only calls PoseSetActive
	// (R132 Character.js), but WCE's animation engine hooks both names and never calls on, so a call
	// by the old name never reached the PoseSetActive hold: WCE queued it and applied it itself.
	const holdPose = (args: any[], next: (a: any[]) => any) => {
		const [C, pose, force] = args;
		if ((C === Player || C?.IsPlayer?.()) && isHeldStill() && !ownPoseChange && poseWouldChange(pose, force)) {
			const source = changeSource();
			if (source === "hers" || isHeldFully()) {
				// Anything not hers is told as someone's, "auto" included (v1.12.3: see changeSource).
				if (source === "hers") heldNotice(OWN_TRY_LINE);
				else othersRefused(true, pose);
				log(`held still: refused a pose change to ${JSON.stringify(pose)} (${source}${isHeldFully() ? ", held fully" : ""})${caller()}`);
				return undefined;
			}
			// Someone else, through an add-on, while she is only held: it lands, and becomes the pose
			// she is held in, so the ServerSend net below does not take it back. Our Freeze is lifted
			// for the call, as for the hypnotist's own (setSuggestedPose): WCE and LSCG, hooked after
			// us, refuse to pose a frozen character, and this freeze is not meant to stop anyone else.
			const liftOwnFreeze = OWN_EFFECTS.has("Freeze");
			ownPoseChange++;
			if (liftOwnFreeze) refreshOwnEffects();
			let result;
			try {
				result = next(args);
			} finally {
				ownPoseChange--;
				if (liftOwnFreeze) refreshOwnEffects();
			}
			noteHeldPose();
			log(`held still: let a pose change to ${JSON.stringify(pose)} through (${source}; others may move her)${caller()}`);
			return result;
		}
		return next(args);
	};
	modApi.hookFunction("PoseSetActive", HOLD_PRIORITY, holdPose);
	modApi.hookFunction("CharacterSetActivePose", HOLD_PRIORITY, holdPose);
	// Someone else changing her pose: their client sets it and syncs her whole character (R132
	// ChatRoomKneelStandAssist -> ChatRoomCharacterUpdate), which reaches her as a
	// ChatRoomSyncCharacter of herself. Her items from that sync stand; her pose goes back.
	//
	// AND ChatRoomSyncSingle (v1.12.5, DW's live run of v1.12.4: belly and all fours got through with
	// no "held still" line at all). R132 Server.js routes two server messages to these: the
	// ChatRoomSyncCharacter one, and ChatRoomSyncSingle, which also runs CharacterLoadOnline on the
	// character it carries and so sets her ActivePose. Only the first was hooked, so a whole-character
	// update of her from another player's client, which their add-on sends for those poses, landed
	// round the hold entirely.
	const holdOnSync = (label: string) => (args: any[], next: (a: any[]) => any) => {
		const [data] = args;
		const aboutHer = data?.Character?.MemberNumber === Player?.MemberNumber && data?.SourceMemberNumber !== Player?.MemberNumber;
		if (!aboutHer || !isHeldStill()) return next(args);
		const held = currentPoses();
		const result = next(args);
		if (!samePoses(held, Player?.ActivePose)) {
			if (isHeldFully()) {
				const asked = Player?.ActivePose;
				restoreHeldPose(held);
				othersRefused(false, asked);
				log(`held still: undid a pose change to ${JSON.stringify(asked)} from ${data.SourceMemberNumber} (${label})`);
			} else {
				// Only held: another player may adjust her. Their pose is now the one she is held in.
				noteHeldPose();
				log(`held still: kept a pose change from ${data.SourceMemberNumber} (${label}; others may move her)`);
			}
		}
		return result;
	};
	modApi.hookFunction("ChatRoomSyncCharacter", HOLD_PRIORITY, holdOnSync("ChatRoomSyncCharacter"));
	modApi.hookFunction("ChatRoomSyncSingle", HOLD_PRIORITY, holdOnSync("ChatRoomSyncSingle"));
	modApi.hookFunction("ChatRoomSyncPose", HOLD_PRIORITY, (args: any[], next: (a: any[]) => any) => {
		const [data] = args;
		if (data?.MemberNumber !== Player?.MemberNumber || !isHeldStill() || samePoses(data?.Pose, Player?.ActivePose)) return next(args);
		if (!isHeldFully()) {
			const result = next(args);
			noteHeldPose();
			log("held still: kept an incoming pose update (others may move her)");
			return result;
		}
		restoreHeldPose(currentPoses());
		othersRefused(false, data?.Pose);
		log(`held still: refused an incoming pose update ${JSON.stringify(data?.Pose)}`);
		return undefined;
	});
	// THE BUTTON, the way a real restraint does it (v0.91.3). BC's kneel/stand button reads
	// PoseCanChangeUnaidedStatus for every pose it could go to (R132 ChatRoom.js): NEVER draws it
	// "Blocked" and ChatRoomToggleKneel then does nothing at all, which is how DW's frog-tie cuffs
	// behave. BC's own Freeze only gives ALWAYS_WITH_STRUGGLE ("Limited"): the mini-game runs, and its
	// success posts "stands up" to the room BEFORE asking for the pose — so our refusal left the room
	// told something that did not happen. Held still, every pose she is not already in answers NEVER.
	// BC's CanKneel reads the same status, so everything that asks "can she kneel" agrees.
	modApi.hookFunction("PoseCanChangeUnaidedStatus", HOLD_PRIORITY, (args: any[], next: (a: any[]) => any) => {
		const [C, poseName] = args;
		if ((C === Player || C?.IsPlayer?.()) && isHeldStill() && !ownPoseChange && !currentPoses().includes(poseName)) {
			return typeof PoseChangeStatus !== "undefined" ? PoseChangeStatus.NEVER : 0;
		}
		return next(args);
	});
	// THE SAFETY NET. Every way her pose reaches the room ends in ServerSend("ChatRoomCharacterPoseUpdate")
	// (R132: the pose menu's _ClickButton, ChatRoomToggleKneel). If something changed her pose
	// without PoseSetActive — or got round the hook above — the held pose goes back before the room
	// hears otherwise. Our own changes pass: after, because they moved heldPose; and DURING, because
	// another add-on may send the pose itself before setSuggestedPose has moved heldPose (v0.92.5,
	// DW's live trace: WCE's animation engine applies and sends a queued pose at once, and this net
	// took the hypnotist's command for her own attempt, put the old pose back, and then fought WCE's
	// 250 ms re-apply timer, sending her pose over and over).
	//
	// AND the whole-character sync (v1.12.4, DW: belly and all fours "might go through a different
	// function"). R132 ChatRoomCharacterUpdate sends { ID, ActivePose, Appearance }, so a pose written
	// straight to Player.ActivePose (BC's setter, Character.js:192, skips PoseSetActive and so our hold)
	// and then synced that way reached the room unchecked. Only her own sync: she can update others.
	modApi.hookFunction("ServerSend", HOLD_PRIORITY, (args: any[], next: (a: any[]) => any) => {
		const poseSend = args[0] === "ChatRoomCharacterPoseUpdate";
		const herSync = args[0] === "ChatRoomCharacterUpdate" && args[1]?.ID === Player?.CharacterID && Array.isArray(args[1]?.ActivePose);
		if ((!poseSend && !herSync) || ownPoseChange || !heldPose || !isHeldStill() || samePoses(Player?.ActivePose, heldPose)) {
			return next(args);
		}
		const source = changeSource();
		if (source !== "hers" && !isHeldFully()) {
			// Someone else's change that came in by another road, while she is only held: it stands.
			noteHeldPose();
			log(`held still: a pose change that is not hers got past the hook; kept (${source}; others may move her)${caller()}`);
			return next(args);
		}
		const asked = Player?.ActivePose;
		Player.ActivePose = heldPose.slice();
		if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false);
		if (source === "hers") heldNotice(OWN_TRY_LINE);
		else othersRefused(false, asked); // the held pose is what this send now carries
		log(`held still: a pose change got past the hook; put the held pose back before it was sent (${args[0]}, ${source})${caller()}`);
		return next([args[0], poseSend ? { ...(args[1] ?? {}), Pose: Player.ActivePose } : { ...args[1], ActivePose: Player.ActivePose }]);
	});
	// CharacterGetEffects (R132 Character.js) builds a character's effect list from their items;
	// CharacterLoadEffect caches it as C.Effect, which HasEffect and CanWalk read. With a group
	// filter it is answering about specific item slots, so ours are added only when the Emoticon
	// group is in scope (or no filter was given).
	modApi.hookFunction("CharacterGetEffects", 5, (args: any[], next: (a: any[]) => any) => {
		let result = next(args);
		const [C, groups] = args;
		// Sight: added when BC asks a group-list question that covers the groups it reads blindness
		// from (see setSight). An EMPTY list means every group (BC's own filter), and GetBlindLevel now
		// asks with [] (Character.js, clone of 2026-09-29): requiring a named blind group meant sight
		// never counted and every sight suggestion failed (v1.11.1, DW 2026-11-14). A missing list
		// (CharacterLoadEffect rebuilding C.Effect) still gets no sight, as before. No early return:
		// our other effects are still merged below when the same question covers the Emoticon.
		const allGroups = Array.isArray(groups) && groups.length === 0;
		if (sightLevel && C && (C === Player || C?.IsPlayer?.()) && Array.isArray(groups) && (allGroups || groups.some((g: string) => BLIND_GROUPS.includes(g)))) {
			result = Array.isArray(result) ? result.slice() : [];
			result.push(BLIND_EFFECTS[sightLevel as 1 | 2 | 3]);
		}
		if (!OWN_EFFECTS.size || !C || !(C === Player || C?.IsPlayer?.())) return result;
		if (Array.isArray(groups) && groups.length && !groups.includes("Emoticon")) return result;
		// During our own pose change (setSuggestedPose): our Freeze is lifted — ours only. A Freeze
		// from any other item is a real restraint and stays; so does every other effect we hold.
		if (ownPoseChange > 0 && OWN_EFFECTS.has("Freeze")) {
			const realFreeze = (C.Appearance ?? []).some(
				(i: any) => i?.Asset?.Group?.Name !== EMOTICON_ASSET_NAME && (i?.Property?.Effect?.includes("Freeze") || i?.Asset?.Effect?.includes("Freeze")),
			);
			const merged = (Array.isArray(result) ? result : []).filter((e: string) => realFreeze || e !== "Freeze");
			for (const effect of OWN_EFFECTS) if (effect !== "Freeze" && !merged.includes(effect)) merged.push(effect);
			return merged;
		}
		const merged = Array.isArray(result) ? result.slice() : [];
		for (const effect of OWN_EFFECTS) if (!merged.includes(effect)) merged.push(effect);
		// Held still on a map: BC's own MapImmobile stops walking outright (R132
		// ChatRoomMapViewCanEnterTile returns 0), where Freeze alone only slows it.
		if (merged.includes("Freeze") && isHeldStill() && !merged.includes("MapImmobile")) merged.push("MapImmobile");
		return merged;
	});
	// Before our appearance is sent (ours or another add-on's update), make sure the item carries
	// what we hold, so the room sees the same thing we do.
	modApi.hookFunction("ChatRoomCharacterUpdate", 5, (args: any[], next: (a: any[]) => any) => {
		const [C] = args;
		if (C === Player || C?.IsPlayer?.()) reassertItemEffects();
		return next(args);
	});
	effectsHooked = true;
}

export function applyEffect(effectName: string, character: any = Player): boolean {
	const item = findEmoticonItem(character);
	if (character !== Player) {
		// Not used for anyone else today; kept item-only, as before.
		if (!item) return false;
		ensureEffectsAllowed();
		item.Property ??= {};
		item.Property.Effect ??= [];
		if (!item.Property.Effect.includes(effectName)) item.Property.Effect.push(effectName);
		return true;
	}
	// First, so an add-on reacting to the update below is read as a side effect of ours (v1.12.2).
	if (effectName === "Freeze") markOwnAction();
	OWN_EFFECTS.add(effectName);
	// Defensive: normally already done at startup, but an effect applied before the
	// retry loop succeeded would otherwise be stripped from our own appearance too.
	ensureEffectsAllowed();
	if (item) {
		item.Property ??= {};
		item.Property.Effect ??= [];
		if (!item.Property.Effect.includes(effectName)) item.Property.Effect.push(effectName);
	} else {
		warn(`no Emoticon item found on ${Player?.Name ?? "player"} — ${effectName} holds on this client only`);
	}
	refreshOwnEffects();
	if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
	if (effectName === "Freeze") noteHeldPose();
	// Rule 5: did it LAND? Asked of BC itself, the way every other part of the game will ask.
	// Where BC has no effect cache to ask (outside the game), trust our own record.
	const landed = typeof Player?.HasEffect === "function" && Array.isArray(Player?.Effect) ? Player.HasEffect(effectName) : true;
	if (!landed) {
		warn(`${effectName} applied but BC does not report it — ${effectsHooked ? "hook installed" : "hook NOT installed"}`);
		// Take it back off everywhere: a freeze the room can see but she does not have would be a
		// second, quieter lie on top of the first.
		OWN_EFFECTS.delete(effectName);
		const effects = findEmoticonItem(Player)?.Property?.Effect;
		const at = Array.isArray(effects) ? effects.indexOf(effectName) : -1;
		if (at !== -1) {
			effects.splice(at, 1);
			if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
		}
		return false;
	}
	return true;
}

/** Rebuild BC's cached effect list for the player from their appearance.
 *
 * BC does not read Property.Effect when it asks "is this player denied / frozen": it reads the
 * cached Player.Effect array (HasEffect, and ActivityOrgasmPrepare's DenialMode check), and only
 * CharacterLoadEffect rebuilds that. ChatRoomCharacterUpdate sends the appearance to the room
 * and does not touch the cache. So an effect written onto the Emoticon carrier did nothing on
 * the player's own client until something unrelated happened to refresh the character: "you
 * cannot cum" was stored, shown to the hypnotist as landed, and BC let the orgasm through. The
 * forced-orgasm path found this in v0.74.0 and rebuilt the cache itself; this makes every apply
 * and remove do it, so no caller can forget. */
function refreshOwnEffects(): void {
	if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
}

/** Does the Emoticon ITEM itself carry this effect right now — what the room sees? Separate from
 * hasOwnEffect, which also counts our own record: code that repairs the item after another add-on
 * wiped it has to ask about the item alone. */
export function itemCarriesEffect(effectName: string): boolean {
	return !!findEmoticonItem(Player)?.Property?.Effect?.includes(effectName);
}

/** Every effect ECHS holds on her now, for the test bot (v1.42.1). BC leaves item effects out of
 * what it sends other players (live R134 ItemPropertiesCompress bundles Effect only for assets that
 * allow IsLeashed, and the Emoticon does not), so the bot cannot see them in the room and asks. */
export function ownEffectNames(): string[] {
	const item: string[] = findEmoticonItem(Player)?.Property?.Effect ?? [];
	return [...new Set([...OWN_EFFECTS, ...item.filter((e) => MANAGED_EFFECTS.includes(e))])];
}

/** Is this effect one WE put on, as opposed to a real item doing the same thing? Reads our
 * own Emoticon carrier rather than Character.HasEffect, which cannot tell the difference —
 * and the difference matters whenever we are about to narrate something, since describing a
 * player's actual chastity belt as hypnosis would be both wrong and confusing.
 *
 * Our record OR the item: the item alone is not enough (other add-ons wipe it), and our record alone
 * is not enough either — after a reload the record starts empty while the server hands back an item
 * still carrying a Freeze we put on before, and recovery has to be able to see that. */
export function hasOwnEffect(effectName: string): boolean {
	return OWN_EFFECTS.has(effectName) || !!findEmoticonItem(Player)?.Property?.Effect?.includes(effectName);
}

/** Did THIS client put this effect on — our own record only, never the item (v0.100.4)?
 *
 * The Emoticon item is shared ground. We patch its allow-list on every client, so any add-on that
 * writes "Freeze" there keeps it, and hasOwnEffect above cannot tell that from ours. That is right
 * for recovery, which must find a freeze we left before a reload, and wrong everywhere we NARRATE
 * or ACT on "our" effect: Lexi (#259780, 2026-09-28) was bound with no session at all and got "Your
 * hand doesn't move" on every self-activity. Anything that tells the player "this is hypnosis", or
 * lifts or holds because of "our" freeze, asks this instead. Recovery re-adopts restored effects
 * into the record (recovery.ts restoreLocalState), so a resumed trance still counts. */
export function heldByUs(effectName: string): boolean {
	return OWN_EFFECTS.has(effectName);
}

export function removeEffect(effectName: string, character: any = Player): boolean {
	const heldByUs = character === Player && OWN_EFFECTS.delete(effectName);
	// The level goes with the hold: a Freeze put back later is the ordinary one unless asked again.
	// (voice.ts's commanded undress lifts and restores it, and puts the level back itself.)
	if (heldByUs && effectName === "Freeze") setHoldFully(false);
	const item = findEmoticonItem(character);
	const effects = item?.Property?.Effect;
	const idx = Array.isArray(effects) ? effects.indexOf(effectName) : -1;
	if (idx !== -1) effects.splice(idx, 1);
	if (!heldByUs && idx === -1) return false;
	if (character === Player) {
		refreshOwnEffects();
		if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
		if (effectName === "Freeze") noteHeldPose();
	}
	return true;
}
