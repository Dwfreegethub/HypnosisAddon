// The files session.ts and popup.ts were split into (v1.57.0), held to what each is for.
//
//   1. session-state.ts is a leaf, and only session.ts changes what it holds. Failure: the odds or the
//      hypnotist's side quietly changing her session.
//   2. The hypnotist's side never reads OUR session: it knows only what subjects report (rule 1).
//   3. The chance, deepening and fighting maths changes nothing by being asked. Failure: looking at
//      /echs chance moves her session or uses up her trust.
//   4. The popup's tabs come from one table, and drawing one never sends: only its `ask` does, as the
//      tab is opened and not again while it stays open.
import { readFileSync } from "node:fs";

let pass = 0, fail = 0;
const check = (name, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else {
		fail++;
		console.log(`MISMATCH ${name}: got ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
	}
};
/** Source without its comments, which talk about the very things looked for. */
const code = (f) => readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8").replace(/\r/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/ .*$/gm, "");
const CHANGES = /\bsession\.\w+(?:\.(?:push|splice|length)\b.*|\s*(?:[-+*/|&?]{0,2}=(?!=)|\+\+|--))|\bnewSession\(/g;

check("the pattern does see a change", ["session.depth = 4", "session.rpLines += 1", "session.openTo.push(x)", "newSession()"].map((l) => (l.match(CHANGES) ?? []).length), [1, 1, 1, 1]);
check("  and not a reading", ["session.depth === 4", "x = session.depth", "session.spentOn <= 3"].map((l) => (l.match(CHANGES) ?? []).length), [0, 0, 0]);
check("session.ts does change it", (code("session").match(CHANGES) ?? []).length > 20, true);
check("session-state.ts imports nothing", /^import /m.test(code("session-state")), false);
for (const f of ["session-odds", "session-answers", "session-view", "trust-gift"]) check(`${f}.ts changes nothing in her session`, code(f).match(CHANGES) ?? [], []);
check("the hypnotist's side takes only types from session-state.ts", code("session-view").match(/^import (?!type).*session-state.*$/gm) ?? [], []);
check("  and nothing from session.ts", /from "\.\/session"/.test(code("session-view")), false);
check("popup-keys.ts asks in one place and on a click", (code("popup-keys").match(/requestSettings\(/g) ?? []).length, 2);

// --- what the modules do -------------------------------------------------------------------------------
const ME = 1, KAY = 200;
const makeEl = (tag) => ({
	tagName: tag.toUpperCase(), id: "", className: "", style: {}, children: [], parent: null, listeners: {}, _text: "", offsetWidth: 0, offsetHeight: 0,
	get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); },
	set textContent(v) { this.children = []; this._text = String(v); },
	appendChild(k) { k.parent = this; this.children.push(k); return k; },
	remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; },
	addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
	setAttribute() {},
	focus() {},
	click() { for (const fn of this.listeners.click ?? []) fn({ type: "click", target: this }); },
});
const body = makeEl("body"), head = makeEl("head");
const walk = (n, hit) => { if (hit(n)) return n; for (const c of n.children) { const f = walk(c, hit); if (f) return f; } return null; };
globalThis.window = { innerWidth: 1280, innerHeight: 720, addEventListener() {} };
globalThis.document = { body, head, createElement: makeEl, addEventListener() {}, getElementById: (id) => (id === "TextAreaChatLog" ? {} : walk(body, (n) => n.id === id) ?? walk(head, (n) => n.id === id)) };
globalThis.Player = { MemberNumber: ME, Name: "Missy", Nickname: "", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 40 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: KAY, Name: "Kay", Nickname: "" }];
globalThis.ChatRoomData = { Name: "Some Room" };
globalThis.CurrentScreen = "ChatRoom";
globalThis.CurrentCharacter = null;
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let sent = [];
globalThis.ServerSend = (type, data) => { if (data?.Type === "Hidden") sent.push(data.Dictionary?.[0]?.message?.type); };
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};

const { session, popup, storage, keyholder } = await import("./harness-bundle.mjs");
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
storage.setFeature("hypnoEnabled", true);

// 3. Asking for the odds changes nothing.
session.forceTrance(KAY, 50);
session.giveTrust(KAY, "Kay");
const held = () => JSON.stringify(session.session);
const before = held();
const dice = Math.random;
let rolls = 0;
Math.random = () => (rolls++, dice());
for (const c of ["agree", "ignore", "fight"]) session.inductionChance(KAY, c), session.depthBase(KAY, c);
session.deepenChance(KAY), session.surfaceChance(KAY), session.describeChances(KAY);
Math.random = dice;
check("the session is as it was", held(), before);
check("  and no dice were rolled", rolls, 0);
session.safeword();
check("the safeword takes her trust back", (session.giveTrust(KAY, "Kay"), session.trustGiftFloor(KAY) > 0 && (session.safeword(), session.trustGiftFloor(KAY))), 0);

// 4. The tabs.
check("the tabs, with nothing going on", popup.availableTabs(), ["people", "triggers", "sets", "keys", "commands"]);
session.forceTrance(KAY, 50);
check("under: Me comes first", popup.availableTabs()[0], "me");
session.safeword();
popup.setPopupOpen(true);
const win = () => document.getElementById(popup.POPUP_ID);
sent = [];
for (const t of popup.availableTabs()) {
	popup.setPopupTab(t);
	check(`${t} opens, and only its own button is lit`, walk(win(), (n) => /echs-pop-tab-on/.test(n.className)) !== null && popup.getPopupTab() === t, true);
}
check("holding nobody's keys and having planted nothing, no tab sends", sent, []);
keyholder.receiveKeyholderFields(KAY, { keyLevel: "full" });
check("holding Kay's keys", keyholder.heldKeys().map((h) => h.mode), ["full"]);
sent = [];
popup.setPopupTab("keys");
check("the Access tab asks Kay once, as it opens", sent, ["remote-request"]);
for (let i = 0; i < 5; i++) popup.setPopupTab("keys");
check("  and not again for drawing it again", sent, ["remote-request"]);
popup.setPopupTab("people");
check("  nor for another tab", sent, ["remote-request"]);

console.log(`session-split: ${pass}/${pass + fail} passed`);
process.exitCode = fail ? 1 : 0;
