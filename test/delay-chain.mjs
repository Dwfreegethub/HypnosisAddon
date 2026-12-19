// Delay chains (v1.43.0; DW 2026-12-11, job7): a trigger's later steps, each a set wait after the one
// before. "Missy, your trigger word is bells, you will say one, 30 seconds later you will say two".
//
// Failure looks like: steps recorded into step 1 (all said at once), a step firing early or never,
// the wait counting down while she is offline or in another hypnotist's trance, a second copy running
// after a re-fire, a chain outliving the safeword, an in-trance chain outliving the wake (or one
// planted "even after you wake" not), limits not enforced, a release leaving the chain going, or a
// one-time trigger deleted while its chain is still on its way.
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
globalThis.setTimeout = (fn, ms = 0) => { pendingTimers.push({ fn, ms, live: true }); return pendingTimers.length; };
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

const { voice, storage, triggers, session, chain, timers } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- reading the words (chain.ts) ------------------------------------------------------------------
// Failure: a step phrase missed, a lifespan or a wake compulsion read as a step, a wrong length.
const sp = (l) => chain.splitChainLine(l);
check("two steps on one line", sp("Missy, your trigger word is bells, kneel, 30 minutes later you will stand, 20 minutes later you will kneel"), {
	first: "Missy, your trigger word is bells, kneel",
	steps: [{ waitMs: 1_800_000, text: "you will stand" }, { waitMs: 1_200_000, text: "you will kneel" }],
});
check("then an hour later (v1.86.0: an hour after it ends)", sp("kneel, then an hour later you will stand").steps, [{ waitMs: 3_600_000, text: "you will stand", afterEnd: true }]);
check("half an hour later", sp("kneel. Half an hour later, stand").steps, [{ waitMs: 1_800_000, text: "stand" }]);
check("after 5 minutes", sp("kneel, after 5 minutes you will stand").steps, [{ waitMs: 300_000, text: "you will stand" }]);
check("seconds", sp("kneel, 45 seconds later stand").steps[0].waitMs, 45_000);
check("a step line of its own", sp("Missy, 30 minutes later, stand"), { first: "Missy", steps: [{ waitMs: 1_800_000, text: "stand" }] });
check("a lifespan is not a step", sp("this trigger fades after 10 minutes").steps, []);
check("a wake compulsion is not a step", sp("Missy, 5 minutes after you wake, kneel").steps, []);
check("words to say keep their case", sp("say Hi, 1 minute later say Bye Now").steps[0].text, "say Bye Now");
check("the line's full stop is not part of the words", sp("say 'one', 20 seconds later say 'three'.").steps[0].text, "say 'three'");
check("for 10 minutes is a hold", chain.takeHold("you will kneel for 10 minutes"), { text: "you will kneel", holdMs: 600_000 });
check("a lifespan is not a hold", chain.takeHold("this trigger lasts for 10 minutes").holdMs, 0);
check("obey it for an hour is not a hold", chain.takeHold("you will obey it for an hour").holdMs, 0);
check("even after you wake", chain.takeKeep("kneel, 1 minute later stand, even after you wake up"), { text: "kneel, 1 minute later stand", keep: true });
// Limits (decision 8). Failure: an 11th step or a 5-hour wait allowed for a stranger.
const tenWaits = Array(10).fill(60_000);
check("10 later steps for anyone", chain.stepRefusal(Array(9).fill(60_000), 60_000, false), null);
check("an 11th refused", /at most 10/.test(chain.stepRefusal(tenWaits, 60_000, false) ?? ""), true);
check("owner: up to 25", chain.stepRefusal(Array(24).fill(60_000), 60_000, true), null);
check("owner: not 26", /at most 25/.test(chain.stepRefusal(Array(25).fill(60_000), 60_000, true) ?? ""), true);
check("a 5-hour wait refused for anyone", /4 hours/.test(chain.stepRefusal([], 5 * 3_600_000, false) ?? ""), true);
check("a 5-hour wait fine for the owner", chain.stepRefusal([], 5 * 3_600_000, true), null);
check("5 seconds is too short", /10 seconds/.test(chain.stepRefusal([], 5_000, false) ?? ""), true);
check("the whole chain at most 30 days", /30 days/.test(chain.stepRefusal([29 * 86_400_000], 2 * 86_400_000, true) ?? ""), true);
// Her own limits (v1.47.0, decision 9): only tighter, and for her owner too. Failure: her limit
// ignored for the owner, or loosening ECHS's.
check("her 3 steps: a 4th refused, owner too", /their own settings allow at most 3 later steps/.test(chain.stepRefusal(Array(3).fill(60_000), 60_000, true, { steps: 3 }) ?? ""), true);
check("her 3 steps: a 3rd fine", chain.stepRefusal(Array(2).fill(60_000), 60_000, true, { steps: 3 }), null);
check("her none: no later steps", /allow no later steps/.test(chain.stepRefusal([], 60_000, true, { steps: 0 }) ?? ""), true);
check("her 30 minutes: an hour refused, owner too", /at most 30 minutes between steps/.test(chain.stepRefusal([], 3_600_000, true, { waitMs: 1_800_000 }) ?? ""), true);
check("her 10 steps don't lift ECHS's 10 for a stranger", /at most 10 later steps/.test(chain.stepRefusal(tenWaits, 60_000, false, { steps: 25 }) ?? ""), true);
check("settings: default no limit", [storage.getChainStepLimit(), storage.getChainWaitLimit(), storage.ownChainLimits()], ["max", "max", {}]);
storage.setChainStepLimit("3");
storage.setChainWaitLimit("30");
check("settings: set", storage.ownChainLimits(), { steps: 3, waitMs: 1_800_000 });
storage.setChainStepLimit("7");
check("settings: an unknown choice changes nothing", storage.getChainStepLimit(), "3");
storage.setChainStepLimit("max");
storage.setChainWaitLimit("max");

