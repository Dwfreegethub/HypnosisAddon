// Handing a trigger over (v1.84.0; DW 2026-12-18, job17 item 28 C). "Missy, Rei can use dolly too" shares a
// word trigger, "Missy, dolly belongs to Rei now" gives it away; either needs her Yes in a box on her screen.
//
// Failure looks like: a share or give without her yes, or after a No or no answer; one asked when she is
// not under the planter, by someone who is not the planter, to someone not in the room or blocked; a
// sharer unable to set it off or release it, or still able after being taken back; a fourth sharer; a
// compulsion shared; the old planter still holding a given trigger; an ordinary line ("Rei can use the
// bathroom too") swallowed; her box showing the word.
const ME = 1, HYP = 7, REI = 8, ZED = 9, ANN = 10, BOB = 11;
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
globalThis.document = { body, createElement: makeEl, getElementById: (id) => (id === "TextAreaChatLog" ? {} : walk(body, id)) };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: REI, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }, { MemberNumber: ANN, Name: "Ann" }, { MemberNumber: BOB, Name: "Bob" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const sent = []; // [to, text]
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.type === "trigger-status") sent.push([data.Target, m.text]);
};
const toWho = (id, re) => sent.some(([t, x]) => t === id && re.test(x));
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
for (const f of ["ChatRoomSendEmote", "CharacterSetActivePose"]) globalThis[f] = () => {};
let spoken = [];
globalThis.ChatRoomSendChatMessage = (m) => { spoken.push(String(m)); return true; };
const pendingTimers = [];
globalThis.setTimeout = (fn, ms = 0) => { pendingTimers.push({ fn, ms, live: true }); return pendingTimers.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pendingTimers[id - 1]) pendingTimers[id - 1].live = false; };
const drainPaced = () => {
	for (let guard = 0; guard < 1000; guard++) {
		const i = pendingTimers.findIndex((t) => t.live && t.ms < 60_000);
		if (i < 0) return;
		pendingTimers[i].live = false;
		pendingTimers[i].fn();
	}
};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { storage, session, voice, ask, triggerShare: S } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const box = () => document.getElementById(ask.ASK_ID);
const button = (label) => { const find = (n) => (n.tagName === "BUTTON" && n.textContent === label ? n : n.children.map(find).find(Boolean)); return box() ? find(box()) : null; };
const answer = async (label) => { button(label)?.click(); await settle(); };

// --- reading the lines ---
const p = (l) => S.parseShareLine(l);
check("share", p("Missy, Rei can use dolly too"), { kind: "share", who: "rei", what: "dolly" });
check("share: I let", p("Missy, I let Rei use dolly"), { kind: "share", who: "rei", what: "dolly" });
check("give", p("Missy, dolly belongs to Rei now"), { kind: "give", who: "rei", what: "dolly" });
check("give: I give", p("Missy, I give dolly to Rei"), { kind: "give", who: "rei", what: "dolly" });
check("give a compulsion", p("Missy, the second compulsion belongs to Rei now"), { kind: "give", who: "rei", what: "the second compulsion" });
check("take back", p("Missy, Rei can no longer use dolly"), { kind: "unshare", who: "rei", what: "dolly" });
check("take back: can't anymore", p("Missy, Rei can't use dolly anymore"), { kind: "unshare", who: "rei", what: "dolly" });
check("only I", p("Missy, only I can use dolly"), { kind: "only", what: "dolly" });
check("'you cannot use' is not a take-back", p("Missy, you cannot use your hands"), null);
check("'I give you to Rei' is not a trigger", p("Missy, I give you to Rei"), null);

storage.setLastingFor("everyone");
for (const k of Object.keys(storage.getFeatures())) storage.setFeature(k, true);
storage.setTriggerDuration(10);
storage.setTriggerScope("hypnotist");
voice.setCommandPacing(false);
let clock = Date.now();
Date.now = () => clock;
const say = (line, who = HYP) => { clock += 10 * 60_000; voice.handleSpokenLine(who, line); drainPaced(); };
const find = (w) => storage.listTriggers().find((t) => t.phrase === w);
session.forceTrance(HYP, 80);
for (const l of ["Missy, your trigger word is dolly dear", "Missy, you will say 'yes'", "Missy, remember trigger"]) say(l);
for (const l of ["Missy, your trigger word is puppet show", "Missy, you will say 'woof'", "Missy, remember trigger"]) say(l);
for (const l of ["Missy, your trigger word is stand still", "Missy, you cannot move", "Missy, remember trigger"]) say(l);
say("Missy, when Zed comes in, you will say 'hello'");
say("Missy, remember trigger");
check("planted", [!!find("dolly dear"), !!find("puppet show"), storage.listTriggers().some((t) => t.fireOn)], [true, true, true]);

// Not one of theirs: an ordinary line, nothing asked.
say("Missy, Rei can use the bathroom too");
check("an ordinary line asks nothing", box(), null);
// Someone else naming the planter's trigger: nothing (only the planter hands it over).
say("Missy, Zed can use dolly dear too", REI);
check("not the planter: nothing asked", box(), null);

