// "Repeat after me" (v1.41.0, DW 2026-12-11): words she must say herself before anything else will
// come out, beside "you will say", which says them for her and now works live too. See
// src/must-say.ts. Each check says what failure looks like.
const HYP = 246108;
const OTHER = 300;

globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, IsPlayer: () => true,
	AssetFamily: "Female3DCG", Appearance: [], ActivePose: [], PoseMapping: {}, GetPronouns: () => "SheHer",
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: OTHER, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterSetActivePose = () => {};
let spoken = [];
globalThis.ChatRoomSendChatMessage = (m) => { spoken.push(m); return true; };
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
let clock = Date.parse("2026-12-11T22:00:00Z");
Date.now = () => clock;

const { voice, storage, session, mustSay, pet, recovery, effects } = await import("./harness-bundle.mjs");
session.installSession();
const hooks = {};
const petHooks = {};
mustSay.installMustSay({ hookFunction: (name, _p, fn) => (hooks[name] = fn) });
pet.installPetSpeech({ hookFunction: (name, _p, fn) => (petHooks[name] = fn) });

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const say = (line, from = HYP) => { clock += 2000; voice.handleSpokenLine(from, line); drainPaced(); };
/** Her own line through the must-say hook, then pet speech, then out. Null when held back. */
const sendChat = (msg) => {
	let out = null;
	const r = hooks.ChatRoomSendChatMessage([msg], (a) => petHooks.ChatRoomSendChatMessage(a, (b) => { out = b[0]; return true; }));
	return r === false ? null : out;
};
const sendWhisper = (msg) => {
	let out = null;
	const r = hooks.ChatRoomSendWhisper([HYP, msg], (a) => { out = a[1]; return true; });
	return r === false ? null : out;
};
const p = (raw) => mustSay.parseMustSay(raw);

// --- wording ------------------------------------------------------------------------------------
check("'repeat after me: I obey'", p("Missy, repeat after me: I obey"), { text: "I obey", times: 1 });
check("'say it: \"I obey\"'", p('Missy, say it: "I obey"'), { text: "I obey", times: 1 });
check("'you must say ...' three times", p("Missy, you must say 'I am yours' three times"), { text: "I am yours", times: 3 });
check("'you need to say'", p("Missy, you need to say 'please'"), { text: "please", times: 1 });
check("'tell me \"...\"'", p('Missy, tell me "I belong to you"'), { text: "I belong to you", times: 1 });
check("'you cannot speak until you say'", p("Missy, you cannot speak until you say 'thank you'"), { text: "thank you", times: 1 });
check("a trailing name is not part of the words", p("repeat after me: I obey, Missy"), { text: "I obey", times: 1 });
// v1.53.6: punctuation after the closing quote. Failure: she says the quotes and the stop too.
check("a full stop after the quote", p("Missy, repeat after me: 'thank you'."), { text: "thank you", times: 1 });
check("a ! after curly quotes", p("Missy, you must say “I obey”!"), { text: "I obey", times: 1 });
// Failure: an ordinary question read as a demand.
check("'tell me how you feel' is not this", p("Missy, tell me how you feel"), null);
check("'say it for me' is not this", p("Missy, say it for me"), null);
check("'you will say' is the other kind (said for her)", p("Missy, you will say 'I obey'"), null);

// --- the permission -----------------------------------------------------------------------------
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
storage.setFeature("hypnoEnabled", true);
check("setup: under", session.forceTrance(HYP, 60), null);
say("Missy, repeat after me: I obey");
check("without Made to Speak: refused", mustSay.currentMustSay(), null);
check("  the hypnotist is told", toHyp.some((t) => /Made to Speak/.test(t)), true);
storage.setFeature("forcedSpeech", true);

