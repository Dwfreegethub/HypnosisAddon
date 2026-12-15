// Fractionation, v1.42.0 (DW 2026-12-11, job13.md).
//
// Woken by her hypnotist (or Wake gently all the way up) and put back under by the same hypnotist
// within 5 minutes, by induction or drop trigger: each cycle takes hold harder. Three cycles: roll
// +12/+20/+24, landing +6/+10/+12 (full depth, never past her "sink deeper" limit), fighting out
// -10/-17/-20, window 75%/60%/50%. Toy mode gets the window and the fight. Her own wake, other
// hypnotists, 5 minutes and the safeword break the chain. Her setting, default on. Every block
// states what failure looks like.
const HYP = 246108, REI = 999;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	HasOnWhitelist: () => false, HasOnBlacklist: () => false, GetPronouns: () => "SheHer",
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Eri" }, { MemberNumber: REI, Name: "Rei" }];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let wire = [];
globalThis.ServerSend = (_t, data) => { const m = data?.Dictionary?.[0]?.message; if (data?.Type === "Hidden" && m) wire.push(m); };
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};

let clock = 1_000_000;
Date.now = () => clock;
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const liveMs = (ms) => pending.filter((t) => t.live && t.ms === ms);
/** End the open induction window, of exactly this many seconds. Failure: a window of another length. */
const runWindow = (seconds) => {
	const t = liveMs(seconds * 1000).at(-1);
	if (!t) throw new Error(`no ${seconds}s induction window open`);
	t.live = false;
	t.fn();
};

const { session, messaging, storage, depth, away, fraction } = await import("./harness-bundle.mjs");
session.installSession();
storage.setFeature("hypnoEnabled", true);
storage.setFeature("tranceCannotMove", false);

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const incoming = (from, message) =>
	messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const attempt = (from = HYP) => incoming(from, { type: "session-attempt", hypnotistName: from === HYP ? "Eri" : "Rei" });
const phase = () => (session.describeSession().match(/session: (\w+)/) ?? [])[1];
const seq = (...v) => { let i = 0; Math.random = () => v[Math.min(i++, v.length - 1)]; };
const herLine = () => said.some((s) => s.includes(fraction.FRACTION_HER_LINE));
const hypLine = () => wire.some((m) => m.type === "trigger-status" && m.text === fraction.FRACTION_HYPNOTIST_LINE);
const quiet = () => { said = []; wire = []; };
const reset = () => {
	session.safeword();
	clock += 20 * 60_000;
	away.noteActivity();
	quiet();
	storage.setTrustValue(HYP, "Eri", 0);
	storage.setTrustValue(REI, "Rei", 0);
	storage.setExperienceValue(0);
	storage.setRelationshipOverride(HYP, null);
	storage.setRelationshipOverride(REI, null);
	storage.setToyMode(false);
	storage.setDeepestTier("entranced");
	storage.setFractionation("on");
	trust = 0;
};
/** An Agree induction by `who` that lands (roll 0), 2d10 = 12 (spread +1): a stranger lands at 25,
 * Part A's least for Agree (21 before it, which is still her earned depth). */
let trust = 0;
const induce = (seconds = 60, who = HYP) => {
	// A landing adds trust, which would deepen the next one by itself: held still here.
	storage.setTrustValue(HYP, "Eri", trust);
	storage.setTrustValue(REI, "Rei", 0);
	storage.setExperienceValue(0);
	attempt(who);
	session.answerPrompt("agree");
	quiet();
	seq(0, 0.55, 0.55);
	runWindow(seconds);
};

check("on by default", storage.getFractionation(), "on");

// --- a first trance is not a cycle ---------------------------------------------------------------
// Failure: a bonus with no wake before it.
reset();
induce();
check("first trance: an ordinary landing", [phase(), depth.currentDepth()], ["Hypnotized", 25]);
check("  nothing said about it", [herLine(), hypLine()], [false, false]);
check("  no harder fight", fraction.fractionFightPenalty(), 0);

// --- three cycles ----------------------------------------------------------------------------------
// Failure: the window, the landing or the fight not moving, or moving past the third cycle.
const cycle = (seconds, landsAt, penalty, label) => {
	session.wakeByHypnotist(HYP);
	check(`${label}: woken by the hypnotist`, phase(), "Idle");
	clock += 60_000;
	induce(seconds);
	check(`  a ${seconds}s window, lands at ${landsAt}`, [phase(), depth.currentDepth()], ["Hypnotized", landsAt]);
	check("  earned depth does not move", depth.currentDepthEarned(), 21);
	check("  she feels it", herLine(), true);
	check("  the hypnotist is told, in words", hypLine(), true);
	check("  no number in either line", /\d/.test(fraction.FRACTION_HER_LINE + fraction.FRACTION_HYPNOTIST_LINE), false);
	check(`  fighting out ${penalty} harder`, fraction.fractionFightPenalty(), penalty);
};
cycle(45, 31, 10, "cycle 1");
cycle(36, 35, 17, "cycle 2");
cycle(30, 37, 20, "cycle 3");
cycle(30, 37, 20, "a fourth adds nothing more");

// The fight, in her real chance. Failure: the penalty computed but never used.
storage.setFractionation("off");
const free = session.surfaceChance(HYP);
storage.setFractionation("on");
check("her chance to fight up is 20 lower at cycle 3", Math.round((free - session.surfaceChance(HYP)) * 10) / 10, 20);

