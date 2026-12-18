// (header from pet-speech.mjs) Pet speech (v1.40.0, DW 2026-12-11): "you can only meow", at three levels picked by wording.
// Translated: her words become sounds. Mixed: a line needs the sound in it. Only: nothing but the
// sounds. Room speech and whispers; emotes, OOC and commands untouched. See src/pet-speech.ts.
const HYP = 246108;

globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, IsPlayer: () => true,
	AssetFamily: "Female3DCG", Appearance: [], ActivePose: [], PoseMapping: {}, GetPronouns: () => "SheHer",
};
const OTHER = 555;
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: OTHER, Name: "Kay" }];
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
let clock = Date.parse("2026-12-11T21:00:00Z");
Date.now = () => clock;


const { voice, storage, session, rules, recovery, hardLimits, endWatch } = await import("./harness-bundle.mjs");
session.installSession();
const hooks = {};
const inRoom = (n) => ChatRoomCharacter.some((c) => c.MemberNumber === n);
rules.installSpeechRules({ hookFunction: (name, _p, fn) => (hooks[name] = fn) }, inRoom);

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const say = (line) => { clock += 2000; voice.handleSpokenLine(HYP, line); drainPaced(); };
const sendChat = (msg) => {
	let out = null;
	const r = hooks.ChatRoomSendChatMessage([msg], (a) => { out = a[0]; return true; });
	return r === false ? null : out;
};
const sendWhisper = (to, msg) => {
	let out = null;
	const r = hooks.ChatRoomSendWhisper([to, msg], (a) => { out = a[1]; return true; });
	return r === false ? null : out;
};
const p = (line) => rules.parseSpeechRule(line);
const list = () => rules.currentRules().map((r) => `${r.kind}:${r.text}`);

// Speech rules (v1.75.0, job17 item 7): "call me Mistress", "never say no". See src/speech-rules.ts.
// --- wording ----------------------------------------------------------------------------------
check("'call me Mistress'", p("Missy, call me Mistress"), { kind: "must", text: "Mistress" });
check("'you will call me Mistress, Missy.'", p("you will call me Mistress, Missy."), { kind: "must", text: "Mistress" });
check("'you will always call me my lady'", p("Missy, you will always call me my lady"), { kind: "must", text: "my lady" });
check("'you will address me as Goddess'", p("Missy, you will address me as Goddess"), { kind: "must", text: "Goddess" });
check("'call me Mistress from now on'", p("Missy, call me Mistress from now on"), { kind: "must", text: "Mistress" });
check("'you must always say please'", p("Missy, you must always say please"), { kind: "must", text: "please" });
check("'every sentence must include the word sir'", p("Missy, every sentence must include the word sir"), { kind: "must", text: "sir" });
check("'never say no'", p("Missy, never say no"), { kind: "ban", text: "no" });
check("'you will never say no to me'", p("Missy, you will never say no to me"), { kind: "ban", text: "no" });
check("'you cannot say the word stop'", p("Missy, you cannot say the word stop"), { kind: "ban", text: "stop" });
check("'you can't say \"red\" anymore'", p('Missy, you can\'t say "red" anymore'), { kind: "ban", text: "red" });
check("'the word please is forbidden'", p("Missy, the word please is forbidden"), { kind: "ban", text: "please" });
// Failures: other lines read as rules.
check("'you can't say anything' is the silence, not a rule", p("Missy, you can't say anything"), null);
check("'you cannot speak until you say I obey' is repeat-after-me", p("Missy, you cannot speak until you say I obey"), null);
check("'call me when you wake' is not a name", p("Missy, call me when you wake"), null);
check("'you must say I obey' is repeat-after-me", p("Missy, you must say I obey"), null);
check("the release is not read as a new rule", p("Missy, you don't have to call me Mistress anymore"), null);
check("release: 'you can say no again'", rules.parseRuleRelease("Missy, you can say no again"), { kind: "ban", text: "no" });
check("release: 'you don't have to call me Mistress anymore'", rules.parseRuleRelease("Missy, you don't have to call me Mistress anymore"), { kind: "must", text: "Mistress" });

