// The illusions review (v1.66.0): what ends an illusion and what must not, what "feels real" lets go of,
// and the two lists (bindings.ts, garments.ts). Each check's failure is what a player saw.
const HYP = 246108;
const grp = (Name, extra = {}) => ({ Name, Description: Name, ...extra });
const item = (group, asset, extra = {}) => ({ Asset: { Name: asset, Description: asset, Group: grp(group, extra) } });
const emoticon = { Asset: { Name: "Emoticon", Group: grp("Emoticon") }, Property: {} };
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, IsPlayer: () => true,
	AssetFamily: "Female3DCG", Appearance: [item("BodyUpper", "Female"), item("Cloth", "TShirt", { Clothing: true }), emoticon], ActivePose: [], PoseMapping: {},
};
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomSendChatMessage = () => true;
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = () => {};
globalThis.CharacterRefresh = () => {};
const shadow = { Name: "", IsPlayer: () => false };
globalThis.CharacterLoadSimple = () => shadow;
// The real items' own effects (live R134 Female3DCG.js), and legs rope's first option adding Slow.
const ASSETS = {
	"ItemArms/HempRope": ["Block", "BlockWardrobe"], "ItemLegs/HempRope": [], "ItemFeet/HempRope": [],
	"ItemMouth/BallGag": ["BlockMouth", "GagMedium"], "ItemHead/LeatherBlindfold": ["BlindNormal", "BlockWardrobe"], "ItemArms/MetalCuffs": ["Lock", "Block", "BlockWardrobe"], "ItemFeet/SteelAnkleCuffs": ["CuffedFeet"], "ItemFeet/FloorShackles": ["Freeze", "BlockWardrobe", "MapImmobile"],
};
globalThis.AssetGet = (_f, g, a) => (ASSETS[`${g}/${a}`] ? { Name: a, Group: grp(g, { Category: "Item" }), Extended: true, Effect: ASSETS[`${g}/${a}`] } : null);
globalThis.ExtendedItemInit = (_C, it) => { it.Property = it.Asset.Group.Name === "ItemLegs" ? { Effect: ["Slow", "Freeze"] } : {}; return true; };
globalThis.ExtendedItemSetOptionByRecord = () => {};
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

const { voice, storage, session, illusion, effects, recovery, feelReal } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const REAL = ["Block", "Prone", "Slow", "CuffedArms", "CuffedLegs", "CuffedFeet", "BlockMouth", "GagMedium", "BlindNormal"];
const held = () => REAL.filter((e) => effects.heldByUs(e));
let clock = Date.now();
Date.now = () => clock;
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "illusionControl", "movementRestriction"]) storage.setFeature(k, true);
const { see, trust, carry, suppression, held: heldStates } = await import("./harness-bundle.mjs");
for (const k of ["movementRestriction", "speechRestriction", "sightControl", "clothingRestriction", "postureControl", "carryForward", "triggerControl", "hearingControl", "suppressClothing", "suppressBondage", "suppressActivities"]) storage.setFeature(k, true);
const say = (line) => { voice.handleSpokenLine(HYP, line); drainPaced(); };
const start = (...lines) => { session.safeword(); carry.releaseCarried("test"); illusion.clearIllusion(); session.forceTrance(HYP, 90); toHyp = []; said = []; lines.forEach(say); };
const shown = () => illusion.currentSees().map(see.seeActionId);
const ROPE_ALL = "see:bound:ItemArms/HempRope+ItemLegs/HempRope+ItemFeet/HempRope";
ASSETS["ItemMouth/ClothGag"] = ["BlockMouth", "GagLight"]; ASSETS["Cloth/TShirt"] = []; ASSETS["ItemArms/Armbinder"] = ["Block"];

