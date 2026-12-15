// The v0.97.0 induction overhaul (trust.md §12, DW 2026-09-27).
//
// DW: "Right now I think the Roll makes to much of a difference." The roll now only decides whether
// an induction lands. How deep comes from trust x0.5 + the relationship's depth floor x0.5 + skill
// x0.2 + arousal x0.15 + her stance (Agree +20, Fight -20), with a 2d10 - 11 spread, never under
// max(relationship floor, trust x0.5) unless she fights. Earned depth is the same without skill and
// arousal. A landing at 0 or less slips away and counts as a miss. Beside it: auto-stance, the
// "when I'm away" rule, and toy mode. Every block states what failure looks like.
const HYP = 246108, REI = 999;

// BC's own whitelist and blacklist, which toy mode reads as trigger scope does (v0.97.3).
let whitelist = [], blacklist = [];
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	HasOnWhitelist: (C) => whitelist.includes(C.MemberNumber),
	HasOnBlacklist: (C) => blacklist.includes(C.MemberNumber),
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Eri" }, { MemberNumber: REI, Name: "Rei" }];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
/** Every hidden message this client sends, as JSON, so nothing about her stance can hide in one. */
let wire = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") wire.push(JSON.stringify(data)); };
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
globalThis.CharacterSetActivePose = () => {};

let clock = 1_000_000;
Date.now = () => clock;
const pending = [];
globalThis.setTimeout = (fn, ms) => pending.push({ fn, ms });
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].fn = null; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
/** End the open induction window. Its length is her setting since v1.6.0, so it is matched to that:
 * a window of any other length would mean the setting was not used. */
let windowSeconds = 60;
const windowOpen = () => pending.some((t) => t.fn && t.ms === windowSeconds * 1000);
const runRoll = () => {
	for (let i = pending.length - 1; i >= 0; i--) {
		if (pending[i].fn && pending[i].ms === windowSeconds * 1000) { const fn = pending[i].fn; pending[i].fn = null; fn(); return; }
	}
	throw new Error("no induction window open");
};

const { session, messaging, storage, depth, away } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

storage.setFeature("hypnoEnabled", true);
storage.setFeature("tranceCannotMove", false);
const incoming = (from, message) =>
	messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const attempt = (from = HYP, skill) => incoming(from, { type: "session-attempt", hypnotistName: from === HYP ? "Eri" : "Rei", ...(skill ? { skill } : {}) });
const phase = () => (session.describeSession().match(/session: (\w+)/) ?? [])[1];
const choice = () => (session.describeSession().match(/choice=(\w+)/) ?? [])[1] ?? null;
const attempts = () => (session.describeSession().match(/attempts=(\d+)/) ?? [])[1] ?? "0";
const boxUp = () => session.getPendingPrompt() !== null;
const seq = (...v) => { let i = 0; Math.random = () => v[Math.min(i++, v.length - 1)]; };
const LOWEST = () => seq(0, 0, 0); // the roll lands, and 2d10 is 2: a spread of -9
const HIGHEST = () => seq(0, 0.99, 0.99); // lands, and 2d10 is 20: +9
const reset = ({ trust = 0, relation = null } = {}) => {
	session.safeword();
	clock += 20 * 60_000;
	away.noteActivity();
	said = [];
	wire = [];
	storage.setTrustValue(HYP, "Eri", trust);
	storage.setTrustValue(REI, "Rei", 0);
	storage.setExperienceValue(0);
	storage.setRelationshipOverride(HYP, relation);
	storage.setRelationshipOverride(REI, null);
	Player.ArousalSettings.Progress = 0;
};
/** A real induction: attempt, answer, roll. */
const induce = (stance, rolls, opts) => {
	reset(opts);
	attempt();
	session.answerPrompt(stance);
	rolls();
	runRoll();
};