// --- planting by speech ------------------------------------------------------------------------------
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction", "forcedSpeech"]) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(10);
voice.setCommandPacing(false);
let clock = Date.now();
Date.now = () => clock;
const under = (who = HYP) => session.forceTrance(who, 80);
const say = (line, who = HYP) => { voice.handleSpokenLine(who, line); drainPaced(); };
const find = (w) => storage.listTriggers().find((t) => t.phrase === w);
const plant = (lines, wake = true) => {
	under();
	for (const l of lines) say(l);
	say("Missy, remember trigger");
	if (wake) session.wakeByHypnotist(HYP);
};
const stopChainBells = () => { session.safeword(); };
const tick = (ms) => { clock += ms; const n = voice.tickChains(clock, ms); drainPaced(); return n; };

plant(["Missy, your trigger word is bells, you will say one, 30 seconds later you will say two, 1 minute later you will say three"]);
const bells = find("bells");
// Failure: "two" and "three" recorded into step 1, or the waits lost.
check("step 1 holds only its own line", bells?.actions, ["say:1:one"]);
// The last step ends the line: its full stop must not end up in the words (found by check:scripts).
plant(["Missy, your trigger word is lamplight, you will say 'a', 20 seconds later you will say 'b'."]);
check("the last step's words, without the full stop", find("lamplight")?.then?.[0].actions, ["say:1:b"]);
check("two later steps with their waits", bells?.then?.map((s) => [s.waitMs, s.actions]), [[30_000, ["say:1:two"]], [60_000, ["say:1:three"]]]);
check("the hypnotist is told the chain", heard(/Then 30 seconds later: .*two.*; then 1 minute later: .*three/), true);

// --- running -----------------------------------------------------------------------------------------
// Failure: a step early, late, or twice.
spoken = [];
say("bells");
check("step 1 at once", spoken, ["one"]);
check("the chain is running", bells.chainRun?.next, 1);
tick(29_000);
check("step 2 not before its wait", spoken, ["one"]);
tick(2_000);
check("step 2 after 30 s", spoken, ["one", "two"]);
// Step 2 came 1 s late; step 3 is still due 90 s after step 1, not 91 (v1.43.1: no drift).
tick(58_000);
check("step 3 not yet", spoken, ["one", "two"]);
tick(1_000);
check("step 3 on time: the 1 s step 2 was late came off its wait", spoken, ["one", "two", "three"]);
check("the chain has ended", bells.chainRun, undefined);
tick(120_000);
check("nothing more fires", spoken.length, 3);

