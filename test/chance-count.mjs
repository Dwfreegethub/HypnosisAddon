// "Sometimes when anyone kisses you", "every third time …", "the third time …" on every kind of compulsion
// (v1.98.0, DW job18 item 9).
//
// What a player would try, and what must happen (every Trance Default off, only the permissions named here):
//   - hammer it until it lands: a kiss inside the 15 second rest is no roll and no count
//   - do it while she is under, or do something else: not counted
//   - "the third time": once, on the third, then gone. "Every third time": 3, 6, 9
//   - a one-time "the third time you wake" must count wakes, not the 5 second checks after one wake
//   - a clock whose hour went by, a reload half way through a count, a broken save
//   - words to say with "sometimes" in them, or the word "sometimes" as the word she says
//   - "the third time you will also …" while a trigger is set up: still an action that joins in
//   - talk: "sometimes I love it when you kiss me"
//   - the safeword and forgetting it
const HYP = 246108, REI = 999, ZED = 555;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: REI, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.type === "trigger-status") toHyp.push(m.text);
};
Player.IsPlayer = () => true;
globalThis.ServerPlayerIsInChatRoom = () => true;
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
const { voice, storage, session, timers, compulsionKinds } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- the words -------------------------------------------------------------------------------------
const c = (t) => { const x = voice.parseCondition(`Missy, ${t}`); return x && [x.fireOn, !!x.sometimes, x.nthTime ?? 0, !!x.every, x.rest]; };
const K = "you will kneel";
// Every kind, by its own popup sample, takes both words where it can.
for (const kind of compulsionKinds.COMPULSION_KINDS) {
	const plain = kind.popup.map((l) => l.sample).filter((x) => !/^(?:sometimes|every third)/.test(x));
	check(`${kind.kind}: "sometimes" in front of each popup line`, plain.filter((l) => { const r = c(`sometimes ${l}`); return !r || r[0] !== kind.kind || !r[1] || !r[3] || r[4] !== K; }), []);
	check("  and in what they will do", plain.filter((l) => { const r = c(l.replace("you will kneel", "you will sometimes kneel")); return !r || r[0] !== kind.kind || !r[1] || r[4] !== K; }), []);
	const leads = plain.filter((l) => /^when(?:ever)? /.test(l));
	check("  every third time", leads.filter((l) => { const r = c(l.replace(/^when(?:ever)? /, "every third time ")); return !r || r[0] !== kind.kind || r[2] !== 3 || !r[3]; }), []);
	check("  the third time: once", leads.filter((l) => { const r = c(l.replace(/^when(?:ever)? /, "the third time ")); return !r || r[0] !== kind.kind || r[2] !== 3 || r[3]; }), []);
}
check("other ways to count", ["every other time", "each 5th time", "every three times", "every 4 times", "on the second time", "the 12th time"].map((w) => c(`${w} anyone kisses you, ${K}`)?.slice(2, 4)), [[2, true], [5, true], [3, true], [4, true], [2, false], [12, false]]);
check("the first time is a plain when", c(`the first time anyone kisses you, ${K}`), ["act", false, 0, false, K]);
check("plain ones stay plain", [c(`whenever anyone kisses you, ${K}`), c(`every time anyone kisses you, ${K}`)], [["act", false, 0, true, K], ["act", false, 0, true, K]]);
check("kneel sometimes", c("whenever anyone kisses you, kneel sometimes"), ["act", true, 0, true, "kneel"]);
check("both", c(`sometimes every third time anyone kisses you, ${K}`), ["act", true, 3, true, K]);
check("the word she says is \"sometimes\"", (() => { const x = voice.parseCondition(`Missy, whenever you say sometimes, ${K}`); return [x.word, !!x.sometimes]; })(), ["sometimes", false]);
check("talk is not one", ["sometimes I love it when anyone kisses you", "sometimes you look sweet", "the third time was the best", "I told you three times to kneel"].map((l) => { const r = c(l); return !!r?.[1] || !!r?.[2]; }), [false, false, false, false]);

// --- setup: only what is needed ------------------------------------------------------------------------
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(0);
check("setup: her Trance Defaults are off", ["tranceCannotMove", "tranceCannotSpeak", "tranceScreenFade"].map((k) => !!storage.getFeatures()[k]), [false, false, false]);
let clock = new Date(2026, 11, 16, 12, 0).getTime();
Date.now = () => clock;
let roll = 0;
Math.random = () => roll;
const say = (line) => { voice.handleSpokenLine(HYP, `Missy, ${line}`); drainPaced(); };
const all = () => storage.listTriggers();
const reset = () => { session.safeword(); timers.clearAllTimers(); storage.forgetAllTriggers(); toHyp = []; spoken = []; roll = 0; clock += 7_200_000; };
const plant = (...lines) => { clock += 1000; session.forceTrance(HYP, 80); for (const l of lines) say(l); say("remember trigger"); return all().at(-1); };
const awake = () => { session.wakeByHypnotist(HYP); drainPaced(); spoken = []; };
const got = () => { const s = spoken.length; spoken = []; return s; };
const kiss = (who = REI) => { voice.noteActivity(who, "Kiss", "ItemMouth"); drainPaced(); };
const later = () => { clock += 16_000; };
/** What each of n kisses, 16 s apart, sets off. */
const kisses = (n) => Array.from({ length: n }, () => { later(); kiss(); return got(); });
const poll = () => { voice.checkDueCompulsions(clock); drainPaced(); return got(); };

