// Not seeing her restraints (v1.29.5, a player's report; DW: "Hide on her screen", a tick box, off by
// default). While "you do not notice the bondage" holds and Awareness > "...and hide the bondage on your
// own screen" is ticked, her own view leaves her real restraints out and keeps the pose they force: a
// frogtie still kneels her. Everyone else sees the ropes; BC still holds her.
//
// Failures this catches: the restraints still drawn; the forced pose lost with them (drawn standing);
// her clothes or body hidden too; hiding without the tick box, or without the suggestion; the view not
// coming back (her own canvas not redrawn) when it ends; the frozen-outfit illusion keeping the ropes.
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: {}, IsPlayer: () => true };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};

const { illusion, suppression, storage, menu } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

let hook = null;
illusion.installIllusion({ hookFunction: (_name, _prio, fn) => (hook = fn) });
const shadow = { Appearance: [], IsPlayer: () => false };
globalThis.CharacterLoadSimple = () => shadow;
let refreshed = [];
globalThis.CharacterRefresh = (C) => refreshed.push(C === Player ? "player" : C === shadow ? "shadow" : "?");

const item = (group, name, category) => ({ Asset: { Name: name, Group: { Name: group, Category: category, Clothing: category === "Appearance" ? true : undefined } } });
const dress = item("Cloth", "Dress", "Appearance");
const body = { Asset: { Name: "Body", Group: { Name: "BodyUpper", Category: "Appearance" } } };
const frogtie = item("ItemLegs", "HempRope", "Item");
const gag = item("ItemMouth", "BallGag", "Item");
// A frogtie kneels her: BC drew her in Kneel though she never asked for it.
Player.Appearance = [body, dress, frogtie, gag];
Player.ActivePose = [];
Player.PoseMapping = { BodyUpper: "BaseUpper", BodyLower: "Kneel" };

const draw = () => {
	let drawn = null;
	hook([Player, 0, 0, 1], (args) => {
		const C = args[0];
		drawn = C === Player ? { player: true } : { groups: C.Appearance.map((i) => i.Asset.Group.Name), pose: C.ActivePose };
	});
	return drawn;
};

// --- off by default ----------------------------------------------------------------------------
check("the tick box is off by default", storage.getFeatures().hideBondageSight, false);
suppression.setSuppressed("bondage", true);
check("not noticing bondage alone hides only messages: she is drawn as she is", draw(), { player: true });
check("  nothing is hidden", illusion.restraintsHidden(), false);

// --- ticked ------------------------------------------------------------------------------------
storage.setFeature("hideBondageSight", true);
check("ticked, and not noticing: hidden", illusion.restraintsHidden(), true);
let d = draw();
check("  the ropes and gag are left off her view", d.groups, ["BodyUpper", "Cloth"]);
check("  and she is still drawn kneeling, as the frogtie holds her", d.pose, ["Kneel"]);
check("  the illusion counts as active", illusion.isIllusionActive(), true);
check("  and the describe line says so", /restraints hidden/.test(illusion.describeIllusion()), true);

// An armbinder taken on while hidden: the pose it forces shows, the armbinder does not.
Player.Appearance = [body, dress, frogtie, gag, item("ItemArms", "LeatherArmbinder", "Item")];
Player.PoseMapping = { BodyUpper: "BackElbowTouch", BodyLower: "Kneel" };
d = draw();
check("a new restraint is left off too", d.groups, ["BodyUpper", "Cloth"]);
check("  and its pose is drawn", d.pose, ["BackElbowTouch", "Kneel"]);

// v1.53.3 (a player's report): clothes changed with no pose change. Failure: the old dress is still
// drawn until her arms move.
Player.Appearance = [body, item("Cloth", "Bikini", "Appearance"), frogtie, gag, item("ItemArms", "LeatherArmbinder", "Item")];
d = draw();
check("a change of clothes is drawn at once, no pose change needed", d.groups, ["BodyUpper", "Cloth"]);
check("  and it is the new one", shadow.Appearance.map((i) => i.Asset.Name).includes("Bikini"), true);

// --- the suggestion ends -----------------------------------------------------------------------
refreshed = [];
suppression.setSuppressed("bondage", false);
check("noticing again: she is drawn as she is", draw(), { player: true });
check("  and her own canvas is redrawn at once", refreshed.includes("player"), true);

// --- ticked but the suggestion not given -------------------------------------------------------
check("ticked, but noticing: nothing hidden", illusion.restraintsHidden(), false);

// --- with the frozen-outfit illusion -----------------------------------------------------------
suppression.setSuppressed("bondage", true);
Player.Appearance = [body, dress, frogtie];
Player.PoseMapping = { BodyUpper: "BaseUpper", BodyLower: "Kneel" };
illusion.freezeAppearance();
d = draw();
check("frozen outfit and hidden restraints: the frozen ropes are left off too", d.groups, ["BodyUpper", "Cloth"]);
check("  still kneeling", d.pose, ["Kneel"]);
illusion.clearIllusion();
suppression.setSuppressed("bondage", false);

console.log(`hide-bondage: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
