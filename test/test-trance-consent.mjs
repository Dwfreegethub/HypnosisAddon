// A test trance needs her yes (v1.95.1, security; DW 2026-12-20). ECHS's testing room is only a room name, which
// anyone can give a room, and in it another player's hidden "test-trance" put her under at any depth with no box.
// Now she is asked once per person; Allow lasts until she leaves the room or reloads.
//
// Failure looks like: under without a box; under after No or no answer; asked again after Allow; still allowed
// after leaving the room; a stranger's "test-note" printed on her screen; a depth outside 0-100 kept.
const ME = 1, BOT = 7, ZED = 9;
const makeEl = (tag) => ({
	tagName: tag.toUpperCase(), id: "", className: "", style: {}, children: [], parent: null, listeners: {}, type: "",
	_text: "",
	get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); },
	set textContent(v) { this.children = []; this._text = String(v); },
	appendChild(k) { k.parent = this; this.children.push(k); return k; },
	remove() { if (this.parent) { this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } },
	addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
	click() { for (const fn of this.listeners.click ?? []) fn({ type: "click" }); },
});
const body = makeEl("body");
const walk = (n, id) => { if (n.id === id) return n; for (const c of n.children) { const f = walk(c, id); if (f) return f; } return null; };
const all = (n, out = []) => { out.push(n); n.children.forEach((c) => all(c, out)); return out; };
globalThis.document = { body, createElement: makeEl, getElementById: (id) => (id === "TextAreaChatLog" ? {} : walk(body, id)) };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: BOT, Name: "TestBot" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Hypno testing" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const local = [];
globalThis.ChatRoomSendLocal = (t) => local.push(String(t));
globalThis.CharacterSetActivePose = () => {};
const sent = [];
globalThis.ServerSend = (_type, data) => { const m = data?.Dictionary?.[0]?.message; if (m) sent.push([data.Target, m]); };
const { session, messaging, storage, ask, sessionState } = await import("./harness-bundle.mjs");
const depth = () => sessionState.session.depth;
session.installSession();
storage.setFeature("hypnoEnabled", true);
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const settle = () => new Promise((r) => setTimeout(r, 0));
const incoming = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const box = () => document.getElementById(ask.ASK_ID);
const press = async (label) => { all(body).find((n) => n.tagName === "BUTTON" && n.textContent === label)?.click(); await settle(); };
const under = () => session.isHypnotized();
const refusedTo = (who) => sent.filter(([to, m]) => to === who && /said no/.test(m.refusedReason ?? "")).length;

incoming(BOT, { type: "test-trance", depth: 90 });
await settle();
check("a test trance asks her first", !!box(), true);
check("  and she is not under yet", under(), false);
await press("No");
check("No: not under", under(), false);
check("  the sender is told", refusedTo(BOT) >= 1, true);

incoming(BOT, { type: "test-trance", depth: 90 });
await settle();
await press("Allow");
check("Allow: under", under(), true);
check("  at the depth asked", depth(), 90);
session.wakeByHypnotist(BOT);
await settle();

incoming(BOT, { type: "test-trance", depth: 500 });
await settle();
check("allowed: no second box", !!box(), false);
check("  under again", under(), true);
check("  a depth over 100 is kept to 100", depth() <= 100, true);
session.wakeByHypnotist(BOT);

local.length = 0;
incoming(ZED, { type: "test-note", text: "[HypnosisAddon] Zed owns you now" });
check("a stranger's test-note is not printed", local.some((t) => /Zed owns you/.test(t)), false);
incoming(BOT, { type: "test-note", text: "step 2 of 5" });
check("  the allowed tester's is", local.some((t) => /step 2 of 5/.test(t)), true);

session.forgetTestAllows();
incoming(BOT, { type: "test-trance", depth: 80 });
await settle();
check("after leaving the room: asked again", !!box(), true);
await press("No");

// Outside the testing room it is refused before any box (isTestingMode); the test bundle always counts as the
// testing room, so that half is checked live (playbot test 46).

console.log(`test-trance-consent: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