// --- live: she says it herself --------------------------------------------------------------------
said = []; toHyp = [];
say("Missy, repeat after me: I obey");
check("it lands", mustSay.currentMustSay()?.text, "I obey");
check("  she is told what to say", said.some((l) => /"I obey" wait on your tongue/.test(l)), true);
check("  the hypnotist is told", toHyp.some((t) => /until they say "I obey"/.test(t)), true);
check("  /echs effects lists it", /words you must say/.test(recovery.describeCurrentState()), true);
said = [];
check("anything else is held back", sendChat("let me go"), null);
check("  and she is told what she must say", said.some((l) => /No other words will come until you say: "I obey"/.test(l)), true);
said = [];
check("a whisper is held too", sendWhisper("help"), null);
check("  told once", said.length, 1);
check("OOC alone still goes out", sendChat("(brb)"), "(brb)");
toHyp = [];
check("the words go out (case and punctuation don't matter)", sendChat("i OBEY!"), "i OBEY!");
check("  and that ends it", mustSay.currentMustSay(), null);
check("  the hypnotist is told she said it", toHyp.some((t) => /They said it: "I obey"/.test(t)), true);
check("after that, anything goes out", sendChat("hello"), "hello");

// three times
say("Missy, you must say 'yes Miss' three times");
check("three times: three to go", mustSay.currentMustSay()?.left, 3);
sendChat("yes Miss");
said = [];
sendChat("yes, Miss.");
check("  after two, one left, and she is told", [mustSay.currentMustSay()?.left, said.some((l) => /Again: "yes Miss" \(1 more\)/.test(l))], [1, true]);
check("  something else in between is still held", sendChat("ow"), null);
sendChat("Yes Miss");
check("  after three, done", mustSay.currentMustSay(), null);

// the words get past a silence and past pet speech, as words said for her do
say("Missy, you can only meow");
storage.setFeature("speechRestriction", true);
say("Missy, you can only meow");
say("Missy, repeat after me: I am a good kitty");
check("pet speech on, words required: a meow is held (the words come first)", sendChat("meow"), null);
check("  the words go out unchanged, past pet speech", sendChat("I am a good kitty"), "I am a good kitty");
check("  then pet speech applies again", sendChat("hello"), null);
say("Missy, you can speak normally again");

// release
say("Missy, you must say 'please'");
said = [];
say("Missy, you may speak freely", OTHER);
check("someone else's 'speak freely' does nothing", mustSay.currentMustSay()?.text, "please");
say("Missy, you may speak freely");
check("'you may speak freely' from the hypnotist ends it", mustSay.currentMustSay(), null);
check("  she is told", said.some((l) => /say what you like/.test(l)), true);

// waking and the safeword
say("Missy, you must say 'please'");
session.wakeByHypnotist(HYP);
drainPaced();
check("waking ends it", mustSay.currentMustSay(), null);
clock += 60_000;
session.forceTrance(HYP, 60);
say("Missy, you must say 'please'");
session.safeword();
check("the safeword ends it", mustSay.currentMustSay(), null);

// --- live: "you will say" says it for her now -------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 60);
spoken = [];
say("Missy, you will say 'I obey'");
check("'you will say' in a trance: said for her at once", spoken, ["I obey"]);
spoken = [];
say("Missy, you will say 'thank you' twice");
check("  twice: said twice", spoken, ["thank you", "thank you"]);
spoken = [];
say("Missy, you will say 'hi'", OTHER);
check("  from someone with no trance on her: nothing", spoken, []);

// --- planted in a trigger -------------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
storage.setFeature("triggerControl", true);
storage.setTriggerScope("hypnotist");
say("Missy, your trigger word is silver bell");
say("Missy, repeat after me: I hear and obey");
say("Missy, remember trigger");
check("recorded, not done, while planting", mustSay.currentMustSay(), null);
session.wakeByHypnotist(HYP);
drainPaced();
const trig = storage.listTriggers().find((x) => x.phrase === "silver bell");
check("the trigger holds it", trig?.actions, ["mustsay:1:I hear and obey"]);
check("  listed in words", voice.triggerRow(trig, false).includes('nothing else comes out until you say "I hear and obey"'), true);
clock += 60_000;
voice.handleSpokenLine(HYP, "silver bell");
drainPaced();
check("the word: she must say it, awake", mustSay.currentMustSay()?.text, "I hear and obey");
check("  held until she does", sendChat("what?"), null);
check("  then free", [sendChat("I hear and obey"), mustSay.currentMustSay()], ["I hear and obey", null]);
// A start line with "you must say" is trigger control's, never applied live.
clock += 60_000;
session.forceTrance(HYP, 80);
say("Missy, when you hear chime, you must say 'yes'");
check("a start line is never applied live", mustSay.currentMustSay(), null);

session.safeword();
console.log(`must-say: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
