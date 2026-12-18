// Trigger limits (v1.77.0, DW job17 item 11): "this trigger works 3 times", "it works at most once an hour",
// "this trigger only works when whispered".
//   1. Each is read in the ways a hypnotist says it, and "once an hour" is not "once".
//   2. Works N times: counts down, then is gone; the hypnotist sees what is left, she does not (DW).
//   3. A rest: this trigger only (DW), and it lasts through a reload.
//   4. Whispered only: said aloud it does nothing; with "only I can use it", only my whisper.
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: 7, Name: "Rei" }, { MemberNumber: 9, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let told = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") told.push(m.text); };
let said = [];
globalThis.ChatRoomSendChatMessage = (m) => { said.push(m); return true; };
for (const f of ["ChatRoomSendLocal", "ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let now = new Date(2026, 11, 18, 12, 0).getTime();
Date.now = () => now;

const { storage, session, voice, triggers, planted } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

// --- 1. Wording ---
const kinds = (l) => voice.parseTriggerOptions(`Missy, ${l}`).map((o) => `${o.kind}=${o.value}`);
check("works 3 times", kinds("this trigger works 3 times"), ["uses=3"]);
check("will only work five times", kinds("it will only work five times"), ["uses=5"]);
check("you obey it ten times", kinds("you will obey it ten times"), ["uses=10"]);
check("fades after 4 uses", kinds("it fades after 4 uses"), ["uses=4"]);
check("twice", kinds("this trigger works twice"), ["uses=2"]);
check("21 times is too many", kinds("it works 21 times"), []);
check("once an hour is a rest, not once", kinds("it works at most once an hour"), ["rest=3600000"]);
check("once a day", kinds("this trigger works once a day"), ["rest=86400000"]);
check("once every 30 minutes", kinds("it works once every 30 minutes"), ["rest=1800000"]);
check("rests 10 minutes between", kinds("it rests 10 minutes between"), ["rest=600000"]);
check("needs to recharge for 2 hours", kinds("this trigger needs to recharge for 2 hours"), ["rest=7200000"]);
check("once is still once", kinds("this trigger works once"), ["once=true"]);
check("whispered", kinds("this trigger only works when whispered"), ["whisperOnly=true"]);
check("only if I whisper it", kinds("only if I whisper it to you"), ["whisperOnly=true"]);
check("it has to be whispered", kinds("the word has to be whispered"), ["whisperOnly=true"]);
check("all three in one line", kinds("it works 3 times, and it works at most once an hour and only when whispered"), ["uses=3", "rest=3600000", "whisperOnly=true"]);
check("an order is not an option", kinds("you will kneel three times"), []);

// --- planting ---
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
storage.setTriggerScope("everyone");
const plant = (...lines) => {
	storage.forgetAllTriggers();
	told = [];
	session.forceTrance(7, 85);
	for (const l of [...lines, "remember trigger"]) voice.handleSpokenLine(7, `Missy, ${l}`);
	session.wakeByHypnotist(7);
	said = [];
	return storage.listTriggers()[0];
};
const say = (who, line, whispered = false) => {
	now += 1000;
	voice.handleSpokenLine(who, line, whispered);
};

// --- 2. Works N times ---
let t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger works 3 times");
check("kept: 3 left of 3, not one-time", [t.usesLeft, t.maxUses, !!t.oneShot], [3, 3, false]);
check("the Saved line tells the hypnotist", told.some((m) => m.startsWith("[trigger] Saved") && m.includes("works 3 times, 3 left")), true);
say(9, "velvet");
check("it fires", said.length, 1);
check("one fewer", storage.listTriggers()[0]?.usesLeft, 2);
check("her list says nothing of it", voice.triggerRow(storage.listTriggers()[0], true).includes("left"), false);
check("her detail says nothing of it", (triggers.describeOptions(storage.listTriggers()[0], "her")), "");
check("the planter's list shows it", planted.plantedEntryFor(storage.listTriggers()[0]).uses, "2 of 3 uses left");
check("  and its line says it", planted.plantedState(planted.plantedEntryFor(storage.listTriggers()[0])).includes("2 of 3 uses left"), true);
say(9, "velvet");
say(9, "velvet");
check("three times, then gone", [said.length, storage.listTriggers().length], [3, 0]);
say(9, "velvet");
check("  a fourth does nothing", said.length, 3);

t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger works 1 time");
check("1 time is once", [!!t.oneShot, t.usesLeft], [true, undefined]);

// A compulsion: N times in place of its usual once.
t = plant("whenever anyone kisses you, you will say 'yes'", "this trigger works 2 times");
check("a compulsion that works 2 times is not one-time", [!!t.oneShot, t.usesLeft], [false, 2]);
voice.noteActivity(9, "Kiss");
now += 20_000;
voice.noteActivity(9, "Kiss");
now += 20_000;
voice.noteActivity(9, "Kiss");
check("  it goes off twice, then is gone", [said.length, storage.listTriggers().length], [2, 0]);

// --- 3. A rest ---
t = plant("your trigger word is velvet", "you will say 'yes'", "it works at most once an hour");
check("kept", t.restBetweenMs, 3_600_000);
say(9, "velvet");
say(9, "velvet");
check("once, then it rests", said.length, 1);
check("her list says it is resting", triggers.describeOptions(storage.listTriggers()[0], "her"), "rests 60 minutes after it fires (resting, 60 minutes left)");
const saved = JSON.parse(JSON.stringify(storage.listTriggers()[0]));
check("the rest is kept through a reload", [saved.lastFiredAt > 0, saved.restBetweenMs], [true, 3_600_000]);
now += 3_600_000;
say(9, "velvet");
check("after the hour it works again", said.length, 2);
// This trigger only (DW): another word still works.
storage.forgetAllTriggers();
session.forceTrance(7, 85);
for (const l of ["your trigger word is velvet", "you will say 'yes'", "it works at most once an hour", "remember trigger", "your trigger word is satin", "you will say 'mm'", "remember trigger"]) voice.handleSpokenLine(7, `Missy, ${l}`);
session.wakeByHypnotist(7);
said = [];
say(9, "velvet");
say(9, "satin");
say(9, "satin");
check("its rest is its own", said, ["yes", "mm", "mm"]);

// --- 4. Whispered only ---
t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger only works when whispered");
check("kept", t.whisperOnly, true);
check("in her row", voice.triggerRow(t, true).includes("only when whispered"), true);
say(9, "velvet");
check("said aloud: nothing", said.length, 0);
say(9, "velvet", true);
check("whispered: it fires", said.length, 1);
t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger only works when whispered", "only I can use it");
say(9, "velvet", true);
check("with only me: someone else's whisper does nothing", said.length, 0);
say(7, "velvet");
check("  my voice aloud does nothing", said.length, 0);
say(7, "velvet", true);
check("  my whisper does", said.length, 1);
t = plant("whenever anyone kisses you, you will say 'yes'", "this trigger only works when whispered");
check("a compulsion ignores it", t.whisperOnly, undefined);

console.log(`trigger-limits: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
