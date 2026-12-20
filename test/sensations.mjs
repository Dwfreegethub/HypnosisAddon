// Sensations (v1.91.0, DW 2026-12-20, job18 item 1): "Missy, you feel warm" (cold, heavy, tingly).
// DW: like the feelings, a line for her and one for the room, with a small face that lasts like one.
//
// Failure looks like: a sensation missed or read as something else, "you feel a little warm" taken
// from arousal, "my arms are heavy" moving her face, a part of the last feeling left on under a
// sensation, "the warmth fades" or waking leaving any of it, or a room line with a raw {token}.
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
	["Missy, you feel warm", "sense-warm"],
	["Missy, you are so warm", "sense-warm"],
	["Missy, a warmth spreads through you", "sense-warm"],
	["Missy, a gentle warmth flows down your arms", "sense-warm"],
	["Missy, you feel a little warm", "arousal-light"],
	["Missy, you feel cold", "sense-cold"],
	["Missy, you are freezing", "sense-cold"],
	["Missy, a chill runs down your spine", "sense-cold"],
	["Missy, you shiver", "sense-cold"],
	["Missy, you feel heavy", "sense-heavy"],
	["Missy, your arms are heavy", "sense-heavy"],
	["Missy, your eyelids are getting heavier", "sense-heavy"],
	["Missy, your whole body feels so heavy", "sense-heavy"],
	["Missy, you feel tingly", "sense-tingly"],
	["Missy, your skin tingles", "sense-tingly"],
	["Missy, a tingle runs down your back", "sense-tingly"],
	["Missy, the warmth fades", "feel-release"],
	["Missy, the heaviness lifts", "feel-release"],
	["Missy, the tingling stops", "feel-release"],
	["Missy, you are no longer cold", "feel-release"],
	["Missy, you feel light again", "feel-release"],
	["Missy, you are not cold", "feel-release"],
	["Missy, you will not feel heavy", null],
	["Missy, I feel warm", null],
	["Missy, my arms are heavy", null],
	["Missy, it is cold in here", null],
]) check(`"${line}"`, voice.matchSuggestion(line), id);

// --- each lands as a face, with her line and the room's ---------------------------------------------
for (const [line, want] of [
	["Missy, you feel warm", { eyes: null, mouth: null, brows: "Soft", blush: "Low" }],
	["Missy, you feel cold", { eyes: null, mouth: "Frown", brows: "Raised", blush: null }],
	["Missy, you feel heavy", { eyes: "Dazed", mouth: "HalfOpen", brows: null, blush: null }],
	["Missy, you feel tingly", { eyes: "Surprised", mouth: null, brows: null, blush: "Low" }],
]) {
	reset();
	under();
	say(line);
	check(`${line}: her face`, faces(), want);
	check(`${line}: her line`, said.some((s) => s.length > 20), true);
	check(`${line}: the room sees it, named`, room.some((r) => /Missy/.test(r) && !/\{/.test(r)), true);
}

// A sensation takes the feeling's place: cold after shy leaves no shy eyes or blush.
reset();
under();
say("Missy, you feel shy");
say("Missy, you feel cold");
check("shy, then cold: cold's face only", faces(), { eyes: null, mouth: "Frown", brows: "Raised", blush: null });
say("Missy, you feel warm");
check("cold, then warm: warm's face only", faces(), { eyes: null, mouth: null, brows: "Soft", blush: "Low" });

// The ways out.
say("Missy, the warmth fades");
check("the warmth fades: face back", faces(), bare);
say("Missy, you feel heavy");
say("Missy, relax your face");
check("relax your face: face back", faces(), bare);
say("Missy, you feel tingly");
session.wakeByHypnotist(HYP);
drain();
check("gone on waking", faces(), bare);

// Not permitted: nothing moves.
reset();
storage.setFeature("postureControl", false);
under();
say("Missy, you feel heavy");
check("no Posture Control: no face", faces(), bare);
storage.setFeature("postureControl", true);

// A trigger can hold one.
reset();
under();
say("Missy, your trigger word is snowflake");
say("Missy, a chill runs down your spine");
say("Missy, remember trigger");
session.wakeByHypnotist(HYP);
drain();
say("snowflake");
check("a trigger's sensation", faces(), { eyes: null, mouth: "Frown", brows: "Raised", blush: null });

console.log(`sensations: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