// Offline pauses the clock (decision 1). Failure: the wait counted while she was away.
spoken = [];
say("bells");
inRoom = false;
tick(600_000);
check("offline: nothing fires and nothing is counted", [spoken, bells.chainRun?.leftMs], [["one"], 30_000]);
inRoom = true;
// Live (no elapsed given), a long gap counts as at most two polls.
// A background tab's timers come late (v1.43.1, DW live: every step a minute late). A 15 s gap
// between polls counts in full. Failure: leftMs still 30 000, or only 10 s taken off.
voice.tickChains(clock);
clock += 15_000;
voice.tickChains(clock);
check("live: a slow poll counts in full", bells.chainRun?.leftMs, 15_000);
// A slept computer: an hour's gap counts as 5 minutes at most. The step is due, so it fires.
clock += 3_600_000;
voice.tickChains(clock);
drainPaced();
check("live: an hour's gap fires the due step, once", spoken, ["one", "two"]);
check("and carries at most one poll toward step 3", bells.chainRun?.leftMs, 55_000);
say("bells");
spoken = ["one"];
tick(30_000);
check("back in the room, step 2 comes", spoken, ["one", "two"]);

// Another hypnotist's trance pauses it (decision 6); its planter's does not.
under(OTHER_HYP);
tick(120_000);
check("another's trance: step 3 waits", spoken, ["one", "two"]);
session.wakeByHypnotist(OTHER_HYP);
check("their wake does not end it", bells.chainRun?.next, 2);
tick(61_000);
check("after their trance, step 3", spoken, ["one", "two", "three"]);

// Fired again mid-chain: starts over, one copy (decision 7).
spoken = [];
say("bells");
tick(20_000);
say("bells");
check("re-fired: back to step 2's full wait", [bells.chainRun?.next, bells.chainRun?.leftMs], [1, 30_000]);
tick(31_000);
check("only one step 2", spoken, ["one", "one", "two"]);

// The safeword ends it (rule 2).
session.safeword();
check("safeword: the chain is gone", bells.chainRun, undefined);
tick(300_000);
check("safeword: nothing more fires", spoken, ["one", "one", "two"]);

// --- in a trance ---------------------------------------------------------------------------------------
// Decision 5. Failure: an in-trance chain going on after the wake, or a kept one stopping.
under();
spoken = [];
say("bells");
check("fired in its planter's trance: tied to it", bells.chainRun?.session, HYP);
tick(31_000);
check("it runs in the planter's trance", spoken, ["one", "two"]);
session.wakeByHypnotist(HYP);
check("the wake ends it", bells.chainRun, undefined);

plant(["Missy, your trigger word is gongs, you will say ding, 30 seconds later you will say dong, even after you wake"]);
const gongs = find("gongs");
check("even after you wake is kept", gongs?.chainKeep, true);
check("and not recorded as words", gongs?.then?.[0].actions, ["say:1:dong"]);
under();
spoken = [];
say("gongs");
check("a kept chain is not tied to the trance", gongs.chainRun?.session, undefined);
session.wakeByHypnotist(HYP);
tick(31_000);
check("a kept chain goes on after the wake", spoken, ["ding", "dong"]);

// --- the carry phrases keep a chain (v1.47.0, decision 5) -----------------------------------------------
// Failure: "that will stay with you" right after a chain started leaves it ending at the wake, keeps it
// when a suggestion came after it (then "that" is the suggestion), or "forget what I said" not undoing it.
storage.setFeature("carryForward", true);
under();
spoken = [];
toHyp = [];
say("bells");
say("Missy, that will stay with you");
check("that will stay with you: the chain is kept", bells.chainRun?.session, undefined);
check("the hypnotist is told", heard(/chain on "bells" keeps going after they wake/), true);
say("Missy, forget what I said");
check("forget what I said: tied to the trance again", bells.chainRun?.session, HYP);
say("Missy, all of this stays with you");
check("all of this: kept", bells.chainRun?.session, undefined);
session.wakeByHypnotist(HYP);
tick(31_000);
check("a kept chain goes on after the wake", spoken, ["one", "two"]);
check("the trigger itself is unchanged", bells.chainKeep, undefined);
stopChainBells();
// A suggestion after the chain: "that" is the suggestion, the chain still ends with the trance.
under();
spoken = [];
say("bells");
say("Missy, you cannot move");
say("Missy, that will stay with you");
check("a suggestion said after it: the chain is not kept", bells.chainRun?.session, HYP);
session.wakeByHypnotist(HYP);
check("and the wake ends it", bells.chainRun, undefined);
session.safeword();