// --- 1. a trigger letting go ends only what it brought ---
storage.saveTrigger({ phrase: "ribbon", actions: ["see:bound:ItemArms/HempRope"], installedBy: HYP, installedByName: "GameBot", installedAt: clock, plantedDepth: 80, plantedChemical: false, reinforcedAt: clock, firings: 0 });
start("Missy, you see yourself naked", "Missy, all of this will stay with you", "Missy, wake up");
clock += 5000; say("ribbon");
check("naked stayed, and the trigger's rope beside it", shown(), ["see:naked", "see:bound:ItemArms/HempRope"]);
say("Missy, you are released from ribbon");
check("the trigger let go: only the rope went", shown(), ["see:naked"]);
illusion.clearIllusion(); illusion.showSee({ kind: "strip", slots: ["Bra", "Shoes"] }); illusion.undoSee({ kind: "strip", slots: ["Bra"] });
check("  a bra's trigger leaves the shoes off", shown(), ["see:off:Shoes"]);

// --- 2. swapped while real ---
const FLOOR = { kind: "bind", ghosts: [{ group: "ItemFeet", asset: "FloorShackles" }] };
session.safeword(); storage.setFeature("tranceCannotMove", false); start();
illusion.showSee(FLOOR); feelReal.makeReal(() => null);
check("floor shackles, real: she can't move", effects.heldByUs("Freeze"), true);
illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemFeet", asset: "SteelAnkleCuffs" }] }); feelReal.makeReal(() => null);
check("swapped for ankle cuffs: free of the shackles, cuffed", [effects.heldByUs("Freeze"), effects.heldByUs("BlockWardrobe"), held()], [false, false, ["CuffedFeet"]]);

// --- 3. refused outright is not on ---
start("Missy, you see yourself gagged"); storage.setFeature("speechRestriction", false);
say("Missy, the gag feels real"); say("Missy, your wrists are bound in rope");
check("a gag refused, then rope: the rope holds nothing", [feelReal.isReal(), held()], [false, []]);
storage.setFeature("speechRestriction", true);

// --- 4. asked, denied, described ---
for (const [line, want] of [["Missy, does it feel real", null], ["Missy, do the ropes feel real to you", null], ["Missy, the ropes don't feel real", "unreal"], ["Missy, the ropes do not feel real", "unreal"], ["Missy, the shackles feel real", "real"], ["Missy, the straps are real", "real"], ["Missy, make it feel real", "real"]])
	check(line, feelReal.matchFeelReal(line), want);
start("Missy, you feel the ropes tighten around you");
check("a line about ropes with no illusion: no complaint", toHyp, []);

// --- 5. really tied ---
Player.Appearance.push(item("ItemArms", "HempRope", { Category: "Item" }));
start("Missy, your wrists are bound tight behind your back");
check("really tied, and described: no illusion, nothing hidden, nothing said", [shown(), illusion.illusionHides("bondage"), toHyp, said], [[], false, [], []]);
say("Missy, you see cuffs on your wrists");
check("  asked for outright: the hypnotist is told why not", [shown(), toHyp.some((t) => /really are wearing something there/.test(t))], [[], true]);
say("Missy, you see yourself tied up");
check("  the places still free are imagined", shown(), [ROPE_ALL]);
Player.Appearance.pop();

