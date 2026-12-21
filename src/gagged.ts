// A gagged hypnotist can't start an induction (v1.95.9, DW 2026-12-20: "I don't think someone gagged
// should be able to hypnotize someone", and "give them a unique message about trying to hypno someone
// without being able to talk. Put it in open chat so everyone sees that you tried.").
//
// Any gag BC counts as one (Player.CanTalk() false: its gag level above none) stops a one-on-one
// induction (the panel's button, /echs induce, the popup, /echs retry) and a group call. Someone
// already under them stays under, and what they say still lands: DW chose stopping only the start.
// The room line goes out whatever her own room-voice setting says (DW: everyone sees that you tried),
// through BC's own emote, so an owner rule that blocks emotes still holds. One every 10 seconds.

import { log, warn } from "./log";
import { displayNameOf } from "./names";

const ROOM_LINE_GAP_MS = 10_000;
let lastLineAt = 0;

/** Is the hypnotist gagged, as BC sees it? */
export function hypnotistGagged(): boolean {
	try {
		return typeof Player?.CanTalk === "function" && !Player.CanTalk();
	} catch {
		return false;
	}
}

/** The room line for trying anyway. `whom`: a name, or null for the whole room. */
export function gaggedTryLine(me: string, whom: string | null): string {
	return whom
		? `${me} tries to talk ${whom} under, but only muffled sounds make it past the gag.`
		: `${me} tries to talk the whole room under, but only muffled sounds make it past the gag.`;
}

/** What the hypnotist is told, privately. */
export const GAGGED_REPLY = "You can't talk anyone under with a gag in. Everyone saw you try.";

/** Tell the room she tried. */
export function announceGaggedTry(whom: string | null, now: number = Date.now()): boolean {
	if (now - lastLineAt < ROOM_LINE_GAP_MS) return false;
	if (typeof ChatRoomSendEmote !== "function" || typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return false;
	lastLineAt = now;
	const line = gaggedTryLine(displayNameOf(Player) || "Someone", whom);
	try {
		// "**": BC prints it as written, with no name of its own put in front (notify.ts tellRoom).
		ChatRoomSendEmote(`**${line}`);
		log(`gagged: tried to induce ${whom ?? "the room"}`);
		return true;
	} catch (err) {
		warn("could not emote the gagged try:", err);
		return false;
	}
}

/** Tests only. */
export function resetGagged(): void {
	lastLineAt = 0;
}
