// One BC account, logged in and standing in a room (job11.md). The class bot runs two of these in
// one process: the teacher and the acted subject.
//
// Taken from testbot/bot.mjs, which learned each of these the hard way (its comments say how):
//  - the socket must send an Origin header matching the site you play on, or the server puts the
//    bot in a different Environment and it can never see a browser's room;
//  - after login the server needs three AccountUpdates (inventory/settings, game, asset family)
//    before it will seat the bot anywhere;
//  - every join outcome, success or failure, arrives on ChatRoomSearchResponse;
//  - BC rooms exist only while someone is in them, so "CannotFindRoom" usually just means empty;
//  - sends are paced (700 ms) so a long class cannot trip BC's flood limit.
// The test bot keeps its own copy for now: it was live-tested on 2026-12-11 and is left alone until
// this one has been live-tested too.

import { io } from "socket.io-client";

const BC_SERVER = "https://bondage-club-server.herokuapp.com/";
/** The least time between two things one account sends. */
export const SEND_GAP_MS = 700;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * opts:
 *   label            "teacher" / "subject", for the log
 *   username, password, origin
 *   roomName         the room to stand in
 *   mayCreate        make the room when it does not exist (the teacher); otherwise keep knocking
 *   roomConfig(me)   the room as it is made: () => BC room object (only with mayCreate)
 *   log(kind, text, data)
 *   onMessage(data)  every ChatRoomMessage, with the sender's name known in client.room
 *   onRoom()         the people in the room changed (sync, join, leave)
 *   exitOnLoginFail  end the process when the login is refused (standalone); otherwise log out
 */
