// Orders that end on their own (v1.68.0; DW 2026-12-18, job17 items 4 and 5): "kneel for 10 minutes",
// "kneel until I snap my fingers", "you can't speak until you orgasm", "... or until I say free".
//
// Failure looks like: the cue read as an order ("until you strip" strips her), a cue from the wrong
// person ending it, a touch on the wrong part ending it, the time not ending it, an order said again
// still ended by the old cue, or an order left waiting after she wakes.
const HYP = 246108, REI = 999, ZED = 555;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: REI, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && typeof m?.text === "string") toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
// She really kneels: a pose that didn't take is not on her (v1.101.0).
globalThis.CharacterSetActivePose = (C, pose) => { C.ActivePose = pose ? [pose] : []; };
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m?.textContent ?? m));
globalThis.ChatRoomSendChatMessage = () => true;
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

const { voice, storage, session, timers, carry, endCue, endWatch } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const MIN = 60_000;
let clock = Date.now();
Date.now = () => clock;

// --- reading the words ----------------------------------------------------------------------------
const sp = (t) => endCue.splitEnd(t);
check("no time, no cue: the line as it was", sp("Missy, kneel"), { text: "Missy, kneel", holdMs: 0, cue: null });
check("for 10 minutes", sp("Missy, kneel for 10 minutes"), { text: "Missy, kneel", holdMs: 10 * MIN, cue: null });
check("until I snap my fingers", sp("Missy, kneel until I snap my fingers"), { text: "Missy, kneel", holdMs: 0, cue: { kind: "snap", who: "i" } });
check("until I say free", sp("Missy, kneel until I say 'free'.").cue, { kind: "word", who: "i", word: "free" });
check("  the sentence after it is kept", sp("Missy, kneel until I say free. Good girl.").text, "Missy, kneel. Good girl.");
check("until you orgasm", sp("Missy, you can't speak until you orgasm").cue, { kind: "orgasm" });
check("  until you cum", sp("Missy, you can't speak until you cum").cue, { kind: "orgasm" });
check("  'until you come back' is not an orgasm", sp("Missy, kneel until you come back").cue?.kind !== "orgasm", true);
check("until anyone comes in", sp("Missy, kneel until anyone comes in").cue, { kind: "arrive", who: "anyone" });
check("until Rei comes in", sp("Missy, kneel until Rei comes in").cue, { kind: "arrive", who: "rei" });
check("until I speak", sp("Missy, kneel until I speak").cue, { kind: "speak", who: "i" });
check("until you strip", sp("Missy, kneel until you strip"), { text: "Missy, kneel", holdMs: 0, cue: { kind: "act", who: "anyone", act: "undress" } });
check("until your bra comes off", sp("Missy, kneel until your bra comes off").cue, { kind: "act", who: "anyone", act: "off-bra" });
check("until I kiss your neck: the part", sp("Missy, kneel until I kiss your neck").cue, { kind: "act", who: "i", act: "kiss", part: "neck", groups: ["ItemNeck"] });
check("until anyone kisses you: no part", sp("Missy, kneel until anyone kisses you").cue, { kind: "act", who: "anyone", act: "kiss" });
check("until I say so: the ordinary hold", sp("Missy, kneel until I say so").cue, { kind: "plain" });
check("for 10 minutes or until I say free", sp("Missy, kneel for 10 minutes or until I say free"), { text: "Missy, kneel", holdMs: 10 * MIN, cue: { kind: "word", who: "i", word: "free" } });
check("until something unknown", sp("Missy, kneel until the moon rises").cue, { kind: "unknown", said: "the moon rises" });

// --- setup ----------------------------------------------------------------------------------------
for (const k of ["hypnoEnabled", "postureControl", "speechRestriction", "movementRestriction", "clothingControl"]) storage.setFeature(k, true);
const under = (who = HYP) => session.forceTrance(who, 80);
const say = (line, who = HYP) => { voice.handleSpokenLine(who, line); drainPaced(); };
const reset = () => { session.safeword(); timers.clearAllTimers(); toHyp = []; said = []; clock += MIN; under(); };
const on = () => carry.appliedSuggestions();
const her = () => said.join(" | ");