// --- 6. the words ---
for (const line of ["the handcuffs are gone", "your ropes are gone", "the shackles fall away", "the bonds vanish"]) {
	start("Missy, you see yourself tied up", `Missy, ${line}`);
	check(`"${line}" ends it`, shown(), []);
}
start("Missy, you see yourself tied up", "Missy, you see yourself gagged", "Missy, they feel real");
const before = held();
say("Missy, all of this will stay with you"); say("Missy, your gag is gone");
check("the gag is gone: the rope stays, shown, held and carried", [shown(), before.includes("GagMedium"), held(), carry.carriedIds().filter((c) => c.startsWith("see:bound"))], [[ROPE_ALL], true, ["Block", "Slow"], [ROPE_ALL]]);
say("Missy, the ropes are gone");
check("  then the ropes: everything", [shown(), held()], [[], []]);
const realGet = globalThis.AssetGet;
globalThis.AssetGet = (f, g, a) => { const x = realGet(f, g, a); if (x && a === "Armbinder") x.Description = "Leather Armbinder"; return x; };
start(); illusion.showSee({ kind: "bind", ghosts: [{ group: "ItemArms", asset: "Armbinder" }, { group: "ItemLegs", asset: "HempRope" }] });
say("Missy, the armbinder feels real");
check("a picked item by its own name feels real", held().includes("Block"), true);
say("Missy, the armbinder is gone");
check("  and is gone, alone", [shown(), held()], [["see:bound:ItemLegs/HempRope"], ["Slow"]]);
globalThis.AssetGet = realGet;
const strip = (line) => { const s = see.matchSeeIllusion(line); return s ? see.seeActionId(s) : null; };
check("clothes: one list for both", [strip("you see yourself without your leggings"), strip("you see yourself without your cardigan"), strip("you see yourself without your t-shirt")], ["see:off:SuitLower", "see:off:ClothOuter", "see:off:ClothOuter+Cloth+ClothAccessory"]);

// --- 7. a worn item's option changed: her view is drawn again ---
let redrawn = 0;
globalThis.CharacterRefresh = () => { redrawn++; };
let draw; illusion.installIllusion({ hookFunction: (_n, _p, f) => { draw = () => f([Player], () => {}); } });
start("Missy, you see yourself naked");
const worn = { ...item("ItemArms", "HempRope", { Category: "Item" }), Property: { TypeRecord: { typed: 0 } } };
Player.Appearance.push(worn); draw(); redrawn = 0; draw();
check("nothing changed: not redrawn", redrawn, 0);
worn.Property = { TypeRecord: { typed: 4 } }; draw();
check("its option changed: redrawn", redrawn, 1);
Player.Appearance.pop();

// --- 8. a reload ---
const reload = () => { const s = heldStates.saveHeld(); illusion.clearIllusion(); illusion.freezeAppearance("line"); illusion.clearIllusion(); heldStates.restoreHeld(s); };
start("Missy, you notice nothing");
check("not noticing keeps the outfit", illusion.illusionHeldBy(), "notice");
reload();
check("  after a reload it is still that line's", illusion.illusionHeldBy(), "notice");
const dressed = Player.Appearance;
start(); Player.Appearance = dressed.filter((i) => !i.Asset.Group.Clothing); illusion.freezeAppearance(); Player.Appearance = dressed;
reload();
check("frozen with nothing on: still so after a reload", illusion.illusionSnapshot(), []);

// --- 9. what stayed is not covered by the next trance's clothes freeze ---
start("Missy, you see yourself naked", "Missy, all of this will stay with you", "Missy, wake up");
storage.setFeature("tranceClothingFreeze", true); session.forceTrance(HYP, 80);
check("under again: still naked to herself", [shown(), illusion.illusionHeldBy()], [["see:naked"], null]);
storage.setFeature("tranceClothingFreeze", false);

// --- 10. the ungarbled copy ---
const line = { Type: "Chat", Sender: 5 }, meta = { OriginalMsg: "come here (brb)" };
suppression.setHearing({ kind: "voice", member: HYP }); suppression.markUnheard(line);
check("hearing one voice: OOC only, and no ungarbled copy", [suppression.hearingFilter(line, "mmf hmm (brb)", () => {}, meta), meta], [{ msg: "(brb)" }, {}]);
const meta2 = { OriginalMsg: "kneel (brb)" }, line2 = { Type: "Chat", Sender: HYP };
suppression.setHearing(null); suppression.markVeiled(line2);
check("words that slip past: the same", [suppression.veilFilter(line2, "nnl (brb)", () => {}, meta2), meta2], [{ msg: "(brb)" }, {}]);

console.log(`illusion-edges: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