// --- the depth sums ------------------------------------------------------------------------------------
// Failure: a weight wrong, the relationship not halved into the base, or the floor not cleared by Fight.
reset();
check("stranger, Agree: 20, never under 25 (v1.56.0), earned not held up", session.depthBases(HYP, "agree"), { full: 20, earned: 20, floor: 25, earnedFloor: 0 });
check("  Ignore: 0", session.depthBases(HYP, "ignore"), { full: 0, earned: 0, floor: 15, earnedFloor: 0 });
check("  Fight: -20", session.depthBases(HYP, "fight"), { full: -20, earned: -20, floor: 5, earnedFloor: 0 });
reset({ trust: 50 });
check("trust 50, Agree: 25 + 20, floor 25", session.depthBases(HYP, "agree"), { full: 45, earned: 45, floor: 25, earnedFloor: 25 });
check("  Fight: 25 - 20, and only Fight's least under it", session.depthBases(HYP, "fight"), { full: 5, earned: 5, floor: 5, earnedFloor: 0 });
reset({ relation: "lover" });
check("a lover: 40 x 0.5 in the base, 40 under it", session.depthBases(HYP, "ignore"), { full: 20, earned: 20, floor: 40, earnedFloor: 40 });
reset({ relation: "owner" });
check("an owner, Agree: 30 + 20, 60 under it", session.depthBases(HYP, "agree"), { full: 50, earned: 50, floor: 60, earnedFloor: 60 });
reset();
Player.ArousalSettings.Progress = 100;
check("a full meter: +15 to full, nothing to earned", session.depthBases(HYP, "agree"), { full: 35, earned: 20, floor: 25, earnedFloor: 0 });
Player.ArousalSettings.Active = "Manual";
check("  the meter off: nothing", session.depthBases(HYP, "agree").full, 20);
Player.ArousalSettings.Active = "Hybrid";

// --- landing through a real induction ------------------------------------------------------------------
// Failure: depth from the roll again, the spread outside -9..+9, earned above full, or the floor ignored.
induce("agree", LOWEST, { trust: 50 });
check("trust 50, Agree, the lowest spread: 45 - 9 = 36", [phase(), depth.currentDepth(), depth.currentDepthEarned()], ["Hypnotized", 36, 36]);
induce("agree", HIGHEST, { trust: 50 });
check("  the highest: 45 + 9 = 54", depth.currentDepth(), 54);
induce("ignore", LOWEST, { trust: 50 });
check("Ignore at the lowest spread is held up by trust: floor 25", depth.currentDepth(), 25);
// v0.97.1: the trust floor is rounded. Trust is rarely whole (62.7 here, half of it 31.35), and the
// floor used to become the depth unrounded. Failure: a fractional depth.
induce("ignore", LOWEST, { trust: 62.7 });
check("the trust floor is a whole number: 62.7 x 0.5 → 31", [depth.currentDepth(), depth.currentDepthEarned()], [31, 31]);
induce("agree", LOWEST, { relation: "owner" });
check("an owner never lands under 60", depth.currentDepth(), 60);
reset({ trust: 50 });
Player.ArousalSettings.Progress = 100;
attempt();
session.answerPrompt("agree");
LOWEST();
runRoll();
check("aroused: full 36 + 15, earned stays 36", [depth.currentDepth(), depth.currentDepthEarned()], [51, 36]);
reset({ trust: 50 });
storage.setSkillHonour("capped");
attempt(HYP, 100);
session.answerPrompt("agree");
LOWEST();
runRoll();
check("skilled (30 honoured): full +6, earned stays 36", [depth.currentDepth(), depth.currentDepthEarned()], [42, 36]);
storage.setSkillHonour("floored");

// --- it never slips away (v1.56.0, Part A) --------------------------------------------------------------
// Failure: a roll that landed told as a miss, or her earned depth lifted by the new least.
for (const [stance, least] of [["agree", 25], ["ignore", 15], ["fight", 5]]) {
	induce(stance, LOWEST);
	check(`a stranger, ${stance}, the lowest spread: lands at ${least}`, [phase(), depth.currentDepth()], ["Hypnotized", least]);
	check("  and nothing about slipping away", said.some((s) => /slips away/.test(s)), false);
}
check("  earned depth gets none of that", depth.currentDepthEarned(), 0);

