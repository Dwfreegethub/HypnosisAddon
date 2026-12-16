// Not noticing clothes keeps the old outfit on her own screen (v1.53.3, DW 2026-12-13, a player's
// report: under "you notice nothing" her clothes were changed, she did not see it, and then the new
// outfit appeared when her arms went up). DW: keep the old outfit, on purpose. It is the illusion's
// lie, so it needs what the illusion needs: Illusions allowed and deep enough (60).
//
// Failures this catches: the outfit not held under "you notice nothing" or "you will not notice
// being undressed"; held without the Illusions permission, or too shallow; not let go by "you
// notice changes to your clothes again" or "you notice everything again"; an illusion said in its
// own words taken away by the clothing release, or replaced by the notice line.
const HYP = 246108;
const dress = { Asset: { Name: "Dress", Group: { Name: "Cloth", Category: "Appearance", Clothing: true } } };
const bikini = { Asset: { Name: "Bikini", Group: { Name: "Cloth", Category: "Appearance", Clothing: true } } };
const emoticon = { Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } };
globalThis.Player = {
	MemberNumber: 1,
	Name: "Missy",
	ExtensionSettings: {},
	ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [emoticon, dress],
	ActivePose: [],
	IsPlayer: () => true,
};
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const toHer = [];
globalThis.ChatRoomSendLocal = (m) => toHer.push(String(m));
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterSetActivePose = () => {};
const toHyp = [];
globalThis.ServerSend = (_t, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (m?.type === "trigger-status") toHyp.push(m.text);
};
const lastOwnScreen = (lines) => lines.filter((t) => /own screen/.test(t)).at(-1) ?? "";
const told = () => lastOwnScreen(toHyp);
const herNote = () => lastOwnScreen(toHer);
const clearTold = () => { toHyp.length = 0; toHer.length = 0; };
const shadow = { Appearance: [], IsPlayer: () => false };
globalThis.CharacterLoadSimple = () => shadow;
globalThis.CharacterRefresh = () => {};

const { voice, storage, session, illusion, suppression } = await import("./harness-bundle.mjs");
session.installSession();
// What her own screen draws: the DrawCharacter hook, handed her, draws either her or the stand-in.
let drawHook = null;
illusion.installIllusion({ hookFunction: (_n, _p, fn) => (drawHook = fn) });
const drawn = () => {
	let out = null;
	drawHook([Player, 0, 0, 1], (args) => (out = args[0] === Player ? "as she is" : args[0].Appearance.map((i) => i.Asset.Name).filter((n) => n !== "Emoticon")));
	return out;
};

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
// What the illusion would draw for her: the snapshot's garments, or null when she is drawn as she is.
const held = () => illusion.illusionSnapshot()?.map((i) => i.name) ?? null;
const say = (line) => voice.handleSpokenLine(HYP, line);
const under = (depth) => {
	session.safeword();
	Player.Appearance = [emoticon, dress];
	check(`forced under at ${depth}`, session.forceTrance(HYP, depth, depth), null);
};

storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
storage.setFeature("hypnoEnabled", true);
for (const k of ["suppressClothing", "suppressBondage", "suppressActivities", "illusionControl"]) storage.setFeature(k, true);

// --- the report: notice nothing, then her clothes are changed ------------------------------------
under(80);
clearTold();
say("Missy, you notice nothing");
check("clothing changes are not noticed", suppression.isSuppressed("clothing"), true);
// v1.53.4: both are told what her screen does.
check("the hypnotist is told the outfit is kept", /keeps the outfit they had/.test(told()), true);
check("  and she gets no complaint", herNote(), "");
check("and her old outfit is held on her screen", held(), ["Dress"]);
Player.Appearance = [emoticon, bikini];
check("changed: she still sees the dress", held(), ["Dress"]);
check("  drawn: the dress", drawn(), ["Dress"]);
// The report: her arms go up, still under. Failure: the bikini appears.
Player.ActivePose = ["Yoked"];
check("arms raised, still under: still the dress", drawn(), ["Dress"]);
say("Missy, you notice everything again");
check("notice everything: she sees what she wears", held(), null);
check("  drawn as she is", drawn(), "as she is");
Player.ActivePose = [];

// --- the narrower line does the same, and its own release lets go --------------------------------
under(80);
say("Missy, you will not notice being undressed");
check("not noticing being undressed holds the outfit", held(), ["Dress"]);
say("Missy, you notice changes to your clothes again");
check("noticing changes again lets it go", held(), null);
check("  and the chat lines come back", suppression.isSuppressed("clothing"), false);

// --- the gates: Illusions, and depth -------------------------------------------------------------
storage.setFeature("illusionControl", false);
under(80);
clearTold();
say("Missy, you notice nothing");
check("without Illusions: messages hidden", suppression.isSuppressed("clothing"), true);
check("  but her screen shows what she wears", held(), null);
// v1.53.4 (DW: "it did not complain to either of us"). Failure: silence.
check("  the hypnotist is told why", /still shows changes to their clothes \(Illusions not permitted\)/.test(told()), true);
check("  and so is she", /Illusions is off in your ECHS permissions/.test(herNote()), true);
storage.setFeature("illusionControl", true);
under(45);
clearTold();
say("Missy, you notice nothing");
check("too shallow for an illusion (45 < 60): messages hidden", suppression.isSuppressed("clothing"), true);
check("  but nothing held", held(), null);
check("  the hypnotist is told the depth it needs", /still shows changes.*Illusions needs 60/.test(told()), true);
check("  and so is she", /not deep enough for Illusions/.test(herNote()), true);
// Without Clothing Changes allowed, nothing about the outfit is said (the category line covers it).
storage.setFeature("suppressClothing", false);
under(80);
clearTold();
say("Missy, you notice nothing");
check("clothing not permitted: no outfit line", [told(), herNote()], ["", ""]);
storage.setFeature("suppressClothing", true);

