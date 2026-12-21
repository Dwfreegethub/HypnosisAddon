// The table of everything that can hold her (held.ts, v1.63.0). Each state is put on, then:
//   1. A trance's end and the safeword leave nothing of it. Failure: a new state stuck on a woken subject.
//   2. It comes back from its own save on a fresh page, the same. Failure: what sight, walking, the full hold,
//      must-say and a pending forget did until v1.62.1, lost in a reload.
//   3. Letting go of everything takes it. Failure: what pet speech did until v1.62.1.
//   4. Unticking its permission takes it, and nothing that answers to another one.
// A new entry with no sample here fails: say how to put it on.
const HYP = 246108;
const emoticon = () => ({ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } });
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, Appearance: [emoticon()], ActivePose: [], OnlineSharedSettings: { AllowPlayerLeashing: true } };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Den", BlockCategory: [] };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ServerSend = () => {};
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = (C, p) => { C.ActivePose = p ? [p] : []; };
globalThis.CharacterLoadSimple = () => ({ Appearance: [], IsPlayer: () => false });
// Her real face, as BC keeps it: an expression is a property of the item in the group.
globalThis.CharacterSetFacialExpression = (C, group, expression) => {
	for (const i of C.Appearance) if (i.Asset.Group.Name === group) i.Property = { ...(i.Property ?? {}), Expression: expression };
};
globalThis.setTimeout = () => 0;
globalThis.setInterval = () => 0;
globalThis.clearTimeout = globalThis.clearInterval = () => {};

let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

/** How to put each state on, and how to see it. */
const SAMPLES = {
	freeze: [(m) => { m.effects.applyEffect("Freeze"); m.effects.setHoldFully(true); }, (m) => m.effects.isHeldFully()],
	wardrobe: [(m) => m.effects.applyEffect("BlockWardrobe"), (m) => m.effects.heldByUs("BlockWardrobe")],
	denial: [(m) => m.arousal.setOrgasmDenied(true), (m) => m.arousal.orgasmDeniedByUs()],
	follow: [(m) => m.follow.applyFollow(HYP, { quiet: true }), (m) => m.follow.isFollowActive() && m.follow.followTargetId() === HYP],
	stay: [(m) => m.stay.applyStay("Den"), (m) => m.stay.stayRoom() === "Den"],
	anonymous: [(m) => m.anonymous.applyAnonymous(), (m) => m.anonymous.isAnonymousActive()],
	forget: [(m) => m.forget.startForget(HYP, 5), (m) => m.forget.isForgetPending()],
	pet: [(m) => m.pet.applyPet("cat", "mixed"), (m) => m.pet.currentPet()?.level === "mixed"],
	"must-say": [(m) => m.mustSay.requireSay(HYP, "I obey", 2), (m) => m.mustSay.currentMustSay()?.left === 2],
	mantra: [(m) => m.mantra.startMantra("I obey", 4, HYP, false), (m) => m.mantra.currentMantra()?.text === "I obey" && m.mantra.currentMantra()?.minutes === 4],
	"speech-rules": [(m) => m.rules.applyRule("must", "Mistress", HYP), (m) => m.rules.currentRules()[0]?.text === "Mistress" && m.rules.currentRules()[0]?.from === HYP],
	pose: [(m) => m.effects.setSuggestedPose("Kneel"), (m) => !!m.effects.suggestedPose()?.includes("Kneel")],
	"self-touch": [(m) => m.selftouch.setAllSelfTouchBlocked(true), (m) => m.selftouch.selfTouchSnapshot().all],
	"touch-others": [(m) => m.selftouch.setOthersTouchBlocked(true), (m) => m.selftouch.othersTouchBlocked()],
	silence: [(m) => m.effects.setSpeechBlocked(true), (m) => m.effects.isSpeechBlocked()],
	sight: [(m) => m.effects.setSight(3), (m) => m.effects.getSight() === 3],
	fade: [(m) => m.effects.setScreenFade(0.3), (m) => m.effects.getScreenFade() === 0.3],
	walking: [(m) => m.effects.setWalkingTrance(true), (m) => m.effects.isWalkingTrance()],
	numb: [(m) => m.suppression.setNumb(true), (m) => m.suppression.isNumb()],
	hearing: [(m) => m.suppression.setHearing({ kind: "voice", member: HYP }), (m) => m.suppression.hearingMode()?.member === HYP],
	veiled: [(m) => m.suppression.setVeiled(HYP), (m) => m.suppression.veiledBy() === HYP],
	"untold-clothing": [(m) => m.suppression.setSuppressed("clothing", true), (m) => m.suppression.isSuppressed("clothing")],
	"untold-bondage": [(m) => m.suppression.setSuppressed("bondage", true), (m) => m.suppression.isSuppressed("bondage")],
	"untold-activity": [(m) => m.suppression.setSuppressed("activity", true), (m) => m.suppression.isSuppressed("activity")],
	illusion: [(m) => m.illusion.showSee(m.see.parseSeeId("see:naked")), (m) => m.illusion.currentSees().length > 0],
};
/** On her real face and eye items, which have suites of their own: face.mjs, trance-eyes.mjs. */
const ON_HER_FACE = ["face", "eyes"];

