// Mantras (v1.92.0, DW 2026-12-20, job18 item 2): "Missy, every few minutes you will say: I love to
// obey". Said for her on a clock, under Made to Speak. DW: it lasts while she is under and carries
// with "that will stay with you"; the hypnotist's number, never under 2 minutes, "every few" a fresh
// 3 to 5; one at a time.
//
// Failure looks like: a mantra read as a one-off "you will say", or a one-off read as a mantra; said
// faster than every 2 minutes; two at once; it going on after "you can stop saying it", the wake or
// the safeword; it lost when carried, or across a reload; a trigger that does not hold it.
const HYP = 246108;

globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, IsPlayer: () => true,
	AssetFamily: "Female3DCG", Appearance: [], ActivePose: [], PoseMapping: {}, GetPronouns: () => "SheHer",
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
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
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, at: Date.now(), live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drain = () => {
	for (let g = 0; g < 1000; g++) {
		const i = pending.findIndex((t) => t.live && t.ms < 60_000);
		if (i < 0) return;
		pending[i].live = false;
		pending[i].fn();
	}
};
let clock = Date.parse("2026-12-20T22:00:00Z");
Date.now = () => clock;

const { voice, storage, session, mantra, recovery, timers } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const say = (line, from = HYP) => { clock += 2000; toHyp = []; said = []; voice.handleSpokenLine(from, line); drain(); };
/** The mantra's clock, as the delay it was set for (0: none running). */
const nextMs = () => {
	const t = timers.timerDeadline("mantra");
	return t ? t - clock : 0;
};
/** Let its time go by: the clock's timer runs. */
const tick = () => {
	const due = timers.timerDeadline("mantra");
	if (!due) return false;
	clock = due;
	const i = pending.findIndex((t) => t.live && t.at + t.ms === due);
	if (i < 0) return false;
	pending[i].live = false;
	pending[i].fn();
	drain();
	return true;
};
const cur = () => mantra.currentMantra() && { text: mantra.currentMantra().text, minutes: mantra.currentMantra().minutes };
const p = (raw) => mantra.parseMantra(raw);

// --- wording ------------------------------------------------------------------------------------------
check("every few minutes you will say: …", p("Missy, every few minutes you will say: I love to obey"), { text: "I love to obey", minutes: 0 });
check("you will say '…' every 5 minutes", p("Missy, you will say 'I am a good pet' every 5 minutes"), { text: "I am a good pet", minutes: 5 });
check("every ten minutes, repeat …", p("Missy, every ten minutes, repeat: obey and sink"), { text: "obey and sink", minutes: 10 });
check("every so often you'll chant …", p("Missy, every so often you'll chant 'deeper'"), { text: "deeper", minutes: 0 });
check("from time to time I want you to say …", p("Missy, from time to time I want you to say I belong to you"), { text: "I belong to you", minutes: 0 });
check("your mantra is: …", p("Missy, your mantra is: obey and sink"), { text: "obey and sink", minutes: 0 });
check("every minute: held to 2", p("Missy, every minute you will say I obey"), { text: "I obey", minutes: 2 });
check("every 90 minutes: held to 60", p("Missy, every 90 minutes you will say I obey"), { text: "I obey", minutes: 60 });
check("a plain 'you will say' is not one", p("Missy, you will say 'I obey'"), null);
check("'every few minutes, kneel' is not one", p("Missy, every few minutes, kneel"), null);
check("'every few minutes say nothing' is not one", p("Missy, every few minutes say nothing"), null);
check("a trailing name is not part of the words", p("every few minutes you will say I obey, Missy"), { text: "I obey", minutes: 0 });

// --- live -------------------------------------------------------------------------------------------------
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "forcedSpeech", "carryForward", "triggerControl"]) storage.setFeature(k, true);
session.forceTrance(HYP, 80);
spoken = [];
say("Missy, every 5 minutes you will say: I love to obey");
check("on", cur(), { text: "I love to obey", minutes: 5 });
check("  said once at once", spoken, ["I love to obey"]);
check("  she is told", said.some((s) => /settle into you/.test(s)), true);
check("  the hypnotist is told", toHyp.some((t) => /\[mantra\] They will say "I love to obey" every 5 minutes/.test(t)), true);
check("  next in 5 minutes", nextMs(), 5 * 60_000);
check("  /echs effects lists it", /a mantra/.test(recovery.describeCurrentState()), true);
spoken = [];
check("  its time comes", tick(), true);
check("  said again", spoken, ["I love to obey"]);
check("  and the clock goes on", nextMs(), 5 * 60_000);