// --- sometimes -----------------------------------------------------------------------------------------
reset();
let t = plant("sometimes when anyone kisses you, you will say 'Mmm.'");
check("kept, every time, and told", [t.sometimes, t.oneShot === true, t.actions, /It fires sometimes, when anyone kisses them\./.test(toHyp.join(" "))], [true, false, ["say:1:Mmm."], true]);
awake();
later(); roll = 0.99; kiss();
check("the roll misses: nothing", got(), 0);
roll = 0; kiss(); kiss();
check("hammering inside the rest is no new roll", got(), 0);
later(); kiss();
check("the next roll lands", got(), 1);
roll = 0.99;
check("a run of misses", kisses(5), [0, 0, 0, 0, 0]);
t = plant("whenever anyone kisses you, you will sometimes say 'sometimes I melt'");
check("\"sometimes\" stays in the words she says", t.actions, ["say:1:sometimes I melt"]);

// --- every third time, the third time --------------------------------------------------------------------
reset();
t = plant("every third time anyone kisses you, you will say 'Three.'");
check("kept and told", [t.nthTime, t.oneShot === true, /when anyone kisses them, every 3rd time\./.test(toHyp.join(" "))], [3, false, true]);
later(); kiss();
check("kissed while under: not counted", all()[0].nthCount, undefined);
awake();
check("3, 6, 9", kisses(9), [0, 0, 1, 0, 0, 1, 0, 0, 1]);
later(); kiss(); kiss(); kiss(); kiss();
check("four quick kisses count as one", [got(), all()[0].nthCount], [0, 1]);
voice.noteActivity(REI, "Spank", "ItemButt"); drainPaced();
check("another act is not counted", all()[0].nthCount, 1);
const back = structuredClone(all()[0]);
compulsionKinds.cleanCompulsion(back);
check("a reload keeps the count", [back.nthTime, back.nthCount], [3, 1]);
const broken = { ...back, nthTime: "x", nthCount: -4, sometimes: "yes" };
compulsionKinds.cleanCompulsion(broken);
check("a broken save drops them", [broken.nthTime, broken.nthCount, broken.sometimes], [undefined, undefined, undefined]);

reset();
t = plant("the third time anyone kisses you, you will say 'Once.'");
check("told: the 3rd time", [t.oneShot, /when anyone kisses them, the 3rd time\./.test(toHyp.join(" "))], [true, true]);
awake();
check("only the third, then gone", [kisses(6), all().length], [[0, 0, 1, 0, 0, 0], 0]);

reset();
plant("the second time anyone kisses you, you will say 'Mm.'", "this trigger works every time");
awake();
check("told to work every time, it repeats", kisses(4), [0, 1, 0, 1]);

// --- time ----------------------------------------------------------------------------------------------
reset();
plant("the third time you wake up, you will say 'Morning.'");
const wakes = [];
session.wakeByHypnotist(HYP); drainPaced(); spoken = [];
for (let w = 0; w < 4; w++) {
	let n = 0;
	for (let i = 0; i < 6; i++) { clock += 5000; n += poll(); }
	wakes.push(n);
	clock += 60_000; session.forceTrance(HYP, 80); awake();
}
check("the third wake, not the third check", wakes, [0, 0, 1, 0]);

reset();
plant("sometimes when you open your eyes, you will say 'Oh.'");
roll = 0.99; awake(); clock += 5000;
const missed = poll(); roll = 0; clock += 5000;
check("a wake that missed is not rolled again", [missed, poll()], [0, 0]);
session.forceTrance(HYP, 80); awake(); clock += 5000;
check("  the next wake is", poll(), 1);

reset();
plant("sometimes at 9pm, you will say 'Nine.'");
awake();
const nine = (day) => new Date(2026, 11, day, 21, 0, 5).getTime();
const days = [];
for (const [d, r] of [[17, 0.99], [18, 0], [19, 0.99]]) { roll = r; clock = nine(d) - 60_000; poll(); clock = nine(d); let n = poll(); clock += 5000; roll = 0; n += poll(); days.push(n); }
check("sometimes at 9pm: one roll a day, day after day", [days, all().length], [[0, 1, 0], 1]);

// --- her own doing ----------------------------------------------------------------------------------------
reset();
plant("every other time you kiss anyone, you will say 'Two.'");
awake();
const she = () => { later(); voice.noteOwnAct({ MemberNumber: REI, Name: "Rei" }, "Kiss", ["ItemMouth"]); drainPaced(); return got(); };
check("every other time you kiss anyone", [she(), she(), she(), she()], [0, 1, 0, 1]);

// --- inside a word ------------------------------------------------------------------------------------------
reset();
plant("your trigger word is velvet", "you will say 'Soft.'", "the third time you will also say 'Woof'", "every other time anyone kisses you, you will say 'Ah.'");
const word = all().find((x) => x.phrase), re = all().find((x) => x.gate);
check("an action that joins in is still that", word?.atCount, [{ n: 3, actions: ["say:1:woof"] }]);
check("and the kiss is a reaction that counts", [re?.fireOn, re?.nthTime, re?.actions], ["act", 2, ["say:1:Ah."]]);
reset();
plant("your trigger word is satin", "you will say 'Soft.'", "the third time anyone kisses you, you will say 'Ah.'");
check("\"the third time anyone …\" in a word is a reaction too", [all().find((x) => x.phrase)?.atCount, all().find((x) => x.gate)?.nthTime], [undefined, 3]);

// --- getting out ----------------------------------------------------------------------------------------------
reset();
plant("every third time anyone kisses you, you will say 'Three.'");
awake(); kisses(2);
session.forceTrance(HYP, 80);
say("forget compulsion 1");
awake();
check("forgotten at two: the third does nothing", [all().length, kisses(2)], [0, [0, 0]]);

console.log(`chance-count: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
