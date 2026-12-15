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

export class OfflineServer {
	/** Everything the page sent: [event, ...args]. */
	received = [];
	room = null;
	/** `account`: what the game has saved so far. Pass the same one again and she keeps her settings. */
	constructor(send, account = {}) {
		this.account = account;
		this.raw = send;
		send(`0${JSON.stringify({ sid: "offline", upgrades: [], pingInterval: 1e8, pingTimeout: 1e8, maxPayload: 1e6 })}`);
	}
	her() {
		return { ...character(HER), ...this.account };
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
		this.emit("ChatRoomSync", {
			Description: "", Background: "IntroductionDark", Space: "X", Game: "", Limit: 10, BlockCategory: [], Language: "EN",
			Visibility: ["Admin"], Access: ["Admin"], Admin: [HER.number], Ban: [], Whitelist: [], Custom: {}, MapData: { Type: "Never" },
			...room, Character: [this.her(), { ...character(OTHER), Appearance: this.account.Appearance ?? [] }], SourceMemberNumber: HER.number,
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
		else if (event === "ChatRoomJoin") this.emit("ChatRoomSearchResponse", "CannotFindRoom");
		else if (event === "ChatRoomCreate") {
			this.emit("ChatRoomCreateResponse", "ChatRoomCreated");
			this.enter(data);
		} else if (event === "ChatRoomLeave") this.room = null;
		else if (event === "ChatRoomChat" && !data.Target) this.from(HER, data);
	}
}