// --- for 10 minutes -------------------------------------------------------------------------------
reset();
say("Missy, kneel for 10 minutes");
check("kneels", on(), ["kneel"]);
check("  she is told how long", /This holds for 10 minutes\./.test(her()), true);
check("  the hypnotist too", toHyp.some((t) => t.includes("It holds for 10 minutes.")), true);
endWatch.checkEndTimes(clock + 9 * MIN);
check("  still at 9 minutes", on(), ["kneel"]);
said = [];
endWatch.checkEndTimes(clock + 10 * MIN);
check("  let go at 10", on(), []);
check("  a quiet line to her", /Your time is up/.test(her()), true);
check("  nothing waiting", endWatch.endOrders().length, 0);

// --- until I snap my fingers ----------------------------------------------------------------------
reset();
say("Missy, kneel until I snap my fingers");
check("kneels", on(), ["kneel"]);
check("  she is told", /This holds until GameBot snaps their fingers\./.test(her()), true);
check("  the hypnotist is told in their words", toHyp.some((t) => t.includes("It holds until you snap your fingers.")), true);
endWatch.noteEndLine(REI, "Emote", "snaps her fingers");
check("  Rei's snap does nothing", on(), ["kneel"]);
endWatch.noteEndLine(HYP, "Chat", "oh snap");
check("  'snap' said in chat does nothing", on(), ["kneel"]);
endWatch.noteEndLine(HYP, "Emote", "snaps their fingers");
check("  the hypnotist's snap lets go", on(), []);
check("  the line", /The snap of fingers releases you/.test(her()), true);

reset();
say("Missy, kneel until anyone snaps their fingers");
endWatch.noteEndLine(ZED, "Chat", "*snaps*");
check("anyone: Zed's *snaps* in chat counts", on(), []);

// --- until I say a word ---------------------------------------------------------------------------
reset();
say("Missy, kneel until I say free");
check("the order's own line is not its cue", on(), ["kneel"]);
endWatch.noteEndLine(HYP, "Chat", "freedom is near");
check("  'freedom' is not 'free'", on(), ["kneel"]);
endWatch.noteEndLine(REI, "Chat", "free");
check("  Rei saying it does nothing", on(), ["kneel"]);
endWatch.noteEndLine(HYP, "Chat", "You are FREE, pet.");
check("  the hypnotist saying it lets go", on(), []);

// --- a named person; anyone comes in ---------------------------------------------------------------
reset();
say("Missy, kneel until Rei says go");
endWatch.noteEndLine(HYP, "Chat", "go");
check("Rei named: the hypnotist's word does nothing", on(), ["kneel"]);
endWatch.noteEndLine(REI, "Chat", "go");
check("  Rei's does", on(), []);

reset();
say("Missy, kneel until anyone comes in");
voice.noteArrival(ZED);
check("anyone comes in", on(), []);

// --- touches and the part --------------------------------------------------------------------------
reset();
say("Missy, kneel until I kiss your neck");
voice.noteActivity(HYP, "Kiss", "ItemMouth");
check("a kiss on the mouth does nothing", on(), ["kneel"]);
voice.noteActivity(REI, "Kiss", "ItemNeck");
check("  Rei's kiss on the neck does nothing", on(), ["kneel"]);
voice.noteActivity(HYP, "Kiss", "ItemNeck");
check("  the hypnotist's kiss on the neck lets go", on(), []);

reset();
say("Missy, kneel until anyone kisses you");
voice.noteActivity(Player.MemberNumber, "Kiss", "ItemHands");
check("her own kiss never counts", on(), ["kneel"]);
voice.noteActivity(REI, "Kiss", "ItemHands");
check("  anyone's, any part, counts", on(), []);

// --- clothes: her own undressing counts ------------------------------------------------------------
reset();
say("Missy, kneel until you strip");
check("the cue is not read as an order: she only kneels", on(), ["kneel"]);
Player.Appearance = [{ Asset: { Name: "Panties1", Group: { Name: "Panties" } } }];
voice.noteActivity(Player.MemberNumber, "off:Bra|Bra");
check("  a garment off with one still on is not stripping", on(), ["kneel"]);
Player.Appearance = [];
voice.noteActivity(Player.MemberNumber, "off:Panties|Panties");
check("  the last one off lets go", on(), []);

