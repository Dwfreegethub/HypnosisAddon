// "Whenever you kiss anyone" (v1.97.0, DW job18 item 8): something SHE does sets off a compulsion.
//
// What a player would try, and what must happen (every Trance Default off, only the permissions named here):
//   - kiss the wrong person, the wrong place, or herself: nothing ("anyone" is never her, DW)
//   - touch herself when it waits for others, and the other way round: nothing
//   - nod, wiggle, sip a drink, moan into a gag: not "touching yourself"
//   - do it while under: nothing. Do it when a hold blocks it ("you cannot touch others"): nothing happened
//   - make it feed itself ("whenever you touch yourself, touch yourself"): once, no loop
//   - click ten times: one go. Hammer a "sometimes" until it lands: one roll per 15 seconds
//   - plant a second "always" on the same act, by another wording, person or hypnotist; a third "sometimes"
//   - have two that did not overlap start to (a new owner): still one always and one sometimes per act
//   - talk that sounds like it: "I love it when you kiss me"
//   - safeword, blocked features and a reload
const HYP = 246108, REI = 999, ZED = 555, OTHER_HYP = 424242;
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
const lastToHyp = () => toHyp[toHyp.length - 1] ?? "";
Player.IsPlayer = () => true;
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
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

const { voice, storage, triggers, session, timers, selftouch, compulsionKinds } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const MIN = 60_000;


// --- the words -------------------------------------------------------------------------------------
const c = (t) => { const x = voice.parseCondition(`Missy, ${t}`); return x && [x.fireOn, x.whom, x.act, x.part ?? "", !!x.sometimes, !!x.every, x.rest]; };
const K = "you will kneel";
check("anyone", c(`whenever you kiss anyone, ${K}`), ["does", "anyone", "kiss", "", false, true, K]);
check("plain when: once", c(`when you kiss anyone, ${K}`)?.[5], false);
check("me, my neck", [c(`whenever you kiss me, ${K}`)?.slice(1, 4), c(`whenever you kiss my neck, ${K}`)?.slice(1, 4)], [["me", "kiss", ""], ["me", "kiss", "neck"]]);
check("Rei's neck, Rei on the neck", [c(`whenever you kiss Rei's neck, ${K}`)?.slice(1, 4), c(`whenever you kiss Rei on the neck, ${K}`)?.slice(1, 4)], [["rei", "kiss", "neck"], ["rei", "kiss", "neck"]]);
check("your owner, and their neck", [c(`whenever you hug your owner, ${K}`)?.slice(1, 4), c(`whenever you kiss your owner's neck, ${K}`)?.slice(1, 4)], [["your owner", "hug", ""], ["your owner", "kiss", "neck"]]);
check("yourself, a part of yours, a verb", [c(`whenever you touch yourself, ${K}`)?.slice(1, 4), c(`whenever you touch your breasts, ${K}`)?.slice(1, 4), c(`whenever you spank yourself, ${K}`)?.slice(1, 4)], [["yourself", "any", ""], ["yourself", "touch", "breasts"], ["yourself", "spank", ""]]);
check("suck my cock is that act; suck my fingers is not", [c(`whenever you suck my cock, ${K}`)?.[2], c(`whenever you suck me, ${K}`)?.[2]], ["suck", "sucked"]);
const some = ["sometimes when you kiss anyone, you will kneel", "sometimes, whenever you kiss anyone, you will kneel", "whenever you sometimes kiss anyone, you will kneel", "whenever you kiss anyone, you will sometimes kneel", "when you kiss anyone, sometimes you will kneel", "occasionally when you kiss anyone, you will kneel", "whenever you kiss anyone, you'll sometimes kneel"];
check("sometimes, said seven ways", some.map((l) => c(l)?.slice(4, 6)).filter((x) => x?.[0] !== true || x[1] !== true), []);
check("  and it leaves the order whole", [c(some[0])[6], c(some[3])[6], c(some[4])[6]], [K, K, K]);
check("talk is not one", ["I love it when you kiss me", "it makes me happy when you hug Rei", "kiss me when you want", "you look good when you touch yourself"].map((l) => c(l)?.[0] ?? null), [null, null, null, null]);
check("a pronoun names nobody", (() => { storage.setFeature("triggerControl", true); return triggers.resolveWatch("her", HYP); })(), null);
check("clothes, poses, words, rooms and orgasms stay theirs", ["whenever you take your top off, kneel", "whenever you kneel, smile", "whenever you say no, kneel", "whenever you enter a room, kneel", "whenever you cum, kneel"].map((l) => c(l)?.[0]), ["act", "act", "say", "enter", "orgasm"]);
check("done to her is still that", c(`whenever anyone kisses you, ${K}`)?.[0], "act");
// Every line the popup types must read back as what it says.
const lines = compulsionKinds.COMPULSION_KINDS.find((k) => k.kind === "does").popup;
check("every popup choice is read, with the right who and sometimes", lines.flatMap((l) => l.choices.filter((x) => { const r = c(`${x.phrase}${K}`); return r?.[0] !== "does" || (l.id === "does-self") !== (r[1] === "yourself") || (l.id === "does-sometimes") !== r[4]; }).map((x) => x.phrase)), []);

