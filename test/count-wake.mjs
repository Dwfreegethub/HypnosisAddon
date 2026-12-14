// Waking on a count (v1.48.0, DW 2026-12-13): "Missy, on the count of five you will wake up", then
// "one", "two"... each number an even share up, the last one wakes her. A count that stops leaves her
// where it got to, dropped after 2 minutes. Deepening is locked out while it runs.
//
// Failure looks like: the announcement waking her at once (it says "wake up"), a number lifting her
// by a tier instead of a share, a number from someone else counting, "one more thing" read as a
// count, a deepening landing mid-count, or a stalled count never dropped.
const HYP = 246108, REI = 999;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Eri" }, { MemberNumber: REI, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomSendChatMessage = () => true;
let clock = 1_000_000;
Date.now = () => clock;
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { voice, storage, session, depth, countWake: CW } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- the words ----------------------------------------------------------------------------------------
check("on the count of five you will wake up", CW.countStart("missy on the count of five you will wake up"), 5);
check("I'll count to three and you'll be awake", CW.countStart("missy i ll count to three and you ll be wide awake"), 3);
check("as I count from one to 10, you come up", CW.countStart("missy as i count from one to 10 you come up and wake"), 10);
check("a count with no waking is not one", CW.countStart("missy on the count of three kneel"), 0);
check("a count of one is not a count", CW.countStart("missy on the count of one wake up"), 0);
check("twenty is too many", CW.countStart("missy on the count of twenty wake up"), 0);
check("a bare number", CW.countNumber("two"), 2);
check("a number with words after it", CW.countNumber("three feeling lighter now"), 3);
check("and four", CW.countNumber("and four"), 4);
check("a digit", CW.countNumber("5 wide awake"), 5);
check("one more thing is not a count", CW.countNumber("one more thing"), 0);
check("a number later in the line is not a count", CW.countNumber("you have two hands"), 0);
check("even shares", [1, 2, 3, 4].map((i) => CW.countDepth(80, i, 5)), [64, 48, 32, 16]);

// --- in the room -----------------------------------------------------------------------------------------
storage.setFeature("hypnoEnabled", true);
storage.setFeature("tranceCannotMove", false);
const say = (line, who = HYP) => { toHyp = []; said = []; voice.handleSpokenLine(who, line); };
const at = () => depth.currentDepth();
const under = () => session.forceTrance(HYP, 80, 80);
const reset = () => { session.safeword(); clock += 20 * 60_000; };

under();
say("Missy, on the count of five you will wake up");
check("the announcement does not wake her", session.isHypnotized(), true);
check("the hypnotist is told how it works", /each number lifts them, and at 5 they wake/.test(toHyp.join(" ")), true);
say("one");
check("one: a fifth of the way up", at(), 64);
check("she feels it", said.length > 0, true);
say("Two, feeling lighter");
check("two: two fifths", at(), 48);
say("two");
check("a number said again does nothing", at(), 48);
say("three", REI);
check("someone else's number does nothing", at(), 48);
say("four");
check("a skipped number jumps to it", at(), 16);
say("five");
check("five: awake", session.isHypnotized(), false);
reset();

// The count is locked in: deepening waits (DW).
under();
say("Missy, on the count of three you will wake up");
say("one");
const before = at();
clock += 61_000;
say("Missy, sink deeper");
check("a deepening mid-count does nothing", at(), before);
check("and the hypnotist is told why", /counting them up/.test(toHyp.join(" ")), true);
// Wake words still work at once (waking is never gated).
say("Missy, wake up");
check("wake up mid-count wakes her", session.isHypnotized(), false);
reset();

// v1.53.1: a number line with wake words in it still wakes her when named. Failure: only the step.
under();
say("Missy, on the count of five you will wake up");
say("one");
say("Two, wake up now, Missy");
check("a named number line with wake words wakes her", session.isHypnotized(), false);
reset();
under();
say("Missy, on the count of five you will wake up");
say("one");
say("Two, wake up");
check("unnamed, it is only the step", [session.isHypnotized(), at()], [true, 48]);
reset();

// Stalled: she stays where it got to; after 2 minutes the count is dropped.
under();
say("Missy, on the count of four you will wake up");
say("one");
check("one of four", at(), 60);
clock += 121_000;
say("two");
check("after 2 minutes a number is not a count any more", at(), 60);
check("she is still under", session.isHypnotized(), true);
check("and deepening works again", session.isCountingUp(HYP), false);
// A new count starts from where she is.
say("Missy, on the count of two you will wake up");
say("one");
check("a new count, from 60", at(), 30);
reset();

// Not under with them: the announcement is just a wake line (the existing behaviour).
say("Missy, on the count of five you will wake up");
check("not under: nothing starts", session.isCountingUp(), false);

console.log(`count-wake: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
