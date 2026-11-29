// "Feel real" poses her and drives imagined vibrators (v1.25.0, DW 2026-11-28: "Feel real.. Yes.
// position the body", and "a illusion bondage that has vibrator I would feel the vibration if in the
// feel real mode").
//
// Failure looks like: no pose put on, or one put on without Posture, or one left on after
// letting go (or a kneel said since undone by letting go); her pose buttons still free while it feels
// real; the vibrator counted before it feels real, without Arousal & Orgasm, or after letting go; a
// zone she has off counted; BC's "not egged" stop not stepped past; edging not counted; a changing
// mode telling the room; the picker offering Off, or no modes.
const HYP = 246108;
const grp = (Name, extra = {}) => ({ Name, Description: Name, ...extra });
const item = (group, asset, extra = {}) => ({ Asset: { Name: asset, Description: asset, Group: grp(group, extra) } });
const emoticon = { Asset: { Name: "Emoticon", Group: grp("Emoticon") }, Property: {} };
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0, ProgressTimer: 0 }, IsPlayer: () => true, IsEgged: () => false,
	AssetFamily: "Female3DCG", Appearance: [item("BodyUpper", "Female"), emoticon], ActivePose: [], PoseMapping: {},
};
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
let roomActions = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
	if (type === "ChatRoomChat" && data?.Type === "Action") roomActions.push(data.Content);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomSendChatMessage = () => true;
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = () => {};
globalThis.CharacterRefresh = () => {};
// Poses, as BC sets them: a pose replaces the one in its category.
const CAT = { Spread: "BodyLower", Kneel: "BodyLower", LegsClosed: "BodyLower", BackBoxTie: "BodyUpper", BaseUpper: "BodyUpper", BaseLower: "BodyLower" };
globalThis.PoseRecord = Object.fromEntries(Object.entries(CAT).map(([Name, Category]) => [Name, { Name, Category }]));
globalThis.PoseAvailable = () => true;
globalThis.CharacterSetActivePose = (C, pose) => {
	if (pose === null) C.ActivePose = [];
	else C.ActivePose = [...C.ActivePose.filter((p) => CAT[p] !== CAT[pose]), pose];
	C.PoseMapping = Object.fromEntries(C.ActivePose.map((p) => [CAT[p], p]));
};
globalThis.PoseChangeStatus = { NEVER: 0, NEVER_WITHOUT_AID: 1, ALWAYS_WITH_STRUGGLE: 2, ALWAYS: 3 };
const shadow = { Name: "", IsPlayer: () => false, ArousalSettings: {} };
globalThis.CharacterLoadSimple = () => shadow;
const ASSETS = {
	"ItemFeet/FloorShackles": { Effect: ["Freeze", "BlockWardrobe", "MapImmobile"], SetPose: ["Spread"] },
	"ItemArms/HempRope": { Effect: ["Block", "BlockWardrobe"] },
	"ItemVulva/VibratingEgg": { Effect: [], ArousalZone: "ItemVulva" },
	"ItemNipples/NippleVibe": { Effect: [], ArousalZone: "ItemNipples" },
};
globalThis.AssetGet = (_f, g, a) => (ASSETS[`${g}/${a}`] ? { Name: a, Group: grp(g, { Category: "Item" }), Extended: true, ...ASSETS[`${g}/${a}`] } : null);
// The vibrating option table, as R134 VibratorModeGetOptions builds it (TypeRecord { vibrating: i }).
const MODES = [["Off", -1, ["Egged"]], ["Low", 0, ["Egged", "Vibrating"]], ["Medium", 1, ["Egged", "Vibrating"]], ["High", 2, ["Egged", "Vibrating"]], ["Maximum", 3, ["Egged", "Vibrating"]], ["Random", undefined, ["Egged"]], ["Escalate", undefined, ["Egged", "Vibrating"]], ["Tease", undefined, ["Egged"]], ["Deny", undefined, ["Egged", "Edged"]], ["Edge", undefined, ["Egged", "Vibrating", "Edged"]]];
const vibeData = { name: "vibrating", options: MODES.map(([Name, Intensity, Effect], i) => ({ Name, Property: { Mode: Name, ...(Intensity !== undefined ? { Intensity } : {}), Effect, TypeRecord: { vibrating: i } } })) };
globalThis.VibratorModeDataLookup = { ItemVulvaVibratingEgg: vibeData, ItemNipplesNippleVibe: vibeData };
globalThis.ExtendedItemInit = (_C, it) => { it.Property = it.Asset.Group.Name === "ItemArms" ? { SetPose: ["BackBoxTie"] } : {}; return true; };
globalThis.ExtendedItemSetOptionByRecord = (_C, it, record) => {
	const o = vibeData.options[record.vibrating];
	if (o) it.Property = { ...o.Property, Intensity: o.Property.Intensity ?? 1, Effect: [...o.Property.Effect, ...(o.Property.Intensity === undefined ? ["Vibrating"] : [])] };
};
// BC's arousal-zone settings: vulva factor 4 (likes), orgasm allowed; nipples factor 0 (off).
const ZONES = { ItemVulva: { Name: "ItemVulva", Factor: 4, Orgasm: true }, ItemNipples: { Name: "ItemNipples", Factor: 0, Orgasm: false } };
globalThis.PreferenceGetZoneFactor = (_C, z) => ZONES[z]?.Factor ?? 2;
globalThis.PreferenceGetZoneOrgasm = (_C, z) => !!ZONES[z]?.Orgasm;
globalThis.PreferenceGetArousalZone = (_C, g) => ZONES[g] ?? null;
globalThis.PreferenceArousalAtLeast = () => true;
globalThis.AssetGroup = [{ Name: "ItemVulva", ArousalZoneID: 1, IsItem: () => true }, { Name: "ItemNipples", ArousalZoneID: 2, IsItem: () => true }];
let applied = [];
globalThis.ActivityApplyEggFactor = (_C, f) => applied.push(f);
globalThis.ActivityFetishFactor = () => 0;
let modeCalls = [];
globalThis.VibratorModeUpdate = {
	Random: (data, C, it) => { modeCalls.push([C === shadow, C.ArousalSettings.Progress]); it.Property.Intensity = 3; VibratorModePublishHooked(data, C, it, 1, 3); },
};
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
globalThis.InventoryGet = (C, g) => C.Appearance.find((i) => i.Asset.Group.Name === g) ?? null;
globalThis.CurrentTime = Date.now();

