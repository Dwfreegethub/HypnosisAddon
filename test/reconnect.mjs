// The effects and recovery review (v1.62.1): what a reload in the middle of a trance does when she does
// not come back to exactly what she left. Each page is a fresh copy of the bundle, as in relog.mjs;
// only localStorage and her item's effects carry over. Failure modes are named on each group.
const HYP = 246108, OTHER = 999, MIN = 60_000;
const KEY = "HypnosisAddon_Session_1";
const emoticon = () => ({ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } });
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, Appearance: [emoticon()] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
const ivy = { MemberNumber: HYP, Name: "Ivy" }, pia = { MemberNumber: OTHER, Name: "Pia" };
globalThis.ChatRoomData = { Name: "Den" };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem(k, v) { store[k] = v; }, removeItem(k) { delete store[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
const sent = [];
globalThis.ServerSend = (type, data) => sent.push(data);
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = (C, p) => { C.ActivePose = p ? [p] : []; };
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.AssetGet = () => null;
globalThis.CharacterLoadSimple = () => ({ Appearance: [], IsPlayer: () => false });
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(m);
const handlers = [];
globalThis.ChatRoomRegisterMessageHandler = (h) => handlers.push(h);

let now = Date.parse("2026-12-16T20:00:00Z");
Date.now = () => now;
Math.random = () => 0.3;
let timers = [];
const arm = (every) => (fn, ms = 0) => { timers.push({ fn, ms, at: now + ms, live: true, every }); return timers.length; };
globalThis.setTimeout = arm(false);
globalThis.setInterval = arm(true);
globalThis.clearTimeout = globalThis.clearInterval = (id) => { if (typeof id === "number" && timers[id - 1]) timers[id - 1].live = false; };
const advance = (ms) => {
	const end = now + ms;
	for (;;) {
		const t = timers.filter((x) => x.live && x.at <= end).sort((a, b) => a.at - b.at)[0];
		if (!t) break;
		now = Math.max(now, t.at);
		if (t.every) t.at += Math.max(t.ms, 50);
		else t.live = false;
		t.fn();
	}
	now = end;
};

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

let n = 0;
/** A new page. The old one's timers die with it. */
const page = async () => {
	timers.forEach((t) => (t.live = false));
	timers = [];
	said = [];
	const m = await import(`./harness-bundle.mjs?reconnect=${++n}`);
	m.storage.setLastingFor("everyone");
	for (const k of ["hypnoEnabled", "movementRestriction", "speechRestriction", "hearingControl", "sightControl", "forcedSpeech", "forgetControl", "triggerControl", "carryForward"]) m.storage.setFeature(k, true);
	return m;
};
const fresh = async () => {
	delete store[KEY];
	Player.Appearance = [emoticon()];
	Player.ActivePose = [];
	globalThis.ChatRoomCharacter = [Player, ivy, pia];
	return page();
};
/** Write down a trance of Ivy's with whatever is on her now, then come back `awayMs` later. */
const reload = async (m, awayMs, over = {}) => {
	m.recovery.persist({
		...m.recovery.snapshotLocalState(), sessionLive: true, hypnotistId: HYP, hypnotistName: "Ivy", depth: 80, depthEarned: 80,
		sessionEndsAt: now + 20 * MIN, applied: [], carried: [], carriedUntil: 0, carrierId: null, carrierName: "", triggers: [], ...over,
	});
	now += awayMs;
	const next = await page();
	next.session.installSession();
	return next;
};
const word = (actions) => ({ phrase: "rosebud", key: "rosebud", installedBy: HYP, installerName: "Ivy", actions, plantedDepth: 90, strength: 90, installedAt: now, lastReinforced: now });
const under = (m) => (m.session.isHypnotized() ? Number(m.session.describeSession().match(/hypnotist=(\d+)/)?.[1]) : null);
const piaTries = (m) => {
	m.storage.setRelationshipOverride(OTHER, "owner");
	m.storage.setFeature("tranceCannotMove", true);
	m.messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: OTHER, Dictionary: [{ message: { type: "session-attempt", hypnotistName: "Pia" } }] });
	m.session.answerPrompt("agree");
};
let m;

