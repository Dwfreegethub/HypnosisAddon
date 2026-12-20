// A trigger that works only in certain moments (v1.87.0, DW job17 item 9): "this trigger only works while you
// kneel", "… at night", "… while you wear a collar".
//   1. Each is read in the ways a hypnotist says it; without "only" it stays what it was.
//   2. A pose: it fires while she kneels, not while she stands; the planter is told why, once a minute.
//   3. Something she has on: a collar, a tag, being gagged.
//   4. The time of day, on her clock; night runs past midnight.
//   5. Kept through a reload, said in the lists, and a compulsion ignores it.
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: 7, Name: "Rei" }, { MemberNumber: 9, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let told = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") told.push({ to: d.Target, text: m.text }); };
let said = [];
globalThis.ChatRoomSendChatMessage = (m) => { said.push(m); return true; };
for (const f of ["ChatRoomSendLocal", "ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let now = new Date(2026, 11, 19, 12, 0).getTime();
Date.now = () => now;

const { storage, session, voice, triggers } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

// --- 1. Wording ---
const read = (l) => voice.parseTriggerOptions(`Missy, ${l}`).map((o) => (o.kind === "moment" ? JSON.stringify(o.value) : o.kind));
check("only works while you kneel", read("this trigger only works while you kneel"), ['{"pose":"kneel"}']);
check("works only when you are kneeling", read("it works only when you are kneeling"), ['{"pose":"kneel"}']);
check("on your knees", read("it will only work while you are on your knees"), ['{"pose":"kneel"}']);
check("all fours", read("this trigger only works when you are on all fours"), ['{"pose":"allfours"}']);
check("arms behind your back", read("it only works while your arms are behind your back"), ['{"pose":"arms-back"}']);
check("bare, after the name", read("only while you kneel"), ['{"pose":"kneel"}']);
check("at night", read("this trigger only works at night"), ['{"time":"night"}']);
check("only at night, bare", read("only at night"), ['{"time":"night"}']);
check("in the morning", read("it works only in the morning"), ['{"time":"morning"}']);
check("a collar", read("this trigger only works while you wear a collar"), ['{"worn":"collar"}']);
check("your collar", read("it only works when you are wearing your collar"), ['{"worn":"collar"}']);
check("gagged", read("this trigger only works while you are gagged"), ['{"worn":"gagged"}']);
check("cannot see", read("it only works when you cannot see"), ['{"worn":"blind"}']);
check("tagged", read("it only works while you wear anything tagged pet"), ['{"worn":"tag:pet"}']);
check("an item by name", read("this trigger only works while you wear the leather collar"), ['{"worn":"item:leather collar"}']);
check("ungagged", read("this trigger only works while you are ungagged"), ['{"worn":"gagged","off":true}']);
check("with another option", read("it works 3 times and it only works at night"), ["uses", '{"time":"night"}']);
check("no 'only': still holds-while", read("this trigger works while you kneel"), ["whileWorn"]);
check("a suggestion is not an option", read("you will kneel at night"), []);
check("nor this", read("you may cum only while you kneel"), []);
check("'only when I say it' is still who", read("only when I say it"), ["scope"]);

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
	told = [];
	return storage.listTriggers()[0];
};
const say = (who, line) => {
	now += 1000;
	voice.handleSpokenLine(who, line, false);
};
const kneel = (yes) => { Player.PoseMapping = yes ? { BodyLower: "Kneel" } : {}; };
const notes = () => told.filter((m) => m.text.includes("was heard, but"));

// --- 2. A pose ---
let t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger only works while you kneel");
check("kept", t.moment, { pose: "kneel" });
kneel(false);
say(9, "velvet");
check("standing: nothing", said.length, 0);
check("  the planter is told why", notes().map((m) => [m.to, m.text]), [[7, '[trigger] "velvet" was heard, but it only works while they kneel, and that isn\'t now, so nothing happened.']]);
check("  it is not used up or resting", [storage.listTriggers().length, storage.listTriggers()[0].lastFiredAt], [1, undefined]);
say(9, "velvet");
check("  told once a minute, not every time", notes().length, 1);
now += 60_000;
say(9, "velvet");
check("  again after a minute", notes().length, 2);
kneel(true);
say(9, "velvet");
check("kneeling: it fires", said, ["yes"]);
kneel(false);

// --- 3. Something she has on ---
t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger only works while you wear a collar");
say(9, "velvet");
check("no collar: nothing", said.length, 0);
Player.Appearance = [{ Asset: { Name: "LeatherCollar", Description: "Leather Collar", Group: { Name: "ItemNeck" } } }];
say(9, "velvet");
check("collar on: it fires", said, ["yes"]);
t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger only works while you wear anything tagged pet");
say(9, "velvet");
check("untagged collar: nothing", said.length, 0);
Player.Appearance = [{ Asset: { Name: "LeatherCollar", Group: { Name: "ItemNeck" } }, Craft: { Name: "Kitty collar", Description: "[echs:pet]" } }];
say(9, "velvet");
check("tagged pet: it fires", said, ["yes"]);
Player.Appearance = [];

// --- 4. The time of day ---
t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger only works at night");
check("the hypnotist hears the hours", told.length, 0);
now = new Date(2026, 11, 19, 15, 0).getTime();
say(9, "velvet");
check("3pm: nothing", said.length, 0);
check("  the note says the hours", notes()[0]?.text.includes("at night (10pm to 6am, on their clock)"), true);
now = new Date(2026, 11, 19, 23, 0).getTime();
say(9, "velvet");
check("11pm: it fires", said.length, 1);
now = new Date(2026, 11, 20, 2, 0).getTime();
say(9, "velvet");
check("2am, past midnight: it fires", said.length, 2);
now = new Date(2026, 11, 20, 6, 0).getTime();
say(9, "velvet");
check("6am: night is over", said.length, 2);

// --- 5. Lists, reload, compulsions ---
session.forceTrance(7, 85);
told = [];
for (const l of ["your trigger word is satin", "you will say 'mm'", "this trigger only works while you kneel", "remember trigger"]) voice.handleSpokenLine(7, `Missy, ${l}`);
check("noted as said", told.some((m) => m.text.includes("it works only while they kneel")), true);
check("the Saved line says it", told.some((m) => m.text.startsWith("[trigger] Saved") && m.text.includes("only while they kneel")), true);
session.wakeByHypnotist(7);
t = storage.listTriggers().find((x) => x.phrase === "satin");
check("her row says it to her", voice.triggerRow(t, true).includes("only while you kneel"), true);
check("her detail", triggers.describeOptions(t, "her").includes("only while you kneel"), true);
const json = JSON.parse(JSON.stringify(t));
check("kept through a reload", json.moment, { pose: "kneel" });
t = plant("whenever anyone kisses you, you will say 'yes'", "this trigger only works while you kneel");
check("a compulsion ignores it", t.moment, undefined);
t = plant("your trigger word is velvet", "you will say 'yes'", "this trigger works while you kneel");
check("holds-while on a word trigger is not kept", t.whileWorn, undefined);

console.log(`trigger-moment: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
