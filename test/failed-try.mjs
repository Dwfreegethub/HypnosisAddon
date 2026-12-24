// A failed attempt (v1.101.0, DW job18 item 13): told to do what she can't, she tries, and the room sees it.
//
// What a player would try, and what must happen (every Trance Default off, only the permissions named here):
//   - tied, told to stand, touch herself, spank Rei, strip: a try of its own for each, and the hypnotist told why
//   - gagged and told to kiss: the gagged kiss, for real, which counts as a kiss; told to lick: a try
//   - say it again and again: she gets more frantic, up to a whimper, never more; another order starts over
//   - spam it: one try every 10 seconds
//   - not allowed by her, by her settings in BC, or by the one it is aimed at: no try, nothing in the room
//   - nothing in the way: no try. A compulsion that can't pose her: private, as before
//   - an expression she has on already stays; the safeword and waking start the count over
const HYP = 246108, REI = 999;
const fx = new Set();
let blockedMouth = false, denied = new Set(), possible = true;
const face = { Blush: null, Eyebrows: null };
globalThis.Player = { MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {}, IsPlayer: () => true, GetPronouns: () => "SheHer", ArousalSettings: { Active: "Hybrid", Progress: 0 }, ActivePose: [], Appearance: [],
	HasEffect: (e) => fx.has(e), CanInteract: () => !fx.has("Block"), CanWalk: () => !fx.has("Freeze"), IsGagged: () => blockedMouth };
const rei = { MemberNumber: REI, Name: "Rei", AssetFamily: "Female3DCG", IsPlayer: () => false };
const gm = { MemberNumber: HYP, Name: "GameBot", AssetFamily: "Female3DCG", IsPlayer: () => false };
globalThis.ChatRoomCharacter = [Player, gm, rei];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let toHyp = [], room = [], priv = [], ran = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.text) toHyp.push(m.text); };
globalThis.ChatRoomSendEmote = (m) => room.push(m);
globalThis.ChatRoomSendLocal = (m) => priv.push(String(m));
globalThis.ChatRoomSendChatMessage = () => true;
for (const f of ["CharacterRefresh", "ChatRoomCharacterUpdate", "CharacterSetActivePose"]) globalThis[f] = () => {};
let poseOk = false;
globalThis.PoseAvailable = () => poseOk;
globalThis.InventoryGet = (_C, g) => (g in face ? { Property: { Expression: face[g] } } : null);
globalThis.InventoryRemove = () => {};
let faced = [];
globalThis.CharacterSetFacialExpression = (_C, g, e, t) => { faced.push([g, e, t]); face[g] = e; };
// BC's activities, as far as they are read.
const ACTS = { Kiss: ["ZoneAccessible", "UseMouth"], GaggedKiss: ["IsGagged"], Lick: ["ZoneAccessible", "UseTongue"], Caress: ["ZoneAccessible", "UseHands"], Cuddle: [], Spank: ["UseHands"], MasturbateHand: ["ZoneNaked", "UseHands"], Nod: [], Wiggle: [], SipItem: ["UseHands"] };
let belt = false;
globalThis.ActivityCheckPrerequisite = (p, a, b, g) => (/^Use(Hands|Arms)$/.test(p) ? !fx.has("Block") : /^Use(Mouth|Tongue)$/.test(p) ? !blockedMouth : p === "IsGagged" ? blockedMouth : /^Zone/.test(p) ? !(belt && b === Player && g.Name.startsWith("ItemVulva")) : true);
globalThis.ActivityCheckPermissions = (act, C) => !denied.has(`${C.MemberNumber}:${act.Name}`);
globalThis.ActivityPossibleOnGroup = () => possible;
globalThis.InventoryIsBlockedByDistance = () => false;
globalThis.AssetGetActivity = (_f, n) => (ACTS[n] ? { Name: n, Prerequisite: ACTS[n] } : null);
globalThis.AssetGroupGet = (_f, n) => ({ Name: n });
globalThis.ActivityAllowedForGroup = (C, g) => (!possible ? [] : Object.keys(ACTS).filter((n) => !(n === "GaggedKiss" && C === Player) && ACTS[n].every((p) => ActivityCheckPrerequisite(p, Player, C, { Name: g })) && ActivityCheckPermissions({ Name: n }, C) && ActivityCheckPermissions({ Name: n }, Player)).map((n) => ({ Activity: { Name: n } })));
globalThis.ActivityRun = (_a, C, g, a) => ran.push([a.Activity.Name, C.Name, g.Name]);
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drain = () => { for (let k = 0; k < 500; k++) { const i = pending.findIndex((t) => t.live && t.ms < 30_000); if (i < 0) return; pending[i].live = false; pending[i].fn(); } };
let now = Date.now();
Date.now = () => now;

