// "Whenever you struggle" (v1.100.0, DW job18 item 14): one cue for the activities, the mini-game and the
// chat room struggle.
//
// What a player would try, and what must happen (every Trance Default off, only the permissions named here):
//   - struggle, thrash, pull at a locked cuff, pick its lock, struggle in the chat room: it goes off
//   - open the struggle window and close it, tap once: nothing
//   - keep at it: again about every 30 seconds; sit there with the window open, or go away: no more
//   - close and reopen to dodge it, or to flood the room: at most once per 15 seconds
//   - take off what she simply can, put something on, free someone else: nothing
//   - win at once, between two looks: still once
//   - "whenever you struggle, struggle": no loop. While under: nothing
//   - talk that sounds like it: "the more you struggle", "when you struggle to speak"
//   - the safeword mid-struggle, triggers switched off, a reload
const HYP = 246108, REI = 999;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 }, Appearance: [], CanInteract: () => free };
const rei = { MemberNumber: REI, Name: "Rei", IsPlayer: () => false };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, rei];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
for (const f of ["ServerPlayerExtensionSettingsSync", "ServerSend", "ChatRoomSendLocal", "ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let spoken = 0;
globalThis.ChatRoomSendChatMessage = () => { spoken++; return true; };
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let poll = null;
globalThis.setInterval = (fn, ms) => { if (ms === 1000) poll = fn; return 0; };
globalThis.clearInterval = () => {};
let now = Date.now();
Date.now = () => now;
// BC's struggle, as far as it is read.
let free = false;
globalThis.InventoryItemHasEffect = (i, e) => (e === "Lock" ? !!i.lock : e === "Mounted" ? !!i.mounted : false);
globalThis.DialogCanUnlock = (_C, i) => !!i.key;
globalThis.StruggleStrengthGetDifficulty = (_C, i) => ({ auto: i.loose ? 1 : -1, timer: 1, difficulty: 1 });
const idle = () => { globalThis.StruggleProgress = -1; globalThis.StruggleProgressCurrentMinigame = ""; };
idle();
globalThis.StruggleProgressAuto = -1; globalThis.StruggleProgressStruggleCount = 0; globalThis.StruggleLockPickProgressCurrentTries = 0; globalThis.StruggleLockPickSet = null; globalThis.ChatRoomStruggleData = null;

const { voice, storage, session, away, selftouch, struggleWatch, compulsionKinds } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const hooks = {};
poll = null;
struggleWatch.installStruggleWatch({ hookFunction: (n, _p, fn) => (hooks[n] = fn) }, voice.noteOwnStruggle);
const look = poll;
const start = (C, kind, item, next = null) => hooks.StruggleMinigameStart([C, kind, item, next], () => { StruggleProgress = 0; StruggleProgressStruggleCount = 0; StruggleLockPickProgressCurrentTries = 0; StruggleLockPickSet = kind === "LockPick" ? [false, false] : null; StruggleProgressCurrentMinigame = kind; });
const stop = () => hooks.StruggleMinigameStop([], idle);
const pull = (n = 3) => { StruggleProgressStruggleCount += n; StruggleProgress += n * 2; };
/** Seconds go by, one look a second; `pulling`: she keeps at it. */
const secs = (n, pulling = false) => { for (let i = 0; i < n; i++) { now += 1000; if (pulling) pull(1); look(); } };
const inRoom = (item) => hooks.StruggleChatRoomStart([item], () => { ChatRoomStruggleData = { Item: item }; });
const cuffs = { lock: true };

// --- the words ---------------------------------------------------------------------------------------
const c = (t) => { const x = voice.parseCondition(`Missy, ${t}`); return x && [x.fireOn, !!x.every, x.rest]; };
const K = "you will kneel";
const yes = ["whenever you struggle", "every time you struggle against your bonds", "whenever you struggle in the ropes", "whenever you thrash", "whenever you thrash around", "whenever you fight your restraints", "whenever you fight against the leather cuffs",
	"whenever you try to escape", "whenever you try to get free", "whenever you try to break free", "whenever you try to get out", "whenever you try to get out of your ropes", "whenever you try to remove your gag", "whenever you try to take your gag off",
	"whenever you struggle to get free", "whenever you start to struggle", "whenever you are struggling", "whenever you try to struggle", "whenever you pull at your chains", "whenever you escape your bonds"];
check("said twenty ways, the order whole", yes.filter((l) => JSON.stringify(c(`${l}, ${K}`)) !== JSON.stringify(["struggle", true, K])).map((l) => [l, c(`${l}, ${K}`)]), []);
const no = ["the more you struggle, the deeper you sink", "when you struggle to speak, you will moan", "when you struggle to stay awake, kneel", "when you try to get out of my sight, kneel", "when you try to get up, kneel", "when anyone struggles, kneel", "struggle", "when you fight me, kneel", "when you test my patience, kneel"];
check("not these", no.filter((l) => c(l)?.[0] === "struggle"), []);
check("others keep theirs", ["whenever you take your top off, kneel", "whenever you say struggle, kneel", "whenever you orgasm, kneel"].map((l) => c(l)?.[0]), ["act", "say", "orgasm"]);
check("sometimes, and every third time", ["sometimes when you struggle, you will kneel", "every third time you struggle, you will kneel"].map((l) => c(l)?.[0]), ["struggle", "struggle"]);

// --- going off -----------------------------------------------------------------------------------------
storage.setLastingFor("everyone");
for (const k of Object.keys(storage.getFeatures())) if (/^trance/.test(k)) storage.setFeature(k, false);
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech", "compelActivity"]) storage.setFeature(k, true);
storage.setTriggerDuration(0);
const plant = (line, awake = true) => {
	session.safeword();
	storage.forgetAllTriggers();
	now += 3_600_000;
	away.noteActivity();
	free = false;
	idle();
	ChatRoomStruggleData = null;
	look();
	session.forceTrance(HYP, 85);
	voice.handleSpokenLine(HYP, `Missy, ${line}`);
	voice.handleSpokenLine(HYP, "Missy, remember trigger");
	if (awake) session.wakeByHypnotist(HYP);
	spoken = 0;
};
const YES = "whenever you struggle, you will say 'yes'";
const said = (fn) => { spoken = 0; fn(); return spoken; };

plant(YES);
check("planted", storage.listTriggers().map((t) => t.fireOn), ["struggle"]);
check("the activity", said(() => voice.noteOwnAct(Player, "StruggleArms", ["ItemArms"])), 1);
check("  clicked again at once: rests", said(() => { now += 3000; voice.noteOwnAct(Player, "StruggleLegs", ["ItemLegs"]); }), 0);
check("  thrash, later", said(() => { now += 16_000; voice.noteOwnAct(Player, "StruggleLegs", ["ItemLegs"]); }), 1);
check("  another activity is not one", said(() => { now += 16_000; voice.noteOwnAct(Player, "Nod", ["ItemHead"]); }), 0);

plant(YES);
check("window opened and closed", said(() => { start(Player, "Strength", cuffs); secs(5); stop(); }), 0);
check("one tap and out", said(() => { start(Player, "Strength", cuffs); pull(1); look(); stop(); }), 0);
check("she really pulls: once", said(() => { start(Player, "Strength", cuffs); secs(10, true); }), 1);
check("  still at it: again by 30 seconds", said(() => secs(25, true)), 1);
check("  a minute more: twice", said(() => secs(60, true)), 2);
check("  window left open, not pulling: no more", said(() => secs(120)), 0);
check("  closed and reopened six times in 12 seconds: once", said(() => { for (let i = 0; i < 6; i++) { stop(); start(Player, "Flexibility", cuffs); pull(); secs(2); } }), 1);
stop();
check("nothing left running after", said(() => secs(60)), 0);

plant(YES);
check("over between two looks: once", said(() => { start(Player, "Dexterity", cuffs); pull(50); stop(); secs(40); }), 1);
plant(YES);
check("a pick that sets a pin", said(() => { start(Player, "LockPick", cuffs); secs(5); StruggleLockPickSet[0] = true; look(); }), 1);
plant(YES);
check("a pick that slips", said(() => { start(Player, "LockPick", cuffs); StruggleLockPickProgressCurrentTries = 1; look(); }), 1);
plant(YES);
check("loosening keeps it going", said(() => { start(Player, "Strength", cuffs); pull(50); look(); StruggleProgressCurrentMinigame = "Loosen"; StruggleProgressStruggleCount = 5; secs(31); StruggleProgressStruggleCount = 4; look(); }), 2);
plant(YES);
check("the mini-game skipped (BC setting): the bar alone counts", said(() => { start(Player, "Strength", cuffs); StruggleProgressAuto = 1; StruggleProgress = 10; look(); StruggleProgressAuto = -1; }), 1);

plant(YES);
const nothing = (what, C, item, next) => check(`not: ${what}`, said(() => { start(C, "Strength", item, next); secs(5, true); stop(); }), 0);
free = true;
nothing("free hands, no lock", Player, {});
nothing("free hands, and she has the key", Player, { lock: true, key: true });
free = false;
nothing("tied, but it is loose enough to fall off", Player, { loose: true });
nothing("putting something on", Player, null, {});
nothing("freeing Rei", rei, cuffs);
free = true;
check("free hands, but locked: she is trying", said(() => { start(Player, "Strength", cuffs); secs(5, true); stop(); }), 1);
check("free hands, but mounted", said(() => { now += 60_000; start(Player, "Strength", { mounted: true }); secs(5, true); stop(); }), 1);
check("freeing Rei right after her own: not hers", said(() => { now += 60_000; start(Player, "Strength", cuffs); start(rei, "Strength", cuffs); secs(5, true); stop(); }), 0);

plant(YES);
check("in the chat room: at once", said(() => inRoom(cuffs)), 1);
check("  a minute on: twice more", said(() => secs(61)), 2);
check("  she walks away from the keyboard: it stops", said(() => { now += 11 * 60_000; secs(120); }), 0);
check("  given up: nothing more", said(() => { away.noteActivity(); ChatRoomStruggleData = null; secs(60); }), 0);
check("  what she can take off, in the chat room", said(() => { free = true; inRoom({}); secs(40); }), 0);

// --- getting round it ----------------------------------------------------------------------------------
plant(YES, false);
check("while under: nothing", said(() => { voice.noteOwnAct(Player, "StruggleArms", ["ItemArms"]); start(Player, "Strength", cuffs); secs(40, true); stop(); }), 0);
plant(YES);
check("the safeword mid-struggle: no more", said(() => { start(Player, "Strength", cuffs); secs(3, true); session.safeword(); storage.setFeature("triggerControl", false); secs(90, true); stop(); }), 1);
storage.setFeature("triggerControl", true);
plant("whenever you struggle, you will struggle");
const own = {};
selftouch.installSelfTouch({ hookFunction: (n, _p, fn) => (own[n] = fn) });
let runs = 0;
globalThis.ActivityRun = (...a) => own.ActivityRun(a, () => { runs++; });
check("told to struggle when she struggles: no loop", [storage.listTriggers().length, (() => { ActivityRun(Player, Player, { Name: "ItemArms" }, { Activity: { Name: "StruggleArms" } }); secs(60); return runs < 3; })()], [1, true]);
plant(YES);
const t = structuredClone(storage.listTriggers()[0]);
compulsionKinds.cleanCompulsion(t);
check("a reload keeps it", t.fireOn, "struggle");
plant("when you struggle, you will say 'yes'");
check("plain when: once, then gone", said(() => { for (let i = 0; i < 3; i++) { now += 31_000; voice.noteOwnAct(Player, "StruggleArms", ["ItemArms"]); } }), 1);
plant("every third time you struggle, you will say 'yes'");
check("every third time: 6 struggles, 2", said(() => { for (let i = 0; i < 6; i++) { now += 31_000; voice.noteOwnAct(Player, "StruggleArms", ["ItemArms"]); } }), 2);

console.log(`struggle: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