// --- the check ---------------------------------------------------------------------------------
rules.applyRule("must", "Mistress", HYP);
rules.applyRule("ban", "no", HYP);
const out = (msg, to = null) => rules.ruleOutcome(msg, to, inRoom);
check("must: a line with it goes", out("Yes, Mistress."), null);
check("  plural and possessive count", [out("Mistresses!"), out("Mistress's toy")], [null, null]);
check("  without it: held, saying why", out("yes"), 'Your words won\'t come out without "Mistress".');
check("  part of a word doesn't count", out("Mistressy yes") !== null, true);
check("ban: the word holds it", out("No, Mistress"), '"no" won\'t come out of you.');
check("  inside another word it doesn't", out("I know, Mistress, nothing"), null);
check("OOC alone is never checked", out("(brb, phone)"), null);
check("  a word only in OOC doesn't count", out("hi (Mistress)") !== null, true);
check("whisper to the one who set it: checked", out("hi", HYP) !== null, true);
check("whisper to anyone else: free", out("hi", OTHER), null);
ChatRoomCharacter = [Player, { MemberNumber: OTHER, Name: "Kay" }];
check("they left: room speech is free", out("hi"), null);
ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: OTHER, Name: "Kay" }];
rules.applyRule("must", "no", HYP);
check("a word required stops being banned", list(), ["must:Mistress", "must:no"]);
rules.clearRules();

// --- live, in a trance -------------------------------------------------------------------------
storage.setLastingFor("everyone");
storage.setFeature("hypnoEnabled", true);
check("setup: under", session.forceTrance(HYP, 60), null);
say("Missy, call me Mistress");
check("without Speech Restriction: refused", list(), []);
check("  the hypnotist is told", toHyp.some((t) => /Speech Restriction/.test(t)), true);
storage.setFeature("speechRestriction", true);
said = []; toHyp = [];
say("Missy, call me Mistress");
check("ticked: it lands", list(), ["must:Mistress"]);
check("  she is told", said.some((l) => /settles on your tongue/.test(l)), true);
check("  the hypnotist is told", toHyp.some((t) => /every line must have "Mistress"/.test(t)), true);
check("  /echs effects lists it", /speech rules/.test(recovery.describeCurrentState()), true);
said = [];
check("room speech without it: held", sendChat("hello"), null);
check("  she is told why", said.some((l) => /without "Mistress"/.test(l)), true);
check("room speech with it: goes", sendChat("hello Mistress"), "hello Mistress");
said = [];
check("a whisper to the hypnotist: held", sendWhisper(HYP, "hi"), null);
check("a whisper to Kay: free", sendWhisper(OTHER, "hi"), "hi");
say("Missy, never say no");
check("a second rule beside the first", list(), ["must:Mistress", "ban:no"]);
check("  both kept", sendChat("no Mistress"), null);
say("Missy, you can say no again");
check("one rule off by its word", list(), ["must:Mistress"]);
check("a reload's save carries them", recovery.snapshotLocalState().speechRules?.map((r) => r.text), ["Mistress"]);
say("Missy, you may speak freely");
check("'you may speak freely' ends them all", list(), []);
say("Missy, call me Mistress for 10 minutes");
check("for 10 minutes: on", list(), ["must:Mistress"]);
clock += 11 * 60_000;
endWatch.checkEndTimes();
check("  and off when the time is up", list(), []);
say("Missy, call me Mistress");
session.wakeByHypnotist(HYP);
drainPaced();
check("waking ends it", list(), []);

// --- hard limit -----------------------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
hardLimits.setHardLimit("speech-rules", true);
toHyp = [];
say("Missy, never say stop");
check("a hard limit refuses it", [list(), toHyp.length > 0], [[], true]);
hardLimits.setHardLimit("speech-rules", false);
rules.clearRules();

// --- carried past the wake ---------------------------------------------------------------------------
storage.setFeature("carryForward", true);
say("Missy, call me Mistress");
say("Missy, that will stay with you");
session.wakeByHypnotist(HYP);
drainPaced();
check("carried: still on after waking", list(), ["must:Mistress"]);
check("  still covering the one who carried it", rules.currentRules()[0].from, HYP);
say("Missy, you don't have to call me Mistress anymore");
check("  the one who carried it can end it after the wake", list(), []);

// --- a trigger --------------------------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
storage.setFeature("triggerControl", true);
storage.setTriggerScope("hypnotist");
say("Missy, your trigger word is manners");
say("Missy, call me Mistress");
say("Missy, remember trigger");
check("recorded, not done, while planting", list(), []);
session.wakeByHypnotist(HYP);
drainPaced();
const trig = storage.listTriggers().find((x) => x.phrase === "manners");
check("the trigger holds it", trig?.actions, ["rule:must:Mistress"]);
check("  listed in words", voice.triggerRow(trig, false).includes('every line must have "Mistress"'), true);
clock += 60_000;
voice.handleSpokenLine(HYP, "manners");
drainPaced();
check("the word: the rule is on", list(), ["must:Mistress"]);
check("  covering the one who planted it", rules.currentRules()[0].from, HYP);
session.safeword();
check("the safeword ends it", list(), []);

console.log(`speech-rules: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