const { voice, storage, session, failedTry, compulsionKinds, onNow } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
storage.setLastingFor("everyone");
for (const k of Object.keys(storage.getFeatures())) if (/^trance/.test(k)) storage.setFeature(k, false);
for (const k of ["hypnoEnabled", "postureControl", "compelActivity", "compelTouchOthers", "undressControl", "triggerControl"]) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
const clear = () => { room = []; priv = []; toHyp = []; ran = []; faced = []; };
const fresh = () => { session.safeword(); drain(); storage.forgetAllTriggers(); now += 3_600_000; fx.clear(); blockedMouth = false; belt = false; possible = true; denied = new Set(); poseOk = false; face.Blush = face.Eyebrows = null; session.forceTrance(HYP, 95); clear(); };
const say = (line, wait = 11_000) => { now += wait; clear(); voice.handleSpokenLine(HYP, `Missy, ${line}`); drain(); return room.length; };
const roomSays = (re) => room.length === 1 && re.test(room[0]) && !/[{}]|undefined/.test(room[0]);

// --- a try for each ------------------------------------------------------------------------------------
fresh();
say("stand");
check("stand", [roomSays(/Missy (tries to stand|starts to rise)/), toHyp.some((t) => /"stand" matched but did not land/.test(t))], [true, true]);
say("kneel");
check("kneel: its own", roomSays(/shifts, trying|bends as far/), true);
check("  not listed as on her", onNow.onNowList().includes("kneel"), false);
poseOk = true; say("kneel spread"); poseOk = false;
say("put your hands behind your back");
check("arms: their own", roomSays(/shoulders strain|arms twitch/), true);
fx.add("Block");
say("touch your breasts");
check("touch herself, tied", [roomSays(/her breasts/), ran, toHyp.some((t) => /arms or hands are bound/.test(t))], [true, [], true]);
say("hug Rei");
check("a hug needs no hands: it happens", [ran.map((r) => r[0]), room], [["Cuddle"], []]);
say("spank Rei");
check("spank Rei, tied", [roomSays(/Rei/), ran, toHyp.some((t) => /They tried: their arms or hands are bound/.test(t))], [true, [], true]);
say("strip");
check("  the hypnotist is told why", toHyp.some((t) => /They tried, but their hands are bound/.test(t)), true);
check("strip, tied", roomSays(/fumbles at her clothes|starts to undo/), true);
check("  and she is told too", priv.length > 0, true);
fx.clear();
belt = true;
say("finger your pussy");
say("touch your pussy");
check("a belt in the way", [roomSays(/finds? something in the way|what covers it/), ran], [true, []]);
fx.add("Freeze");
say("touch your breasts");
check("frozen by a restraint", roomSays(/strains to move/), true);

// --- the gagged kiss ------------------------------------------------------------------------------------
fresh();
blockedMouth = true;
say("kiss Rei");
check("gagged: the gagged kiss, for real, no try", [ran, room], [[["GaggedKiss", "Rei", "ItemMouth"]], []]);
say("kiss me three times");
check("  three times", ran.map((r) => r[0]), ["GaggedKiss", "GaggedKiss", "GaggedKiss"]);
check("  it is a kiss for a compulsion", compulsionKinds.doesMatches({ act: "kiss" }, "GaggedKiss", ["ItemMouth"]) && compulsionKinds.doesMatches({ act: "kiss" }, "GagKiss", ["ItemMouth"]), true);
say("lick Rei's neck");
check("gagged: a lick is only tried", [ran, roomSays(/lick Rei/)], [[], true]);
denied.add(`${REI}:GaggedKiss`).add(`${REI}:Kiss`);
say("kiss Rei");
check("Rei allows no kiss: no kiss, no try", [ran, room], [[], []]);
fresh();
say("kiss Rei");
check("no gag: the plain kiss", ran, [["Kiss", "Rei", "ItemMouth"]]);