// --- what used to be lost ---------------------------------------------------------------------------
m = await fresh();
m.effects.setSight(2);
m.effects.setWalkingTrance(true);
m.effects.applyEffect("Freeze");
m.effects.setHoldFully(true);
m.mustSay.requireSay(HYP, "I obey", 3);
m.forget.startForget(HYP, now);
const readout = m.recovery.describeCurrentState().join("\n");
check("the readout has sight and the full hold", [/ON  cannot see \(very dark\)/.test(readout), /ON  frozen \(no one else can move you\)/.test(readout)], [true, true]);
m = await reload(m, MIN);
check("back under", under(m), HYP);
check("  sight, walking, the full hold", [m.effects.getSight(), m.effects.isWalkingTrance(), m.effects.isHeldFully()], [2, true, true]);
check("  the words, with the count left", m.mustSay.currentMustSay(), { text: "I obey", left: 3, from: HYP });
check("  and the forgetting still waits for the wake", m.forget.isForgetPending(), true);
m.session.safeword();
check("the safeword takes all of it", [m.effects.getSight(), m.effects.isWalkingTrance(), m.effects.isHeldFully(), m.mustSay.currentMustSay(), m.forget.isForgetPending(), m.effects.heldByUs("Freeze")], [0, false, false, null, false, false]);
// Unticked while away: not put back.
m = await fresh();
m.effects.setSight(3);
m.mustSay.requireSay(HYP, "yes", 1);
m.recovery.persist({ ...m.recovery.snapshotLocalState(), sessionLive: true, hypnotistId: HYP, hypnotistName: "Ivy", depth: 80, depthEarned: 80, sessionEndsAt: now + 20 * MIN, applied: [], carried: [], carriedUntil: 0, carrierId: null, carrierName: "", triggers: [] });
m = await page();
m.storage.setFeature("sightControl", false);
m.storage.setFeature("forcedSpeech", false);
m.session.installSession();
check("unticked while away: neither comes back", [under(m), m.effects.getSight(), m.mustSay.currentMustSay()], [HYP, 0, null]);

// --- nobody comes back ------------------------------------------------------------------------------
// Failure: something left on her with no trance and no clock (pet speech was).
m = await fresh();
m.pet.applyPet("cat", "only");
m.effects.setSight(3);
m.mustSay.requireSay(HYP, "yes", 1);
m.effects.applyEffect("Freeze");
ChatRoomCharacter = [Player, pia];
m = await reload(m, MIN);
check("waiting, and still held", [m.recovery.isWaitingForHypnotist(), m.pet.currentPet()?.animal, m.effects.getSight()], [true, "cat", 3]);
advance(6 * MIN);
check("the wait runs out: nothing is left on her", [m.recovery.isWaitingForHypnotist(), m.recovery.describeCurrentState()[0]], [false, "Nothing is holding you right now."]);
check("  and nothing is saved", store[KEY], undefined);

// --- a second reload during the wait ------------------------------------------------------------------
// Failure: a save in that time wrote "no trance", and the second reload found nothing.
m = await fresh();
m.effects.setSpeechBlocked(true);
ChatRoomCharacter = [Player, pia];
m = await reload(m, MIN);
m.session.saveForReconnect();
const kept = JSON.parse(store[KEY]);
check("a save while waiting keeps the trance and its five minutes", [kept.sessionLive, kept.hypnotistId, kept.depth, now - kept.savedAt], [true, HYP, 80, MIN]);
now += MIN;
ChatRoomCharacter = [Player, ivy, pia];
m = await page();
m.session.installSession();
check("  a second reload finds it", [under(m), m.effects.isSpeechBlocked()], [HYP, true]);

