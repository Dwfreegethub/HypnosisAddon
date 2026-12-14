// The check-in: "Stay under?" (v1.2.0, DW 2026-11-02), reworded and widened in v1.38.0 (DW
// 2026-12-11: merge a "still OK?" check-in into it so the limit is less obvious). Each check says
// what failure looks like.
//
//   1. The check-in comes when the stretch is up, not before, and names no minutes.
//   2. "Stay" (the box or /echs stay) gives a fresh stretch, and the hypnotist is told.
//   3. No answer wakes her, exactly as the timeout always did. Silence is never a yes.
//   4. "Wake now" (the box or /echs wake, at any depth) ends it at once.
//   5. The safeword while the box is up takes the box down with the trance.
//   6. A stretch is 30 +- 5 minutes (60 +- 10 under Extreme), picked fresh each time.
//   7. "Wake gently" counts her up one tier per step over three minutes, still in trance.
//   8. A deepening while she rises is a pull-back try at -25: a hit stops the count.
const HYP = 246108;
const THIRTY = 30 * 60_000;
const ASK = 60_000;

globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {},
	ArousalSettings: { Active: "Hybrid", Progress: 0 },
	GetPronouns: () => "SheHer",
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }],
};
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
let wire = [];
globalThis.ServerSend = (_type, data) => {
	const message = data?.Dictionary?.[0]?.message;
	if (message) wire.push(message);
};

// Held timers and a controllable clock, as in expiry.mjs: the timeout has to be FIRED off the timer
// the trance armed, or a clock nothing ever reaches would pass.
let now = Date.parse("2026-11-02T20:00:00Z");
Date.now = () => now;
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = (fn, ms = 0) => { pending.push({ fn, ms, live: true, every: true }); return pending.length; };
globalThis.clearInterval = globalThis.clearTimeout;
const live = (ms) => pending.filter((t) => t.live && !t.every && t.ms === ms);
const fire = (ms) => {
	const t = live(ms);
	if (t.length !== 1) throw new Error(`expected one live ${ms}ms timer, found ${t.length}`);
	now += ms;
	t[0].live = false;
	t[0].fn();
};

// 0.5 puts a stretch at exactly its base (30 or 60); a roll at 0 always lands, at 0.999 never.
let rnd = 0.5;
Math.random = () => rnd;

const { session, storage } = await import("./harness-bundle.mjs");
session.installSession();
storage.setFeature("hypnoEnabled", true);

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const phase = () => (session.describeSession().match(/session: (\w+)/) ?? [])[1];
const toHyp = () => wire.filter((m) => m.type === "trigger-status").map((m) => m.text);
const under = () => {
	session.safeword();
	check("setup: under", session.forceTrance(HYP, 60, 60), null);
	local = []; wire = [];
};

// --- 1 and 2: asked, then stays ----------------------------------------------------------------
under();
check("no question before the time is up", session.getPendingExtend(), null);
fire(THIRTY);
// Failure: the trance ended outright, as before v1.2.0.
check("at the end of the stretch she is still under", phase(), "Hypnotized");
check("  and the box is up", session.getPendingExtend() != null, true);
check("  the box counts down a minute", session.getPendingExtend()?.remainingMs, ASK);
check("  she is checked on, with /echs stay", local.some((l) => /Still OK\?/.test(l) && /\/echs stay/.test(l)), true);
// Failure: the old clock wording, which is what made the limit obvious.
check("  no minutes are named to her", local.some((l) => /minute/.test(l)), false);
check("  the hypnotist is told she is checked on", toHyp().some((t) => /Checking in on them/.test(t)), true);
check("  and not how long it has been", toHyp().some((t) => /minute/.test(t)), false);
local = []; wire = [];
session.answerExtend("stay");
check("'stay': still under", phase(), "Hypnotized");
check("  the box is down", session.getPendingExtend(), null);
check("  she is told, without minutes", local.length === 1 && !/minute/.test(local[0]), true);
check("  the hypnotist is told", toHyp().some((t) => /chose to stay under/.test(t)), true);
check("  the minute's countdown is gone", live(ASK).length, 0);
// Failure: the extension did not re-arm the clock, so the trance never ends (or ends at once).
check("  a fresh stretch runs", live(THIRTY).length, 1);
fire(THIRTY);
check("when that is up she is asked again", session.getPendingExtend() != null, true);

// --- 3: no answer wakes her --------------------------------------------------------------------
local = [];
fire(ASK);
// Failure: silence kept her under, which would make staying the default.
check("no answer: the trance ends", phase(), "Idle");
check("  as the timeout, with no minutes named", local.some((l) => /time to come back up/.test(l) && !/minute/.test(l)), true);
check("  the box is down", session.getPendingExtend(), null);
local = [];
session.answerExtend("stay");
check("'/echs stay' afterwards does nothing", phase(), "Idle");
check("  and says nothing is being asked", local.some((l) => /Nothing is asking/.test(l)), true);

// --- 4: 'Wake now' ----------------------------------------------------------------------------
under();
fire(THIRTY);
session.answerExtend("wake");
check("'wake now': the trance ends at once", phase(), "Idle");
check("  and the minute's countdown is gone", live(ASK).length, 0);
// /echs wake while the box is up is the same answer, even too deep to wake herself (depth 60 > 40).
under();
fire(THIRTY);
session.selfWake();
// Failure: "too far under", which would make the box's Wake now and the command disagree.
check("/echs wake on the check-in wakes her at depth 60", phase(), "Idle");

