// Her owner and lovers, and someone leaving (v1.93.0, DW 2026-12-20, job18 item 5): "when your owner
// comes in", "whenever your lover kisses you", "when anyone leaves", "kneel until your owner leaves".
//
// Failure looks like: "your owner" read as a name nobody has, an arrival or leaving by someone else
// setting it off, a new owner not counted, her own leaving counted, the leaving read as an order, or an
// order waiting on someone leaving never letting go.
const HYP = 246108, REI = 999, ZED = 555;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, Ownership: { MemberNumber: 999, Name: "Rei" }, Lovership: [{ MemberNumber: 555, Name: "Zed" }] };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: REI, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && typeof m?.text === "string") toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
// She really kneels: a pose that didn't take is not on her (v1.101.0).
globalThis.CharacterSetActivePose = (C, pose) => { C.ActivePose = pose ? [pose] : []; };
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m?.textContent ?? m));
let spoke = 0;
globalThis.ChatRoomSendChatMessage = () => { spoke++; return true; };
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

const { voice, storage, session, timers, carry, endCue, endWatch } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const MIN = 60_000;
let clock = Date.now();
Date.now = () => clock;

storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "postureControl", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
const under = (who = HYP) => session.forceTrance(who, 80);
const say = (line, who = HYP) => { voice.handleSpokenLine(who, line); drainPaced(); };
const reset = () => { session.safeword(); timers.clearAllTimers(); toHyp = []; said = []; clock += MIN; under(); };
const on = () => carry.appliedSuggestions();
const her = () => said.join(" | ");
const REL = { REI, ZED }; // Rei owns her; Zed is her lover.
const plant = (line) => {
	storage.forgetAllTriggers();
	clock += MIN;
	under();
	toHyp = [];
	say(`Missy, ${line}`);
	say("Missy, remember trigger");
	session.wakeByHypnotist(HYP);
	drainPaced();
	spoke = 0;
	return storage.listTriggers()[0];
};
const P = (line) => voice.parseCondition(`Missy, ${line}`);

// --- reading ---------------------------------------------------------------------------------------
check("when your owner comes in", [P("when your owner comes in, kneel")?.fireOn, P("when your owner comes in, kneel")?.who], ["arrive", "your owner"]);
check("when your owner leaves", [P("when your owner leaves, kneel")?.fireOn, P("when your owner leaves, kneel")?.who], ["leave", "your owner"]);
check("whenever your lover kisses you", [P("whenever your lover kisses you, kneel")?.fireOn, P("whenever your lover kisses you, kneel")?.who], ["act", "your lover"]);
check("when your owner speaks", P("when your owner speaks, kneel")?.fireOn, "speak");
check("whenever your owner snaps her fingers", [P("whenever your owner snaps her fingers, kneel")?.fireOn, P("whenever your owner snaps her fingers, kneel")?.who], ["emote", "your owner"]);
for (const l of ["when anyone leaves", "when Rei leaves the room", "when Rei walks out", "when anyone logs off", "when Rei disconnects", "when Rei goes away"])
	check(`"${l}"`, P(`${l}, kneel`)?.fireOn, "leave");
check("'kneel until your owner leaves': a cue", endCue.splitEnd("Missy, kneel until your owner leaves").cue, { kind: "leave", who: "your owner" });

// --- your owner comes in -----------------------------------------------------------------------------
let t = plant("when your owner comes in, you will say 'yes'");
check("kept as her owner, whoever that is", [t?.fireOn, t?.watchName], ["arrive", "@owner"]);
check("  the Saved line says so", toHyp.some((m) => /when their owner comes in/.test(m)), true);
voice.noteArrival(ZED);
check("  her lover coming in: nothing", spoke, 0);
voice.noteArrival(REI);
drainPaced();
check("  her owner coming in: it goes off", spoke, 1);

// A new owner counts, the old one no longer does.
t = plant("when your owner comes in, you will say 'yes'");
Player.Ownership = { MemberNumber: ZED, Name: "Zed" };
clock += MIN;
voice.noteArrival(REI);
check("the old owner: nothing", spoke, 0);
voice.noteArrival(ZED);
drainPaced();
check("  the new owner: it goes off", spoke, 1);
Player.Ownership = { MemberNumber: REI, Name: "Rei" };
Player.Lovership = [{ MemberNumber: ZED, Name: "Zed" }];

// --- someone leaves --------------------------------------------------------------------------------------
t = plant("when your owner leaves, you will say 'yes'");
check("when your owner leaves: kept", [t?.fireOn, t?.watchName], ["leave", "@owner"]);
voice.noteLeave(ZED);
check("  someone else leaving: nothing", spoke, 0);
voice.noteLeave(REI);
drainPaced();
check("  her owner leaving: it goes off", spoke, 1);

t = plant("when anyone leaves, you will say 'yes'");
voice.noteLeave(Player.MemberNumber);
check("when anyone leaves: her own leaving does nothing", spoke, 0);
voice.noteLeave(ZED);
drainPaced();
check("  anyone else leaving: it goes off", spoke, 1);

t = plant("when Zed leaves, you will say 'yes'");
voice.noteLeave(REI);
check("when Zed leaves: Rei leaving does nothing", spoke, 0);
voice.noteLeave(ZED);
drainPaced();
check("  Zed leaving: it goes off", spoke, 1);

// --- whenever your lover kisses you ------------------------------------------------------------------------
t = plant("whenever your lover kisses you, you will say 'yes'");
check("your lover: kept", t?.watchName, "@lover");
voice.noteActivity(REI, "Kiss");
check("  her owner's kiss: nothing", spoke, 0);
voice.noteActivity(ZED, "Kiss");
drainPaced();
check("  her lover's kiss: it goes off", spoke, 1);

// --- until your owner leaves -----------------------------------------------------------------------------------
storage.forgetAllTriggers();
reset();
say("Missy, kneel until your owner leaves");
check("kneel until your owner leaves: kneels", on(), ["kneel"]);
check("  the hypnotist is told who", toHyp.some((m) => /their owner leaves/.test(m)), true);
voice.noteLeave(ZED);
check("  someone else leaving: still kneeling", on(), ["kneel"]);
voice.noteLeave(REI);
check("  her owner leaving: it lets go", on(), []);

console.log(`owner-leave: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
