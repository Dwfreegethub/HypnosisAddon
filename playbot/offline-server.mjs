// A pretend BC server, so the real game page and the real ECHS can be run without logging in to
// anything. It knows one player, one other person and one room: enough to log in, enter, and chat.
import { readFrame } from "./guard.mjs";

export const HER = { number: 1001, name: "Missy" };
export const OTHER = { number: 1002, name: "Helper" };

const character = ({ number, name }) => ({
	ID: `offline-${number}`, Name: name, AccountName: name.toUpperCase(), MemberNumber: number, AssetFamily: "Female3DCG",
	Appearance: [], Title: "None", Nickname: "", Description: "", Creation: Date.now() - 4e9, Money: 100,
	Reputation: [], Skill: [], Inventory: {}, Lovership: [], Ownership: null, Owner: "", BlockItems: [], LimitedItems: [],
	FavoriteItems: [], WhiteList: [], BlackList: [], FriendList: [], GhostList: [], Difficulty: { Level: 1, LastChange: 0 },
	ActivePose: [], LabelColor: "#ffffff", ItemPermission: 2, Crafting: null, Game: {},
	// The disclaimer is accepted (this player is not a person), and the maid's welcome to a new player is
	// over: it crashes BC's drawing when the login is this quick.
	Log: [{ Name: "Accepted", Group: "Disclaimer", Value: 1 }, { Name: "IntroductionDone", Group: "MainHall", Value: 9e12 }],
	ArousalSettings: { Active: "Hybrid", Visible: "Access", Progress: 0 }, OnlineSharedSettings: {}, OnlineSettings: {}, ExtensionSettings: {},
});

/** A room two pretend players share: pass the same Hub to both. Alone, OTHER stands in as a silent extra. */
export class Hub {
	room = null;
	here = [];
	others(server) {
		return this.here.filter((s) => s !== server);
	}
	leave(server) {
		if (!this.here.includes(server)) return;
		this.here = this.others(server);
		for (const s of this.here) s.emit("ChatRoomSyncMemberLeave", { SourceMemberNumber: server.who.number });
		if (!this.here.length) this.room = null;
	}
}

export class OfflineServer {
	/** Everything the page sent: [event, ...args]. */
	received = [];
	room = null;
	/** `account`: what the game has saved so far. Pass the same one again and she keeps her settings. */
	constructor(send, account = {}, who = HER, hub = null) {
		Object.assign(this, { account, who, hub });
		this.raw = send;
		send(`0${JSON.stringify({ sid: "offline", upgrades: [], pingInterval: 1e8, pingTimeout: 1e8, maxPayload: 1e6 })}`);
	}
	her() {
		return { ...character(this.who), ...this.account };
	}
	/** A save, as BC's server takes it: whole fields, or one part as "ExtensionSettings.Name". */
	save(data) {
		for (const [key, value] of Object.entries(data ?? {})) {
			const [field, part] = key.split(".");
			if (part) this.account[field] = { ...(this.account[field] ?? {}), [part]: value };
			else this.account[field] = value;
		}
	}
	emit(event, ...args) {
		this.raw(`42${JSON.stringify([event, ...args])}`);
	}
	/** Someone else says (or sends) something in the room. */
	from(who, message) {
		this.emit("ChatRoomMessage", { Sender: who.number, Dictionary: [], ...message });
	}
	enter(room) {
		this.room = room;
		const others = this.hub ? this.hub.others(this).map((s) => s.her()) : [{ ...character(OTHER), Appearance: this.account.Appearance ?? [] }];
		if (this.hub) {
			this.hub.room = room;
			for (const s of this.hub.others(this)) s.emit("ChatRoomSyncMemberJoin", { SourceMemberNumber: this.who.number, Character: this.her(), WhiteListedBy: [], BlackListedBy: [] });
			this.hub.here = [...this.hub.others(this), this];
		}
		this.emit("ChatRoomSync", {
			Description: "", Background: "IntroductionDark", Space: "X", Game: "", Limit: 10, BlockCategory: [], Language: "EN",
			Visibility: ["Admin"], Access: ["Admin"], Admin: [HER.number, OTHER.number], Ban: [], Whitelist: [], Custom: {}, MapData: { Type: "Never" },
			...room, Character: [this.her(), ...others], SourceMemberNumber: this.who.number,
		});
	}
	receive(frame) {
		if (frame.startsWith("40")) {
			this.raw(`40${JSON.stringify({ sid: "offline-io" })}`);
			this.emit("ServerInfo", { OnlinePlayers: 2, Time: Date.now() });
			return;
		}
		const msg = readFrame(frame);
		if (!msg) return;
		this.received.push(msg);
		const [event, data] = msg;
		if (event === "AccountLogin") this.emit("LoginResponse", this.her());
		else if (event === "AccountUpdate") this.save(data);
		else if (event === "ChatRoomJoin" && this.hub?.room) {
			this.emit("ChatRoomSearchResponse", "JoinedRoom");
			this.enter(this.hub.room);
		} else if (event === "ChatRoomJoin") this.emit("ChatRoomSearchResponse", "CannotFindRoom");
		else if (event === "ChatRoomCreate") {
			this.emit("ChatRoomCreateResponse", "ChatRoomCreated");
			this.enter(data);
		} else if (event === "ChatRoomLeave") {
			this.room = null;
			this.hub?.leave(this);
		} else if (event === "ChatRoomChat") {
			if (!data.Target) this.from(this.who, data);
			for (const s of this.hub?.others(this) ?? []) if (!data.Target || data.Target === s.who.number) s.from(this.who, data);
		} else if (event === "ChatRoomCharacterUpdate") {
			// Somebody's whole look, changed by herself or by the other one; everyone is sent it.
			const all = this.hub?.here ?? [];
			const target = all.find((s) => s.her().ID === data.ID);
			if (!target) return;
			target.account.Appearance = data.Appearance;
			if (data.ActivePose !== undefined) target.account.ActivePose = data.ActivePose ?? [];
			for (const s of all) s.emit("ChatRoomSyncSingle", { SourceMemberNumber: this.who.number, Character: target.her() });
		} else if (event === "ChatRoomCharacterItemUpdate") {
			// One item put on or taken off someone: the others are told, and the one wearing it saves it.
			for (const s of this.hub?.others(this) ?? []) s.emit("ChatRoomSyncItem", { Source: this.who.number, Item: data });
		} else if (event === "ChatRoomCharacterPoseUpdate") {
			this.account.ActivePose = data.Pose ?? [];
			for (const s of this.hub?.others(this) ?? []) s.emit("ChatRoomSyncPose", { MemberNumber: this.who.number, Pose: data.Pose });
		}
	}
}