// --- the landing chance ----------------------------------------------------------------------------------
// The numbers DW signed off in job14.md (Part A, 2026-12-14), as [Agree, Ignore, Fight].
// Failure: a step at the wrong trust, a relationship not counting, or experience the wrong way round.
const chances = () => ["agree", "ignore", "fight"].map((c) => session.inductionChance(HYP, c));
const practised = (n) => { storage.setExperienceValue(0); storage.addExperience(n); };
reset();
check("a stranger: 65 / 35 / 5", chances(), [65, 35, 5]);
for (const [trust, want] of [[24, [65, 35, 5]], [25, [80, 50, 20]], [49, [80, 50, 20]], [50, [95, 70, 40]], [74, [95, 70, 40]], [75, [95, 90, 60]], [99, [95, 90, 60]]]) {
	reset({ trust });
	// Trust is worked out from a count, so it can come back a hair under what was asked.
	storage.setTrustValue(HYP, "Eri", trust + 0.001);
	check(`trust ${trust}`, chances(), want);
}
for (const [relation, want] of [["friend", [80, 50, 20]], ["lover", [95, 70, 40]], ["owner", [95, 90, 60]]]) {
	reset({ relation });
	check(`a ${relation} with no trust built`, chances(), want);
}
reset({ trust: 40 });
practised(16);
check("trust 40 and some practice: 85 / 50 / 15", chances(), [85, 50, 15]);
for (const [n, worth] of [[4, 0], [5, 3], [15, 5], [30, 10], [50, 15], [60, 20]]) {
	reset({ trust: 30 });
	const plain = session.inductionChance(HYP, "fight");
	practised(n);
	check(`practice of ${n}: Agree +${worth}, Fight -${worth}`, [session.inductionChance(HYP, "agree") - 80, plain - session.inductionChance(HYP, "fight")], [Math.min(15, worth), Math.min(15, worth)]);
}
reset();
Player.ArousalSettings.Progress = 100;
check("a full meter adds a quarter: Ignore 60", session.inductionChance(HYP, "ignore"), 60);
storage.setChemicalStrength("arousal", "low");
check("  Low: half of that", session.inductionChance(HYP, "ignore"), 47.5);
storage.setChemicalStrength("arousal", "high");
check("  High: half again", session.inductionChance(HYP, "ignore"), 72.5);
storage.setChemicalStrength("arousal", "off");
check("  Off: nothing", session.inductionChance(HYP, "ignore"), 35);
storage.setChemicalScope("arousal");
Player.ArousalSettings.Progress = 0;

// --- /hypno chance --------------------------------------------------------------------------------------
reset({ trust: 50 });
check("/hypno chance says where each answer would land", session.describeChances(HYP).some((l) => /agree .*lands 36–54 \(earned 36–54\)/.test(l)), true);
check("  and Fight's least", session.describeChances(HYP).some((l) => /fight .*lands 5–14 \(earned 0–14\)/.test(l)), true);

// --- auto-stance -------------------------------------------------------------------------------------------
// Failure: the box still shows, the wrong stance, the hypnotist told which, or no way to change it.
reset();
storage.setDefaultStance("agree");
attempt();
check("auto-Agree: no box, straight into the window", [boxUp(), phase(), choice()], [false, "InductionInProgress", "agree"]);
check("  she is told, privately", said.some((s) => /go along with it, as you set yourself to/.test(s)), true);
check("  the hypnotist is never told her answer", wire.some((w) => /agree|fight|ignore/i.test(w)), false);
session.answerPrompt("fight");
check("  she can change it before the roll", choice(), "fight");
reset();
storage.setDefaultStance("fight");
attempt();
check("auto-Fight", choice(), "fight");
storage.setDefaultStance("prompt");
reset();
attempt();
check("Ask me: the box, as before", [boxUp(), phase()], [true, "AttemptMade"]);