// --- someone else during the wait ---------------------------------------------------------------------
// Failure: Ivy's return took over Pia's trance, or the end of the wait stripped it.
for (const back of [true, false]) {
	const how = back ? "Ivy returns" : "Ivy never returns";
	m = await fresh();
	m.effects.setSight(3);
	ChatRoomCharacter = [Player, pia];
	m = await reload(m, MIN);
	piaTries(m);
	advance(70_000);
	check(`${how}: Pia has her, and the old wait is over`, [under(m), m.recovery.isWaitingForHypnotist()], [OTHER, false]);
	check("  what Ivy left on her is gone, Pia's own freeze is on", [m.effects.getSight(), m.effects.heldByUs("Freeze")], [0, true]);
	if (back) ChatRoomCharacter.push(ivy);
	advance(5 * MIN);
	check("  and it stays Pia's", [under(m), m.effects.heldByUs("Freeze")], [OTHER, true]);
}
// Ivy is back while Pia is still trying: the trance she is in wins, and Pia is told.
m = await fresh();
ChatRoomCharacter = [Player, pia];
m = await reload(m, MIN);
piaTries(m);
sent.length = 0;
ChatRoomCharacter.push(ivy);
advance(5_000);
check("Ivy back mid-attempt: hers again", under(m), HYP);
check("  Pia is told why", JSON.stringify(sent).includes("gone back under for someone else"), true);
advance(2 * MIN);
check("  and Pia's attempt never lands", under(m), HYP);

// --- clocks that ran out while she was away -------------------------------------------------------------
// Failure: the freeze came back with the trance and nothing left to end it.
const KEYED = "trigger:246108:rosebud";
m = await fresh();
m.storage.saveTrigger(word(["movement-block"]));
m.effects.applyEffect("Freeze");
m = await reload(m, 2 * MIN, { triggers: [{ key: KEYED, actions: ["movement-block"], until: now + MIN }] });
check("a trigger that ran out while away: under, not frozen", [under(m), m.effects.heldByUs("Freeze")], [HYP, false]);
m = await fresh();
m.effects.applyEffect("Freeze");
m = await reload(m, 2 * MIN, { triggers: [{ key: KEYED, actions: ["movement-block"], until: now + MIN }] });
check("  the same for a used-up word that is gone", [under(m), m.effects.heldByUs("Freeze")], [HYP, false]);
m = await fresh();
m.effects.applyEffect("Freeze");
m = await reload(m, 2 * MIN, { carried: ["movement-block"], carriedUntil: now + MIN, carrierId: HYP, carrierName: "Ivy" });
check("a carried suggestion that ran out: let go and forgotten", [under(m), m.carry.carriedIds(), m.effects.heldByUs("Freeze")], [HYP, [], false]);
// During the wait the trigger's own clock runs.
m = await fresh();
m.storage.saveTrigger(word(["movement-block"]));
m.effects.applyEffect("Freeze");
ChatRoomCharacter = [Player, pia];
m = await reload(m, MIN, { triggers: [{ key: KEYED, actions: ["movement-block"], until: now + 2 * MIN }] });
check("waiting: the trigger still holds", m.effects.heldByUs("Freeze"), true);
advance(90_000);
check("  and lets go on time, with Ivy still away", [m.recovery.isWaitingForHypnotist(), m.effects.heldByUs("Freeze")], [true, false]);
ChatRoomCharacter.push(ivy);
advance(5_000);
check("  Ivy's return doesn't bring it back", [under(m), m.effects.heldByUs("Freeze")], [HYP, false]);

// --- clocks with time left when the trance is over ---------------------------------------------------------
// Failure: the trigger went with the trance.
const lasting = { triggers: [{ key: KEYED, actions: ["movement-block"], until: 0 }] };
for (const [how, ends, back] of [["the trance ran out while away", MIN / 2, true], ["nobody came back", 20 * MIN, false]]) {
	m = await fresh();
	m.storage.saveTrigger(word(["movement-block"]));
	m.effects.applyEffect("Freeze");
	m.effects.setSpeechBlocked(true);
	if (!back) ChatRoomCharacter = [Player, pia];
	lasting.triggers[0].until = now + 30 * MIN;
	const until = now + 30 * MIN;
	m = await reload(m, MIN, { sessionEndsAt: now + ends, ...lasting });
	if (!back) advance(5 * MIN);
	check(`${how}: the trigger serves its time, the rest is gone`, [under(m), m.effects.heldByUs("Freeze"), m.effects.isSpeechBlocked()], [null, true, false]);
	check("  on its own clock, and saved", [m.timers.timerDeadline(KEYED), JSON.parse(store[KEY]).sessionLive], [until, false]);
	advance(30 * MIN);
	check("  which ends", m.effects.heldByUs("Freeze"), false);
}

