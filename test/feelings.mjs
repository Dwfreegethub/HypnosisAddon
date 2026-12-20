// Feelings (v1.89.0, DW 2026-12-20, job17 item 16): "Missy, you feel happy" (giggly, shy, proud,
// obedient). DW: a face of several parts, a line for her, one for the room; it lasts like a face.
//
// Failure looks like: a feeling missed or read as another suggestion, "I am so proud of you" or
// "don't be shy" moving her face, a part of the last feeling left on under a new one, "the feeling
// fades" or "relax your face" leaving any of it, a feeling surviving the wake, or nothing told when
// no part of her face could take it.
const HYP = 246108;
const ALLOW = {
	Eyes: ["Closed", "Dazed", "Shy", "Sad", "Horny", "Lewd", "VeryLewd", "Heart", "HeartPink", "LewdHeart", "LewdHeartPink", "Dizzy", "Daydream", "ShylyHappy", "Angry", "Surprised", "Scared"],
	Mouth: ["Frown", "Sad", "Pained", "Angry", "HalfOpen", "Open", "Ahegao", "Moan", "TonguePinch", "LipBite", "Happy", "Devious", "Laughing", "Grin", "Smirk", "Pout"],
	Eyebrows: ["Raised", "Lowered", "OneRaised", "Harsh", "Angry", "Soft"],
	Blush: ["Low", "Medium", "High", "VeryHigh", "Extreme", "ShortBreath"],
};
ALLOW.Eyes2 = ALLOW.Eyes;
const part = (group) => ({ Asset: { Name: group, ColorableLayerCount: 1, Group: { Name: group, AllowExpression: ALLOW[group] } }, Color: "Default", Property: { Expression: null } });
const emoticonAsset = { Name: "Emoticon", Group: { Name: "Emoticon" }, Effect: [], AllowEffect: [] };
globalThis.Asset = [emoticonAsset];
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [part("Eyes"), part("Eyes2"), part("Mouth"), part("Blush"), part("Eyebrows"), { Asset: emoticonAsset, Property: {} }],
	Effect: [], ActivePose: ["BaseUpper", "BaseLower"],
	IsPlayer() { return true; },
	HasEffect(e) { return this.Effect.includes(e); },
	CanWalk() { return !this.HasEffect("Freeze"); },
};
globalThis.InventoryGet = (C, group) => C.Appearance.find((i) => i.Asset.Group.Name === group) ?? null;
let faceSets = 0;
globalThis.CharacterSetFacialExpression = (C, group, expr) => {
	if (group === "Eyes") CharacterSetFacialExpression(C, "Eyes2", expr);
	const item = InventoryGet(C, group === "Eyes1" ? "Eyes" : group);
	if (!item || !item.Asset.Group.AllowExpression) return;
	if (expr != null && !item.Asset.Group.AllowExpression.includes(expr)) return;
	if (item.Property.Expression == expr) return;
	item.Property.Expression = expr;
	faceSets++;
};
globalThis.CharacterGetEffects = () => [];
globalThis.CharacterLoadEffect = (C) => { C.Effect = []; };
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseSetActive = () => {};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let room = [];
globalThis.ChatRoomSendEmote = (m) => room.push(String(m));
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomSendChatMessage = () => true;
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drain = () => {
	for (let g = 0; g < 1000; g++) {
		const i = pending.findIndex((t) => t.live && t.ms < 60_000);
		if (i < 0) return;
		pending[i].live = false;
		pending[i].fn();
	}
};

const { voice, storage, session, timers, carry } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "postureControl", "carryForward", "triggerControl"]) storage.setFeature(k, true);
storage.setFeature("tranceCannotMove", false);
const under = () => session.forceTrance(HYP, 80);
const say = (line, who = HYP) => { toHyp = []; said = []; room = []; voice.handleSpokenLine(who, line); drain(); };
const face = (g) => InventoryGet(Player, g).Property.Expression;
const faces = () => ({ eyes: face("Eyes"), mouth: face("Mouth"), brows: face("Eyebrows"), blush: face("Blush") });
const bare = { eyes: null, mouth: null, brows: null, blush: null };
const reset = () => {
	session.safeword();
	timers.clearAllTimers();
	storage.forgetAllTriggers();
	for (const g of ["Eyes", "Eyes2", "Mouth", "Blush", "Eyebrows"]) InventoryGet(Player, g).Property.Expression = null;
	storage.setFaceSaved(undefined);
	storage.setTranceEyes("");
	toHyp = []; said = []; room = [];
};

