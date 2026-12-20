// Something she has on, as a compulsion (v1.82.0; DW 2026-12-18, job17 item 13): BC's effects ("whenever you can't
// see"), a slot (the collar), a crafted item's [echs:…] tag, and an item's own name; on, and coming off.
//
// Failure looks like: a hood with its eyes open counting as blind; ECHS's own imagined blindfold counting; a
// state that goes off at login because she was already wearing it; one blindfold setting it off twice; "when
// you are in the dungeon" planting an item; a new entry in WORN_STATES with no sample here.
const HYP = 7;
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ServerSend = () => {};
let said = [];
globalThis.ChatRoomSendChatMessage = (t) => { said.push(t); return true; };
for (const f of ["ChatRoomSendLocal", "ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let now = new Date(2026, 11, 18, 12, 0).getTime();
Date.now = () => now;

const { wornStates: W, storage, session, voice, triggers } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};
const item = (group, name, effect = [], extra = {}) => ({ Asset: { Name: name.replace(/ /g, ""), Description: name, Group: { Name: group }, Effect: effect }, ...extra });

// --- one item that makes each state so: a new entry with no sample fails ---
const SAMPLES = {
	blind: item("ItemHead", "Leather Hood", ["BlindHeavy"]),
	deaf: item("ItemEars", "Heavy Earplugs", ["DeafHeavy"]),
	gagged: item("ItemMouth", "Ball Gag", ["GagMedium"]),
	hands: item("ItemArms", "Armbinder", ["Block"]),
	legs: item("ItemFeet", "Ankle Chain", ["Freeze"]),
	leashed: item("ItemNeckRestraints", "Leash", ["Leash"]),
	caged: item("ItemDevices", "Kennel", ["Enclose"]),
	chaste: item("ItemPelvis", "Chastity Belt", ["Chaste"]),
	plugged: item("ItemButt", "Butt Plug", ["IsPlugged"]),
	vibe: item("ItemVulva", "Vibrating Egg", ["Vibrating"]),
	// v1.95.0: toy speed (BC's Intensity), and her arousal meter, which no item sets: `arousal` is the meter.
	"vibe-high": item("ItemVulva", "Vibrating Egg", ["Vibrating"], { Property: { Intensity: 2 } }),
	"vibe-max": item("ItemVulva", "Vibrating Egg", ["Vibrating"], { Property: { Intensity: 3 } }),
	aroused: { arousal: 50 },
	"very-aroused": { arousal: 75 },
	edge: { arousal: 95 },
	collar: item("ItemNeck", "Leather Collar"),
};
check("every state has a sample", W.WORN_STATES.map((w) => w.key).filter((k) => !SAMPLES[k]), []);
/** A higher level counts as the lower ones too: max is also high and running, the edge also aroused. */
const NESTED = { "vibe-max": ["vibe-high", "vibe"], "vibe-high": ["vibe"], edge: ["very-aroused", "aroused"], "very-aroused": ["aroused"] };
const isOn = (key, sample) => {
	Player.ArousalSettings.Progress = sample?.arousal ?? 0;
	const r = W.wornNow(key, sample && !sample.arousal ? [sample] : []);
	Player.ArousalSettings.Progress = 0;
	return r;
};
for (const w of W.WORN_STATES) {
	check(`${w.key}: its item counts`, isOn(w.key, SAMPLES[w.key]), true);
	check(`  nothing on: not so`, isOn(w.key, null), false);
	check(`  and only its own`, Object.entries(SAMPLES).filter(([k, i]) => k !== w.key && !NESTED[k]?.includes(w.key) && isOn(w.key, i)).map(([k]) => k), []);
}
check("a toy set to low is not high", W.wornNow("vibe-high", [item("ItemVulva", "Egg", ["Vibrating"], { Property: { Intensity: 0 } })]), false);
Player.ArousalSettings = { Active: "Inactive", Progress: 95 };
check("the arousal meter off: never aroused", W.wornNow("aroused", []), false);
Player.ArousalSettings = { Active: "Hybrid", Progress: 60 };
check("arousal:50 at 60", W.wornNow("arousal:50", []), true);
check("arousal:70 at 60", W.wornNow("arousal:70", []), false);
Player.ArousalSettings.Progress = 0;
check("a see-through veil is not blind", W.wornNow("blind", [item("ItemHead", "Veil", ["BlindLight"])]), false);
check("an effect from the item's setting counts", W.wornNow("blind", [item("ItemHood", "Hood", [], { Property: { Effect: ["BlindNormal"] } })]), true);
check("a tag in a crafted description", W.wornNow("tag:pet", [item("ItemNeck", "Collar", [], { Craft: { Name: "Kitty", Description: "Mine. [ECHS:Pet]" } })]), true);
check("  another tag is not it", W.wornNow("tag:pet", [item("ItemNeck", "Collar", [], { Craft: { Name: "Kitty", Description: "[echs:toy]" } })]), false);
check("an item's name", W.wornNow("item:leather collar", [SAMPLES.collar]), true);
check("  or its crafted name", W.wornNow("item:kitty", [item("ItemNeck", "Collar", [], { Craft: { Name: "Kitty Bell" } })]), true);
check("  whole words", W.wornNow("item:collar", [item("ItemNeck", "Collars Galore")]), false);

// --- reading ---
const P = (l) => { const c = voice.parseCondition(`Missy, ${l}`); return c && [c.fireOn, c.worn, c.off, c.rest]; };
check("can't see", P("whenever you can't see, you will kneel"), ["worn", "blind", false, "you will kneel"]);
check("blindfolded", P("when you are blindfolded, kneel")?.slice(1, 3), ["blind", false]);
check("wear a hood", P("when you wear a hood, kneel")?.slice(1, 3), ["blind", false]);
check("gag comes off", P("when your gag comes off, you will say 'thank you'"), ["worn", "gagged", true, "you will say thank you"]);
check("hands bound", P("whenever your hands are tied, you will kneel")?.slice(1, 3), ["hands", false]);
check("hands free", P("when your hands are free, you will kneel")?.slice(1, 3), ["hands", true]);
check("can't walk", P("when you cannot walk, kneel")?.slice(1, 3), ["legs", false]);
check("leashed", P("when you are on a leash, you will kneel")?.slice(1, 3), ["leashed", false]);
check("in a cage", P("when you are in a cage, you will kneel")?.slice(1, 3), ["caged", false]);
check("chastity", P("when you are locked in chastity, you will kneel")?.slice(1, 3), ["chaste", false]);
check("vibrator on", P("when your vibrator turns on, you will moan")?.slice(1, 3), ["vibe", false]);
check("collared", P("when you wear a collar, you will kneel")?.slice(1, 3), ["collar", false]);
check("collar off", P("when your collar comes off, you will kneel")?.slice(1, 3), ["collar", true]);
check("tagged", P("whenever you wear anything tagged pet, you will kneel")?.slice(1, 3), ["tag:pet", false]);
check("tagged, off", P("when something tagged pet comes off, you will kneel")?.slice(1, 3), ["tag:pet", true]);
check("by name", P("whenever you wear the leather collar, you will kneel")?.slice(1, 3), ["item:leather collar", false]);
check("by name, off", P("when you take off the ballet heels, you will kneel")?.slice(1, 3), ["item:ballet heels", true]);
check("toy on high", P("when your toy is on high, you will moan")?.slice(1, 3), ["vibe-high", false]);
check("toy speeds up", P("whenever your vibrator speeds up, you will moan")?.slice(1, 3), ["vibe-high", false]);
check("toy to max", P("when your toy is turned up to max, you will moan")?.slice(1, 3), ["vibe-max", false]);
check("toy slows down", P("when your toy slows down, you will kneel")?.slice(1, 3), ["vibe-high", true]);
check("aroused", P("when you are aroused, you will kneel")?.slice(1, 3), ["aroused", false]);
check("very aroused", P("when you are very aroused, you will kneel")?.slice(1, 3), ["very-aroused", false]);
check("close to the edge", P("when you are close to the edge, you will beg")?.slice(1, 3), ["edge", false]);
check("about to cum", P("whenever you are about to cum, you will kneel")?.slice(1, 3), ["edge", false]);
check("arousal reaches 50", P("when your arousal reaches 50%, you will kneel")?.slice(1, 3), ["arousal:50", false]);
check("arousal drops below 20", P("when your arousal drops below 20, you will kneel")?.slice(1, 3), ["arousal:20", true]);
check("arousal reaches 500 is nothing", P("when your arousal reaches 500, you will kneel"), null);
check("not a room", P("when you are in the dungeon, you will kneel"), null);
check("not nothing", P("when you wear nothing, you will kneel"), null);
check("an act is still an act", P("when anyone gags you, kneel")?.[0], "act");
check("\"you cannot see\" alone is still the suggestion", voice.parseCondition("Missy, you cannot see"), null);

// --- going off ---
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
const poll = (ms = 61_000) => { now += ms; return voice.checkDueCompulsions(now); };
Player.Appearance = [SAMPLES.blind];
session.forceTrance(HYP, 85);
hear("whenever you cannot see, you will say 'dark'");
hear("remember trigger");
session.wakeByHypnotist(HYP);
check("planted while already blind: nothing yet", poll(), 0);
Player.Appearance = [];
check("taken off: nothing", poll(), 0);
Player.Appearance = [SAMPLES.blind];
check("on again: it goes off", poll(), 1);
Player.Appearance = [];
poll(1000);
Player.Appearance = [SAMPLES.blind];
check("flicked on again within 15 s: rests", poll(1000), 0);
check("  then it goes", poll(20_000), 1);
check("  once", poll(), 0);
check("the Saved wording", triggers.describeConditionFor(storage.listTriggers()[0], HYP, "they"), "when they cannot see");

storage.forgetAllTriggers();
session.forceTrance(HYP, 85);
hear("when your gag comes off, you will say 'thank you'");
hear("remember trigger");
session.wakeByHypnotist(HYP);
Player.Appearance = [SAMPLES.gagged];
check("gag on: nothing", poll(), 0);
Player.Appearance = [];
check("gag off: it goes off", poll(), 1);
check("  one-time, used up", storage.listTriggers().length, 0);

// Arousal going off (v1.95.0): when the meter rises past it, once; not if she was already there.
storage.forgetAllTriggers();
Player.Appearance = [];
Player.ArousalSettings.Progress = 10;
session.forceTrance(HYP, 85);
hear("when you are very aroused, you will say 'please'");
hear("remember trigger");
session.wakeByHypnotist(HYP);
check("arousal 10: nothing", poll(), 0);
Player.ArousalSettings.Progress = 72;
check("arousal 72: it goes off", poll(), 1);
check("  one-time, used up", storage.listTriggers().length, 0);
Player.ArousalSettings.Progress = 0;

console.log(`worn: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
