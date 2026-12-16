// The action table (v1.54.0, trigger-actions.ts): one entry per kind of trigger action, in place of
// five prefix chains in voice.ts. The words below were taken from v1.53.7's describeAction, so this
// pins that moving them changed nothing a player reads.
//
// Failure looks like: a trigger list reading differently, an id read by the wrong kind ("see:real" as
// a seeing illusion, which would show "you see ..." and clear the wrong thing), a held body part not
// put back or not let go, or triggers.ts importing voice.ts again (the old import cycle).
import { readFileSync } from "node:fs";
globalThis.Player = { MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", Appearance: [], Effect: [], ExtensionSettings: {}, IsPlayer: () => true, HasEffect: () => false, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player];
globalThis.ChatRoomData = { Name: "x" };
for (const f of ["ChatRoomSendLocal", "ServerSend", "ChatRoomCharacterUpdate", "CharacterLoadEffect", "CharacterRefresh", "ChatRoomSendEmote", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const logged = [];
console.debug = (...a) => logged.push(a.map(String).join(" "));
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { voice, triggerActions, selftouch, storage, build } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// [id, the kind that reads it (null: a suggestion's, or nothing's), its words in v1.53.7]
const CASES = [
	["touch:all", "touch", "you cannot touch yourself"],
	["touch:breasts", "touch", "you cannot touch your breasts"],
	["trance-drop", "drop", "you drop straight into trance"],
	["react:gone", "react", "a reaction that is gone"],
	["say:1:I obey", "say", "you say \"I obey\""],
	["say:3:yes", "say", "you say \"yes\" 3 times"],
	["feel:Caress:thighs", "phantom", "you feel a hand on your thighs"],
	["feel:Kiss:", "phantom", "you feel lips on your neck"],
	["pet:cat:only", "pet", "you can only make meows"],
	["pet:cat:mixed", "pet", "you can't speak without meows"],
	["mustsay:1:yes", "must-say", "nothing else comes out until you say \"yes\""],
	["mustsay:2:I hear and obey", "must-say", "nothing else comes out until you say \"I hear and obey\" 2 times"],
	["see:real", "real", "the bindings feel real"],
	["see:naked", "see", "you see yourself naked"],
	["see:bound:Cloth/TShirt", "see", "see:bound:Cloth/TShirt"],
	["see:", "see", "see:"],
	["act:sip", "act", "you take a sip of your drink"],
	["act:vague*2", "act", "you touch yourself somewhere 2 times"],
	["act:genital", "act", "you touch yourself between your legs"],
	["act:bare:nod", "act", "you nod"],
	["act:Caress:breasts*3", "act", "you caress your breasts 3 times"],
	["act:Choke:neck*2", "act", "you choke your neck 2 times"],
	["kneel", null, "kneel"],
	["movement-block", null, "you cannot move"],
	["no-such-id", null, "no-such-id"],
];
for (const [id, kind, words] of CASES) {
	check(`${id}: read by ${kind ?? "the suggestions"}`, triggerActions.kindOf(id)?.name ?? null, kind);
	check(`${id}: reads as before`, triggerActions.describeAction(id), words);
	check(`${id}: voice.ts still gives the same`, voice.describeAction(id), words);
	check(`${id}: one kind only`, triggerActions.ACTION_KINDS.filter((k) => k.match(id)).length <= 1 || id === "see:real", true);
}
// "see:real" also starts with "see:"; the real kind must come first (failure: it reads as a seeing illusion).
const order = triggerActions.ACTION_KINDS.map((k) => k.name);
check("real is tried before see", order.indexOf("real") < order.indexOf("see"), true);

// Put back and let go, for a held kind. Failure: a carried body-part block not restored, or kept.
selftouch.clearSelfTouchBlocks();
triggerActions.reapplyAction("touch:breasts");
check("touch put back", selftouch.selfTouchSnapshot().groups.length > 0, true);
triggerActions.undoAction("touch:breasts");
check("touch let go", selftouch.selfTouchSnapshot().groups.length, 0);
triggerActions.reapplyAction("touch:all");
check("all of her put back", selftouch.selfTouchSnapshot().all, true);
triggerActions.undoAction("touch:all");
check("all of her let go", selftouch.selfTouchSnapshot().all, false);
// A one-off kind holds nothing: no error, nothing done.
triggerActions.reapplyAction("say:1:I obey");
triggerActions.undoAction("act:sip");
check("one-off kinds: nothing to put back or let go", true, true);

// The import cycle stays gone. Failure: triggers.ts or trigger-actions.ts importing voice.ts.
const imports = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
check("triggers.ts does not import voice.ts", /from "\.\/voice"/.test(imports("triggers.ts")), false);
check("trigger-actions.ts does not import voice.ts", /from "\.\/voice"/.test(imports("trigger-actions.ts")), false);
// v1.63.1: triggers.ts, effects.ts and the trigger wording split. Failure: a part imports what it was split from.
for (const f of ["trigger-words.ts", "trigger-record.ts", "trigger-strength.ts", "trigger-conditions.ts", "trigger-notes.ts"])
	check(`${f} does not import voice.ts`, /from "\.\/voice"/.test(imports(f)), false);
for (const f of ["trigger-strength.ts", "trigger-conditions.ts", "triggers.ts"])
	check(`${f} does not import trigger-record.ts`, /from "\.\/trigger-record"/.test(imports(f)), false);
check("effects.ts does not import poses.ts", /from "\.\/poses"/.test(imports("effects.ts")), false);
// v1.55.0: the suggestion table split out of voice.ts. Failure: it imports voice.ts back.
check("voice-suggestions.ts does not import voice.ts", /from "\.\/voice"/.test(imports("voice-suggestions.ts")), false);

// Firing (v1.54.1: fireTrigger reads each kind's gate, hold and steps from the table). One trigger
// holding every kind, fired three ways; the log lines are v1.53.7's, before the table, word for word.
// Failure: an action gated, counted (holding / compel / too weak) or skipped differently from before.
build.setDebugFlag(true);
const FIRE_ACTIONS = ["touch:breasts", "touch:nonsense", "react:gone", "say:2:I obey", "feel:Caress:thighs", "pet:cat:only", "mustsay:1:yes", "see:real", "see:naked", "see:", "act:sip*2", "act:Caress:breasts", "kneel", "movement-block", "no-such-id"];
const FEATURES = ["hypnoEnabled", "triggerControl", "selfTouchControl", "forcedSpeech", "arousalControl", "speechRestriction", "illusionControl", "compelActivity", "postureControl", "movementRestriction"];
const fired = [];
for (const [label, depth, off] of [["all on, deep", 95, []], ["all on, shallow", 25, []], ["some off, deep", 95, ["forcedSpeech", "illusionControl", "selfTouchControl", "compelActivity"]]]) {
	for (const k of FEATURES) storage.setFeature(k, !off.includes(k));
	const phrase = `probe${depth}${off.length}`;
	storage.saveTrigger({ phrase, actions: FIRE_ACTIONS, installedBy: 2, installedByName: "H", installedAt: Date.now(), plantedDepth: depth, plantedChemical: false, reinforcedAt: Date.now(), firings: 0 });
	logged.length = 0;
	voice.fireTriggerAsPlanter(storage.listTriggers().find((t) => t.phrase === phrase));
	fired.push(`== ${label}`, ...logged.filter((l) => l.includes('trigger "')).map((l) => l.replace(/\[[^\]]*\] /, "")));
}
const FIRED_BEFORE = [
	"== all on, deep",
	"trigger \"probe950\" firing 13 step(s) — 6 holding, 5 compel — at strength 95",
	"trigger \"probe950\" will release itself in 5 minutes",
	"== all on, shallow",
	"trigger \"probe250\": say too weak at 25",
	"trigger \"probe250\": feel:Caress:thighs too weak at 25",
	"trigger \"probe250\": must-say too weak at 25",
	"trigger \"probe250\": see:naked too weak at 25",
	"trigger \"probe250\" firing 8 step(s) — 5 holding, 2 compel — at strength 25 (4 too weak)",
	"trigger \"probe250\" will release itself in 5 minutes",
	"== some off, deep",
	"trigger \"probe954\": touch:breasts skipped, selfTouchControl not granted",
	"trigger \"probe954\": touch:nonsense skipped, selfTouchControl not granted",
	"trigger \"probe954\": say skipped, forcedSpeech not granted",
	"trigger \"probe954\": must-say skipped, forcedSpeech not granted",
	"trigger \"probe954\": see:naked skipped, illusionControl not granted",
	"trigger \"probe954\": act:sip*2 skipped, compelActivity not granted",
	"trigger \"probe954\": act:Caress:breasts skipped, compelActivity not granted",
	"trigger \"probe954\" firing 5 step(s) — 4 holding, 1 compel — at strength 95",
	"trigger \"probe954\" will release itself in 5 minutes",
];
check("firing: as many log lines as before", fired.length, FIRED_BEFORE.length);
FIRED_BEFORE.forEach((line, i) => check(`firing line ${i + 1}`, fired[i], line));

console.log(`action-table: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
