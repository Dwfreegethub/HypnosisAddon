// Her own state (v1.95.0, DW 2026-12-20, job18 item 7): "whenever you log in", "when you come back to the
// keyboard". (Toy speed and arousal are "worn" states: test/worn.mjs.)
//
// Failure looks like: a reload or dropped connection counted as a login; a login compulsion going off
// before she is in a room, or twice; coming back counted without 10 minutes away, or outside a room.
const HYP = 7, ZED = 9;
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let told = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") told.push(m.text); };
let said = 0;
globalThis.ChatRoomSendChatMessage = () => { said++; return true; };
let emoted = 0;
globalThis.ChatRoomSendEmote = () => { emoted++; };
for (const f of ["ChatRoomSendLocal", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let now = new Date(2026, 11, 16, 12, 0).getTime();
Date.now = () => now;

const { storage, session, voice, away } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

const MIN = 60_000;
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
const P = (line) => { const c = voice.parseCondition(`Missy, ${line}`); return c && [c.fireOn, c.how, !!c.every]; };

check("whenever you log in", P("whenever you log in, you will kneel"), ["back", "login", true]);
check("when you log back on", P("when you log back on, kneel")?.[1], "login");
check("when you come online", P("when you come online, kneel")?.[1], "login");
check("when you come back to the keyboard", P("when you come back to the keyboard, kneel")?.[1], "away");
check("when you return to your computer", P("when you return to your computer, kneel")?.[1], "away");
check("when you are no longer afk", P("when you are no longer afk, kneel")?.[1], "away");
check("when Rei comes back is still an arrival", voice.parseCondition("Missy, when Rei comes back, kneel")?.fireOn, "arrive");

const plant = (line) => {
	storage.forgetAllTriggers();
	session.forceTrance(HYP, 85);
	told = [];
	hear(line);
	hear("remember trigger");
	session.wakeByHypnotist(HYP);
	said = 0;
};

// --- logging in ------------------------------------------------------------------------------------------------
plant("whenever you log in, you will say 'hello'");
check("the Saved line", told.some((m) => /It fires when they log in/.test(m)), true);
localStorage.removeItem("echs-online-1");
voice.noteLogin(now);
check("a first login: not until she is in a room", said, 0);
voice.noteInRoomAfterLogin();
check("  in a room: it goes off", said, 1);
voice.noteInRoomAfterLogin();
check("  once", said, 1);
now += 2 * MIN;
voice.noteLogin(now);
voice.noteInRoomAfterLogin();
check("logged in again 2 minutes later (a reload): nothing", said, 1);
now += 30 * MIN;
voice.noteLogin(now);
voice.noteInRoomAfterLogin();
check("after 30 minutes offline: it goes off", said, 2);

// --- back from away ---------------------------------------------------------------------------------------------
away.noteActivity();
plant("when you come back to the keyboard, you will say 'back'");
away.noteActivity();
now += 5 * MIN;
away.noteActivity();
check("5 minutes idle: not away, nothing", said, 0);
now += 11 * MIN;
globalThis.ServerPlayerIsInChatRoom = () => false;
away.noteActivity();
check("11 minutes away, not in a room: nothing", said, 0);
globalThis.ServerPlayerIsInChatRoom = () => true;
now += 11 * MIN;
away.noteActivity();
check("11 minutes away, in a room: it goes off", said, 1);
check("  one-time, used up", storage.listTriggers().length, 0);

console.log(`own-state: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