// --- when she is away ---------------------------------------------------------------------------------------
// Failure: an unattended subject answered for, the refusal not said to either side, or a setting ignored.
reset();
storage.setDefaultStance("agree");
clock += 10 * 60_000; // ten minutes, no key, click or touch
check("ten minutes idle is away", away.isAway(), true);
attempt();
check("away, and set to Refuse (the default): turned away", phase(), "Idle");
check("  the hypnotist is told why", wire.some((w) => /away from the keyboard/.test(w)), true);
check("  and she is told who tried", said.some((s) => /Eri tried to hypnotize you while you were away/.test(s)), true);
storage.setAwayStance("ignore");
attempt();
check("away, set to Ignore: it goes ahead as Ignore", [phase(), choice()], ["InductionInProgress", "ignore"]);
reset();
storage.setAwayStance("keep");
clock += 10 * 60_000;
attempt();
check("away, set to Keep: her own answer", choice(), "agree");
reset();
storage.setAwayStance("refuse");
storage.setDefaultStance("prompt");
clock += 10 * 60_000;
attempt();
check("Ask me while away: the box, as before (the away rule is for automatic answers)", boxUp(), true);
reset();
away.noteActivity();
check("any input and she is back", away.isAway(), false);

// --- toy mode -------------------------------------------------------------------------------------------------
// Failure: toy mode for someone outside her choice, a roll, a cooldown, earned depth held back,
// or a depth past her ceiling.
reset();
storage.setToyMode(true);
attempt();
check("toy mode is for Owner and Lovers by default: a stranger gets the box", boxUp(), true);
reset({ relation: "lover" });
attempt();
// v1.6.0 (DW, from script_test B.1): toy mode runs the induction window like anyone. Failure: it
// lands at once, which is what let the hypnotist tell it was toy mode.
check("a lover: no box, and an induction runs first", [phase(), boxUp(), session.isHypnotized()], ["InductionInProgress", false, false]);
check("  her own 60 seconds", windowOpen(), true);
check("  she is told when she goes under, and that the safeword stops it", said.some((s) => /toy mode\. You go under in 60 seconds\. \/echs safeword stops it/.test(s)), true);
said = [];
session.answerPrompt("fight");
// Rule 5: fighting changes nothing in toy mode, so she must not be told it does.
check("  fighting mid-window: told it takes her anyway", said.some((s) => /takes you whatever you do/.test(s)), true);
check("  and nothing else said", said.some((s) => /brace against it/.test(s)), false);
runRoll();
check("  when it ends: under, no roll", [phase(), boxUp()], ["Hypnotized", false]);
check("  to the top of her ceiling (Entranced), full and earned", [depth.currentDepth(), depth.currentDepthEarned()], [59, 59]);
check("  no attempt spent", attempts(), "0");
check("  she is told it was toy mode", said.some((s) => /toy mode/.test(s)), true);
storage.setDeepestTier("blank");
reset({ relation: "lover" });
attempt();
runRoll();
check("a Blank ceiling lands at 95, the landing cap", depth.currentDepth(), 95);
storage.setDeepestTier("never");
reset({ relation: "lover" });
Math.random = () => 0;
attempt();
runRoll();
check("'Never deeper': a sure Agree, 20 + 20 - 9, held at 40", depth.currentDepth(), 40);
storage.setDeepestTier("entranced");
// No cooldown: spend both tries with it off, then turn it on.
storage.setToyMode(false);
reset({ relation: "lover" });
Math.random = () => 0.99;
attempt();
session.answerPrompt("ignore");
runRoll();
incoming(HYP, { type: "session-continue" });
runRoll();
check("two misses: cooling down", phase(), "CooldownRequired");
storage.setToyMode(true);
attempt();
check("  toy mode ignores the cooldown", phase(), "InductionInProgress");
runRoll();
check("  and lands", phase(), "Hypnotized");
storage.setToyScope("owner");
reset({ relation: "lover" });
attempt();
check("for my owner only: a lover gets the box", boxUp(), true);
// The Triggers tab's ladder (v0.97.3). Failure: BC's whitelist or blacklist ignored.
storage.setToyScope("whitelist");
reset();
attempt(REI);
check("Owner, Lovers and whitelist: a stranger not on it gets the box", boxUp(), true);
whitelist = [REI];
reset();
attempt(REI);
runRoll();
check("  on her whitelist: under, no box", phase(), "Hypnotized");
whitelist = [];
storage.setToyScope("notblack");
blacklist = [REI];
reset();
attempt(REI);
check("everyone except blacklist: blacklisted gets the box", boxUp(), true);
blacklist = [];
reset();
attempt(REI);
runRoll();
check("  anyone else: under, no box", phase(), "Hypnotized");
storage.setToyScope("everyone");
reset();
attempt(REI);
runRoll();
check("everyone, no exceptions: a stranger too", phase(), "Hypnotized");
check("/echs chance says so", session.describeChances(REI).some((l) => /toy mode: on for everyone, no exceptions — they would put you under, no roll, after your 60s induction/.test(l)), true);
reset();
clock += 10 * 60_000;
attempt(REI);
check("away, set to Refuse: toy mode turns them away too", phase(), "Idle");
storage.setAwayStance("ignore");
attempt(REI);
check("away, set to Ignore: no toy mode, an ordinary Ignore", [phase(), choice()], ["InductionInProgress", "ignore"]);
storage.setAwayStance("refuse");
reset();
attempt(REI);
runRoll();
session.safeword();
check("the safeword ends a toy-mode trance", [session.isHypnotized(), depth.currentDepth()], [false, 0]);
// Rule 2. Failure: the safeword said mid-window, and she goes under anyway when it would have ended.
reset();
attempt(REI);
const waiting = pending.filter((t) => t.fn && t.ms === 60_000).at(-1);
session.safeword();
if (waiting?.fn) waiting.fn();
check("the safeword mid-window: she never goes under", [session.isHypnotized(), depth.currentDepth()], [false, 0]);

