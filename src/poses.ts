// Her poses: putting her in one, knowing which are ours, and holding her still in it. Split from
// effects.ts (v1.63.1), which keeps the Freeze itself and calls back here when it goes on or off
// (registerFreezeHold), so this file imports that one and never the other way round.
import { log, warn, isDebugLogging } from "./log";
import { tellPlayer, tellRoom, fillTokens } from "./notify";
import { isFreezeLifted, registerFreezeHold, withFreezeLifted, heldByUs } from "./effects";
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
	// her effects (withFreezeLifted in effects.ts) and BC's cache rebuilt, so
	// whatever asks sees her as a real restraint would leave her. A real restraint's Freeze stays.
	// Local only: nothing is sent to the room, and the cache is rebuilt again straight after.
	markOwnAction();
	echsPoseDepth++;
	try {
		withFreezeLifted(() => {
			if (pose !== null) {
				CharacterSetActivePose(Player, pose);
			} else {
				// There is no "clear one group" call to rely on, so reset and put the other group back.
				CharacterSetActivePose(Player, null);
				for (const p of keep) CharacterSetActivePose(Player, p);
			}
		});
	} finally {
		echsPoseDepth--;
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
	// Everything a suggestion posed her in goes (waking, the safeword): so does every timed hold (v1.96.3).
	if (!group && !only) endAllPoseHolds();
	const now = currentPoses();
	for (const g of group ? [group] : (["stance", "arms"] as PoseGroup[])) {
		const p = ours[g];
		// `only`: a trigger undoing its own kneel must not also undo a spread said since.
		if (only && p !== only) continue;
		ours[g] = null;
		endPoseHoldsOn(g);
		if (p && now.includes(p)) setSuggestedPose(null, g);
	}
}

// --- A timed pose holds (v1.96.3, DW 2026-12-20: "The kneel for 10 min is not working. You kneel or whatever
// but nothing holds you in that position"; DW chose: only timed ones) ------------------------------------
//
// A pose given with a length ("kneel for 10 minutes", said or a trigger step's) holds her in it until the
// time is up or it is released: HER OWN tries to change a held group (stance or arms) are refused with a
// line. Others may still move her, as with the ordinary "can't move". A plain "kneel" stays as it was.
// Keyed by who set it, so one ending (a trigger letting go) leaves another's alone. Not saved: a reload
// drops the guard, never the pose.

/** Each hold: when it ends, and the groups a suggestion had posed her in when it began. */
const timedHolds = new Map<string, { until: number; groups: PoseGroup[] }>();

function posedGroups(): PoseGroup[] {
	return (["stance", "arms"] as PoseGroup[]).filter((g) => !!ours[g] && currentPoses().includes(ours[g]!));
}

/** Hold her in the pose a suggestion set, until `until`. */
export function holdPoseUntil(key: string, until: number): void {
	const groups = posedGroups();
	if (!groups.length) return;
	timedHolds.set(key, { until, groups });
	log(`pose: timed hold "${key}" on ${groups.join("+")} until ${new Date(until).toISOString()}`);
}

/** That hold is over. */
export function endPoseHold(key: string): void {
	if (timedHolds.delete(key)) log(`pose: timed hold "${key}" over`);
}

/** Every timed hold over (waking, the safeword). */
export function endAllPoseHolds(): void {
	timedHolds.clear();
}

/** A group let go ("stand"): the holds on it go with it, so a later plain "kneel" is free. */
function endPoseHoldsOn(group: PoseGroup): void {
	for (const [k, h] of timedHolds) if (h.groups.includes(group)) timedHolds.delete(k);
}

/** The groups a timed hold guards now. */
export function timedHeldGroups(now: number = Date.now()): PoseGroup[] {
	const held = new Set<PoseGroup>();
	for (const [k, h] of timedHolds) {
		if (h.until <= now) timedHolds.delete(k);
		else for (const g of h.groups) held.add(g);
	}
	return posedGroups().filter((g) => held.has(g));
}

