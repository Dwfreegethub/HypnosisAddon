// The trigger options, each described once (trigger-options.ts, v1.62.0).
//
//   1. Every entry is whole. Failure: a new option that is kept but never shown, or in the popup but not read.
//   2. A trigger planted with an option says so to the hypnotist, and keeps it through a reload.
//      Failure: what "holds while worn" did until v1.61.2, stored and left out of the Saved line.
//   3. One line can ask for several. Failure: the second is lost and nobody is told.
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, Appearance: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: 7, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let told = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") told.push(m.text); };
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};

const { triggerOptions, popupTriggers, storage, session, voice, triggers } = await import("./harness-bundle.mjs");
const { TRIGGER_OPTIONS } = triggerOptions;
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

// --- 1. Each entry ---
const twice = (list) => list.filter((x, i) => list.indexOf(x) !== i);
check("no two share a name or a place on the trigger", [twice(TRIGGER_OPTIONS.map((o) => o.kind)), twice(TRIGGER_OPTIONS.map((o) => o.field))], [[], []]);
check("every one can be said, and is in the popup", TRIGGER_OPTIONS.filter((o) => !o.says.some((s) => s.lines.length) || !o.popup.length).map((o) => o.kind), []);
const readAs = (l) => voice.parseTriggerOptions(`Missy, ${l.label.replace(/ \(.*\)$/, "")}`).map((o) => o.kind);
check("  and what the popup types is read as that option", TRIGGER_OPTIONS.flatMap((o) => o.popup.filter((l) => JSON.stringify(readAs(l)) !== JSON.stringify([o.kind])).map((l) => l.id)), []);
const inPopup = popupTriggers.PLANT_GROUPS.flatMap((g) => g.lines.map((l) => l.id));
check("  and shown there", TRIGGER_OPTIONS.flatMap((o) => o.popup.map((l) => l.id)).filter((id) => !inPopup.includes(id)), []);

// --- 2. Planted, told, and kept ---
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction"]) storage.setFeature(k, true);
storage.setTriggerScope("everyone");
const plant = (...lines) => {
	storage.forgetAllTriggers();
	told = [];
	session.forceTrance(7, 85);
	for (const l of [...lines, "remember trigger"]) voice.handleSpokenLine(7, `Missy, ${l}`);
	session.safeword();
	return storage.listTriggers()[0];
};
const SAMPLE = { once: "this trigger works only once", lifespan: "it lasts 2 hours", strict: "only the exact words", whileWorn: "this trigger holds while you wear it", noRemove: "you cannot take it off", scope: "your owner can use it", uses: "this trigger works 3 times", rest: "it works at most once an hour", whisperOnly: "this trigger only works when whispered", builds: "it grows each time", moment: "this trigger only works while you kneel" };
const blank = { scope: "everyone", lifespanMs: 0, dropOnce: false, strictAll: false };
for (const o of TRIGGER_OPTIONS) {
	check(`${o.kind}: has a sample here`, !!SAMPLE[o.kind], true);
	const start = o.popup.some((l) => l.on !== "compulsion") ? "your trigger word is sleepy time" : "whenever anyone gags you, you cannot move";
	const t = plant(start, "you cannot move", SAMPLE[o.kind]);
	const words = o.told(t, blank);
	check(`${o.kind}: kept on the trigger`, t[o.field] !== undefined, true);
	check(`  the Saved line says it`, !!words && told.some((m) => m.startsWith("[trigger] Saved") && m.includes(words)), true);
	const saved = { ...t };
	triggerOptions.cleanOptions(saved);
	check(`  a reload keeps it`, saved[o.field], t[o.field]);
	saved[o.field] = { junk: 1 };
	triggerOptions.cleanOptions(saved);
	check(`  and drops nonsense`, saved[o.field], undefined);
}

// --- 3. Several in one line ---
const kinds = (l) => voice.parseTriggerOptions(`Missy, ${l}`).map((o) => `${o.kind}=${o.value}`);
check("once, and for 2 hours", kinds("this trigger works once and lasts 2 hours"), ["once=true", "lifespan=7200000"]);
check("once, and it lasts 2 hours", kinds("this trigger works once, and it lasts 2 hours"), ["once=true", "lifespan=7200000"]);
check("once, and will last 2 hours", kinds("it works once and will last 2 hours"), ["once=true", "lifespan=7200000"]);
check("three at once", kinds("anyone can use it, it works every time and it lasts forever"), ["once=false", "lifespan=0", "scope=everyone"]);
check("an action after it is not an option", kinds("this trigger works once and you will stay for 2 hours"), ["once=true"]);
check("exactly is not also 'only me'", kinds("only when I say it exactly"), ["strict=true"]);
check("the same thing twice is said once", kinds("it only works once, once and then it's gone"), ["once=true"]);
const both = plant("your trigger word is sleepy time", "you cannot move", "this trigger works once, and it lasts 2 hours");
check("both are kept", [both.oneShot, both.expiresAt - both.installedAt], [true, 7_200_000]);
check("  and the hypnotist is told of each", told.filter((m) => m.startsWith("[trigger] Noted")).length, 2);

console.log(`option-table: ${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