// --- setup: only what is needed ------------------------------------------------------------------------
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(0);
check("setup: her Trance Defaults are off", ["tranceCannotMove", "tranceCannotSpeak", "tranceScreenFade"].map((k) => !!storage.getFeatures()[k]), [false, false, false]);
let clock = Date.now();
Date.now = () => clock;
let roll = 0; // Math.random: 0 lands a "sometimes", 0.99 misses
Math.random = () => roll;
const say = (line, who = HYP) => { voice.handleSpokenLine(who, `Missy, ${line}`); drainPaced(); };
const planted = () => storage.listTriggers().filter((t) => t.fireOn === "does");
const reset = () => { session.safeword(); timers.clearAllTimers(); storage.forgetAllTriggers(); toHyp = []; spoken = []; roll = 0; clock += 3_600_000; delete Player.Ownership; delete Player.Lovership; };
const plant = (line, who = HYP) => { clock += 1000; session.forceTrance(who, 80); say(line, who); say("remember trigger", who); return planted().at(-1); };
const awake = () => { session.wakeByHypnotist(HYP); session.wakeByHypnotist(OTHER_HYP); spoken = []; };
// Through the real hook, as BC calls it when she clicks.
const hooks = {};
selftouch.installSelfTouch({ hookFunction: (name, _p, fn) => (hooks[name] = fn) });
const person = (n) => { const C = ChatRoomCharacter.find((x) => x.MemberNumber === n); if (n !== 1) C.IsPlayer = () => false; return C; };
let ran = 0;
const does = (who, activity, group = "ItemMouth", send = true, actor = Player) => { hooks.ActivityRun([actor, person(who), { Name: group }, { Activity: { Name: activity } }, send], () => { ran++; }); drainPaced(); };
const got = () => { const s = spoken; spoken = []; return s; };
const later = () => { clock += 16_000; };

// --- who and what ----------------------------------------------------------------------------------------
reset();
let t = plant("whenever you kiss anyone, you will say 'Mmm.'");
check("kept whole", [t.act, t.watchName, t.sometimes, t.oneShot === true, t.actions], ["kiss", "*", undefined, false, ["say:1:Mmm."]]);
check("  told when", /It fires when they kiss anyone\./.test(toHyp.join(" ")), true);
does(REI, "Kiss");
check("not while she is under", got(), []);
awake();
does(REI, "Spank", "ItemButt");
check("another act: nothing", got(), []);
does(1, "Kiss", "ItemHands");
check("herself: nothing (anyone is never her)", got(), []);
hooks.ActivityRun([person(REI), Player, { Name: "ItemMouth" }, { Activity: { Name: "Kiss" } }, true], () => {});
drainPaced();
check("kissed BY Rei: nothing", got(), []);
does(REI, "Kiss", "ItemMouth", false);
check("the game's own silent run: nothing", got(), []);
does(REI, "Kiss");
check("she kisses Rei: it goes off", got(), ["Mmm."]);
for (let i = 0; i < 10; i++) does(i % 2 ? REI : OTHER_HYP, "Kiss");
check("ten more clicks: nothing", got(), []);
later();
does(OTHER_HYP, "FrenchKiss");
check("after the rest, a French kiss: again", got(), ["Mmm."]);
later();
session.safeword();
does(REI, "Kiss");
check("the safeword leaves it planted, as every other", planted().length, 1);

