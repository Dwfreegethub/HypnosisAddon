// "Every 20 minutes, you will kneel" (v1.94.0, DW 2026-12-20, job18 item 6): a compulsion on a clock. DW: their
// number, never under 2 minutes; "every few minutes" a fresh 3 to 5, "every so often" 15 to 30.
//
// Failure looks like: it firing faster than every 2 minutes, only once, while she is under, or in a burst
// after time offline; "every day at 9pm" or "every time Rei comes in" read as this; or "every 5 minutes
// you will say …" (a mantra) planted as this.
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

const { compulsionKinds, storage, session, voice, triggers } = await import("./harness-bundle.mjs");
const { COMPULSION_KINDS } = compulsionKinds;
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

const MIN = 60_000;
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech", "postureControl"]) storage.setFeature(k, true);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
const P = (line) => voice.parseCondition(`Missy, ${line}`);
const plant = (line) => {
	storage.forgetAllTriggers();
	session.forceTrance(HYP, 85);
	told = [];
	hear(line);
	hear("remember trigger");
	session.wakeByHypnotist(HYP);
	said = 0;
	return storage.listTriggers()[0];
};
const at = (ms) => { now += ms; return voice.checkDueCompulsions(now); };

// --- reading ---------------------------------------------------------------------------------------------
const read = (line) => { const c = P(line); return c && [c.fireOn, c.ms, c.few ?? null, !!c.every]; };
check("every 20 minutes", read("every 20 minutes, you will kneel"), ["often", 20 * MIN, null, true]);
check("every twenty minutes", read("every twenty minutes, kneel")?.[1], 20 * MIN);
check("every hour", read("every hour, you will kneel")?.[1], 60 * MIN);
check("every 2 hours", read("every 2 hours, you will kneel")?.[1], 120 * MIN);
check("every minute: held to 2", read("every minute, you will kneel")?.[1], 2 * MIN);
check("every 30 seconds is not this", read("every 30 seconds, you will kneel"), null);
check("every few minutes", read("every few minutes, you will kneel"), ["often", 0, "few", true]);
check("every so often", read("every so often, you will kneel"), ["often", 0, "often", true]);
check("now and then", read("now and then, you will kneel")?.[2], "often");
check("every day at 9pm is the clock", P("every day at 9pm, you will kneel")?.fireOn, "clock");
check("every time Rei comes in is an arrival", P("every time Rei comes in, kneel")?.fireOn, "arrive");
check("every 5 minutes you will say … is a mantra", P("every 5 minutes, you will say 'I obey'"), null);
check("only at the start: 'I said kneel every 5 minutes' is not one", P("I said kneel every 5 minutes"), null);

// --- going off -----------------------------------------------------------------------------------------------
let t = plant("every 20 minutes, you will kneel");
check("planted, every time", [t?.fireOn, t?.oftenMs, !!t?.oneShot], ["often", 20 * MIN, false]);
check("  the Saved line says it", told.some((m) => /It fires every 20 minutes/.test(m)), true);
const fired = () => storage.listTriggers()[0]?.oftenNext;
const first = fired();
check("  first due 20 minutes after planting", first > now && first <= now + 20 * MIN, true);
check("  not before", at(19 * MIN), 0);
check("  then", at(2 * MIN), 1);
check("  then 20 minutes later again", [at(19 * MIN), at(MIN + 5000)], [0, 1]);
check("  still planted", storage.listTriggers().length, 1);

// Under: it waits, then goes off when she wakes, if not long overdue.
session.forceTrance(HYP, 85);
check("under: not", at(21 * MIN), 0);
session.wakeByHypnotist(HYP);
check("  awake again soon after: it goes off", at(5000), 1);

// Long offline: skipped, not made up.
check("hours later: no burst, just the next one set", at(5 * 60 * MIN), 0);
check("  next in 20 minutes", fired() - now, 20 * MIN);
check("  and that one goes off", at(20 * MIN + 1000), 1);

// Every few minutes: 3 to 5, fresh each time.
t = plant("every few minutes, you will kneel");
const gaps = [];
for (let i = 0; i < 5; i++) {
	const next = fired();
	gaps.push(next - now);
	at(next - now + 1000);
}
check("every few minutes: each wait 3 to 5 minutes", gaps.every((g) => g >= 3 * MIN && g <= 5 * MIN + 1000), true);
t = plant("every so often, you will kneel");
check("every so often: 15 to 30 minutes", fired() - now >= 15 * MIN && fired() - now <= 30 * MIN, true);

// Ways out: the planter releases it; the safeword leaves it planted, as other compulsions.
t = plant("every 20 minutes, you will kneel");
session.safeword();
check("the safeword leaves it planted", storage.listTriggers().length, 1);
hear("forget your compulsions");
check("'forget your compulsions' removes it", storage.listTriggers().length, 0);

console.log(`often: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