// Share, she says No.
say("Missy, Rei can use dolly dear too");
check("share asks her", !!box(), true);
check("  the box never shows the word", /dolly dear/.test(box()?.textContent ?? ""), false);
check("  the box says what it does", /say/.test(box()?.textContent ?? ""), true);
check("  the planter is told it was asked", toWho(HYP, /Asked Missy whether Rei may use "dolly dear"/), true);
await answer("No");
check("No: not shared", find("dolly dear").sharedWith, undefined);
check("  the planter hears no", toWho(HYP, /said no: Rei cannot use "dolly dear"/), true);

// Share, she says Yes.
say("Missy, Rei can use dolly dear too");
await answer("Yes");
check("Yes: shared with Rei", find("dolly dear").sharedWith, [{ id: REI, name: "Rei" }]);
check("  Rei is told the word", toWho(REI, /lets you use "dolly dear"/), true);
check("  her list shows it", voice.triggerRow(find("dolly dear"), false).includes("Rei can use it too"), true);
session.wakeByHypnotist(HYP);
spoken = [];
say("dolly dear", REI);
check("Rei can set it off", spoken.some((m) => /yes/.test(m)), true);
spoken = [];
say("dolly dear", ZED);
check("Zed can't", spoken.some((m) => /yes/.test(m)), false);

// A sharer can release it by name too.
session.forceTrance(HYP, 80);
say("Missy, Rei can use stand still too");
await answer("Yes");
session.wakeByHypnotist(HYP);
say("stand still", REI);
check("Rei sets off a holding trigger", voice.isTriggerInEffect(find("stand still")), true);
say("Missy, you are released from stand still", ZED);
check("  Zed can't release it", voice.isTriggerInEffect(find("stand still")), true);
say("Missy, you are released from stand still", REI);
check("  Rei can", voice.isTriggerInEffect(find("stand still")), false);

// Only while she is under the planter.
sent.length = 0;
say("Missy, Zed can use dolly dear too");
check("awake: refused, nothing asked", [box(), toWho(HYP, /must be under you/)], [null, true]);

// Take back, no yes needed, awake.
say("Missy, Rei can no longer use dolly dear");
check("taken back", find("dolly dear").sharedWith, undefined);
check("  Rei is told", toWho(REI, /no longer use "dolly dear"/), true);
spoken = [];
say("dolly dear", REI);
check("  Rei can no longer set it off", spoken.some((m) => /yes/.test(m)), false);

// Limits: three sharers, compulsions not shared, blocked people refused.
session.forceTrance(HYP, 80);
for (const who of ["Rei", "Ann", "Bob"]) { say(`Missy, ${who} can use dolly dear too`); await answer("Yes"); }
check("three share it", find("dolly dear").sharedWith?.length, 3);
sent.length = 0;
say("Missy, Zed can use dolly dear too");
check("a fourth is refused", [box(), toWho(HYP, /3 people already share/)], [null, true]);
say("Missy, only I can use dolly dear");
check("only I: every share ends", find("dolly dear").sharedWith, undefined);
sent.length = 0;
say("Missy, Rei can use the first compulsion too");
check("a compulsion can't be shared", [box(), toWho(HYP, /only a word trigger can be shared/)], [null, true]);
storage.setAccessLevel(ZED, "Zed", "blocked");
sent.length = 0;
say("Missy, Zed can use dolly dear too");
check("someone blocked is refused", [box(), toWho(HYP, /cannot hand it to Zed/)], [null, true]);
storage.setAccessLevel(ZED, "Zed", "normal");

// Give: Rei becomes the planter; no answer is a No.
say("Missy, puppet show belongs to Rei now");
check("give asks her", /Give a trigger to Rei/.test(box()?.textContent ?? ""), true);
ask.tickAsk(clock + S.SHARE_ASK_MS + 1000);
await settle();
check("no answer: still GameBot's", find("puppet show").installedBy, HYP);
say("Missy, puppet show belongs to Rei now");
await answer("Yes");
check("Yes: Rei is its planter", [find("puppet show").installedBy, find("puppet show").installedByName], [REI, "Rei"]);
check("  Rei is told", toWho(REI, /gave you "puppet show"/), true);
session.wakeByHypnotist(HYP);
spoken = [];
say("puppet show", HYP);
check("  the old planter can no longer set it off", spoken.some((m) => /woof/.test(m)), false);
spoken = [];
say("puppet show", REI);
check("  Rei can", spoken.some((m) => /woof/.test(m)), true);

// A compulsion can be given.
session.forceTrance(HYP, 80);
say("Missy, the first compulsion belongs to Rei now");
await answer("Yes");
check("a compulsion given", storage.listTriggers().find((t) => t.fireOn)?.installedBy, REI);
session.wakeByHypnotist(HYP);

console.log(`trigger-share: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
