// Who may use the lasting effects (v1.60.0, job14.md Part D): illusions, planting triggers, and
// suggestions that outlive the trance. One depth; her "Lasting effects are for" setting says who.
//
//   1. Default owner, lovers and friends. Her keyholders, trust 65, toy mode always; blocked never.
//   2. Someone else is refused at any depth, and told it is not about depth. Friends are not.
//   3. Arousal and deepening count: one depth, and a new trigger fades at the usual speed. One
//      planted with arousal's help before this keeps its fast fading.
//   4. The hypnotist's popup is told which are not theirs, apart from "too shallow".
//   5. Existing players get the default; someone under the Extreme lock keeps it wide open. What the
//      old settings said is left as saved, so an older build still finds it.
const PAT = 11, KIM = 12, ZED = 13;
const friends = [];
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, FriendList: friends,
	HasOnBlacklist: () => false, HasOnWhitelist: () => false, IsOwnedByCharacter: (C) => C.owner === true,
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
const person = (n, Name) => ({ MemberNumber: n, Name, IsLoverOfCharacter() { return this.lover === true; } });
globalThis.ChatRoomCharacter = [Player, person(PAT, "Pat"), person(KIM, "Kim"), person(ZED, "Zed")];
const pat = ChatRoomCharacter[1];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [], whispers = [];
globalThis.ServerSend = (type, data) => {
	if (type !== "ChatRoomChat") return;
	if (data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message });
};
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendChatMessage = () => true;
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.CharacterLoadSimple = () => ({ Appearance: [], IsPlayer: () => false });
globalThis.CharacterRefresh = () => {};
globalThis.InventoryGet = () => null;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const LZ = (await import("lz-string")).default;
const { storage, lasting, session, triggers, carry, depth, voice } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const told = () => hidden.map((m) => JSON.stringify(m)).join(" | ");
for (const k of ["hypnoEnabled", "movementRestriction", "illusionControl", "triggerControl", "carryForward"]) storage.setFeature(k, true);
const plant = (who, name, word) => {
	hidden = [];
	triggers.beginRecording(who, name, word);
	const open = triggers.isRecording();
	if (open) triggers.recordAction("movement-block"), triggers.commitRecording();
	return open;
};

// --- 1. who ----------------------------------------------------------------------------------------
check("default: owner, lovers and friends", storage.getLastingFor(), "friends");
check("a stranger: no", lasting.lastingAllowed(PAT), false);
friends.push(PAT);
check("a friend: yes", lasting.lastingAllowed(PAT), true);
storage.setLastingFor("lovers");
check("  not when it is lovers only", lasting.lastingAllowed(PAT), false);
pat.lover = true;
check("  a lover is", lasting.lastingAllowed(PAT), true);
storage.setLastingFor("owner");
check("  not when it is owner only", lasting.lastingAllowed(PAT), false);
pat.lover = false;
pat.owner = true;
check("her owner always", lasting.lastingAllowed(PAT), true);
pat.owner = false;
storage.setKeyholder(PAT, "Pat", "minimal");
check("anyone with her keys, the lowest level too", lasting.lastingAllowed(PAT), true);
storage.removeKeyholder(PAT);
storage.setTrustValue(KIM, "Kim", 60);
check("trust 60: no", lasting.lastingAllowed(KIM), false);
storage.setTrustValue(KIM, "Kim", 66);
check("trust 66: yes", lasting.lastingAllowed(KIM), true);
storage.setTrustValue(KIM, "Kim", 0);
session.giveTrust(KIM, "Kim");
check('"I trust you" does not: it is for one induction', lasting.lastingAllowed(KIM), false);
session.safeword();
storage.setAccessLevel(KIM, "Kim", "toy");
check("toy for this person: yes", lasting.lastingAllowed(KIM), true);
storage.setLastingFor("everyone");
storage.setAccessLevel(KIM, "Kim", "blocked");
check("blocked: never, even at everyone", lasting.lastingAllowed(KIM), false);
storage.setAccessLevel(KIM, "Kim", "normal");
storage.setLastingFor("friends");

// --- 2. refused, and told why ------------------------------------------------------------------------
session.forceTrance(ZED, 95);
check("a stranger at 95: no trigger", plant(ZED, "Zed", "velvet morning"), false);
check("  told it is not about depth", [/Going deeper won't help/.test(told()), /Take them deeper/.test(told())], [true, false]);
check("  nor a suggestion that stays", /Lasting effects are for/.test(carry.carryThese(ZED, "Zed", ["movement-block"]).refusal ?? ""), true);
hidden = [];
voice.handleSpokenLine(ZED, "Missy, you cannot tell what you are wearing");
check("  nor an illusion", [/Lasting effects are for/.test(told()), voice.appliedSuggestions?.().includes("illusion-block") ?? false], [true, false]);
hidden = [];
voice.handleSpokenLine(ZED, "Missy, you see yourself naked");
check("  nor a seeing one", /Lasting effects are for/.test(told()), true);
hidden = [];
voice.handleSpokenLine(ZED, "Missy, you cannot move");
check("  everything else still lands", /Refused/.test(told()), false);

// --- 4. the popup's report ---------------------------------------------------------------------------
const notTheirs = (who) => (key) => lasting.lastingRefusal(key, who) !== null;
const f = storage.getFeatures();
check("the report: not theirs, apart from too shallow", depth.gateReport(f, notTheirs(ZED)).who, ["illusionControl"]);
check("  a friend's report has none of it", [depth.gateReport(f, notTheirs(PAT)).who, depth.gateReport(f, notTheirs(PAT)).ok.includes("illusionControl")], [undefined, true]);
session.safeword();

// --- 3. one depth --------------------------------------------------------------------------------------
session.forceTrance(PAT, 59);
check("a friend at 59: told to go deeper", [plant(PAT, "Pat", "velvet morning"), /Take them deeper first/.test(told())], [false, true]);
session.safeword();
session.forceTrance(PAT, 60);
check("  at 60, however she got there: planted", plant(PAT, "Pat", "velvet morning"), true);
const t = storage.listTriggers()[0];
check("  at that depth, fading as usual", [t?.plantedDepth, t?.plantedChemical], [60, false]);
const old = { ...t, phrase: "older word", reinforcedAt: Date.now() - 86_400_000 };
check("a day on, fading set to never: still whole", triggers.triggerStrength(old), 60);
check("  one from before, bought with arousal: gone", triggers.triggerStrength({ ...old, plantedChemical: true }), 0);
// Taken off the list later: what they planted stays, and they can still set it off.
friends.length = 0;
check("no longer a friend: their trigger still fires", triggers.triggersFiredBy(PAT, "velvet morning").length, 1);
session.safeword();

// --- 5. settings from before ------------------------------------------------------------------------------
const saved = () => JSON.parse(LZ.decompressFromBase64(storage.exportSettings()));
const reload = (extra) => {
	const { lastingFor, ...blob } = saved();
	storage.importSettings(LZ.compressToBase64(JSON.stringify({ ...blob, ...extra })));
};
reload({ chemicalReach: { triggerControl: true } });
check("before v1.60.0: the default", storage.getLastingFor(), "friends");
check("  the old arousal choice is kept as saved", saved().chemicalReach, { triggerControl: true });
reload({ extremeLockUntil: Date.now() + 9e8, extremeLockStage: "trial" });
check("under the Extreme lock: everyone but her blacklist", storage.getLastingFor(), "notblack");
storage.setLastingFor("friends");
reload({ lastingFor: saved().lastingFor });
check("  and a keyholder's change to the default holds", storage.getLastingFor(), "friends");

console.log(`lasting: ${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
