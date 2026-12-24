// Release all (v1.69.0; DW 2026-12-18, job17 item 8): "everything I said is gone" clears what the safeword
// clears, live and carried and waiting, but she stays under, as deep, and planted triggers stay.
//
// Failure looks like: the trance ending, her depth dropping, a planted trigger gone, a carried or
// "until" order left on her, the trance's own stillness lost, someone she does not obey clearing it,
// or the line read as something else ("let go of", "what I told you").
const HYP = 246108, REI = 999;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, Appearance: [] };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: REI, Name: "Rei" }];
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
globalThis.ChatRoomSendChatMessage = () => true;
globalThis.CharacterLoadSimple = () => ({ Appearance: [], IsPlayer: () => false });
globalThis.CharacterRefresh = () => {};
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

const { voice, storage, session, timers, carry, endWatch, effects, triggers, depth } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "postureControl", "speechRestriction", "movementRestriction", "carryForward", "triggerControl"]) storage.setFeature(k, true);
const under = () => session.forceTrance(HYP, 80);
const say = (line, who = HYP) => { voice.handleSpokenLine(who, line); drainPaced(); };
const reset = () => { session.safeword(); timers.clearAllTimers(); toHyp = []; said = []; under(); };
const on = () => carry.appliedSuggestions();

// --- the wordings --------------------------------------------------------------------------------
for (const line of ["everything I said is gone", "everything I told you is gone", "all I have said is erased", "let go of everything I told you", "all my suggestions are gone", "all of my suggestions are lifted", "clean slate"]) {
	reset();
	say("Missy, kneel");
	say(`Missy, ${line}`);
	check(`"${line}" clears`, on(), []);
	check("  still under", session.isHypnotized(), true);
}

// --- what goes, what stays -----------------------------------------------------------------------
reset();
const deep = session.session.depth;
say("Missy, kneel");
say("Missy, you cannot speak");
say("Missy, that will stay with you");
say("Missy, you cannot move until I snap my fingers");
check("set up: three on her", on().length, 3);
check("  one carried", carry.carriedIds().length > 0, true);
check("  one waiting", endWatch.endOrders().length, 1);
say("Missy, everything I said is gone");
check("nothing said is on her", on(), []);
check("  nothing carried", carry.carriedIds(), []);
check("  nothing waiting", endWatch.endOrders().length, 0);
check("  still under", session.isHypnotized(), true);
check("  as deep", session.session.depth, deep);
check("  she is told", said.some((s) => /wiped clean/.test(s)), true);
check("  the hypnotist is told", toHyp.some((t) => t.includes("Clean slate")), true);
session.wakeByHypnotist(HYP);
check("nothing carried past waking", on(), []);

// --- the trance's own stillness comes back ---------------------------------------------------------
storage.setFeature("tranceCannotMove", true);
reset();
check("the trance holds her still", effects.hasOwnEffect("Freeze"), true);
say("Missy, clean slate");
check("  still held after the clean slate", effects.hasOwnEffect("Freeze"), true);
storage.setFeature("tranceCannotMove", false);

// --- who may say it ------------------------------------------------------------------------------
reset();
say("Missy, kneel");
say("Missy, everything I said is gone", REI);
check("Rei, not obeyed: nothing clears", on(), ["kneel"]);
say("everything I said is gone");
check("no name: nothing clears", on(), ["kneel"]);
session.wakeByHypnotist(HYP);
said = [];
say("Missy, everything I said is gone");
check("awake: nothing happens", said.some((s) => /wiped clean/.test(s)), false);

// --- planted triggers stay -----------------------------------------------------------------------
reset();
say("Missy, the trigger word is sleepy");
say("Missy, you cannot move");
say("Missy, remember trigger");
const planted = storage.listTriggers().length;
say("Missy, clean slate");
check("a planted trigger stays", storage.listTriggers().length, planted);
check("  and there was one", planted > 0, true);

// --- what is not it --------------------------------------------------------------------------------
reset();
say("Missy, kneel");
say("Missy, that will stay with you");
say("Missy, forget what I told you");
check("'forget what I told you' still only takes back the carry", on(), ["kneel"]);

console.log(`release-all: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