let n = 0;
const page = async () => {
	Player.Appearance = [emoticon()];
	Player.ActivePose = [];
	const m = await import(`./harness-bundle.mjs?held=${++n}`);
	m.storage.setLastingFor("everyone");
	for (const k of Object.keys(m.storage.getFeatures())) if (k !== "releaseOnDisconnect") m.storage.setFeature(k, true);
	return m;
};
const NOTHING = "Nothing is holding you right now.";
const on = (m) => Object.keys(SAMPLES).filter((k) => SAMPLES[k][1](m));

let m = await page();
const names = m.held.HELD_STATES.map((h) => h.name);
check("every state has a name of its own", names.filter((x, i) => names.indexOf(x) !== i), []);
check("  and a sample here", names.filter((x) => !SAMPLES[x] && !ON_HER_FACE.includes(x)), []);
check("  and every sample is a state", Object.keys(SAMPLES).filter((x) => !names.includes(x)), []);
check("every one but walking is in /echs effects", m.held.HELD_STATES.filter((h) => !h.says?.length).map((h) => h.name), ["walking", ...ON_HER_FACE]);
check("nothing on: says so, and saves nothing", [m.recovery.describeCurrentState(), on(m)], [[NOTHING], []]);

for (const [name, [put, isOn]] of Object.entries(SAMPLES)) {
	const state = m.held.HELD_STATES.find((h) => h.name === name);
	m = await page();
	put(m);
	check(`${name}: on, and only that`, on(m), [name]);
	// Not told about bondage also hides her restraints from her own view, which is the illusion's line.
	if (state.says) check("  and in /echs effects", m.recovery.describeCurrentState().some((l) => l.startsWith("  ON")), true);
	const saved = JSON.parse(JSON.stringify(m.held.saveHeld()));
	const readout = m.recovery.describeCurrentState();
	m.session.safeword();
	check("  the safeword takes it", [isOn(m), m.recovery.describeCurrentState()], [false, [NOTHING]]);
	put(m);
	m.held.letGoOfAll();
	check("  so does letting go of everything", [isOn(m), m.recovery.describeCurrentState()], [false, [NOTHING]]);
	put(m);
	m.held.letGoOfTrance();
	check("  and a trance's end, unless that has its own rule", isOn(m), !!state.ownEnd);

	m = await page();
	m.held.restoreHeld(saved, HYP);
	check("  a reload brings it back, the same", [on(m), m.recovery.describeCurrentState()], [[name], readout]);

	// Every other state on as well: the permission takes its own and leaves what it does not cover.
	for (const permission of state.permissions ?? []) {
		m = await page();
		for (const [p] of Object.values(SAMPLES)) p(m);
		const before = on(m);
		m.menu.onToggle(permission, false);
		const covered = m.held.HELD_STATES.filter((h) => h.permissions?.includes(permission)).map((h) => h.name);
		check(`  ${permission} unticked takes it, and no other's`, on(m), before.filter((x) => !covered.includes(x)));
	}
}

console.log(`held: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
