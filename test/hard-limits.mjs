// Hard limits (v1.50.0, DW 2026-12-13): single acts she never does, hers alone. The hypnotist hears
// only "they won't do that"; a trigger planted before the limit skips just that step.
//
// Failure looks like: a limited act landing live, being recorded into a trigger, firing from an old
// trigger (or the whole old trigger refused), a kept garment taken off, a release refused, a setup
// or a keyholder changing the list, or the hypnotist learning which list said no.
const HYP = 246108, REI = 999;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [], CanInteract: () => true, CanChangeOwnClothes: () => true,
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Eri" }, { MemberNumber: REI, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
let spoken = [];
globalThis.ChatRoomSendChatMessage = (m) => { spoken.push(m); return true; };
globalThis.CharacterRefresh = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.InventoryRemove = (C, g) => { const i = C.Appearance.findIndex((a) => a.Asset.Group.Name === g); if (i >= 0) C.Appearance.splice(i, 1); };
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drain = () => { for (let g = 0; g < 500; g++) { const i = pending.findIndex((t) => t.live && t.ms < 60_000); if (i < 0) return; pending[i].live = false; pending[i].fn(); } };

const { voice, storage, session, hardLimits: HL, undress, wizard, menu } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- the checks -----------------------------------------------------------------------------------------
check("nothing limited by default", [HL.getHardLimits(), HL.isHardLimited("orgasm-force")], [[], false]);
HL.setHardLimit("cum", true);
HL.setHardLimit("choke", true);
HL.setHardLimit("words", true);
HL.setHardLimit("penetration", true);
HL.setHardLimit("nonsense", true);
check("set, unknown keys ignored", HL.getHardLimits(), ["choke", "penetration", "cum", "words"]);
check("a suggestion id", HL.isHardLimited("orgasm-force"), true);
check("its release is not", HL.isHardLimited("orgasm-allow"), false);
check("an act: id", HL.isHardLimited("act:Choke:neck*2"), true);
check("a feel: id", HL.isHardLimited("feel:PenetrateFast:pussy"), true);
check("a prefix", [HL.isHardLimited("say:1:I obey"), HL.isHardLimited("mustsay:1:yes")], [true, true]);
check("something else is not", HL.isHardLimited("act:Caress:breasts"), false);
check("an aimed command", HL.isActivityLimited("PenetrateSlow"), true);

// --- live ----------------------------------------------------------------------------------------------
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "arousalControl", "compelActivity", "forcedSpeech", "triggerControl", "postureControl", "undressControl", "compelTouchOthers"]) storage.setFeature(k, true);
storage.setFeature("tranceCannotMove", false);
voice.setCommandPacing(false);
const say = (line) => { toHyp = []; voice.handleSpokenLine(HYP, line); drain(); };
session.forceTrance(HYP, 90);
say("Missy, cum for me");
check("cum refused live", /They won't do that/.test(toHyp.join(" ")), true);
check("  with no word of which list", /hard limit/i.test(toHyp.join(" ")), false);
say("Missy, you feel a hand around your throat");
check("a phantom choke refused", /They won't do that/.test(toHyp.join(" ")), true);
say("Missy, you will say 'I obey'");
check("words said for her refused", [spoken.includes("I obey"), /They won't do that/.test(toHyp.join(" "))], [false, true]);
say("Missy, kneel");
check("anything else still lands", /They won't do that/.test(toHyp.join(" ")), false);

// --- recording -------------------------------------------------------------------------------------------
say("Missy, your trigger word is bells");
say("Missy, cum for me");
check("not recorded", /Not recorded — They won't do that/.test(toHyp.join(" ")), true);
say("Missy, kneel");
say("Missy, remember trigger");
const bells = storage.listTriggers().find((t) => t.phrase === "bells");
check("the trigger keeps the rest", bells?.actions, ["kneel"]);

// --- an old trigger -----------------------------------------------------------------------------------------
HL.setHardLimit("words", false);
say("Missy, your trigger word is chime");
say("Missy, you will say 'ding'");
say("Missy, kneel");
say("Missy, remember trigger");
session.wakeByHypnotist(HYP);
HL.setHardLimit("words", true);
spoken = [];
voice.handleSpokenLine(HYP, "chime");
drain();
check("an old trigger skips the limited step", spoken, []);
check("  and still does the rest", voice.isTriggerInEffect(storage.listTriggers().find((t) => t.phrase === "chime")), true);
session.safeword();

// --- clothes ----------------------------------------------------------------------------------------------
HL.setHardLimit("panties", true);
Player.Appearance = ["Cloth", "Bra", "Panties"].map((g) => ({ Asset: { Name: g, Group: { Name: g, Clothing: true } } }));
undress.undress(5);
check("panties stay on", Player.Appearance.map((a) => a.Asset.Group.Name), ["Panties"]);
check("and with only those left she is bare", undress.undress(1).refusal, "already bare");

// --- nobody else changes them --------------------------------------------------------------------------------
wizard.applyPreset("extreme");
check("a setup (Extreme included) leaves them", HL.getHardLimits().length, 5);
check("no keyholder choice reaches them", menu.remoteChoices().some((c) => /limit/i.test(c.key)), false);

console.log(`hard-limits: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