reset();
plant("whenever you kiss Rei's neck, you will say 'Mmm.'");
check("told with the part", /It fires when they kiss Rei's neck\./.test(toHyp.join(" ")), true);
awake();
does(REI, "Kiss", "ItemMouth"); does(OTHER_HYP, "Kiss", "ItemNeck");
check("Rei's mouth, Vex's neck: nothing", got(), []);
does(REI, "Kiss", "ItemNeck");
check("Rei's neck: it goes off", got(), ["Mmm."]);

reset();
plant("whenever you hug me, you will say 'Hehe.'");
check("told as you", /It fires when they hug you\./.test(toHyp.join(" ")), true);
awake();
does(REI, "Cuddle", "ItemArms");
check("hugs Rei: nothing", got(), []);
does(HYP, "Cuddle", "ItemArms");
check("hugs the hypnotist: it goes off", got(), ["Hehe."]);

// --- herself --------------------------------------------------------------------------------------------------
reset();
plant("whenever you touch yourself, you will say 'Oops.'");
check("told as themselves", /It fires when they touch themselves\./.test(toHyp.join(" ")), true);
awake();
does(REI, "Caress", "ItemArms");
check("touches Rei: nothing", got(), []);
for (const a of ["Nod", "Wiggle", "SipItem", "EatItem", "MoanGag", "MoanGagWhimper", "StruggleArms", "ChewItem"]) does(1, a, "ItemMouth");
check("a nod, a wiggle, a sip, a moan, a struggle: nothing", got(), []);
does(1, "MasturbateHand", "ItemVulva");
check("a real touch: it goes off", got(), ["Oops."]);

// --- blocked, or made to: nothing of her own -------------------------------------------------------------------
reset();
storage.setFeature("selfTouchControl", true);
plant("whenever you kiss anyone, you will say 'Mmm.'");
awake();
selftouch.setOthersTouchBlocked(true);
ran = 0;
does(REI, "Kiss");
check("\"you cannot touch others\": no kiss, so nothing", [ran, got()], [0, []]);
selftouch.setOthersTouchBlocked(false);
selftouch.beginCommandedActivity();
does(REI, "Kiss");
selftouch.endCommandedActivity();
check("a kiss ECHS made her give: nothing", [ran, got()], [1, []]);
does(REI, "Kiss");
check("  and it used up no rest: her own goes off", got(), ["Mmm."]);
later();
storage.setFeature("hypnoEnabled", false);
does(REI, "Kiss");
check("the master switch off: she can kiss, and nothing goes off", [ran, got()], [3, []]);
storage.setFeature("hypnoEnabled", true);
storage.setFeature("triggerControl", false);
does(REI, "Kiss");
check("triggers not allowed any more: nothing", got(), []);
storage.setFeature("triggerControl", true);

// --- sometimes ---------------------------------------------------------------------------------------------------
reset();
t = plant("whenever you kiss anyone, you will sometimes say 'Sometimes I melt.'");
check("sometimes: kept, every time, her words whole", [t.sometimes, t.oneShot === true, t.actions], [true, false, ["say:1:Sometimes I melt."]]);
check("  told so", /It fires sometimes, when they kiss anyone\./.test(toHyp.join(" ")), true);
awake();
roll = 0.99;
does(REI, "Kiss");
check("a miss: nothing", got(), []);
roll = 0;
does(REI, "Kiss"); does(REI, "Kiss");
check("hammering it: no new roll within the rest", got(), []);
later();
does(REI, "Kiss");
check("the next roll lands", got(), ["Sometimes I melt."]);
let hits = 0, seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 600; i++) { later(); does(REI, "Kiss"); hits += got().length; }
Math.random = () => roll;
check("about 1 in 3", hits > 160 && hits < 240 ? "ok" : hits, "ok");

