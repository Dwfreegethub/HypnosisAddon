// Clock-time compulsions (v1.49.0, DW 2026-12-13): "Missy, at 9pm you will kneel". Her clock; up to
// an hour late if she wasn't in a room, else skipped that day (one-time: gone; every day: tomorrow);
// once unless "every day".
//
// Failure looks like: chat ("see you tomorrow at 9pm") starting a compulsion, a time read wrong,
// firing before its time or twice in a day, firing hours late at login, a missed one-time one
// lingering, an every-day one not coming back the next day, or firing during a trance.
const HYP = 246108;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Eri" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
let inRoom = true;
globalThis.ServerPlayerIsInChatRoom = () => inRoom;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
let spoken = [];
globalThis.ChatRoomSendChatMessage = (m) => { spoken.push(m); return true; };
const at = (h, mi = 0, day = 13) => new Date(2026, 11, day, h, mi, 0, 0).getTime();
let clock = at(18);
Date.now = () => clock;
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drain = () => { for (let g = 0; g < 500; g++) { const i = pending.findIndex((t) => t.live && t.ms < 60_000); if (i < 0) return; pending[i].live = false; pending[i].fn(); } };

const { voice, storage, session, clock: C } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- the words (clock.ts) ------------------------------------------------------------------------------
const min = (t) => C.parseClock(t, at(18))?.minute ?? null;
check("at 9pm", min("at 9pm you will kneel"), 21 * 60);
check("at 9 pm", min("at 9 pm kneel"), 21 * 60);
check("at 9 30pm", min("at 9 30pm kneel"), 21 * 60 + 30);
check("at 21 00", min("at 21 00 kneel"), 21 * 60);
check("at 09 00 is morning", min("at 09 00 kneel"), 9 * 60);
check("at 7am", min("at 7am kneel"), 7 * 60);
check("at 12am is midnight", min("at 12am kneel"), 0);
check("at noon", min("at noon kneel"), 12 * 60);
check("at midnight", min("at midnight kneel"), 0);
check("at nine pm", min("at nine pm kneel"), 21 * 60);
check("at 9 o clock, at 6pm: the next 9 is 9pm", min("at 9 o clock kneel"), 21 * 60);
check("tonight at 9: the next 9", min("tonight at 9 kneel"), 21 * 60);
check("a bare at 3 is not a time", min("at 3 kneel"), null);
check("look at 3 things is not a time", min("look at 3 things"), null);
check("every day at 9pm is every day", C.parseClock("every day at 9pm kneel", at(18))?.every, true);
check("at 9pm every day too", C.parseClock("at 9pm every day kneel", at(18))?.every, true);
check("at 9pm alone is once", C.parseClock("at 9pm kneel", at(18))?.every, false);
check("13pm is not a time", min("at 13pm kneel"), null);
check("describe", C.describeClock(21 * 60 + 5), "9:05 pm");

// --- planting ------------------------------------------------------------------------------------------
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
storage.setFeature("tranceCannotMove", false);
voice.setCommandPacing(false);
const say = (line) => { toHyp = []; voice.handleSpokenLine(HYP, line); drain(); };
const clocks = () => storage.listTriggers().filter((t) => t.fireOn === "clock");
const plant = (line) => {
	session.forceTrance(HYP, 80);
	say(line);
	say("Missy, remember trigger");
	lastPlantNotes = toHyp.join(" ");
	session.wakeByHypnotist(HYP);
};
let lastPlantNotes = "";
const tick = (to) => { clock = to; const n = voice.checkDueCompulsions(clock); drain(); return n; };

// Chat is not a compulsion.
session.forceTrance(HYP, 80);
say("Missy, see you tomorrow at 9pm");
check("chat with a time starts nothing", voice.parseCondition("Missy, see you tomorrow at 9pm")?.fireOn ?? null, null);
say("Missy, kneel at 9pm");
check("an action then a time starts nothing", voice.parseCondition("Missy, kneel at 9pm")?.fireOn ?? null, null);
session.wakeByHypnotist(HYP);

plant("Missy, at 9pm you will say 'nine'");
check("planted as a clock compulsion", clocks().map((t) => [t.clockMinute, t.oneShot]), [[21 * 60, true]]);
check("the hypnotist hears it is her time", /at 9:00 pm their time/.test(lastPlantNotes), true);
spoken = [];
tick(at(20, 59));
check("not before its time", spoken, []);
tick(at(21, 0));
check("at 9pm it fires", spoken, ["nine"]);
check("once: then gone", clocks().length, 0);

// Missed by more than an hour: skipped and, once, gone. Failure: it fires at 11pm.
clock = at(18);
plant("Missy, at 9pm you will say 'late'");
spoken = [];
inRoom = false;
tick(at(21, 30));
check("away: nothing", spoken, []);
inRoom = true;
tick(at(21, 45));
check("back within the hour: it fires", spoken, ["late"]);
clock = at(18, 0, 14);
plant("Missy, at 9pm you will say 'skip'");
spoken = [];
inRoom = false;
tick(at(22, 5, 14));
inRoom = true;
tick(at(22, 6, 14));
check("more than an hour late: skipped", spoken, []);
check("and a one-time one is gone", clocks().length, 0);

// Every day.
clock = at(18, 0, 15);
plant("Missy, every day at 9pm you will say 'daily'");
check("every day is not one-time", clocks()[0]?.oneShot ?? false, false);
spoken = [];
tick(at(21, 0, 15));
tick(at(21, 1, 15));
check("once a day only", spoken, ["daily"]);
inRoom = false;
tick(at(23, 0, 16));
inRoom = true;
tick(at(23, 1, 16));
check("missed on the 16th: skipped", spoken, ["daily"]);
tick(at(21, 0, 17));
check("back on the 17th", spoken, ["daily", "daily"]);

// In a trance at 9pm: it waits (within the hour).
session.forceTrance(HYP, 80);
tick(at(21, 0, 18));
check("in a trance: waits", spoken.length, 2);
session.wakeByHypnotist(HYP);
tick(at(21, 20, 18));
check("after the trance, within the hour: fires", spoken.length, 3);

console.log(`clock: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