const { voice, storage, session, illusion, feelReal, popupItems } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
// The hooks, through a stand-in for the mod SDK: each BC function is the original wrapped by ours.
const hooks = {};
feelReal.installFeelRealHooks({ hookFunction: (name, _p, fn) => { hooks[name] = fn; } });
const call = (name, args, original) => hooks[name](args, original);
// BC's own publish, as wrapped: what reaches the room.
const VibratorModePublishHooked = (data, C, it, a, b) => call("VibratorModePublish", [data, C, it, a, b], () => roomActions.push("published"));
const eggFactor = () => call("ActivityEggFactor", [Player], () => -1);
globalThis.ActivityEggFactor = () => eggFactor();

let clock = Date.now();
Date.now = () => clock;
for (const k of ["hypnoEnabled", "illusionControl", "movementRestriction", "postureControl"]) storage.setFeature(k, true);
const say = (line) => { voice.handleSpokenLine(HYP, line); drainPaced(); };
session.forceTrance(HYP, 80, 80);

// --- poses ---
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemFeet", asset: "FloorShackles" }, { group: "ItemArms", asset: "HempRope" }] });
check("the picture alone poses nothing", Player.ActivePose, []);
check("the poses the items set", feelReal.ghostPoses(), [["stance", "Spread"], ["arms", "BackBoxTie"]]);
toHyp = [];
say("Missy, they feel real");
check("feeling real poses her as the items would", [...Player.ActivePose].sort(), ["BackBoxTie", "Spread"]);
check("  the hypnotist is told", toHyp.some((t) => /poses them \(spread, back box tie\)/.test(t)), true);
check("  her own buttons can't take her out of it", call("PoseCanChangeUnaidedStatus", [Player, "Kneel"], () => 3), 0);
check("  nor out of the arm tie", call("PoseCanChangeUnaidedStatus", [Player, "BaseUpper"], () => 3), 0);
check("  the pose she is in is still hers to keep", call("PoseCanChangeUnaidedStatus", [Player, "Spread"], () => 3), 3);
// A spoken kneel still moves her, and letting go leaves the kneel.
say("Missy, kneel");
check("a spoken kneel still moves her", Player.ActivePose.includes("Kneel"), true);
say("Missy, the ropes are gone");
check("letting go frees the arms", Player.ActivePose.includes("BackBoxTie"), false);
check("  and leaves the kneel said since", Player.ActivePose.includes("Kneel"), true);
check("  her buttons are hers again", call("PoseCanChangeUnaidedStatus", [Player, "BaseUpper"], () => 3), 3);
say("Missy, stand up");
// Without Posture: no pose.
storage.setFeature("postureControl", false);
Player.ActivePose = [];
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemFeet", asset: "FloorShackles" }] });
say("Missy, they feel real");
check("without Posture, no pose", Player.ActivePose, []);
say("Missy, the ropes are gone");
storage.setFeature("postureControl", true);