// --- the wordings ------------------------------------------------------------------------------------
for (const [line, id] of [
	["Missy, you feel happy", "feel-happy"],
	["Missy, you're so happy", "feel-happy"],
	["Missy, you are feeling cheerful", "feel-happy"],
	["Missy, you feel giggly", "feel-giggly"],
	["Missy, you feel all silly", "feel-giggly"],
	["Missy, you feel shy", "feel-shy"],
	["Missy, you are suddenly bashful", "feel-shy"],
	["Missy, you feel proud", "feel-proud"],
	["Missy, you are proud of yourself", "feel-proud"],
	["Missy, feel proud", "feel-proud"],
	["Missy, you feel obedient", "feel-obedient"],
	["Missy, you are docile", "feel-obedient"],
	["Missy, you will feel so obedient", "feel-obedient"],
	["Missy, the feeling fades", "feel-release"],
	["Missy, you feel like yourself again", "feel-release"],
	["Missy, you are no longer shy", "feel-release"],
	["Missy, you feel sad", "mouth-sad"],
	["Missy, I am so proud of you", null],
	["Missy, don't be shy", null],
	["Missy, I feel happy", null],
	["Missy, you do not feel happy", null],
]) check(`"${line}"`, voice.matchSuggestion(line), id);

// --- each lands as a face, with her line and the room's ---------------------------------------------
for (const [line, want] of [
	["Missy, you feel happy", { eyes: null, mouth: "Happy", brows: "Soft", blush: "Low" }],
	["Missy, you feel giggly", { eyes: null, mouth: "Laughing", brows: "Raised", blush: "Medium" }],
	["Missy, you feel shy", { eyes: "Shy", mouth: null, brows: "Soft", blush: "High" }],
	["Missy, you feel proud", { eyes: null, mouth: "Smirk", brows: "Raised", blush: null }],
	["Missy, you feel obedient", { eyes: "Daydream", mouth: "HalfOpen", brows: "Soft", blush: null }],
]) {
	reset();
	under();
	say(line);
	check(`${line}: her face`, faces(), want);
	check(`${line}: her line`, said.some((s) => s.length > 20), true);
	check(`${line}: the room sees it, named`, room.some((r) => /Missy/.test(r)), true);
}

// A new feeling lets go of the parts of the last one it does not set: shy eyes do not stay on proud.
reset();
under();
say("Missy, you feel shy");
say("Missy, you feel proud");
check("shy, then proud: proud's face only", faces(), { eyes: null, mouth: "Smirk", brows: "Raised", blush: null });

// The ways out.
say("Missy, the feeling fades");
check("the feeling fades: face back", faces(), bare);
say("Missy, you feel giggly");
say("Missy, relax your face");
check("relax your face: face back", faces(), bare);
say("Missy, you feel happy");
say("Missy, that will stay with you");
check("not carried", carry.isCarried("feel-happy"), false);
session.wakeByHypnotist(HYP);
drain();
check("gone on waking", faces(), bare);

// A face she made since is hers: the feeling fading leaves it.
reset();
under();
say("Missy, you feel happy");
say("Missy, pout");
say("Missy, the feeling fades");
check("a pout said since stays", [face("Mouth"), face("Eyebrows"), face("Blush")], ["Pout", null, null]);

// Not permitted: nothing moves.
reset();
storage.setFeature("postureControl", false);
under();
say("Missy, you feel shy");
check("no Posture Control: no face", faces(), bare);
storage.setFeature("postureControl", true);

// No part of her face can take it: told (rule 5).
reset();
const saved = Player.Appearance;
Player.Appearance = saved.filter((i) => !["Mouth", "Eyebrows", "Blush"].includes(i.Asset.Group.Name));
under();
say("Missy, you feel proud");
check("no face parts: the hypnotist is told", toHyp.some((t) => /did not land: face-blocked/.test(t)), true);
Player.Appearance = saved;

// A trigger can hold one.
reset();
under();
say("Missy, your trigger word is sunshine");
say("Missy, you feel happy");
say("Missy, remember trigger");
session.wakeByHypnotist(HYP);
drain();
say("sunshine");
check("a trigger's feeling", faces(), { eyes: null, mouth: "Happy", brows: "Soft", blush: "Low" });

console.log(`feelings: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