reset();
say("Missy, kneel until your bra comes off");
voice.noteActivity(Player.MemberNumber, "off:Bra|Bra1");
check("her bra off, by herself, lets go", on(), []);

// --- speech and orgasm -----------------------------------------------------------------------------
reset();
say("Missy, you can't speak until you orgasm");
check("silenced", on(), ["speech-block"]);
check("  the cue words", /This holds until you orgasm\./.test(her()), true);
endWatch.noteEndOrgasm();
check("  an orgasm lets go", on(), []);

// Her orgasm seen by her own room line (v1.95.7): DW's live run, where another add-on kept the
// ActivityOrgasmStart hook from reporting it. Failure: the line ignored, one orgasm counted twice, or
// someone else's line or a failed one counted.
const { orgasmSeen } = await import("./harness-bundle.mjs");
const me = Player.MemberNumber;
check("her own Orgasm line is an orgasm", orgasmSeen.isOwnOrgasmLine({ Type: "Activity", Sender: me, Content: "Orgasm7" }, me), true);
check("  someone else's is not", orgasmSeen.isOwnOrgasmLine({ Type: "Activity", Sender: REI, Content: "Orgasm7" }, me), false);
check("  a failed one is not", orgasmSeen.isOwnOrgasmLine({ Type: "Activity", Sender: me, Content: "OrgasmFailSurrender1" }, me), false);
check("  chat saying Orgasm7 is not", orgasmSeen.isOwnOrgasmLine({ Type: "Chat", Sender: me, Content: "Orgasm7" }, me), false);
reset();
orgasmSeen.resetOrgasmSeen();
say("Missy, you can't speak until you orgasm");
check("silenced again", on(), ["speech-block"]);
check("  her room line lets go", orgasmSeen.noteRealOrgasm("chat", 100_000), true);
check("  gone", on(), []);
say("Missy, you can't speak until you orgasm");
check("  the same orgasm's hook a moment later is not a second one", orgasmSeen.noteRealOrgasm("hook", 101_000), false);
check("  so the new hold stays", on(), ["speech-block"]);
check("  the next real one, later, counts", orgasmSeen.noteRealOrgasm("hook", 120_000), true);
check("  and lets go", on(), []);

// --- whichever comes first --------------------------------------------------------------------------
reset();
say("Missy, kneel for 10 minutes or until I say free");
endWatch.noteEndLine(HYP, "Chat", "free");
check("the word first", on(), []);
check("  nothing left waiting", endWatch.endOrders().length, 0);

// --- said again, released, woken -------------------------------------------------------------------
reset();
say("Missy, kneel until I say free");
say("Missy, kneel");
check("said again without a cue: the old cue is gone", endWatch.endOrders().length, 0);
endWatch.noteEndLine(HYP, "Chat", "free");
check("  still kneeling", on(), ["kneel"]);

reset();
say("Missy, kneel for 10 minutes");
session.wakeByHypnotist(HYP);
check("waking ends the order", endWatch.endOrders().length, 0);

reset();
say("Missy, kneel until I say so");
check("until I say so: an ordinary hold, nothing waiting", [on(), endWatch.endOrders().length], [["kneel"], 0]);

reset();
say("Missy, kneel until the moon rises");
check("an unknown cue: she still kneels", on(), ["kneel"]);
check("  the hypnotist is told", toHyp.some((t) => /"until the moon rises" is not a cue I know/.test(t)), true);

reset();
say("Missy, kneel until I snap my fingers");
session.safeword();
check("the safeword ends every order", endWatch.endOrders().length, 0);

