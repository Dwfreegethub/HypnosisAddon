// The boop wake-up and her ways out (v1.80.0; DW 2026-12-18). A boop on the nose (BC's Pet on ItemNose) wakes
// her and lets go of what holds her, by her setting Off / Ask / Wake and let go; her triggers stay planted. A change
// that leaves her one way out or none (safeword, boop, fired triggers ending) is confirmed first.
//
// Failure looks like: a boop on another part, her own boop, or Off waking her; a boop clearing her planted
// triggers; Ask waking her without her yes; a boop with nothing holding her popping a box; the warning missing when
// two of the three are gone, or shown when only one is.
const ME = 1, HYP = 7, ZED = 9;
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
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ServerSend = () => {};
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
for (const f of ["ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.ChatRoomSendChatMessage = () => true;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { storage, session, voice, boop, waysOut: W, ask, safewordOff, held } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const box = () => document.getElementById(ask.ASK_ID);
const button = (label) => { const find = (n) => (n.tagName === "BUTTON" && n.textContent === label ? n : n.children.map(find).find(Boolean)); return box() ? find(box()) : null; };

storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech", "speechRestriction"]) storage.setFeature(k, true);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
const under = () => session.getSessionState?.().phase ?? null;

// --- the pure parts ---
check("a boop is Pet on the nose", [boop.isBoop("Pet", "ItemNose"), boop.isBoop("Pet", "ItemHead"), boop.isBoop("Pinch", "ItemNose")], [true, false, false]);
check("it starts at Ask", storage.getChoice("boopWake"), "ask");
check("three ways out to start", W.waysOut(), ["safeword", "boop", "triggerEnd"]);
check("one gone is fine", [W.leavesTooFew({ boop: "off" }), W.leavesTooFew({ duration: 0 }), W.leavesTooFew({ safewordOff: true })], [false, false, false]);
check("two gone is not", W.leavesTooFew({ boop: "off", duration: 0 }), true);
storage.setTriggerDuration(0);
check("  with fired triggers until released, boop Off warns", W.leavesTooFew({ boop: "off" }), true);
check("  saying what is left", W.waysOutLines({ boop: "off" }), ["This leaves you without a boop on the nose or fired triggers ending on their own.", "Your only way out of a trance, or of what holds you, would be your safeword."]);
check("  and the safeword's own warning says it too", safewordOff.safewordOffWarning()[0], "This leaves you without your safeword or fired triggers ending on their own.");
check("  Ask instead of Wake takes nothing away", W.leavesTooFew({ boop: "wake" }), false);
storage.setTriggerDuration(5);

// --- a boop wakes her ---
session.forceTrance(HYP, 85);
hear("your trigger word is velvet");
hear("you cannot speak");
hear("remember trigger");
hear("you cannot speak");
check("under, and silenced", [session.isHypnotized(), storage.listTriggers().length, held.anythingHeld()], [true, 1, true]);
storage.setChoice("boopWake", "wake");
voice.noteActivity(ZED, "Pet", "ItemHead");
check("a pat on the head is not a boop", session.isHypnotized(), true);
voice.noteActivity(ME, "Pet", "ItemNose");
check("her own boop is not", session.isHypnotized(), true);
local = [];
voice.noteActivity(ZED, "Pet", "ItemNose");
check("Wake and let go: awake", session.isHypnotized(), false);
check("  nothing holds her any more", held.anythingHeld(), false);
check("  her triggers still planted", storage.listTriggers().length, 1);
check("  told who booped her", local.some((l) => l.includes("Zed boops your nose. You blink awake")), true);
check("  nothing holds her", boop.noteBoop(ZED), false);

// Off.
session.forceTrance(HYP, 85);
storage.setChoice("boopWake", "off");
voice.noteActivity(ZED, "Pet", "ItemNose");
check("Off: a boop does nothing", session.isHypnotized(), true);

// Ask: her box.
storage.setChoice("boopWake", "ask");
voice.noteActivity(ZED, "Pet", "ItemNose");
check("Ask: a box, still under", [!!box(), session.isHypnotized()], [true, true]);
check("  naming who", /Zed booped your nose/.test(box()?.textContent ?? ""), true);
button("Stay").click();
await settle();
check("  Stay keeps her under", session.isHypnotized(), true);
voice.noteActivity(ZED, "Pet", "ItemNose");
button("Wake up").click();
await settle();
check("  Wake up wakes her", session.isHypnotized(), false);

// With the safeword off, the boop still works.
storage.setSafewordOff?.(HYP, "Rei");
session.forceTrance(HYP, 85);
storage.setChoice("boopWake", "wake");
voice.noteActivity(ZED, "Pet", "ItemNose");
check("safeword off: a boop still wakes her", session.isHypnotized(), false);

console.log(`boop: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