// --- her induction time (v1.6.0, DW 2026-11-08) --------------------------------------------------------------
// Failure: a window of any length but hers, a value outside 10-60, or the hypnotist's countdown
// still starting from a minute.
check("induction time defaults to 60", storage.getInductionSeconds(), 60);
check("  steps 60, 45, 30, 20, 10, then back to 60", [60, 45, 30, 20, 10].map((v) => storage.nextInductionSeconds(v)), [45, 30, 20, 10, 60]);
check("  clamped into 10-60", [storage.setInductionSeconds(5), storage.setInductionSeconds(90), storage.setInductionSeconds(30)], [10, 60, 30]);
windowSeconds = 30;
reset();
attempt(REI);
check("toy mode at 30: a 30 second window", windowOpen(), true);
check("  /echs chance says 30", session.describeChances(REI).some((l) => /after your 30s induction/.test(l)), true);
runRoll();
check("  then under", phase(), "Hypnotized");
storage.setToyMode(false);
reset();
wire = [];
attempt(REI);
session.answerPrompt("agree");
check("an ordinary induction at 30: a 30 second window", windowOpen(), true);
const shown = wire.map((w) => JSON.parse(w)).map((d) => d.Dictionary?.[0]?.message).filter((m) => m && m.windowRemaining > 0).at(-1);
check("  the hypnotist's countdown starts at 30", shown?.windowRemaining, 30_000);
clock += 12_000;
wire = [];
session.answerPrompt("fight");
incoming(REI, { type: "session-query" });
const later = wire.map((w) => JSON.parse(w)).map((d) => d.Dictionary?.[0]?.message).filter((m) => m && m.windowRemaining > 0).at(-1);
// Failure: every update restarts the hypnotist's countdown at the full length.
check("  12 seconds on, it shows 18 left", later?.windowRemaining ?? "no update sent", 18_000);
runRoll();
storage.setInductionSeconds(60);
windowSeconds = 60;
storage.setToyMode(true);
storage.setToyMode(false);
storage.setToyScope("lovers");

console.log(`induction: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
