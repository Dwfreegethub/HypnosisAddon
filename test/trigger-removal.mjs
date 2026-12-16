// Removing a trigger planted in you (v1.29.0; DW 2026-11-28): her setting "When I try to remove a
// trigger": Legacy (it is removed; the default) / Struggle (one of four: removed, weakened, set off,
// stronger; weighted by strength; one try every 30 minutes whichever trigger; Forget All not offered;
// her planter told) / Can't (only its planter or a full keyholder). Extreme sets Can't.
//
// Failure looks like: Legacy no longer removing; Struggle removing every time, or never; a weak and a
// strong trigger with the same odds; a second try inside 30 minutes, or a try at another trigger
// slipping past the wait; a weakened trigger not weaker, or one weakened past nothing left standing;
// a set-off that does not fire; the planter not told; Forget All still clearing everything in
// Struggle or Can't; Can't removing; Extreme not setting Can't.
const ME = 1, HYP = 7;
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const { removal: X, storage, session, voice, wizard, menu, triggers } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction"]) storage.setFeature(k, true);
/** Plant "word" at this depth, then wake her (removal is refused while a session runs). */
const plant = (word) => {
	session.forceTrance(HYP, 85);
	for (const l of [`Missy, your trigger word is ${word}`, "Missy, you cannot move", "Missy, remember trigger"]) voice.handleSpokenLine(HYP, l);
	session.safeword();
};
const find = (word) => storage.listTriggers().find((t) => t.phrase === word);
const indexOf = (word) => voice.sweptTriggers().findIndex((t) => t.phrase === word) + 1;
const T0 = 10_000_000;

// --- the odds ---
check("a Drifting trigger mostly gives way", X.struggleOdds(5), [40, 35, 15, 10]);
check("a Blank one mostly fights back", X.struggleOdds(85), [10, 25, 35, 30]);
check("Entranced is between", X.struggleOdds(45), [25, 30, 25, 20]);
check("a roll lands on its share", [0, 0.39, 0.41, 0.76, 0.95].map((r) => X.pickOutcome(5, r)), ["removed", "removed", "lowered", "fired", "raised"]);

// --- Legacy: as before ---
check("Legacy is where it starts", storage.getTriggerRemoval(), "legacy");
plant("velvet bell");
check("Legacy removes it", [X.tryForgetTrigger(indexOf("velvet bell"), T0), find("velvet bell")], [`Trigger 1 forgotten.`, undefined]);
check("a number that is not there", X.tryForgetTrigger(9, T0), "There is no trigger 9.");

// --- Can't ---
plant("silver chain");
storage.setTriggerRemoval("cant");
check("Can't refuses, saying who can", X.tryForgetTrigger(1, T0), "You can't remove triggers planted in you (your Triggers tab setting). Whoever planted one can, by saying so, and so can a full keyholder.");
check("  and it stays", !!find("silver chain"), true);
check("  the settings Forget refuses the same", menu.purgePlanted(1), "You can't remove triggers planted in you (your Triggers tab setting). Whoever planted one can, by saying so, and so can a full keyholder.");
check("  Forget All refuses", /can't remove triggers/.test(voice.clearAllRefusal() ?? ""), true);

// --- Struggle ---
storage.setTriggerRemoval("struggle");
check("Struggle: Forget All is not offered", voice.clearAllRefusal(), "Your triggers don't all come out at once: try them one at a time (one try every 30 minutes).");
const chain = find("silver chain");
check("  it was planted Blank", triggers.triggerStrength(chain), 85);
hidden = []; local = [];
check("weakened (a roll in its share)", X.tryForgetTrigger(1, T0, 0.2), "");
check("  one step weaker", find("silver chain").plantedDepth, 65);
check("  she is told", local.at(-1), "[Trigger 1 loosens but holds on: it is weaker now (Deep).]");
check("  its planter, here, is told privately", hidden.find((h) => h.to === HYP && h.type === "trigger-status")?.text, '[trigger] Missy tried to remove "silver chain": it weakened (Deep).');
check("a second try within 30 minutes waits", X.tryForgetTrigger(1, T0 + 10 * 60_000, 0), "You tried to pull one out 10 minutes ago. You can try again in 20 minutes.");
plant("ember glow");
check("  whichever trigger it is", X.tryForgetTrigger(indexOf("ember glow"), T0 + 10 * 60_000, 0).startsWith("You tried to pull one out"), true);
check("  and nothing changed", find("silver chain").plantedDepth, 65);
let at = T0 + 31 * 60_000;
check("after 30 minutes: stronger", X.tryForgetTrigger(indexOf("silver chain"), at, 0.99), "");
check("  one step stronger", find("silver chain").plantedDepth, 85);
check("  said", local.at(-1), "[Trigger " + indexOf("silver chain") + " digs in deeper. It is stronger now (Blank).]");
at += 31 * 60_000;
X.tryForgetTrigger(indexOf("silver chain"), at, 0.99);
check("  never past the top", find("silver chain").plantedDepth, 99);
at += 31 * 60_000;
const firedBefore = find("ember glow").firings ?? 0;
check("set off", X.tryForgetTrigger(indexOf("ember glow"), at, 0.5), "");
check("  it fired, as if its planter said it", (find("ember glow").firings ?? 0) > firedBefore, true);
check("  she is told why", local.some((l) => /Pulling at trigger \d sets it off\./.test(l)), true);
at += 31 * 60_000;
// Weakened past what is left: it comes out.
find("silver chain").plantedDepth = 25;
storage.updateTriggers();
check("a weak one: the odds favour it giving way", X.struggleOdds(triggers.triggerStrength(find("silver chain"))), [33, 33, 20, 15]);
const n = indexOf("silver chain");
check("weakened past nothing: it comes out", [X.tryForgetTrigger(n, at, 0.5), find("silver chain"), local.at(-1)], ["", undefined, `[Trigger ${n} comes loose. It is gone.]`]);
at += 31 * 60_000;
check("one it set off is now holding her, so it can't be tried", /is holding you right now/.test(X.tryForgetTrigger(indexOf("ember glow"), at, 0)), true);
plant("quiet word"); // the safeword in plant() lets ember glow go too
check("removed (a roll in its share)", [X.tryForgetTrigger(indexOf("quiet word"), at, 0), find("quiet word")], ["", undefined]);

// --- Extreme still refuses, whatever the setting ---
plant("last word");
storage.setTriggerRemoval("legacy");
storage.startExtremeLock("trial");
check("Extreme refuses removal", /Locked by Extreme/.test(X.tryForgetTrigger(1, at + 99 * 60_000)), true);
storage.clearExtremeLock();

// --- templates ---
wizard.applyPreset("extreme");
storage.clearExtremeLock();
check("Extreme sets Can't", storage.getTriggerRemoval(), "cant");
wizard.applyPreset("balanced");
check("Balanced sets Legacy", storage.getTriggerRemoval(), "legacy");
check("a keyholder has the choice, after trigger sets", menu.remoteChoices().at(-10)?.key, "triggerRemoval");

console.log(`trigger-removal: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