// --- vibrators ---
check("the picker offers the modes, not Off", popupItems.pickChoices("ItemVulva", "VibratingEgg")[0].options.map((o) => o.label), ["Low", "Medium", "High", "Maximum", "Random", "Escalate", "Tease", "Deny", "Edge"]);
check("  and puts the mode in the action id", popupItems.pickActionId("ItemVulva", "VibratingEgg", { vibrating: 2 }), "see:bound:ItemVulva/VibratingEgg~vibrating=3");
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemVulva", asset: "VibratingEgg", record: { vibrating: 3 } }] });
check("a pictured vibrator is not felt", [feelReal.vibeFelt(), eggFactor()], [false, -1]);
toHyp = [];
say("Missy, it feels real");
check("without Arousal & Orgasm, still not felt", feelReal.vibeFelt(), false);
check("  and the hypnotist is told why", toHyp.some((t) => /Arousal & Orgasm: not enabled/.test(t)), true);
say("Missy, the ropes are gone");
storage.setFeature("arousalControl", true);
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemVulva", asset: "VibratingEgg", record: { vibrating: 3 } }] });
toHyp = [];
say("Missy, it feels real");
check("feeling real, she feels it", feelReal.vibeFelt(), true);
check("  the hypnotist is told", toHyp.some((t) => /makes them feel the vibrator/.test(t)), true);
check("  High (2) on a zone she likes (4-2): BC's factor 4", eggFactor(), 4);
applied = [];
call("ActivityProgressCharacter", [Player], () => {});
check("  BC's not-egged stop is stepped past", applied, [4]);
applied = [];
Player.ArousalSettings.ProgressTimer = 5;
call("ActivityProgressCharacter", [Player], () => {});
check("  but not while an activity drives her arousal", applied, []);
Player.ArousalSettings.ProgressTimer = 0;
check("  High is not edging", call("CharacterIsEdged", [Player], () => false), false);
// A zone she has off counts for nothing.
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemVulva", asset: "VibratingEgg", record: { vibrating: 3 } }, { group: "ItemNipples", asset: "NippleVibe", record: { vibrating: 4 } }] });
check("a zone she has off adds nothing", feelReal.ghostEggFactor(Player), 4);
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemNipples", asset: "NippleVibe", record: { vibrating: 4 } }] });
illusion.clearSee("bind"); illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemNipples", asset: "NippleVibe", record: { vibrating: 4 } }] }); say("Missy, it feels real");
check("  alone, nothing at all", feelReal.ghostEggFactor(Player), -1);
// Edge mode.
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemVulva", asset: "VibratingEgg", record: { vibrating: 9 } }] });
check("Edge edges her", call("CharacterIsEdged", [Player], () => false), true);
// A changing mode runs BC's own update on the shadow, with her arousal, and the room hears nothing.
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemVulva", asset: "VibratingEgg", record: { vibrating: 5 } }] });
say("Missy, it feels real");
Player.ArousalSettings.Progress = 40;
roomActions = [];
feelReal.tickVibes(clock);
feelReal.tickVibes(clock + 61_000);
check("Random changes on BC's clock, on the shadow, with her arousal", modeCalls, [[true, 40]]);
check("  and the room is told nothing", roomActions, []);
check("  her arousal lent back", shadow.ArousalSettings, {});
// A real worn item's publish still goes out.
VibratorModePublishHooked({}, Player, {}, 0, 1);
check("a real vibrator's change still reaches the room", roomActions, ["published"]);
// Letting go.
say("Missy, the ropes are gone");
check("letting go: not felt", [feelReal.vibeFelt(), eggFactor()], [false, -1]);
check("  her own edging is BC's again", call("CharacterIsEdged", [Player], () => "bc"), "bc");

console.log(`feel-real-more: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