// Her own limits when planting (v1.47.0). Failure: a step past her limit recorded, the owner included.
chain.registerBigPlanter((m) => m === HYP);
storage.setChainStepLimit("1");
toHyp = [];
plant(["Missy, your trigger word is limited, you will say a, 1 minute later you will say b, 1 minute later you will say c"]);
check("her 1 step: only one recorded, for her owner too", [find("limited")?.then?.length, heard(/their own settings allow at most 1 later step/)], [1, true]);
storage.setChainStepLimit("max");
chain.registerBigPlanter(() => false);

// --- steps on lines of their own ----------------------------------------------------------------------
// Failure: the later line fired at once, or "c" not joining step 2.
plant(["Missy, your trigger word is chime, you will say a", "Missy, 30 seconds later, you will say b", "Missy, you will say c"]);
check("multi-line steps", [find("chime")?.actions, find("chime")?.then?.map((s) => s.actions)], [["say:1:a"], [["say:1:b", "say:1:c"]]]);

// --- holds ----------------------------------------------------------------------------------------------
// Each step lasts its own length (decision 3). Failure: the hold ignored, or step 2's hold sharing step
// 1's timer (one letting go ends the other).
plant(["Missy, your trigger word is statue, you cannot move for 2 minutes, 1 minute later you will say still"]);
const statue = find("statue");
check("step 1's hold is kept", statue?.holdMs, 120_000);
under();
session.wakeByHypnotist(HYP);
say("statue");
check("it holds her", voice.isTriggerInEffect(statue), true);
check("for 2 minutes, not her 10", timers.timerDeadline(`trigger:${HYP}:statue`) - clock, 120_000);
plant(["Missy, your trigger word is pillar, you will say first, 30 seconds later you cannot move for 3 minutes"]);
const pillar = find("pillar");
check("a later step's hold", pillar?.then?.[0].holdMs, 180_000);
say("pillar");
tick(31_000);
check("step 2 holds on its own timer", timers.timerDeadline(`trigger:${HYP}:pillar#2`) - clock, 180_000);
check("the trigger counts as holding", voice.isTriggerInEffect(pillar), true);

session.safeword(); // statue's and pillar's chains and holds end here
// A release stops the chain too. Failure: "lets go" and then the next step comes anyway.
spoken = [];
say("bells");
say("I release you from bells");
check("released: the chain stops", bells.chainRun, undefined);
check("and the planter is told", heard(/later steps are stopped/), true);
tick(300_000);
check("released: no later step", spoken, ["one"]);

// --- one-time triggers ------------------------------------------------------------------------------------
// Failure: deleted the moment step 1 fires, so the chain is lost; or kept after it ends.
plant(["Missy, your trigger word is once more, you will say x, 30 seconds later you will say y", "Missy, this trigger works once"]);
spoken = [];
say("once more");
check("spent but kept while its chain runs", [!!find("once more"), find("once more")?.spent], [true, true]);
tick(31_000);
check("its chain still fires", spoken, ["x", "y"]);
check("then it is gone", find("once more"), undefined);

