// Hands off others (v1.44.0; DW 2026-12-11, live: "you cannot move" stopped her touching herself but
// not touching the hypnotist). Our Freeze, and the new "you cannot touch others", now refuse her own
// activities on anyone else and her item menus on them. Her own body is untouched by this; the
// hypnotist's commanded touches still land; a real restraint's Freeze is BC's business, not ours.
//
// Failure looks like: a frozen subject still kissing someone or opening their item menu, her own body
// areas refused, a real restraint read as hypnosis, a commanded touch stopped, the block outliving the
// wake or the master switch, or "you cannot touch others" not landing (or landing on "yourself").
const HYP = 246108;
const emoticon = { Asset: { Name: "Emoticon", AllowEffect: ["Freeze", "DenialMode", "BlockWardrobe", "Leash"] }, Property: { Effect: [] } };
let realItemEffects = [];
globalThis.CurrentTime = 1_000_000;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {},
	Appearance: [emoticon], Effect: [],
	ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0 },
	IsPlayer: () => true,
	HasEffect(e) { return emoticon.Property.Effect.includes(e) || realItemEffects.includes(e); },
};
const other = { MemberNumber: HYP, Name: "GameBot", IsPlayer: () => false };
globalThis.Asset = [emoticon.Asset];
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = () => {};
globalThis.ChatRoomCharacter = [Player, other];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ActivityGetGroupOrMirror = (_family, name) => ({ Name: name });
const local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(typeof m === "string" ? m : JSON.stringify(m));
globalThis.ServerSend = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { selftouch, storage, session, effects, voice } = await import("./harness-bundle.mjs");
session.installSession();
voice.setCommandPacing(false);

const hooks = {};
selftouch.installSelfTouch({ hookFunction: (name, _prio, fn) => { hooks[name] = fn; } });
let ran = 0;
const next = () => { ran++; return "ran"; };
const through = (name, args) => { const before = ran; hooks[name](args, next); return ran > before; };
const group = (Name) => ({ Name });
const touch = (target) => through("ActivityRun", [Player, target, group("ItemArms"), { Activity: { Name: "Caress" } }]);
const focus = (C, g = group("ItemArms")) => through("DialogChangeFocusToGroup", [C, g]);
const itemClick = (C) => through("DialogItemClick", [{ Asset: { Name: "Rope", Wear: true } }, C]);

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

check("three hooks installed", Object.keys(hooks).sort(), ["ActivityRun", "DialogChangeFocusToGroup", "DialogItemClick"]);

// --- the words ---------------------------------------------------------------------------------
// Failure: a wording missed, or "yourself" / "your breasts" read as others.
const m = (t) => voice.matchSuggestion(t);
for (const t of ["Missy, you cannot touch others", "Missy, you can't touch anyone", "Missy, you will not touch anyone else", "Missy, do not touch other people", "Missy, keep your hands to yourself"])
	check(`blocks: "${t}"`, m(t), "touch-others-block");
for (const t of ["Missy, you can touch others again", "Missy, you may touch anyone", "Missy, you are free to touch other people again"])
	check(`releases: "${t}"`, m(t), "touch-others-release");
check('"you cannot touch yourself" is not others', m("Missy, you cannot touch yourself") === "touch-others-block", false);
check('"you cannot touch your breasts" is not others', m("Missy, you cannot touch your breasts") === "touch-others-block", false);

// --- nothing on: everything passes ---------------------------------------------------------------
storage.setFeature("hypnoEnabled", true);
storage.setFeature("selfTouchControl", true);
storage.setFeature("movementRestriction", true);
check("nothing on: touching them runs", touch(other), true);
check("nothing on: their item menu opens", focus(other), true);