// --- in a planted trigger (v1.68.1) ----------------------------------------------------------------
// Failure: the cue lost at planting, the trigger not let go by it, the trigger's own time not the
// backstop, or a chain step's cue not kept.
storage.setLastingFor("everyone");
for (const k of ["triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(10);
voice.setCommandPacing(false);
const find = (w) => storage.listTriggers().find((t) => t.phrase === w);
const plantT = (lines) => { reset(); for (const l of lines) say(l); say("Missy, remember trigger"); session.wakeByHypnotist(HYP); said = []; };
const runLong = (minMs) => { for (const t of pendingTimers) if (t.live && t.ms >= minMs) { t.live = false; t.fn(); } };

plantT(["Missy, your trigger word is silver bell, kneel until I snap my fingers"]);
check("the trigger keeps the cue", [find("silver bell")?.actions, find("silver bell")?.until?.cue], [["kneel"], { kind: "snap", who: "i" }]);
check("  in her words, from the planter", find("silver bell")?.until?.words, "GameBot snaps their fingers");
check("  the hypnotist told on saving", toHyp.some((t) => /It lets go when GameBot snaps their fingers, or when its time is up/.test(t)), true);
check("  kneel was recorded, not done", on(), []);
say("silver bell");
check("the word: it holds her", voice.isTriggerInEffect(find("silver bell")), true);
check("  an order waits for the snap", endWatch.endOrders().map((o) => [o.trigger, o.cue?.kind]), [["silver bell", "snap"]]);
check("  she is told", /This holds until GameBot snaps their fingers\./.test(her()), true);
endWatch.noteEndLine(HYP, "Emote", "snaps their fingers");
check("  the snap lets go of the trigger", [voice.isTriggerInEffect(find("silver bell")), endWatch.endOrders().length], [false, 0]);
check("  the line", /The snap of fingers releases you/.test(her()), true);

say("silver bell");
check("bell again: held again", voice.isTriggerInEffect(find("silver bell")), true);
runLong(60_000);
check("  no snap: its 10 minutes let go", voice.isTriggerInEffect(find("silver bell")), false);
check("  and the order goes with it", endWatch.endOrders().length, 0);

plantT(["Missy, your trigger word is wind chime, kneel for 2 minutes or until anyone comes in"]);
check("time and cue both kept", [find("wind chime")?.holdMs, find("wind chime")?.until?.cue?.kind], [2 * MIN, "arrive"]);
say("wind chime");
voice.noteArrival(ZED);
check("  someone comes in: let go", voice.isTriggerInEffect(find("wind chime")), false);

plantT(["Missy, your trigger word is temple gong, you will say one, 1 minute later kneel until I say free"]);
check("a chain step keeps its cue", find("temple gong")?.then?.[0]?.until?.cue, { kind: "word", who: "i", word: "free" });

// --- a reload (v1.68.1) -----------------------------------------------------------------------------
// Failure: the order lost (she holds with nothing to end it), or ended before what it holds is back.
reset();
say("Missy, kneel for 10 minutes or until I say free");
const savedKey = `HypnosisAddon_EndOrders_${Player.MemberNumber}`;
endWatch.checkEndTimes(clock);
check("saved on this device", JSON.parse(localStorage.getItem(savedKey) ?? "[]").length, 1);
endWatch.resetEndOrdersForTest();
endWatch.checkEndTimes(clock);
check("  back after a reload", endWatch.endOrders().map((o) => o.cue?.kind), ["word"]);
endWatch.noteEndLine(HYP, "Chat", "free");
check("  and its cue still works", on(), []);

reset();
say("Missy, kneel for 10 minutes");
endWatch.checkEndTimes(clock);
endWatch.resetEndOrdersForTest();
carry.clearActiveSuggestions(); // the page is gone: nothing is back on her yet
clock += 11 * MIN; // the time ran out while she was away
endWatch.checkEndTimes(clock);
check("time up while away, nothing back yet: it waits", endWatch.endOrders().length, 1);
carry.noteApplied("kneel"); // the reconnect save puts the kneel back
endWatch.checkEndTimes(clock + 5000);
check("  then lets go as soon as it is back", [on(), endWatch.endOrders().length], [[], 0]);

reset();
say("Missy, kneel until I snap my fingers");
endWatch.checkEndTimes(clock);
endWatch.resetEndOrdersForTest();
carry.clearActiveSuggestions();
endWatch.checkEndTimes(clock);
endWatch.checkEndTimes(clock + 3 * MIN);
check("nothing came back in the grace: the order is dropped", endWatch.endOrders().length, 0);
check("  and the save cleared", localStorage.getItem(savedKey), null);

console.log(`end-cue: ${pass}/${pass + fail} passed`);
if (fail) process.exitCode = 1;