/** Would this change of hers move a group a timed hold guards? */
function breaksTimedHold(pose: unknown): boolean {
	const held = timedHeldGroups();
	if (!held.length) return false;
	const asked = (Array.isArray(pose) ? pose : [pose]).filter((p): p is string => typeof p === "string" && !!p);
	// A reset (null, or "BaseUpper"/"BaseLower") moves her out of whatever she is held in.
	if (!asked.length) return true;
	return asked.some((p) => { const g = poseGroupOf(p); return !g || held.includes(g); });
}

const TIMED_TRY_LINE = "You try to move out of the pose, and your body won't let you. Not yet.";

// --- Held still (v0.91.0, DW 2026-09-26) ------------------------------------------------------
//
// BC's own Freeze is weak: it blocks the Leave button and makes standing<->kneeling a struggle, and
// nothing else — arms and same-category poses stay free, and in a map room it only slows walking
// (ChatRoomMapViewCanEnterTile, R132: `!Player.CanWalk()` multiplies the time by 6). DW wanted
// "you cannot move" to mean what it says: held in the pose and the place she is in.
//
// While OUR Freeze is on (the spoken suggestion, a trigger, or the trance's own Cannot Move
// default — DW: yes to all three):
//   - her own pose changes are refused (PoseSetActive hook). Our calls pass (isFreezeLifted), so the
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

/** Inside ECHS's own pose change (setSuggestedPose) only, unlike isFreezeLifted, which also covers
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
 * comes off (removeEffect) or a plain "you cannot move" is said. Local only, so the reconnect save
 * carries it (v1.62.1). */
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

/** Hook every way her pose can change, so the hold decides first. Called once from main.ts. */
export function installPoseHold(modApi: any): void {
	// Her own pose change, from any of BC's paths (pose menu, kneel/stand button, the struggle
	// mini-game) — all end in PoseSetActive (R132 Pose.js).
	//
	// AND the deprecated alias CharacterSetActivePose (v0.92.5). In BC it only calls PoseSetActive
	// (R132 Character.js), but WCE's animation engine hooks both names and never calls on, so a call
	// by the old name never reached the PoseSetActive hold: WCE queued it and applied it itself.
	const holdPose = (args: any[], next: (a: any[]) => any) => {
		const [C, pose, force] = args;
		// A timed pose (v1.96.3): only her own change, only out of a held group.
		if ((C === Player || C?.IsPlayer?.()) && !isFreezeLifted() && !isEchsPosing() && poseWouldChange(pose, force) && changeSource() === "hers" && breaksTimedHold(pose)) {
			heldNotice(TIMED_TRY_LINE);
			log(`timed pose: refused her change to ${JSON.stringify(pose)}${caller()}`);
			return undefined;
		}
		if ((C === Player || C?.IsPlayer?.()) && isHeldStill() && !isFreezeLifted() && poseWouldChange(pose, force)) {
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
			const result = withFreezeLifted(() => next(args));
			noteHeldPose();
			log(`held still: let a pose change to ${JSON.stringify(pose)} through (${source}; others may move her)${caller()}`);
			return result;
		}
		return next(args);
	};
	// BC's kneel/stand button (R134 ChatRoomToggleKneel) tells the room "stands up" BEFORE it calls
	// PoseSetActive, so refusing there left the room a line that wasn't so (v1.96.3). A timed pose
	// holding her stance refuses the button itself.
	modApi.hookFunction("ChatRoomToggleKneel", HOLD_PRIORITY, (args: any[], next: (a: any[]) => any) => {
		if (timedHeldGroups().includes("stance")) {
			heldNotice(TIMED_TRY_LINE);
			log("timed pose: refused the kneel/stand button");
			return undefined;
		}
		return next(args);
	});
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
		if ((C === Player || C?.IsPlayer?.()) && isHeldStill() && !isFreezeLifted() && !currentPoses().includes(poseName)) {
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
		if ((!poseSend && !herSync) || isFreezeLifted() || !heldPose || !isHeldStill() || samePoses(Player?.ActivePose, heldPose)) {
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
}

// What the hold needs to know about the Freeze (effects.ts).
registerFreezeHold({
	starting: markOwnAction,
	// The level goes with the hold: a Freeze put back later is the ordinary one unless asked again.
	// (voice.ts's commanded undress lifts and restores it, and puts the level back itself.)
	ended: () => setHoldFully(false),
	settled: noteHeldPose,
});