export function createClient(opts) {
	const { label, username, password, origin, roomName, mayCreate = false, log } = opts;
	const socket = io(BC_SERVER, { transports: ["websocket"], extraHeaders: { Origin: origin } });
	const client = {
		label,
		me: 0,
		name: label,
		/** memberNumber -> name */
		room: new Map(),
		roomName: "",
		joined: false,
		say: (text) => send({ Content: text, Type: "Chat" }, "SAY", text),
		emote: (text) => send({ Content: text, Type: "Emote" }, "EMOTE", text),
		whisper: (target, text) => (target ? send({ Content: text, Type: "Whisper", Target: target }, "WHISPER", `→${target}: ${text}`) : Promise.resolve()),
		/** Her own pose, as BC's Dialog.js sends it: ServerSend("ChatRoomCharacterPoseUpdate", { Pose }). */
		pose: (pose) => emitPaced("ChatRoomCharacterPoseUpdate", { Pose: pose }, "POSE", pose.join(", ") || "(none)"),
		/** An item on herself. Difficulty is the item's total tightness (StripDiceBot: 50). */
		item: (group, name) =>
			emitPaced("ChatRoomCharacterItemUpdate", { Target: client.me, Group: group, Name: name, Color: "Default", Difficulty: 50, Property: {} }, "ITEM", `${group} ${name}`),
		removeItem: (group) =>
			emitPaced("ChatRoomCharacterItemUpdate", { Target: client.me, Group: group, Name: null, Color: null, Difficulty: 0, Property: {} }, "ITEM", `${group} off`),
		/** Log out for good: no reconnecting. */
		close: () => {
			client.joined = false;
			outbox.length = 0;
			socket.disconnect();
			log(tag("net"), "logged out");
		},
		/** Leave and come back: used by the `join` admin command. */
		rejoin: () => {
			client.joined = false;
			joinTries = 0;
			tryJoin();
		},
		socket,
	};
	const tag = (kind) => `${label}:${kind}`;

	// --- paced sending ------------------------------------------------------------------
	const outbox = [];
	let sending = false;
	function emitPaced(event, payload, kind, text) {
		return new Promise((resolve) => {
			outbox.push({ event, payload, kind, text, resolve });
			if (!sending) pump();
		});
	}
	function send(payload, kind, text) {
		return emitPaced("ChatRoomChat", payload, kind, text);
	}
	async function pump() {
		sending = true;
		while (outbox.length) {
			const m = outbox.shift();
			log(tag(m.kind), m.text);
			socket.emit(m.event, m.payload);
			m.resolve();
			await wait(SEND_GAP_MS);
		}
		sending = false;
	}

	// --- login and room ------------------------------------------------------------------
	let joinTries = 0;
	function tryJoin() {
		if (client.joined) return;
		joinTries += 1;
		log(tag("net"), `joining "${roomName}" (attempt ${joinTries})`);
		socket.emit("ChatRoomJoin", { Name: roomName });
	}

	socket.on("connect", () => {
		log(tag("net"), "connected, logging in");
		socket.emit("AccountLogin", { AccountName: username, Password: password });
	});
	socket.on("LoginResponse", (data) => {
		if (typeof data === "string") {
			// A wrong password must not take a host down with it (GreeterBot runs the subject in its
			// own process): log it and stop trying, unless the host says to exit.
			log("ERROR", `${label} login failed: ${data}`);
			if (opts.exitOnLoginFail) process.exit(1);
			client.close();
			return;
		}
		client.me = data.MemberNumber;
		// The nickname is what the room shows, when the account has one.
		client.name = data.Nickname || data.Name || label;
		log(tag("net"), `logged in as ${data.Name} (${client.me})`);
		socket.emit("AccountUpdate", { Inventory: data.Inventory ?? [], OnlineSettings: data.OnlineSettings ?? {} });
		socket.emit("AccountUpdate", { Game: data.Game ?? {} });
		socket.emit("AccountUpdate", { AssetFamily: "Female3DCG" });
		setTimeout(tryJoin, 800);
	});
	socket.on("ChatRoomSearchResponse", (data) => {
		if (data === "JoinedRoom" || data === "AlreadyInRoom") {
			client.joined = true;
			log(tag("net"), `in "${roomName}"`);
			return;
		}
		if (client.joined) return;
		if (data === "CannotFindRoom" && mayCreate && joinTries <= 1) {
			log(tag("net"), `creating "${roomName}"`);
			socket.emit("ChatRoomCreate", opts.roomConfig(client.me));
			return;
		}
		if (data !== "CannotFindRoom") log(tag("net"), `join refused: ${JSON.stringify(data)}`);
		setTimeout(tryJoin, 5000);
	});
	socket.on("ChatRoomCreateResponse", (data) => {
		if (data === "ChatRoomCreated") {
			client.joined = true;
			log(tag("net"), `created and joined "${roomName}"`);
			return;
		}
		if (data === "RoomAlreadyExist") return void setTimeout(tryJoin, 500);
		log("ERROR", `${label} could not create the room: ${JSON.stringify(data)}`);
		setTimeout(tryJoin, 5000);
	});
	socket.on("ChatRoomLeaveResponse", () => {
		client.joined = false;
		log(tag("net"), "left the room, going back");
		setTimeout(tryJoin, 2000);
	});

	// --- who is here ---------------------------------------------------------------------
	socket.on("ChatRoomSync", (data) => {
		client.room.clear();
		client.roomName = data?.Name ?? "";
		for (const c of data?.Character ?? []) client.room.set(c.MemberNumber, c.Name);
		opts.onRoom?.();
	});
	socket.on("ChatRoomSyncMemberJoin", (data) => {
		const c = data?.Character;
		if (!c?.MemberNumber) return;
		client.room.set(c.MemberNumber, c.Name);
		log(tag("room"), `${c.Name} (${c.MemberNumber}) came in`);
		opts.onRoom?.();
	});
	socket.on("ChatRoomSyncMemberLeave", (data) => {
		const n = data?.SourceMemberNumber;
		if (!n) return;
		log(tag("room"), `${client.room.get(n) ?? n} left`);
		client.room.delete(n);
		opts.onRoom?.();
	});
	socket.on("ChatRoomMessage", (data) => {
		if (!data || data.Sender === client.me) return;
		opts.onMessage?.(data);
	});
	socket.on("connect_error", (err) => log("ERROR", `${label} connect_error: ${err?.message ?? err}`));
	socket.on("disconnect", (why) => {
		client.joined = false;
		log(tag("net"), `disconnected: ${why}`);
	});
	return client;
}