// --- 5: the safeword while the box is up --------------------------------------------------------
under();
fire(THIRTY);
session.safeword();
check("the safeword takes the box down", session.getPendingExtend(), null);
check("  and its countdown", live(ASK).length, 0);

// --- 6: the stretch varies --------------------------------------------------------------------
rnd = 0;
under();
// Failure: a fixed thirty, the clock DW wanted hidden.
check("at the low end a stretch is 25 minutes", live(25 * 60_000).length, 1);
session.safeword();
rnd = 0.999999;
under();
check("at the high end 35", pending.filter((t) => t.live && !t.every && t.ms > 34.9 * 60_000 && t.ms <= 35 * 60_000).length, 1);
session.safeword();
rnd = 0.5;

// --- 7: wake gently -----------------------------------------------------------------------------
const STEP = 45_000; // Deep (60) is four tiers up: 180 s / 4
under();
fire(THIRTY);
local = []; wire = [];
session.answerExtend("gentle");
check("'gently': still under", phase(), "Hypnotized");
check("  rising", session.isRisingGently(), true);
check("  she is told she is drifting up", local.length, 1);
check("  the hypnotist is told it is harder to draw her back", toHyp().some((t) => /wake slowly/.test(t) && /harder/.test(t)), true);
check("  no stretch clock runs while she rises", live(THIRTY).length, 0);
check("  one step is armed", live(STEP).length, 1);
const depthNow = () => Number((session.describeSession().match(/depth=(\d+)/) ?? [])[1]);
fire(STEP);
// Failure: no rise (stuck under), or a jump straight to awake.
check("after one step she is Entranced (59)", [phase(), depthNow()], ["Hypnotized", 59]);
fire(STEP);
fire(STEP);
check("after three, Drifting (19)", depthNow(), 19);
local = []; wire = [];
fire(STEP);
check("after the fourth she is awake", phase(), "Idle");
check("  told she came up in her own time", local.some((l) => /in your own time/.test(l)), true);
check("  the hypnotist is told", toHyp().some((t) => /all the way up/.test(t)), true);
check("  nothing left rising", [session.isRisingGently(), live(STEP).length], [false, 0]);

// /echs wake mid-count wakes her, though she starts too deep to wake herself.
under();
fire(THIRTY);
session.answerExtend("gentle");
session.selfWake();
check("/echs wake mid-count wakes her at depth 60", phase(), "Idle");
// The safeword mid-count.
under();
fire(THIRTY);
session.answerExtend("gentle");
session.safeword();
check("the safeword mid-count ends it", [phase(), live(STEP).length], ["Idle", 0]);

// --- 8: drawn back down ---------------------------------------------------------------------------
// The default ceiling (Entranced) is where one step leaves her (59): a pull-back still works there.
check("the default ceiling is Entranced", storage.getDeepestTier(), "entranced");
under();
fire(THIRTY);
session.answerExtend("gentle");
fire(STEP);
rnd = 0.999;
// Failure: "needs-command", i.e. no chance at all to draw her back in a three-minute count.
check("a miss while rising just fails", session.tryDeepen(HYP).kind, "failed");
check("  and she keeps rising", session.isRisingGently(), true);
now += 61_000; // past the deepen cooldown, which still applies
rnd = 0;
const r = session.tryDeepen(HYP);
rnd = 0.5;
check("a hit draws her back", [r.kind, r.pulledBack], ["deeper", true]);
check("  the count stops", [session.isRisingGently(), live(STEP).length], [false, 0]);
// Failure: no clock after the pull-back, so the trance would never be checked on again.
check("  and a fresh stretch runs", pending.filter((t) => t.live && !t.every && t.ms >= 25 * 60_000 && t.ms <= 35 * 60_000).length, 1);
check("  held where she was, at her ceiling", depthNow(), 59);
session.safeword();
// Below the ceiling, a hit takes her deeper as usual.
storage.setDeepestTier("blank");
under();
fire(THIRTY);
session.answerExtend("gentle");
fire(STEP);
now += 61_000;
rnd = 0;
session.tryDeepen(HYP);
rnd = 0.5;
check("with room below the ceiling she goes deeper than she rose to", depthNow() > 59, true);
session.safeword();

// --- 9: under an Extreme lock a stretch is 60 minutes (DW, 2026-11-05) ---------------------------
const SIXTY = 60 * 60_000;
storage.startExtremeLock("trial", now);
under();
// Failure: the lock changed nothing, so the clock is still thirty.
check("locked: a sixty-minute stretch runs", [live(SIXTY).length, live(THIRTY).length], [1, 0]);
fire(SIXTY);
check("locked: she is checked on at sixty", session.getPendingExtend()?.minutes, 60);
check("  with no minutes named", local.some((l) => /Still OK\?/.test(l) && !/minute/.test(l)), true);
session.answerExtend("stay");
check("locked: 'stay' gives a fresh sixty", live(SIXTY).length, 1);
fire(SIXTY);
fire(ASK);
// Failure: the lock turned silence into a yes.
check("locked: no answer still wakes her", phase(), "Idle");
rnd = 0;
under();
check("locked: the low end is 50", live(50 * 60_000).length, 1);
rnd = 0.5;
session.safeword();
check("locked: the safeword still ends it", phase(), "Idle");
storage.clearExtremeLock();
under();
check("unlocked: thirty again", [live(THIRTY).length, live(SIXTY).length], [1, 0]);

session.safeword();
console.log(`extend: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