// --- the roll ------------------------------------------------------------------------------------------
// Failure: the bonus only moves depth, never whether it lands.
reset();
induce();
const base = session.inductionChance(HYP, "agree");
session.wakeByHypnotist(HYP);
attempt();
session.answerPrompt("agree");
seq((base + 6) / 100, 0.55, 0.55);
runWindow(45);
check("a roll 6 over her chance lands on cycle 1 (+12)", phase(), "Hypnotized");
reset();
attempt();
session.answerPrompt("agree");
seq((base + 6) / 100, 0.55, 0.55);
runWindow(60);
check("  and misses with no chain", phase(), "AttemptFailed");

// --- what breaks the chain --------------------------------------------------------------------------
// Failure: any of these still shortens the next window.
reset();
induce();
session.wakeByHypnotist(HYP);
clock += 5 * 60_000 + 1000;
induce(60);
check("more than 5 minutes: an ordinary induction", [phase(), herLine()], ["Hypnotized", false]);

reset();
induce();
session.wakeByHypnotist(HYP);
session.safeword();
induce(60);
check("the safeword ends it", [phase(), herLine()], ["Hypnotized", false]);

reset();
induce();
session.wakeByHypnotist(HYP);
storage.setFractionation("off");
induce(60);
check("her setting off: ordinary", [phase(), depth.currentDepth(), herLine()], ["Hypnotized", 25, false]);
check("  and no harder fight", fraction.fractionFightPenalty(), 0);

reset();
induce();
session.wakeByHypnotist(HYP);
induce(60, REI);
check("another hypnotist's trance is ordinary", [phase(), herLine()], ["Hypnotized", false]);
session.wakeByHypnotist(REI);
induce(45, REI);
check("  and starts their own chain", herLine(), true);

reset();
induce();
session.wakeByHypnotist(HYP);
induce(60, REI);
session.safeword();
clock += 60_000;
induce(60);
check("  which ended the first hypnotist's", herLine(), false);

reset();
induce();
session.selfWake();
check("she woke herself", phase(), "Idle");
induce(60);
check("  her own wake starts no chain", herLine(), false);

// --- the ceiling ----------------------------------------------------------------------------------
// Failure: a cycle past her "sink deeper" limit. (That limit caps deepening; an ordinary landing
// can already go past it, and a cycle never pulls one back.)
reset();
trust = 70;
induce();
const high = depth.currentDepth();
check("setup: trust 70 lands at 56", high, 56);
session.wakeByHypnotist(HYP);
induce(45);
check("near her limit, a cycle stops at its top (59), not 62", depth.currentDepth(), 59);
storage.setRelationshipOverride(HYP, "owner");
trust = 100;
session.wakeByHypnotist(HYP);
induce(36);
const past = depth.currentDepth();
check("  a landing already past her limit stays where it landed", past > 59, true);
storage.setRelationshipOverride(HYP, null);
trust = 70;
storage.setDeepestTier("never");
session.wakeByHypnotist(HYP);
induce(30);
check("'Never deeper': no landing bonus", depth.currentDepth(), high);
check("  but it still takes her faster, and is harder to fight", fraction.fractionFightPenalty(), 20);

// --- toy mode -------------------------------------------------------------------------------------
// Failure: toy mode left out (DW: "Deeper + harder to fight").
reset();
storage.setToyMode(true);
storage.setRelationshipOverride(HYP, "lover");
attempt();
runWindow(60);
check("toy mode lands at her limit", depth.currentDepth(), 59);
session.wakeByHypnotist(HYP);
quiet();
attempt();
check("  re-dropped: told the shorter time", said.some((s) => /You go under in 45 seconds/.test(s)), true);
runWindow(45);
check("  a 45s window, at her limit still", [phase(), depth.currentDepth()], ["Hypnotized", 59]);
check("  she feels it, and it is harder to fight", [herLine(), fraction.fractionFightPenalty()], [true, 10]);

// --- a drop trigger counts --------------------------------------------------------------------------
reset();
induce();
session.wakeByHypnotist(HYP);
quiet();
check("a drop trigger within the window", session.dropIntoTrance(HYP, 30, 30), null);
check("  lands 6 deeper, earned unmoved", [depth.currentDepth(), depth.currentDepthEarned()], [36, 30]);
check("  and is felt", [herLine(), hypLine()], [true, true]);

// --- Wake gently opens a chain too ------------------------------------------------------------------
// Failure: only the spoken wake counts (DW: "Let's add gentle").
reset();
induce();
const stretch = pending.filter((t) => t.live && t.ms >= 25 * 60_000 && t.ms <= 35 * 60_000).at(-1);
clock += stretch.ms;
stretch.live = false;
stretch.fn();
session.answerExtend("gentle");
for (let i = 0; i < 6 && phase() === "Hypnotized"; i++) {
	const step = pending.filter((t) => t.live && t.ms > 1000 && t.ms < 180_001 && t.ms !== 60_000).at(-1);
	clock += step.ms;
	step.live = false;
	step.fn();
}
check("Wake gently brought her all the way up", phase(), "Idle");
induce(45);
check("  and the next drop is a cycle", herLine(), true);

console.log(`fractionation: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