// --- how many at once: one always, two sometimes (DW) -----------------------------------------------------------
reset();
plant("whenever you kiss anyone, you will say 'A'");
toHyp = [];
plant("whenever you kiss Rei, you will say 'B'");
check("a second always on the same kiss: refused, and which one is told", [planted().length, toHyp.filter((m) => /Not set up: only one that always goes off.*when they kiss anyone/.test(m)).length], [1, 1]);
check("  and how to forget it", toHyp.some((m) => /"forget compulsion 1"/.test(m)), true);
plant("when you kiss Rei's neck, you will say 'B'");
plant("whenever you do anything to anyone, you will say 'B'");
check("  a one-time one, or \"anything\", too", planted().length, 1);
plant("whenever you spank anyone, you will say 'C'");
plant("whenever you kiss yourself, you will say 'D'");
check("  another act, or herself, is no clash", planted().length, 3);
toHyp = [];
plant("whenever you kiss Rei, you will say 'E'", OTHER_HYP);
check("  another hypnotist's: refused, without saying whose or what", [planted().length, toHyp.some((m) => /already have one from someone else/.test(m)), toHyp.some((m) => /GameBot|kiss anyone/.test(m))], [3, true, false]);
plant("sometimes when you kiss anyone, you will say 'S1'");
plant("sometimes when you kiss Rei, you will say 'S2'");
toHyp = [];
plant("sometimes when you kiss anyone, you will say 'S3'");
check("two sometimes join it; a third is refused", [planted().filter((x) => x.sometimes).length, toHyp.some((m) => /only two "sometimes"/.test(m))], [2, true]);
awake();
roll = 0;
does(REI, "Kiss");
check("all three due and both rolls land: the always and ONE sometimes", got().map((x) => x[0]), ["A", "S"]);
later();
roll = 0.99;
does(REI, "Kiss");
check("no roll lands: the always alone", got(), ["A"]);

reset();
plant("sometimes when you kiss Rei, you will say '1'");
plant("sometimes when you kiss Vex, you will say '2'");
plant("sometimes when you kiss anyone, you will say '3'");
check("Rei, Vex and anyone: never more than two for one kiss, so all fit", planted().length, 3);

reset();
Player.Ownership = { MemberNumber: REI, Name: "Rei" };
plant("whenever you kiss Rei, you will say 'A'");
plant("whenever you kiss your owner, you will say 'B'");
check("her owner is Rei: a clash by another name", planted().length, 1);
Player.Ownership = { MemberNumber: OTHER_HYP, Name: "Vex" };
plant("whenever you kiss your owner, you will say 'B'");
check("her owner is Vex: both fit", planted().length, 2);
Player.Ownership = { MemberNumber: REI, Name: "Rei" }; // and then Rei collars her
awake();
does(REI, "Kiss");
check("they came to overlap later: still only one goes off", got().length, 1);
does(REI, "Kiss");
check("  and a second click does not let the other in", got(), []);

// Two set up at once: the second is caught when it is kept.
reset();
session.forceTrance(HYP, 80);
say("whenever you kiss anyone, you will say 'A'");
storage.saveTriggers([{ phrase: "", actions: ["say:1:X"], installedBy: OTHER_HYP, installedByName: "Vex", installedAt: clock, plantedDepth: 80, plantedChemical: false, reinforcedAt: clock, firings: 0, key: "does:x", fireOn: "does", act: "kiss", watchName: "*" }]);
toHyp = [];
say("remember trigger");
check("planted by another meanwhile: not saved, and says so", [planted().length, toHyp.some((m) => /Not saved: only one/.test(m))], [1, true]);

// Forgetting the one in the way makes room.
reset();
plant("whenever you kiss anyone, you will say 'A'");
say("forget compulsion 1");
plant("whenever you kiss Rei, you will say 'B'");
check("forget it, and the next one fits", planted().map((x) => x.actions[0]), ["say:1:B"]);

console.log(`she-does: ${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
