// Trigger sets, her side (v1.26.0; DW 2026-11-28): "Trigger sets: Ask me each time / Accept them /
// Refuse them", held at Accept under Extreme, keyholders can change it. And end to end: a recorded
// set's lines, said to her, plant the same triggers as typing them did.
//
// Failure looks like: a yes without being under, without Triggers allowed, or not deep enough; Refuse
// answered yes, or she is not told someone tried; Ask with no box, or the box's No answered yes, or no
// answer counted as yes; the set's name shown while she hides what is planted; her list sent with a no;
// Extreme not setting Accept; the keyholder choice missing; a stored set's lines planting nothing.
const ME = 1, HYP = 7;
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
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
globalThis.setTimeout = (fn) => { fn; return 0; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const { triggerSets: T, storage, messaging, session, ask, voice, wizard, menu } = await import("./harness-bundle.mjs");
T.installTriggerSets({ hookFunction: () => {} });
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const deliver = (message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: HYP, Dictionary: [{ message }] });
const askSet = async (name = "Pet Kit", count = 3) => { hidden = []; local = []; deliver({ type: "trigger-set-ask", name, count }); await settle(); return hidden.at(-1) ?? null; };
const box = () => document.getElementById(ask.ASK_ID);
const button = (label) => { const find = (n) => (n.tagName === "BUTTON" && n.textContent === label ? n : n.children.map(find).find(Boolean)); return box() ? find(box()) : null; };

storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
storage.setFeature("hypnoEnabled", true);
check("Ask is where it starts", storage.getTriggerSetMode(), "ask");
let a = await askSet();
check("not under: no", [a.type, a.answer, a.why], ["trigger-set-answer", "refuse", "they are not under with you"]);
session.forceTrance(HYP, 80);
a = await askSet();
check("Triggers not allowed: no", a.why, "they have not allowed triggers");
storage.setFeature("triggerControl", true);
session.forceTrance(HYP, 20);
a = await askSet();
check("not deep enough: no, saying why", [a.answer, /^planting a trigger /.test(a.why)], ["refuse", true]);
session.forceTrance(HYP, 80);

// Refuse.
storage.setTriggerSetMode("refuse");
a = await askSet();
check("Refuse answers no", [a.answer, a.why, "planted" in a], ["refuse", "their settings refuse trigger sets", false]);
check("  and she is told someone tried", local, ["[Rei tried to plant a set of triggers in you. Your settings refuse trigger sets.]"]);
// Accept.
storage.setTriggerSetMode("accept");
a = await askSet();
check("Accept answers yes, with her list of theirs", [a.answer, Array.isArray(a.planted), box()], ["accept", true, null]);
// Ask: the box, then her answer.
storage.setTriggerSetMode("ask");
hidden = [];
deliver({ type: "trigger-set-ask", name: "Pet Kit", count: 3 });
await settle();
check("Ask shows the box and waits", [!!box(), hidden.length], [true, 0]);
check("  naming who and the set", /Rei wants to plant "Pet Kit", a set of 3 triggers in you/.test(box().textContent), true);
button("Let them").click();
await settle();
check("  Let them answers yes", hidden.at(-1)?.answer, "accept");
hidden = [];
deliver({ type: "trigger-set-ask", name: "Pet Kit", count: 3 });
await settle();
button("Not now").click();
await settle();
check("  Not now answers no", [hidden.at(-1)?.answer, hidden.at(-1)?.why], ["refuse", "they said not now"]);
deliver({ type: "trigger-set-ask", name: "Pet Kit", count: 3 });
await settle();
ask.answerAsk("timeout");
await settle();
check("  no answer is a no", hidden.at(-1)?.why, "they did not answer");
// Hiding what is planted hides the set's name too.
storage.setFeature("suppressTriggerSetup", true);
deliver({ type: "trigger-set-ask", name: "Pet Kit", count: 3 });
await settle();
check("hiding what is planted hides the name", [/Pet Kit/.test(box().textContent), /a set of 3 triggers/.test(box().textContent)], [false, true]);
ask.answerAsk("decline");
await settle();
storage.setFeature("suppressTriggerSetup", false);

// Extreme sets Accept; the others Ask; a keyholder can change it.
wizard.applyPreset("extreme");
check("Extreme sets Accept", storage.getTriggerSetMode(), "accept");
wizard.applyPreset("balanced");
check("Balanced sets Ask", storage.getTriggerSetMode(), "ask");
const choice = menu.remoteChoices().find((c) => c.key === "triggerSetMode");
check("a keyholder has the choice", [choice?.tab, choice?.options.map((o) => o.key)], ["Triggers", ["ask", "accept", "refuse"]]);
// Appended after everything an older keyholder knows; v1.29.0 added the removal choice after it.
check("  and appended at the end, so an older keyholder's list is unchanged", menu.remoteChoices().slice(-11).map((c) => c.key), ["triggerSetMode", "triggerRemoval", "triggerProbe", "triggerClaim", "openToOthers", "fractionation", "chainSteps", "chainWait", "arousalStrength", "drugStrength", "lastingFor"]);

// End to end: the lines a set keeps, said to her, plant what typing them did.
storage.setLastingFor("everyone"); // the template just put it back to its default
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction", "postureControl"]) storage.setFeature(k, true);
session.forceTrance(HYP, 80);
const set = { name: "Pet Kit", madeAt: 1, triggers: [
	{ label: '"sleepy time"', lines: ["your trigger word is sleepy time", "you cannot move", "this trigger works only once", "remember trigger"] },
	{ label: '"velvet"', lines: ["your trigger word is velvet, kneel", "remember trigger"] },
	{ label: "whenever {me} speaks, kneel", lines: ["whenever {me} speaks, kneel", "remember trigger"] },
] };
for (const step of T.setSteps(set, "Missy", "Rei")) voice.handleSpokenLine(HYP, step.text);
const planted = storage.listTriggers().filter((t) => t.installedBy === HYP);
check("each trigger in the set is planted", planted.map((t) => t.phrase || t.fireOn).sort(), ["sleepy time", "speak", "velvet"]);
check("  its option with it", planted.find((t) => t.phrase === "sleepy time")?.oneShot, true);
check("  {me} became the planter", planted.find((t) => t.fireOn === "speak")?.watchMember, HYP);

console.log(`trigger-sets-her: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