// --- an illusion said in its own words belongs to that line --------------------------------------
under(80);
say("Missy, your clothes look the same to you");
check("the illusion line holds the outfit", held(), ["Dress"]);
say("Missy, you will not notice being undressed");
say("Missy, you notice changes to your clothes again");
check("the clothing release leaves the illusion line's outfit", held(), ["Dress"]);
// And the other order: notice first, then the illusion line takes it over.
under(80);
say("Missy, you will not notice being undressed");
say("Missy, your clothes look the same to you");
say("Missy, you notice changes to your clothes again");
check("taken over by the illusion line, the clothing release leaves it", held(), ["Dress"]);

// --- every movement (DW 2026-12-13: "standing to kneel, kneel to stand, moving arms, all
// positions"). Each is a redraw of her own view; each must take the clothes from the held outfit.
// Run with the bondage-hiding view off and on, since they rebuild by different paths (on: the
// poses come from Player.PoseMapping, as BC drew them; off: from Player.ActivePose).
const rope = { Asset: { Name: "HempRope", Group: { Name: "ItemArms", Category: "Item" } } };
const legRope = { Asset: { Name: "HempRope", Group: { Name: "ItemLegs", Category: "Item" } } };
const eyes = { Asset: { Name: "Eyes1", Group: { Name: "Eyes" } }, Property: { Expression: null } };
const blush = { Asset: { Name: "Blush", Group: { Name: "Blush" } }, Property: { Expression: null } };
const MOVES = [
	["kneel", ["Kneel"], { BodyLower: "Kneel" }],
	["stand", [], {}],
	["kneel, legs apart", ["KneelingSpread"], { BodyLower: "KneelingSpread" }],
	["back to standing", ["BaseLower"], {}],
	["legs closed", ["LegsClosed"], { BodyLower: "LegsClosed" }],
	["legs apart", ["Spread"], { BodyLower: "Spread" }],
	["all fours", ["AllFours"], { BodyFull: "AllFours" }],
	["hogtied", ["Hogtied"], { BodyFull: "Hogtied" }],
	["arms up (yoked)", ["Yoked"], { BodyUpper: "Yoked" }],
	["arms over the head", ["OverTheHead"], { BodyUpper: "OverTheHead" }],
	["arms behind, box tie", ["BackBoxTie"], { BodyUpper: "BackBoxTie" }],
	["elbows behind", ["BackElbowTouch"], { BodyUpper: "BackElbowTouch" }],
	["wrists behind", ["BackCuffs"], { BodyUpper: "BackCuffs" }],
	["hands in front", ["TapedHands"], { BodyUpper: "TapedHands" }],
	["kneeling, arms up", ["Kneel", "Yoked"], { BodyLower: "Kneel", BodyUpper: "Yoked" }],
	["arms down again", ["BaseUpper"], {}],
];
for (const hide of [false, true]) {
	const view = hide ? "bondage hidden" : "bondage shown";
	storage.setFeature("hideBondageSight", hide);
	under(80);
	Player.Appearance = [emoticon, dress, eyes, blush];
	Player.ActivePose = [];
	Player.PoseMapping = {};
	say("Missy, you notice nothing");
	Player.Appearance = [emoticon, bikini, eyes, blush];
	// Her own view still shows the dress and not the bikini she now wears.
	const stillDress = () => {
		const d = drawn();
		return Array.isArray(d) && d.includes("Dress") && !d.includes("Bikini");
	};
	check(`${view}: changed, still the dress`, stillDress(), true);
	for (const [name, active, mapping] of MOVES) {
		Player.ActivePose = active;
		Player.PoseMapping = mapping;
		check(`${view}, ${name}: still the dress`, stillDress(), true);
	}
	// Her face and blush change too: drawn live, clothes still held.
	eyes.Property.Expression = "Closed";
	blush.Property.Expression = "High";
	check(`${view}, eyes closed and blushing: still the dress`, stillDress(), true);
	// Tied after the change: rope added (hidden view: its pose drawn, the rope left off).
	Player.Appearance = [emoticon, bikini, eyes, blush, rope, legRope];
	Player.PoseMapping = { BodyUpper: "BackBoxTie", BodyLower: "LegsClosed" };
	check(`${view}, tied up afterwards: still the dress`, stillDress(), true);
	// Untied again, then the bikini taken off too.
	Player.Appearance = [emoticon, eyes, blush];
	Player.PoseMapping = {};
	Player.ActivePose = ["Kneel"];
	const d = drawn();
	check(`${view}, untied, stripped, kneeling: still the dress`, Array.isArray(d) && d.includes("Dress"), true);
	eyes.Property.Expression = null;
	blush.Property.Expression = null;
	say("Missy, you notice everything again");
	check(`${view}: noticing again, drawn as she is`, drawn(), "as she is");
}
storage.setFeature("hideBondageSight", false);
Player.ActivePose = [];
Player.PoseMapping = {};

// --- waking ends it --------------------------------------------------------------------------------
under(80);
say("Missy, you notice nothing");
session.safeword();
check("the safeword lets it go", held(), null);

console.log(`notice-outfit: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
