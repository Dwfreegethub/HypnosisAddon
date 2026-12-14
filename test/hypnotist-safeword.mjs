// The hypnotist's safeword (v1.51.0, DW 2026-12-13): the popup's safeword button, on the hypnotist's
// side, ends their subject's trance and every effect, and takes off the restraints the trance put on
// her: only what the hypnotist put on, plus what she put on herself while under. Her owner's or
// anyone else's stay on, and so does anything worn before the trance.
//
// Failure looks like: anyone but her hypnotist able to send it; her own safeword being off stopping
// it; the owner's gag or her old chains coming off; a restraint from an earlier trance coming off;
// nothing said on either screen; the hypnotist's button sending nothing.
const ME = 1, OWNER = 100, KAY = 200, MOE = 300;
const owner = { MemberNumber: OWNER, Name: "Olga" }, kay = { MemberNumber: KAY, Name: "Kay" }, moe = { MemberNumber: MOE, Name: "Moe" };
const item = (group, name) => ({ Asset: { Name: name, Group: { Name: group } }, Property: {} });
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }, item("ItemFeet", "Chains")], IsOwnedByCharacter: (C) => C === owner };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, owner, kay, moe];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
let updates = 0;
globalThis.ChatRoomCharacterUpdate = () => { updates++; };
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
globalThis.InventoryRemove = (C, group) => { C.Appearance = C.Appearance.filter((i) => i.Asset.Group.Name !== group); };
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.CommandCombine = () => {};
let now = 1_000_000;
Date.now = () => now;

const { storage, messaging, session, sessionItems: SI, safewordOff } = await import("./harness-bundle.mjs");
session.installSession();
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const deliver = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const under = () => session.isHypnotized();
const groups = () => Player.Appearance.map((i) => i.Asset.Group.Name).filter((g) => g.startsWith("Item")).sort();
const put = (by, group, name) => {
	Player.Appearance = [...Player.Appearance.filter((i) => i.Asset.Group.Name !== group), item(group, name)];
	SI.settleRestraints(by);
};
const trance = (who) => {
	now += 60_000;
	check(`forced under by ${who}`, session.forceTrance(who, 60, 60), null);
	SI.settleRestraints(null);
};

storage.setFeature("hypnoEnabled", true);
SI.settleRestraints(null);

// --- Subject side ---------------------------------------------------------------------
trance(KAY);
put(KAY, "ItemArms", "HempRope");
put(OWNER, "ItemMouth", "BallGag");
put(ME, "ItemNeck", "LeatherCollar");
check("the record: Kay's rope and her own collar", SI.sessionRestraints(), { ItemArms: "HempRope", ItemNeck: "LeatherCollar" });

hidden = []; local = [];
deliver(MOE, { type: "session-safeword" });
check("someone else can't send it", [under(), groups()], [true, ["ItemArms", "ItemFeet", "ItemMouth", "ItemNeck"]]);

updates = 0;
deliver(KAY, { type: "session-safeword" });
check("her hypnotist's safeword ends the trance", under(), false);
check("  the rope and collar come off; the owner's gag and the old chains stay", groups(), ["ItemFeet", "ItemMouth"]);
check("  the change is sent", updates >= 1, true);
check("  she is told who and what", local.some((l) => /Kay used the safeword for you/.test(l) && /2 restraints they put on you came off/.test(l)), true);
check("  Kay is told", hidden.some((h) => h.to === KAY && /Released/.test(JSON.stringify(h)) && /2 restraints taken off/.test(JSON.stringify(h))), true);
check("  nothing left on record", SI.sessionRestraints(), {});

// Someone else replaces the hypnotist's item: it is theirs now.
trance(KAY);
put(KAY, "ItemArms", "HempRope");
put(OWNER, "ItemArms", "LeatherArmbinder");
check("a swapped-in item is not the trance's", SI.sessionRestraints(), {});
local = [];
deliver(KAY, { type: "session-safeword" });
check("  the owner's armbinder stays", groups(), ["ItemArms", "ItemFeet", "ItemMouth"]);
check("  and nothing is claimed", local.some((l) => /came off/.test(l)), false);

// A restraint from an earlier trance is not this one's.
trance(KAY);
put(KAY, "ItemLegs", "HempRope");
check("woken the ordinary way", session.wakeByHypnotist(KAY), true);
trance(KAY);
deliver(KAY, { type: "session-safeword" });
check("an earlier trance's rope stays", groups().includes("ItemLegs"), true);

// Her own safeword being off does not hold it.
storage.setSafewordOff(ME, "Missy");
check("her safeword is off", safewordOff.safewordIsOff(), true);
trance(KAY);
put(KAY, "ItemHands", "Mittens");
deliver(KAY, { type: "session-safeword" });
check("the hypnotist's safeword still releases", [under(), groups().includes("ItemHands")], [false, false]);

// Not in a trance: nothing to release, nothing happens.
local = [];
deliver(KAY, { type: "session-safeword" });
check("with no trance it does nothing", local.length, 0);

// --- Hypnotist side -------------------------------------------------------------------
deliver(MOE, { type: "session-update", phase: "Hypnotized", attempts: 1, maxAttempts: 3 });
check("Moe is under us", session.subjectsUnderUs(), [MOE]);
hidden = [];
session.requestSafewordFor(MOE);
check("the button sends the safeword", hidden, [{ to: MOE, type: "session-safeword" }]);
ChatRoomCharacter = [Player, owner, kay];
check("someone who left is not listed", session.subjectsUnderUs(), []);

console.log(`hypnotist-safeword: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