say("Missy, every few minutes you will say I am a good pet");
check("a new one replaces the old", cur(), { text: "I am a good pet", minutes: 0 });
check("  every few: 3 to 5 minutes", nextMs() >= 3 * 60_000 && nextMs() <= 5 * 60_000, true);
spoken = [];
tick();
check("  only the new one is said", spoken, ["I am a good pet"]);
check("a reload's save carries it", recovery.snapshotLocalState().mantra, { text: "I am a good pet", minutes: 0, from: HYP });

say("Missy, you can stop saying it");
check("'you can stop saying it' ends it", cur(), null);
check("  the clock stops", nextMs(), 0);
check("  the hypnotist is told", toHyp.some((t) => /no longer say "I am a good pet"/.test(t)), true);
say("Missy, your mantra is: obey");
say("Missy, you may speak freely");
check("'you may speak freely' ends it too", cur(), null);
say("Missy, every 3 minutes you will say obey");
say("Missy, no more mantra");
check("'no more mantra' ends it", cur(), null);

say("Missy, every 3 minutes you will say obey");
session.wakeByHypnotist(HYP);
drain();
check("waking ends it", [cur(), nextMs()], [null, 0]);

// --- the permission -------------------------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
storage.setFeature("forcedSpeech", false);
spoken = [];
say("Missy, every 3 minutes you will say obey");
check("no Made to Speak: refused, nothing said", [cur(), spoken], [null, []]);
check("  the hypnotist is told", toHyp.some((t) => /Refused/.test(t)), true);
storage.setFeature("forcedSpeech", true);
say("Missy, every 3 minutes you will say obey");
storage.setFeature("forcedSpeech", false);
spoken = [];
tick();
check("Made to Speak turned off since: not said", spoken, []);
storage.setFeature("forcedSpeech", true);
mantra.stopMantra();

// --- carried past the wake --------------------------------------------------------------------------------
say("Missy, every 4 minutes you will say I obey");
say("Missy, that will stay with you");
session.wakeByHypnotist(HYP);
drain();
check("carried: still on after waking", cur(), { text: "I obey", minutes: 4 });
check("  its clock still running", nextMs() > 0, true);
spoken = [];
tick();
check("  still said, awake", spoken, ["I obey"]);
say("Missy, you can stop saying it");
check("  the one who carried it can end it", cur(), null);

// --- a trigger ------------------------------------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
storage.setTriggerScope("hypnotist");
say("Missy, your trigger word is chant");
spoken = [];
say("Missy, every 6 minutes you will say: I obey");
say("Missy, remember trigger");
check("recorded, not said, while planting", [cur(), spoken], [null, []]);
session.wakeByHypnotist(HYP);
drain();
const trig = storage.listTriggers().find((x) => x.phrase === "chant");
check("the trigger holds it", trig?.actions, ["mantra:6:I obey"]);
check("  listed in words", voice.triggerRow(trig, false).includes('says "I obey" every 6 minutes'), true);
clock += 60_000;
spoken = [];
voice.handleSpokenLine(HYP, "chant");
drain();
check("the word: the mantra starts", [cur(), spoken], [{ text: "I obey", minutes: 6 }, ["I obey"]]);
session.safeword();
check("the safeword ends it", [cur(), nextMs()], [null, 0]);

// A compulsion in one line keeps the mantra, not a one-off "say".
clock += 60_000;
session.forceTrance(HYP, 80);
storage.forgetAllTriggers();
say("Missy, when anyone kisses you, every few minutes you will say: I love to obey");
say("Missy, remember trigger");
check("a compulsion holds the mantra", storage.listTriggers().map((t) => t.actions), [["mantra:0:I love to obey"]]);

console.log(`mantra: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