// --- too big to save (v1.61.2) ------------------------------------------------------------------------------
// Failure: the re-plant is refused but the trigger it would have replaced is gone as well.
plant(["Missy, your trigger word is keepsake, you will say old"]);
const filler = Array.from({ length: 200 }, (_, i) => ({ ...find("keepsake"), phrase: "", key: `filler${i}`, fireOn: "speak", watchName: "nobody", actions: Array.from({ length: 8 }, () => `say:1:${Array.from({ length: 12 }, () => Math.random().toString(36).slice(2)).join("")}`) }));
storage.saveTriggers(filler);
check("the settings are too big for a chain", storage.settingsSize() > storage.SETTINGS_SAFE_SIZE, true);
toHyp = [];
plant(["Missy, your trigger word is keepsake, you will say new, 1 minute later you will say newer"]);
check("a chain too big to save: refused", heard(/Not saved: .*The "keepsake" they already had stays as it was/), true);
check("  the old trigger is still there", [find("keepsake")?.actions, find("keepsake")?.then], [["say:1:old"], undefined]);
for (const f of filler) storage.forgetTrigger(f.key);

// --- refusals ---------------------------------------------------------------------------------------------
// Failure: an unknown step kept as an empty step, too many steps or too long a wait allowed, or a step
// phrase with nothing being set up delaying nothing in silence.
toHyp = [];
plant(["Missy, your trigger word is fizzle, you will say p, 1 minute later you will flibbertigibbet"]);
check("an unknown step is dropped", find("fizzle")?.then, undefined);
check("and the planter told why", heard(/Step 2 was not added/), true);
toHyp = [];
plant(["Missy, your trigger word is marathon, you will say go, 5 hours later you will say stop"]);
check("a 5-hour wait from a stranger is refused", [find("marathon")?.then, heard(/at most 4 hours/)], [undefined, true]);
// Her owner or a full keyholder (keyholder.ts answers through registerBigPlanter): no wait limit.
// Failure: the planter's standing never reaches the step check.
chain.registerBigPlanter((m) => m === HYP);
plant(["Missy, your trigger word is marathon, you will say go, 5 hours later you will say stop"]);
check("the owner may wait 5 hours", find("marathon")?.then?.[0].waitMs, 5 * 3_600_000);
chain.registerBigPlanter(() => false);
toHyp = [];
const eleven = Array.from({ length: 11 }, (_, i) => `1 minute later you will say s${i}`).join(", ");
plant([`Missy, your trigger word is ladder, you will say go, ${eleven}`]);
check("an 11th step is refused", [find("ladder")?.then?.length, heard(/at most 10 later steps/)], [10, true]);
toHyp = [];
under();
spoken = [];
say("Missy, you will say now, 30 seconds later you will say later");
check("no trigger being set up: told", heard(/only waits inside a trigger/), true);
session.wakeByHypnotist(HYP);

// --- the wiki's own examples (wiki/Triggers-and-Lasting-Effects.md, "Later Steps") ---------------------
// Failure: a line the wiki promises records nothing, or into the wrong step.
storage.setFeature("postureControl", true);
storage.setFeature("emoteControl", true);
plant(["Missy, your trigger word is church bell, kneel, 30 minutes later you will stand, 20 minutes later you will kneel"]);
const church = find("church bell");
check("wiki one-liner: three steps", [church?.actions.length, church?.then?.map((s) => [s.waitMs, s.actions.length])], [1, [[1_800_000, 1], [1_200_000, 1]]]);
plant(["Missy, your trigger word is church bell", "Missy, kneel", "Missy, 30 minutes later, stand", "Missy, you will say 'I'm up'", "Missy, remember trigger"]);
check("wiki step by step: step 2 has stand and the words", find("church bell")?.then?.[0].actions.length, 2);
plant(["Missy, when Rei comes in, kneel, 10 minutes later you will stand"]);
const arrive = storage.listTriggers().find((t) => t.fireOn === "arrive");
check("wiki compulsion with a step", [arrive?.actions.length, arrive?.then?.[0].waitMs], [1, 600_000]);

// --- saved and read back ------------------------------------------------------------------------------------
// Failure: a reload drops the chain or its run, or keeps a run past the last step.
spoken = [];
say("bells");
tick(10_000);
const saved = JSON.parse(JSON.stringify(storage.listTriggers().find((t) => t.phrase === "bells")));
check("the run is saved", saved.chainRun, { next: 1, leftMs: 20_000 });

console.log(`delay-chain: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