// --- our Freeze ("you cannot move") ---------------------------------------------------------------
// DW's live report. Failure: any of these still runs.
session.forceTrance(HYP, 80, 80);
effects.applyEffect("Freeze");
local.length = 0;
check("frozen: touching them is refused", touch(other), false);
check("  and she is told", local.length > 0, true);
check("frozen: their item menu stays shut", focus(other), false);
check("frozen: an item click on them is refused", itemClick(other), false);
check("frozen: her own body area still opens (BC decides about her own items)", focus(Player), true);
check("frozen: closing a menu (no group) still works", focus(other, null), true);
selftouch.beginCommandedActivity();
check("frozen: a commanded touch on them still lands", touch(other), true);
selftouch.endCommandedActivity();
effects.removeEffect("Freeze");
check("unfrozen: touching them runs again", touch(other), true);

// A real restraint that freezes is not hypnosis (the v0.81.1 lesson). Failure: refused.
realItemEffects = ["Freeze"];
check("a real restraint's Freeze: touching them is not stopped by us", touch(other), true);
check("  nor their item menu", focus(other), true);
realItemEffects = [];

// --- "you cannot touch others", spoken ------------------------------------------------------------
// Failure: not applied, self-touch caught up in it, or the release not lifting it.
voice.handleSpokenLine(HYP, "Missy, you cannot touch others");
check("spoken: the block is on", selftouch.othersTouchBlocked(), true);
check("blocked: touching them is refused", touch(other), false);
check("blocked: their item menu stays shut", focus(other), false);
check("blocked: touching herself is not part of it", through("ActivityRun", [Player, Player, group("ItemArms"), { Activity: { Name: "Caress" } }]), true);
check("blocked: survives a reload (snapshot)", selftouch.selfTouchSnapshot().others, true);
voice.handleSpokenLine(HYP, "Missy, you can touch others again");
check("spoken release lifts it", selftouch.othersTouchBlocked(), false);

// The master switch is a floor (rule 2). Failure: blocked with the add-on off.
voice.handleSpokenLine(HYP, "Missy, you cannot touch others");
storage.setFeature("hypnoEnabled", false);
check("add-on off: touching them runs", touch(other), true);
storage.setFeature("hypnoEnabled", true);

// The wake ends it, as every suggestion. Failure: still blocked after waking.
session.wakeByHypnotist(HYP);
check("the wake lifts it", selftouch.othersTouchBlocked(), false);

// Restored from a saved snapshot. Failure: dropped on reload.
selftouch.restoreSelfTouch({ all: false, groups: [], others: true });
check("restored from a snapshot", selftouch.othersTouchBlocked(), true);
selftouch.clearSelfTouchBlocks();
check("cleared with the other self-touch blocks", selftouch.othersTouchBlocked(), false);

// Without the permission it does not land (rule 5 is the suggestion path's). Failure: applied.
session.forceTrance(HYP, 80, 80);
storage.setFeature("selfTouchControl", false);
voice.handleSpokenLine(HYP, "Missy, you cannot touch others");
check("no permission: not applied", selftouch.othersTouchBlocked(), false);

// One body part is at Self-Touch's depth (20) too, as "you cannot touch yourself" is (v1.53.7; it
// skipped the depth check). Failure: blocked at 10, or the letting-go refused when shallow.
storage.setFeature("selfTouchControl", true);
selftouch.clearSelfTouchBlocks();
session.forceTrance(HYP, 10, 10);
voice.handleSpokenLine(HYP, "Missy, you cannot touch your breasts");
check("body part at 10: not blocked", selftouch.selfTouchSnapshot().groups.length, 0);
voice.handleSpokenLine(HYP, "Missy, you cannot touch yourself");
check("all of her at 10: not blocked", selftouch.selfTouchSnapshot().all, false);
session.forceTrance(HYP, 30, 30);
voice.handleSpokenLine(HYP, "Missy, you cannot touch your breasts");
check("body part at 30: blocked", selftouch.selfTouchSnapshot().groups.length > 0, true);
session.forceTrance(HYP, 10, 10);
voice.handleSpokenLine(HYP, "Missy, you can touch your breasts");
check("letting go at 10 still works", selftouch.selfTouchSnapshot().groups.length, 0);

console.log(`hands-off: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
