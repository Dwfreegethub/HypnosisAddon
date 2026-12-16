// Digits in trigger words, v1.33.2 (a player's test: "Missy, your trigger word is test1" was refused
// as '"test" is too short'). normalize() used to turn every non-letter into a space, digits too, so
// the word lost its number before the length check, and a stored word could never hold one.
//
// Every block states what failure looks like.
const HYP = 246108, OTHER = 999;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: OTHER, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toSpeaker = [];
globalThis.ServerSend = (type, data) => {
	if (type === "ChatRoomChat" && data?.Type === "Hidden") {
		const m = data?.Dictionary?.[0]?.message;
		if (m?.type === "trigger-status") toSpeaker.push({ to: data.Target, text: m.text });
	}
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { depth, voice, storage, triggers, session } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- parsing ---------------------------------------------------------------------------------------
// Failure: the number is dropped from the word, or stays glued to the name.
const p = (t) => voice.parseTriggerControl(t)?.phrase;
check("test1 keeps its digit", p("Missy, your trigger word is test1"), "test1");
check("a number on its own word", p("Missy, your trigger word is code 42"), "code 42");
check("punctuation still goes", p("Missy, your trigger word is test1!"), "test1");

// --- planting --------------------------------------------------------------------------------------
// Failure: "test1" refused as too short, or stored without its digit.
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "movementRestriction", "triggerControl", "tranceCannotMove"]) storage.setFeature(k, true);
storage.setTriggerScope("everyone");
storage.setDropMode("unlimited");
storage.forgetAllTriggers();
depth.setCurrentDepth(80);
triggers.beginRecording(HYP, "GameBot", "test1");
check("test1 is not refused as too short", toSpeaker.some((m) => /too short/.test(m.text)), false);
triggers.recordAction(triggers.DROP_ACTION);
triggers.applyRecordingOption({ kind: "once", value: false });
triggers.commitRecording();
check("test1 is stored with its digit", storage.listTriggers().map((t) => t.phrase), ["test1"]);
session.safeword();

// --- firing ----------------------------------------------------------------------------------------
// Failure: "test" or "test2" sets off a "test1" trigger, or "test1" itself does not.
depth.setCurrentDepth(0);
voice.handleSpokenLine(OTHER, "test");
check("'test' does not fire test1", session.isHypnotized(), false);
voice.handleSpokenLine(OTHER, "test2");
check("'test2' does not fire test1", session.isHypnotized(), false);
voice.handleSpokenLine(OTHER, "test1");
check("'test1' fires it", session.isHypnotized(), true);

console.log(`trigger-digits: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
