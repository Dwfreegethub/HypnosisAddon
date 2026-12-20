// Counting her down, deeper (v1.88.0, DW 2026-12-20, job17 item 14), and "how deep are you?" (item 15).
// "Missy, as I count down from five you will sink deeper", then "five", "four"... "one": ONE deepening
// roll on "one", +15 (+30 while she fights), one countdown every 10 minutes. The depth question: her
// ECHS answers aloud in the room from her band, and the hypnotist is told the band.
//
// Failure looks like: the announcement rolling at once (it says "sink deeper"), a number rolling before
// "one", no bonus (a roll that misses a plain "deeper" missing the countdown too), a second countdown
// inside 10 minutes, someone else's numbers counting, "deeper and deeper" mid-count rolling on its own,
// or the depth question answering for someone she is not under with, or spamming the room.
const HYP = 246108, REI = 999;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Eri" }, { MemberNumber: REI, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
let room = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = (t) => room.push(t);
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

const { voice, storage, session, timers, depth, countWake: CW, depthCheck: DC } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- the words ----------------------------------------------------------------------------------------
check("as I count down from five you will sink deeper", CW.countDownStart("missy as i count down from five you will sink deeper"), 5);
check("I will count you down from ten", CW.countDownStart("missy i will count you down from ten"), 10);
check("counting backwards from 7", CW.countDownStart("missy i m counting backwards from 7 and you drift down"), 7);
check("count down from five to one", CW.countDownStart("missy count down from five to one with me"), 5);
check("counting down to waking is not a deepening", CW.countDownStart("missy as i count down from five you will wake up"), 0);
check("from one is not a count", CW.countDownStart("missy as i count down from one sink deeper"), 0);
check("from twenty is too many", CW.countDownStart("missy as i count down from twenty sink deeper"), 0);
check("the count up is not a countdown", CW.countDownStart("missy on the count of five you will wake up"), 0);
check("how deep are you", DC.isDepthQuestion("missy how deep are you"), true);
check("how far under are you", DC.isDepthQuestion("missy how far under are you now"), true);
check("tell me how deep you are", DC.isDepthQuestion("missy tell me how deep you are"), true);
check("how deep is the water is not one", DC.isDepthQuestion("missy how deep is the water"), false);
check("a light answer reads light", /just a little|not so deep|a little way/i.test(DC.depthAnswer("lightly under")), true);

// --- in the room -----------------------------------------------------------------------------------------
storage.setLastingFor("everyone");
storage.setFeature("hypnoEnabled", true);
storage.setFeature("tranceCannotMove", false);
storage.setDeepestTier?.("deep");
const say = (line, who = HYP) => { toHyp = []; room = []; said = []; voice.handleSpokenLine(who, line); };
const at = () => depth.currentDepth();
const hyp = () => toHyp.join(" | ");
const reset = () => { session.safeword(); timers.clearAllTimers(); clock += 20 * 60_000; Math.random = () => 0.99; };
const under = (d = 25) => session.forceTrance(HYP, d, d);
Math.random = () => 0.99;

// A roll that just misses a plain "deeper" (chance + 10) hits on "one" (+15). Failure: no bonus.
under();
const base = session.deepenChance(HYP);
Math.random = () => (base + 10) / 100;
say("Missy, sink deeper");
check("the plain deeper misses at chance + 10", [at(), /does not take hold/.test(hyp())], [25, true]);
reset();

under();
say("Missy, as I count down from five you will sink deeper");
check("the announcement does not roll", at(), 25);
check("she is being counted down", session.isCountingDown(HYP), true);
check("the hypnotist is told how it works", /Counting them down from 5: say each number, and at one they sink/.test(hyp()), true);
check("she feels it start", said.length > 0, true);
Math.random = () => (base + 10) / 100;
say("five");
check("five: no roll yet", [at(), toHyp.length], [25, 0]);
check("but she sinks with it", said.length > 0, true);
say("Four... deeper and deeper");
check("four: no roll yet", at(), 25);
say("Missy, deeper and deeper");
check("\"deeper and deeper\" mid-count is part of it: no roll, nothing said", [at(), toHyp.length], [25, 0]);
say("three", REI);
check("someone else's number does nothing", session.isCountingDown(HYP), true);
say("four");
check("a number not below the last one does nothing", [at(), session.isCountingDown(HYP)], [25, true]);
say("two");
say("one");
check("one: the roll, with the bonus, takes", at() > 25, true);
check("the hypnotist is told it took", /\[deepen\] It takes\. They are/.test(hyp()), true);
check("the room sees it", room.length > 0, true);
check("the countdown is over", session.isCountingDown(), false);

// One every 10 minutes.
clock += 2 * 60_000;
say("Missy, as I count down from three you will sink deeper");
check("a second inside 10 minutes is refused", /still settling: one every 10 minutes\. Try again in 8 min/.test(hyp()), true);
check("and does not start", session.isCountingDown(), false);
clock += 8 * 60_000;
say("Missy, as I count down from three you will sink deeper");
check("after 10 minutes it still needs a suggestion that landed", /Give them a suggestion to follow first/.test(hyp()), true);
reset();

// Fighting: +30, so a roll at chance + 25 still takes. Failure: only +15.
under();
session.answerPrompt("fight");
const fightBase = session.deepenChance(HYP);
say("Missy, I will count you down from three");
Math.random = () => (fightBase + 25) / 100;
say("three");
say("two");
say("one");
check("fighting, the countdown takes at chance + 25", at() > 25, true);
reset();
under();
session.answerPrompt("fight");
say("Missy, I will count you down from three");
Math.random = () => (fightBase + 32) / 100;
say("three");
say("one");
check("but not at chance + 32 (the bonus is 30)", at() <= 25, true);
reset();

// A stalled countdown is dropped after 2 minutes; a count up replaces it.
under();
say("Missy, as I count down from five you will sink deeper");
clock += 121_000;
say("one");
check("after 2 minutes a number does nothing", [at(), session.isCountingDown()], [25, false]);
say("Missy, as I count down from five you will sink deeper");
say("Missy, on the count of three you will wake up");
check("a count up replaces the countdown", [session.isCountingDown(), session.isCountingUp(HYP)], [false, true]);
reset();

// Not under with them: nothing starts. A trigger cannot hold one.
say("Missy, as I count down from five you will sink deeper");
check("not under: nothing starts", session.isCountingDown(), false);

// --- "how deep are you?" -----------------------------------------------------------------------------
say("Missy, how deep are you?");
check("not under: the asker is told", /\[depth\] They are not in trance/.test(hyp()), true);
check("and nothing in the room", room.length, 0);
under(25);
say("Missy, how deep are you?");
check("she answers aloud, with her name", room.length === 1 && /Missy/.test(room[0]), true);
check("the hypnotist is told the band", /\[depth\] They are deeply under\./.test(hyp()), true);
say("Missy, how deep are you?");
check("asked again at once: no second room line", room.length, 0);
check("but the hypnotist is still told", /\[depth\] They are deeply under\./.test(hyp()), true);
clock += 31_000;
say("Missy, how far under are you?", REI);
check("someone else is told only the one who has them under can ask", [room.length, /Only the one who has them under/.test(hyp())], [0, true]);
say("how deep are you?");
check("unnamed: nothing", [room.length, toHyp.length], [0, 0]);
reset();
under(10);
say("Missy, how deep are you?");
check("light: a light answer", /lightly under/.test(hyp()), true);

console.log(`count-deeper: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
