// Step, Sit and RestHead, v1.34.0: BC activities done to someone KNEELING (R134 Female3DCG
// Prerequisite TargetKneeling; Step and Sit also UseFeet = the actor's CanWalk). "Missy, step on
// Rei", "sit on my lap", "rest your head on Rei's chest". BC's prerequisite check is stubbed the
// way BC does it: the activity is offered only while the acted-on character IsKneeling().
//
// Every block states what failure looks like.
const HYP = 246108, REI = 300;
const KNEEL_ACTS = { Step: ["ItemBreast", "ItemButt", "ItemHead", "ItemNeck", "ItemNose", "ItemPelvis", "ItemTorso"], Sit: ["ItemLegs"], RestHead: ["ItemBreast", "ItemLegs"] };
let canWalk = true;
const runCalls = [];
globalThis.ActivityAllowedForGroup = (char, groupName) => {
	if (!char?.IsKneeling?.()) return [];
	return Object.entries(KNEEL_ACTS)
		.filter(([name, groups]) => groups.includes(groupName) && (name === "RestHead" || canWalk))
		.map(([name]) => ({ Activity: { Name: name }, Group: groupName }));
};
globalThis.AssetGroupGet = (_family, groupName) => ({ Name: groupName });
globalThis.ActivityRun = (actor, acted, groupObj, itemActivity) =>
	runCalls.push({ actor: actor?.MemberNumber, acted: acted?.MemberNumber, activity: itemActivity?.Activity?.Name, group: groupObj?.Name });

const emoticon = { Asset: { Name: "Emoticon", AllowEffect: ["Freeze", "DenialMode", "BlockWardrobe"] }, Property: { Effect: [] } };
globalThis.CurrentTime = 1_000_000;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {},
	Appearance: [emoticon], Effect: [],
	ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0 },
	IsPlayer: () => true,
	HasEffect(e) { return this.Effect.includes(e); },
	CanWalk: () => canWalk,
};
const kneeling = { [HYP]: true, [REI]: true };
const hyp = { MemberNumber: HYP, Name: "GameBot", ArousalSettings: { Active: "Hybrid" }, IsKneeling: () => kneeling[HYP] };
const rei = { MemberNumber: REI, Name: "Rei", ArousalSettings: { Active: "Hybrid" }, IsKneeling: () => kneeling[REI] };
globalThis.Asset = [emoticon.Asset];
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = (C) => (C.Effect = [...emoticon.Property.Effect]);
globalThis.ActivityOrgasmPrepare = () => {};
globalThis.ActivityOrgasmStart = () => {};
globalThis.ActivitySetArousal = () => {};
globalThis.ChatRoomCharacter = [Player, hyp, rei];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendLocal = () => {};
globalThis.CharacterSetActivePose = () => {};
const toHyp = [];
globalThis.ServerSend = (_t, data) => { const m = data?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") toHyp.push(m.text); };

const { voice, storage, session } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- the grammar -----------------------------------------------------------------------------------
// Failure: a wording is missed, lands on the wrong spot, or an everyday line is claimed.
const R = ["Rei", "GameBot"];
const m = (line) => voice.matchTargetedActivityCommand(line, R);
const t = (line) => { const c = m(line); return c && [c.activity, c.target, c.word]; };
check("step on Rei -> her back", t("Missy, step on Rei"), ["Step", "rei", "back"]);
check("step on my chest", t("Missy, step on my chest"), ["Step", "me", "chest"]);
check("step on Rei's bottom", t("Missy, step on Rei's bottom"), ["Step", "rei", "bottom"]);
check("stand on me", t("Missy, stand on me"), ["Step", "me", "back"]);
check("trample Rei", t("Missy, trample Rei"), ["Step", "rei", "back"]);
check("sit on my lap", t("Missy, sit on my lap"), ["Sit", "me", "lap"]);
check("sit in Rei's lap", t("Missy, sit in Rei's lap"), ["Sit", "rei", "lap"]);
check("sit on Rei -> lap", t("Missy, sit on Rei"), ["Sit", "rei", "lap"]);
check("sit down on me", t("Missy, sit down on me"), ["Sit", "me", "lap"]);
check("rest your head on my lap", t("Missy, rest your head on my lap"), ["RestHead", "me", "lap"]);
check("lay your head on Rei's chest", t("Missy, lay your head on Rei's chest"), ["RestHead", "rei", "chest"]);
check("lean your head against me", t("Missy, lean your head against me"), ["RestHead", "me", "lap"]);
check("put your head in my lap", t("Missy, put your head in my lap"), ["RestHead", "me", "lap"]);
check("'stand on your toes' is not claimed", m("Missy, stand on your toes"), null);
check("'sit on the floor' is not claimed", m("Missy, sit on the floor"), null);
check("'rub my back' is still not claimed", m("Missy, rub my back"), null);
check("'touch your lap' is not a self activity", voice.matchActivityCommand("Missy, touch your lap"), null);
check("'rest your head on the pillow' is not a self activity", voice.matchActivityCommand("Missy, rest your head on the pillow"), null);
// The name after "in" / "against" stays on Missy's line.
check("sit in Rei's lap keeps Rei on the line", voice.scopeToAddressee("Missy, sit in Rei's lap", ["Missy"], ["Rei"]).text, "Missy, sit in Rei's lap");
check("'stand Missy' still splits", voice.scopeToAddressee("Natalia, stand Missy cum for me", ["Missy"], ["Natalia"]).text, "Missy, cum for me");

// --- the handler -----------------------------------------------------------------------------------
// Failure: it doesn't land on someone kneeling, lands on someone standing, or the reason is wrong.
for (const k of ["hypnoEnabled", "compelActivity", "compelTouchOthers"]) storage.setFeature(k, true);
session.forceTrance(HYP, 80, 80);
const say = (line) => voice.handleSpokenLine(HYP, line);
const lastRun = () => runCalls.at(-1);
const lastReport = () => toHyp.filter((x) => x.startsWith("[command]")).at(-1) ?? "";
const reset = () => { runCalls.length = 0; toHyp.length = 0; };

reset(); say("Missy, step on Rei.");
check("step on kneeling Rei lands on her back", lastRun(), { actor: 1, acted: REI, activity: "Step", group: "ItemTorso" });
reset(); say("Missy, step on Rei's chest.");
check("step on her chest: ItemBreast", lastRun()?.group, "ItemBreast");
reset(); say("Missy, sit on my lap.");
check("sit on my lap: the hypnotist's legs", lastRun(), { actor: 1, acted: HYP, activity: "Sit", group: "ItemLegs" });
reset(); say("Missy, rest your head on Rei's chest.");
check("rest head on Rei's chest", lastRun(), { actor: 1, acted: REI, activity: "RestHead", group: "ItemBreast" });

kneeling[REI] = false; kneeling[HYP] = false;
reset(); say("Missy, sit on Rei.");
check("Rei standing: nothing runs", runCalls.length, 0);
check("  the hypnotist is told Rei must kneel", lastReport(), `[command] "sit on" didn't land — Rei has to be kneeling first.`);
reset(); say("Missy, rest your head on my lap.");
check("hypnotist standing: told they must kneel", lastReport(), `[command] "rest your head on" didn't land — you have to be kneeling first.`);

kneeling[REI] = true; canWalk = false;
reset(); say("Missy, step on Rei.");
check("legs bound: step does not run", runCalls.length, 0);
check("  and the hypnotist is told why", /legs are bound/.test(lastReport()), true);
reset(); say("Missy, rest your head on Rei's lap.");
check("legs bound: rest head still lands", lastRun()?.activity, "RestHead");

session.safeword();
console.log(`kneel-acts: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