// --- building ------------------------------------------------------------------------------------------
fresh();
const levels = [];
for (let i = 0; i < 6; i++) { say("stand"); levels.push([room.length, /whimper|helpless/.test(room[0] ?? ""), faced.map((f) => f[0]).join("+")]); face.Blush = face.Eyebrows = null; }
check("again and again: harder, then only a whimper", levels, [[1, false, "Blush"], [1, false, "Blush+Eyebrows"], [1, false, "Blush+Eyebrows"], [1, true, "Blush+Eyebrows"], [1, true, "Blush+Eyebrows"], [1, true, "Blush+Eyebrows"]]);
check("the face goes by itself", faced.every((f) => f[2] > 0), true);
check("spammed: one in ten seconds, the hypnotist still told", [say("stand", 1000), toHyp.length > 0], [0, true]);
say("kneel");
check("another order starts over", /shifts, trying|bends as far/.test(room[0]), true);
say("stand"); say("stand", 4 * 60_000);
check("left alone for four minutes: starts over", /tries to stand|starts to rise/.test(room[0]), true);
face.Blush = "Extreme";
say("stand");
check("a face she has on stays", faced.some((f) => f[0] === "Blush"), false);
say("stand"); say("stand");
session.safeword(); drain(); session.forceTrance(HYP, 95);
say("stand");
check("the safeword starts the count over", /tries to stand|starts to rise/.test(room[0]), true);

// --- no try ---------------------------------------------------------------------------------------------
fresh();
fx.add("Block");
storage.setFeature("compelActivity", false);
say("touch your breasts");
check("she has not allowed it: nothing in the room", room, []);
storage.setFeature("compelActivity", true);
possible = false;
say("touch your breasts");
check("her BC zones say no: nothing", room, []);
possible = true;
denied.add(`${REI}:Spank`);
say("spank Rei");
check("Rei doesn't allow it: nothing", room, []);
rei.AllowItem = false; denied.clear();
say("spank Rei");
check("  nor with item permission off", room, []);
delete rei.AllowItem;
fx.clear();
say("touch your breasts");
check("nothing in the way: she just does it", [ran.length, room], [1, []]);
say("struggle");
check("struggle with nothing on: no try", room, []);
const was = storage.getRoomVoice?.();
if (storage.setRoomVoice) { storage.setRoomVoice(false); say("stand"); check("her reactions hidden: the room sees nothing", room, []); storage.setRoomVoice(was ?? true); }

// --- triggers --------------------------------------------------------------------------------------------
fresh();
say("your trigger word is velvet rope"); say("touch your breasts"); say("remember trigger");
session.wakeByHypnotist(HYP); drain();
fx.add("Block"); now += 60_000; clear();
voice.handleSpokenLine(HYP, "velvet rope"); drain();
check("a trigger word she can't obey: she tries", room.filter((l) => /her breasts/.test(l)).length, 1);
fresh();
say("whenever anyone kisses you, you will touch your breasts"); say("remember trigger");
session.wakeByHypnotist(HYP); drain();
fx.add("Block"); now += 60_000; clear();
voice.noteActivity(REI, "Kiss"); drain();
check("a compulsion she can't obey: nothing in the room", room.filter((l) => /breasts/.test(l)), []);

// Every line fills, for every kind and level.
const bad = [];
for (const kind of ["stand", "pose", "arms", "self", "covered", "gag", "gagself", "reach", "legs", "nod", "undress", "frozen"]) for (let r = 0; r < 8; r++) { fresh(); for (let i = 0; i < 4; i++) { now += 11_000; room = []; failedTry.failedTry(kind, kind, { verb: "kiss", who: "Rei", part: "breasts" }); if (room.length !== 1 || /[{}]|undefined|\b(\w+) \1\b(?<!again)/.test(room[0].replace("over and over", "").replace("again and again", "").replace("trying and trying", ""))) bad.push(room[0]); } }
check("every line fills in", bad, []);

console.log(`failed-try: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
