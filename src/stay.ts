import { log } from "./log";
import { tellPlayer } from "./notify";

// Stay in the room (v1.36.0, DW 2026-12-11): "you cannot leave this room". A hold like a held
// leash, without freezing her: she can move, pose and act as she likes, and BC's own Leave button
// shows as blocked. Its own permission, stayControl, beside Follow / Leash.
//
// THE MECHANISM. Every way BC lets the player walk out asks ChatRoomCanLeave first: the Leave
// button and its blocked look (ChatRoomMenuButtonVisualState), the leave hotkey and the button
// itself (both ChatRoomAttemptLeave), and a slow crawl already under way (ChatRoomProcessSlowLeave
// stops it). Checked against the BC client, R135Beta1, 2026-12-11. follow.ts hooks the same
// function. What it does NOT stop, on purpose: being kicked or banned by an admin, a disconnect, a
// real leash leading her out, and the follow compulsion's own pull. Those are not her walking out.
//
// THE ROOM. The hold belongs to the room she was in when it landed, by name. Taken somewhere else
// by one of the above, she is free there; brought back to that room while it still holds, it holds
// again. DW decided (2026-12-11) that it stays when the hypnotist leaves the room: unlike follow,
// which lets go once its leader is gone, this one ends only by its own end — the trance ending, a
// trigger's time running out, a spoken release, or the safeword.

/** The room she may not leave, or null when nothing holds her. */
let heldRoom: string | null = null;
/** When she was last told she cannot leave, so a click held down is not a wall of lines. */
let lastToldAt = 0;
const TELL_EVERY_MS = 4_000;

function currentRoom(): string | null {
	const data: any = typeof ChatRoomData !== "undefined" ? ChatRoomData : null;
	return typeof data?.Name === "string" && data.Name ? data.Name : null;
}

export function isStayActive(): boolean {
	return heldRoom !== null;
}

/** The room the hold is for, for the reconnect save. */
export function stayRoom(): string | null {
	return heldRoom;
}

/** Is she in the held room now? Only there does the hold block the Leave button. */
export function isHeldInThisRoom(): boolean {
	return heldRoom !== null && heldRoom === currentRoom();
}

/** Put the hold on, for this room, or for `room` when a reload restores it. Returns false when
 * there is no room to hold her in (rule 5: the caller says so). */
export function applyStay(room: string | null = currentRoom()): boolean {
	if (!room) {
		log("stay: not applied, not in a room");
		return false;
	}
	heldRoom = room;
	log(`stay: held in "${room}"`);
	return true;
}

/** Take the hold off. Unconditional and idempotent, like releaseFollow: the release words, a
 * trigger's end, the trance ending and the safeword all come here. */
export function releaseStay(): void {
	if (heldRoom === null) return;
	log(`stay: released from "${heldRoom}"`);
	heldRoom = null;
}

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

export function installStay(modApi: ModApi): void {
	modApi.hookFunction("ChatRoomCanLeave", 10, (args, next) => {
		if (isHeldInThisRoom()) return false;
		return next(args);
	});
	// A blocked Leave button does nothing when clicked, which would be a silent refusal (rule 5).
	// Say why, only when it is this hold that refuses: BC's own reasons (a leash, a locked room,
	// bound legs) are BC's to explain.
	modApi.hookFunction("ChatRoomAttemptLeave", 10, (args, next) => {
		if (isHeldInThisRoom()) {
			const now = Date.now();
			if (now - lastToldAt >= TELL_EVERY_MS) {
				lastToldAt = now;
				tellPlayer("You turn toward the way out, and somehow you never get there. You can't make yourself leave this room.");
			}
			log("stay: leaving refused");
			return;
		}
		return next(args);
	});
}