// --- when it all began (v1.107.0) -----------------------------------------------------------------------------
// Failure: the trance counts from the reconnect, a hold from before it ends at the wake, or one fired during it stays.
const saved = () => JSON.parse(store[KEY]);
const reopen = async (awayMs, change = (s) => s) => {
	store[KEY] = JSON.stringify(change(saved()));
	now += awayMs;
	const next = await page();
	next.session.installSession();
	return next;
};
for (const [how, before, change, holds] of [
	["fired before the trance", true, undefined, true],
	["fired during it", false, undefined, false],
	["before it, in a save from an older version", true, (s) => ({ ...s, hypnotizedAt: undefined, triggers: s.triggers.map(({ since, ...t }) => t) }), false],
]) {
	m = await fresh();
	m.session.installSession();
	m.storage.saveTrigger({ ...word(["movement-block"]), holdMinutes: 30 });
	const fire = () => { m.voice.handleSpokenLine(HYP, "Missy, rosebud"); advance(5000); };
	if (before) fire();
	advance(MIN);
	m.session.forceTrance(HYP, 80);
	const began = now;
	advance(MIN);
	if (!before) fire();
	m.session.saveForReconnect();
	m = await reopen(MIN, change);
	check(`${how}: back under, still held`, [under(m), m.effects.heldByUs("Freeze")], [HYP, true]);
	check("  the trance began when it did", saved().hypnotizedAt, change ? now : began);
	m = await reopen(1000);
	check("  and after a second reload", saved().hypnotizedAt, change ? now - 1000 : began);
	advance(1000);
	m.session.wakeByHypnotist(HYP);
	check(`  she wakes: ${holds ? "it still holds" : "it lets go"}`, m.effects.heldByUs("Freeze"), holds);
	m.session.safeword();
	check("  the safeword takes it", m.effects.heldByUs("Freeze"), false);
}
for (const bad of ["soon", -5, 9e15, null]) {
	m = await fresh();
	m.session.installSession();
	m.session.forceTrance(HYP, 80);
	m.session.saveForReconnect();
	m = await reopen(MIN, (s) => ({ ...s, hypnotizedAt: bad }));
	m.session.saveForReconnect();
	check(`a start of ${JSON.stringify(bad)}: counted from now`, saved().hypnotizedAt, now);
}

// --- outside a reload -----------------------------------------------------------------------------------------
// "You see yourself naked" hid clothing messages only while some other "don't notice" was on.
m = await fresh();
handlers.length = 0;
m.suppression.installSuppression();
const hide = () => handlers.find((h) => h.Priority === 320).Callback({ Type: "Action", Content: "ChangeClothes", Sender: HYP }, {}, "", { TargetMemberNumber: 1 });
check("nothing on: the message shows", hide(), false);
m.illusion.showSee(m.see.parseSeeId("see:naked"));
check("seeing herself naked hides it by itself", hide(), true);
m.illusion.clearIllusion();
check("and it shows again after", hide(), false);
// Unticking a permission takes what imagined ropes hold under it, and only that.
for (const e of ["CuffedArms", "BlockMouth", "BlindHeavy"]) m.effects.applyEffect(e);
m.menu.onToggle("movementRestriction", false);
check("Movement off: the cuffs go, the gag and blindfold stay", ["CuffedArms", "BlockMouth", "BlindHeavy"].map((e) => m.effects.heldByUs(e)), [false, true, true]);
m.menu.onToggle("speechRestriction", false);
m.menu.onToggle("sightControl", false);
check("Speech and Sight off: those too", ["BlockMouth", "BlindHeavy"].map((e) => m.effects.heldByUs(e)), [false, false]);

console.log(`reconnect: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
