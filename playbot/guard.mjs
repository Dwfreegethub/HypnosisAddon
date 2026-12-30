// The room lock. Every message the browser sends to BC's server passes through here, in Node, where
// nothing running in the page (BC, ECHS, an `eval`) can get round it. Whatever is not listed is dropped.
//
// Pure: no browser, no network. test-playbot.mjs covers it.

export const ROOM = "Hypno testing";
/** SlaveParking's hidden test room (its src/testRoom.ts). That bot makes it. */
export const SSS_ROOM = "SSS testing";
export const sameRoom = (name, room = ROOM) => typeof name === "string" && name.trim().toLowerCase() === room.toLowerCase();

/** Fine from anywhere: logging in, saving her own settings, looking things up, leaving. */
const ANYWHERE = new Set(["AccountLogin", "AccountUpdate", "AccountQuery", "ChatRoomSearch", "ChatRoomLeave"]);
/** Only by the testing room's name. */
const ENTERING = new Set(["ChatRoomJoin", "ChatRoomCreate"]);
/** Only while standing in the testing room. */
const IN_ROOM = new Set([
	"ChatRoomChat", "ChatRoomCharacterUpdate", "ChatRoomCharacterItemUpdate", "ChatRoomCharacterExpressionUpdate",
	"ChatRoomCharacterPoseUpdate", "ChatRoomCharacterArousalUpdate", "ChatRoomCharacterMapDataUpdate", "ChatRoomAllowItem",
]);
// Never, so left out on purpose: AccountBeep (reaches people anywhere), AccountOwnership, AccountLovership,
// AccountUpdateEmail, AccountDifficulty, AccountCreate, PasswordReset, ChatRoomAdmin, ChatRoomGame.

/** A socket.io event frame as [event, ...args]; null for the protocol's own frames; undefined if unreadable. */
export function readFrame(frame) {
	if (typeof frame !== "string") return undefined;
	if (/^[0-35]/.test(frame) || /^4[0134]/.test(frame)) return null;
	const body = /^42\d*(\[[\s\S]*)$/.exec(frame)?.[1];
	if (!body) return undefined;
	try {
		const parsed = JSON.parse(body);
		return Array.isArray(parsed) && typeof parsed[0] === "string" ? parsed : undefined;
	} catch {
		return undefined;
	}
}

export class Guard {
	/** The room BC's server last said we are in. */
	room = null;

	/** `home`: the one room it may enter. */
	constructor(home = ROOM) {
		if (home !== ROOM && home !== SSS_ROOM) throw new Error("not a testing room");
		this.home = home;
	}

	/** Are we in it? */
	get inside() {
		return sameRoom(this.room, this.home);
	}

	/** Why this outgoing frame must not go, or null when it may. */
	refuse(frame) {
		const msg = readFrame(frame);
		if (msg === null) return null;
		if (msg === undefined) return "a message I can't read";
		const [event, data] = msg;
		if (ENTERING.has(event)) return sameRoom(data?.Name, this.home) ? null : `${event} for another room`;
		if (IN_ROOM.has(event)) return this.inside ? null : `${event} outside the testing room`;
		if (!ANYWHERE.has(event)) return `${event} is not on the list`;
		if (event === "ChatRoomLeave") this.room = null;
		return null;
	}

	/** Follow which room we are in from what the server sends. */
	hear(frame) {
		const msg = readFrame(frame);
		if (!msg) return;
		const [event, data] = msg;
		if (event === "ChatRoomSync") this.room = data?.Name ?? null;
		else if (event === "ChatRoomSyncRoomProperties" && this.room !== null) this.room = data?.Name ?? null;
		else if (event === "ForceDisconnect") this.room = null;
		else if (event === "ChatRoomSearchResponse" && /^Room(Kicked|Banned)$/.test(String(data))) this.room = null;
	}

	closed() {
		this.room = null;
	}
}
