// "Then" steps (v1.86.0; DW 2026-12-19): "Missy, kneel spread until you orgasm, then on all fours until you
// orgasm, then lie down". A step said with "then" waits for the step before to END (its cue, its hold
// running out, or at once for an instant one), then for any wait said with it ("then 2 minutes later").
//
// Failure looks like: "then" steps recorded into step 1 (every pose at once); a "then" step starting while
// the step before still holds her, or not starting once it ends; one orgasm ending two steps; "then" read
// inside quoted words or in "until then" / "now and then"; a plain "then" outside a trigger telling the
// hypnotist about steps, or making a group line drop; an old timed step changing meaning.
const HYP = 246108, REI = 999, OTHER_HYP = 424242;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: REI, Name: "Rei" }, { MemberNumber: OTHER_HYP, Name: "Vex" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.type === "trigger-status") toHyp.push(m.text);
};
const heard = (re) => toHyp.some((t) => re.test(t));
let inRoom = true;
globalThis.ServerPlayerIsInChatRoom = () => inRoom;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
let spoken = [];
globalThis.ChatRoomSendChatMessage = (msg) => { spoken.push(msg); return true; };
const pendingTimers = [];
globalThis.setTimeout = (fn, ms = 0) => { pendingTimers.push({ fn, ms, due: Date.now() + ms, live: true }); return pendingTimers.length; };
// The hold timers (minutes long) go off when the fake clock passes them.
const runDue = () => { for (const t of pendingTimers) if (t.live && t.due <= Date.now()) { t.live = false; t.fn(); } };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pendingTimers[id - 1]) pendingTimers[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drainPaced = () => {
	for (let guard = 0; guard < 1000; guard++) {
		const i = pendingTimers.findIndex((t) => t.live && t.ms < 60_000);
		if (i < 0) return;
		pendingTimers[i].live = false;
		pendingTimers[i].fn();
	}
};

const { voice, storage, session, chain, timers, endWatch } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- reading the words ---
const sp = (l) => chain.splitChainLine(l);
check("then on its own line", sp("Missy, then on all fours until you orgasm"), { first: "Missy", steps: [{ waitMs: 0, text: "on all fours until you orgasm", afterEnd: true }] });
check("two thens on one line", sp("kneel spread until you orgasm, then on all fours until you orgasm, then lie down").steps.map((s) => s.text), ["on all fours until you orgasm", "lie down"]);
check("and then", sp("kneel and then stand").steps, [{ waitMs: 0, text: "stand", afterEnd: true }]);
check("then without a comma", sp("kneel until you orgasm then stand").steps.map((s) => s.text), ["stand"]);
check("then 2 minutes later: after it ends", sp("kneel, then 2 minutes later stand").steps, [{ waitMs: 120_000, text: "stand", afterEnd: true }]);
check("a timed step keeps its meaning", sp("kneel, 2 minutes later stand").steps, [{ waitMs: 120_000, text: "stand" }]);
check("mixed", sp("kneel, then stand, 1 minute later giggle").steps.map((s) => [s.waitMs, !!s.afterEnd]), [[0, true], [60_000, false]]);
check("not inside quoted words", sp("say 'and then I fell'").steps, []);
check("not inside double quotes", sp('say "now then", then kneel').steps.map((s) => s.text), ["kneel"]);
check("not until then", sp("kneel until then you will wait").steps, []);
check("not now and then", sp("giggle now and then you will").steps, []);
check("not by then", sp("by then you will kneel").steps, []);
// v1.86.1: a bare "then" after a comma opens a step for the lines after it; at the end of words it does not.
check("a bare then on its own line", sp("Missy, then"), { first: "Missy", steps: [{ waitMs: 0, text: "", afterEnd: true }] });
check("  after a comma", sp("kneel, then").steps, [{ waitMs: 0, text: "", afterEnd: true }]);
check("  not at the end of words", sp("kneel then").steps, []);
check("  not okay then", sp("Missy, okay then").steps, []);
check("  not okay, then", sp("Missy, okay, then").steps, []);
check("  a bare wait too", sp("Missy, 30 minutes later").steps, [{ waitMs: 1_800_000, text: "" }]);
check("not 'then some'", sp("blush and then some").steps, []);
check("a plain then is not timed", chain.hasTimedSteps(sp("kneel then stand")), false);
check("  a wait is", chain.hasTimedSteps(sp("kneel, then 5 minutes later stand")), true);
check("then may start at once", chain.stepRefusal([], 0, false, {}, true), null);
check("  a timed step still may not", /10 seconds/.test(chain.stepRefusal([], 0, false) ?? ""), true);

// --- planting ---
storage.setLastingFor("everyone");
for (const k of Object.keys(storage.getFeatures())) storage.setFeature(k, true);
storage.setTriggerScope("everyone");
storage.setTriggerDuration(10);
voice.setCommandPacing(false);
let clock = Date.now();
Date.now = () => clock;
const say = (line, who = HYP) => { clock += 1000; voice.handleSpokenLine(who, line); drainPaced(); };
const find = (w) => storage.listTriggers().find((t) => t.phrase === w);
const plant = (lines) => { session.forceTrance(HYP, 80); for (const l of lines) say(l); say("Missy, remember trigger"); session.wakeByHypnotist(HYP); };
const tick = (ms) => { clock += ms; runDue(); drainPaced(); const n = voice.tickChains(clock); drainPaced(); return n; };
const held = (w, n) => timers.isActive(`trigger:${HYP}:${find(w).key}${n > 1 ? "#" + n : ""}`);
const orgasm = () => { endWatch.noteEndOrgasm(); drainPaced(); };

toHyp = [];
plant([
	"Missy, your trigger word is around the world",
	"Missy, kneel spread until you orgasm",
	"Missy, then on all fours until you orgasm",
	"Missy, then lie down until you orgasm",
	"Missy, this trigger works 3 times",
	"Missy, anyone can use it",
]);
const aw = find("around the world");
check("DW's set: step 1 only kneels", aw?.actions, ["kneel-spread"]);
check("  two then steps", aw?.then?.map((s) => [s.waitMs, s.afterEnd, s.actions, s.until?.words]), [[0, true, ["all-fours"], "you orgasm"], [0, true, ["lie-down"], "you orgasm"]]);
check("  recorded as when the one before ends", heard(/Recorded for "around the world" \(step 2, when the one before ends\): on all fours/), true);
check("  the Saved line says it", heard(/Then when that ends: on all fours \(until you orgasm\); then when that ends: lie down \(until you orgasm\)/), true);
check("  still works 3 times", aw?.usesLeft, 3);

say("around the world", REI);
check("fired: step 1 holds", held("around the world", 1), true);
check("  step 2 waits on it", find("around the world").chainRun?.waiting, true);
check("  nothing starts while it holds", tick(60_000), 0);
check("  even after 9 minutes", (tick(8 * 60_000), held("around the world", 2)), false);
orgasm();
check("an orgasm ends step 1", held("around the world", 1), false);
check("  and step 2 starts at once (no poll)", held("around the world", 2), true);
check("  that same orgasm did not end step 2", held("around the world", 2), true);
check("  step 3 waits", find("around the world").chainRun?.waiting, true);
tick(5_000);
check("  still waiting while step 2 holds", held("around the world", 3), false);
orgasm();
check("the next orgasm: step 3", [held("around the world", 2), held("around the world", 3)], [false, true]);
check("  the chain is done", find("around the world").chainRun, undefined);
orgasm();
check("the last orgasm lets her go", held("around the world", 3), false);
check("  2 uses left", find("around the world").usesLeft, 2);

// No orgasm: the hold's own time ends the step, and the next one starts.
say("around the world", REI);
tick(9 * 60_000);
check("time: step 2 not yet", held("around the world", 2), false);
tick(61_000);
check("  her 10 minutes are up: step 2", [held("around the world", 1), held("around the world", 2)], [false, true]);

// "then 2 minutes later": the wait starts when the step before ends.
session.safeword();
plant(["Missy, your trigger word is slow dance", "Missy, kneel for 1 minute", "Missy, then 2 minutes later, lie down"]);
check("then + a wait: kept", find("slow dance")?.then?.map((s) => [s.waitMs, s.afterEnd]), [[120_000, true]]);
check("  told as after it ends", heard(/2 minutes after that ends: lie down/), true);
say("slow dance");
tick(60_000);
check("  step 1 over at 1 minute; no step 2 yet", [held("slow dance", 1), held("slow dance", 2)], [false, false]);
tick(5_000);
tick(60_000);
check("  not 1 minute after", held("slow dance", 2), false);
tick(60_000);
check("  2 minutes after it ended: step 2", held("slow dance", 2), true);

// An instant step: the next goes as soon as its words are said.
session.safeword();
plant(["Missy, your trigger word is good girl, you will say 'yes', then kneel"]);
spoken = [];
say("good girl");
check("instant then: said", spoken.some((m) => /yes/.test(m)), true);
tick(5_000);
check("  and the next starts at the next poll", held("good girl", 2), true);

// Old timed steps unchanged: counted from when the step before began.
session.safeword();
plant(["Missy, your trigger word is old bells, kneel, 1 minute later lie down"]);
say("old bells");
tick(61_000);
check("timed step: 1 minute after step 1 began, though it still holds", [held("old bells", 1), held("old bells", 2)], [true, true]);

// Outside a trigger a plain "then" is ordinary speech: no note about steps.
session.safeword();
session.forceTrance(HYP, 80);
toHyp = [];
say("Missy, kneel then stand");
check("no steps note for a plain then", heard(/only waits inside a trigger/), false);
toHyp = [];
say("Missy, kneel, 5 minutes later stand");
check("  a timed one still gets it", heard(/only waits inside a trigger/), true);

// --- a bare "Missy, then" (v1.86.1) ---
session.safeword();
toHyp = [];
plant([
	"Missy, your trigger word is merry go round",
	"Missy, kneel spread until you orgasm",
	"Missy, then",
	"Missy, on all fours until you orgasm",
	"Missy, you will say 'yes'",
	"Missy, then",
	"Missy, lie down",
]);
const mg = find("merry go round");
check("bare then: three steps", [mg?.actions, mg?.then?.map((s) => [s.afterEnd, s.actions, s.until?.words ?? null])], [["kneel-spread"], [[true, ["all-fours", "say:1:yes"], "you orgasm"], [true, ["lie-down"], null]]]);
check("  told what a bare then does", heard(/Step 2 starts when step 1 ends\. Now say what they do in it; "then" starts another step, "remember trigger" saves\./), true);
check("  the next lines go into it", heard(/Recorded for "merry go round" \(step 2, when the one before ends\): on all fours/), true);

toHyp = [];
plant(["Missy, your trigger word is ticking clock", "Missy, kneel", "Missy, 5 minutes later", "Missy, lie down"]);
check("a bare wait: its own step", find("ticking clock")?.then?.map((s) => [s.waitMs, s.actions]), [[300_000, ["lie-down"]]]);
check("  told", heard(/Step 2 starts 5 minutes after step 1 begins\./), true);

toHyp = [];
plant(["Missy, your trigger word is empty step", "Missy, kneel", "Missy, then", "Missy, then", "Missy, lie down", "Missy, then"]);
check("empty steps left out", find("empty step")?.then?.map((s) => s.actions), [["lie-down"]]);
check("  told when another opens", heard(/Step 2 had nothing in it, so it was left out/), true);
check("  told at save", heard(/The last step had nothing in it, so it was left out/), true);

console.log(`then-steps: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
