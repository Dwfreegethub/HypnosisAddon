// Turning the safeword off (v1.27.0; a player's feedback, DW's decisions 2026-11-28): she may turn it
// off after two warnings; her BC owner holding full keys turns it off at once; a full keyholder needs
// her Accept; only her owner or a full keyholder turns it back on; while off, unticking Hypnosis
// Enabled, importing settings and a setup that switches hypnosis off are held too; /echs reset
// confirm brings it back.
//
// Failure looks like: off after one warning, or after a No; the safeword still ending a trance while
// off, or refusing silently; her own way to turn it back on; Hypnosis Enabled unticked, an import or
// "Hypnotist only" switching hypnosis off while it is off; a keyholder without full keys changing it;
// a full keyholder turning it off without her Accept; her owner being asked; a reset leaving it off;
// Extreme's notice still promising the safeword.
const ME = 1, OWNER = 100, KAY = 200, MOE = 300;
const makeEl = (tag) => ({
	tagName: tag.toUpperCase(), id: "", className: "", style: {}, children: [], parent: null, listeners: {}, type: "",
	_text: "",
	get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); },
	set textContent(v) { this.children = []; this._text = String(v); },
	appendChild(k) { k.parent = this; this.children.push(k); return k; },
	remove() { if (this.parent) { this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } },
	addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
	click() { for (const fn of this.listeners.click ?? []) fn({ type: "click" }); },
});
const body = makeEl("body");
const walk = (n, id) => { if (n.id === id) return n; for (const c of n.children) { const f = walk(c, id); if (f) return f; } return null; };
globalThis.document = { body, createElement: makeEl, getElementById: (id) => (id === "TextAreaChatLog" ? {} : walk(body, id)) };
const owner = { MemberNumber: OWNER, Name: "Olga" }, kay = { MemberNumber: KAY, Name: "Kay" }, moe = { MemberNumber: MOE, Name: "Moe" };
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }], IsOwnedByCharacter: (C) => C === owner };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, owner, kay, moe];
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
const registered = [];
globalThis.CommandCombine = (cmd) => registered.push(cmd);

const { safewordOff: S, storage, messaging, session, ask, menu, wizard, remote, commands, extreme } = await import("./harness-bundle.mjs");
remote.installRemote({ hookFunction: () => {} });
commands.installCommands();
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const box = () => document.getElementById(ask.ASK_ID);
const title = () => (box() ? box().children[0].textContent : null);
const button = (label) => { const find = (n) => (n.tagName === "BUTTON" && n.textContent === label ? n : n.children.map(find).find(Boolean)); return box() ? find(box()) : null; };
const echs = (tag, args = "") => registered.find((c) => c.Tag === "echs").Subcommands.find((s) => s.Tag === tag).Action(args);
const deliver = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const req = (from, action) => { hidden = []; local = []; deliver(from, { type: "remote-request", feature: "settings", action }); return hidden.filter((h) => h.to === from).at(-1)?.settingsResult ?? null; };
const under = () => session.isHypnotized();

storage.setFeature("hypnoEnabled", true);
check("on to begin with", S.safewordIsOff(), false);
session.forceTrance(KAY, 60, 60);
session.safeword();
check("the safeword ends a trance", under(), false);

// Her own switch: two warnings.
echs("safewordoff");
await settle();
check("the first warning", title(), "Turn your safeword off?");
button("Keep my safeword").click();
await settle();
check("  keeping it changes nothing", [S.safewordIsOff(), box()], [false, null]);
echs("safewordoff");
await settle();
button("I understand").click();
await settle();
check("the second warning", title(), "Are you sure?");
check("  says nobody holds her full keys yet", /Nobody holds your full keys/.test(box().textContent), true);
button("Keep it").click();
await settle();
check("  keeping it at the second changes nothing", S.safewordIsOff(), false);
echs("safewordoff");
await settle();
button("I understand").click();
await settle();
local = [];
button("Turn my safeword off").click();
await settle();
check("two yeses turn it off", S.safewordIsOff(), true);
check("  and she is told who can undo it", local.at(-1), "[Your safeword is off. Only your BC owner or a full keyholder can turn it back on.]");

// While off.
session.forceTrance(KAY, 60, 60);
local = [];
session.safeword();
check("the safeword does nothing now", under(), true);
check("  and says so, and how out", /^\[Your safeword is off \(you turned it off, .+\)\. Only your BC owner or a full keyholder can turn it back on\. \/echs reset confirm erases all your ECHS data/.test(local.at(-1)), true);
echs("safeword");
check("  /echs safeword too", under(), true);
local = [];
echs("safewordoff");
await settle();
check("she can't turn it back on herself, only told", [box(), S.safewordIsOff()], [null, true]);
check("Hypnosis Enabled can't be unticked", menu.fixedRowLocked("hypnoEnabled", false), true);
check("  other boxes are not held by it", menu.fixedRowLocked("movementRestriction", false), false);
check("an import is refused", storage.importSettings(storage.exportSettings()).ok, false);
wizard.applyPreset("hypnotist");
check("'Hypnotist only' can't switch hypnosis off", storage.getFeatures().hypnoEnabled, true);
check("Extreme's notice no longer promises the safeword", (storage.startExtremeLock("trial"), extreme.extremeRefusal().endsWith("Your safeword is off.")), true);
storage.clearExtremeLock();

// Keyholders.
storage.setKeyholder(KAY, "Kay", "full");
storage.setKeyholder(MOE, "Moe", "moderate");
storage.setKeyholder(OWNER, "Olga", "full");
check("moderate keys can't turn it back on", req(MOE, "safeword-on")?.ok, false);
check("  and it stays off", S.safewordIsOff(), true);
check("a full keyholder turns it back on, at once", [req(KAY, "safeword-on")?.text, S.safewordIsOff()], ["Their safeword is back on.", false]);
check("  and she is told", local.at(-1), "[Kay (your keyholder) turned your safeword back on. /echs safeword works again.]");
session.safeword();
check("  the safeword works again", under(), false);
// Off by a full keyholder: she must Accept.
check("a full keyholder asks first", [req(KAY, "safeword-off"), title(), S.safewordIsOff()], [null, "Kay asks to turn your safeword off", false]);
button("Decline").click();
await settle();
check("  declined: still on", [S.safewordIsOff(), hidden.at(-1)?.settingsResult?.text], [false, "Missy declined."]);
req(KAY, "safeword-off");
check("  asking again so soon is refused", hidden.at(-1)?.settingsResult?.text, "You asked them recently. Wait a few minutes before asking again.");
check("moderate keys can't turn it off", [req(MOE, "safeword-off")?.text, S.safewordIsOff()], ["Your keys are moderate: that needs full keys.", false]);
// Off by her owner, with full keys: at once.
check("her owner turns it off without asking", [req(OWNER, "safeword-off")?.text, box(), S.safewordIsOff()], ["As their owner, you turned their safeword off.", null, true]);
check("  and she is told", local.at(-1), "[Olga (your owner) turned your safeword off. Only your BC owner or a full keyholder can turn it back on.]");
check("  her keyholders see it", (req(KAY, "read"), hidden.at(-1)?.settings?.safewordOff), true);
check("her owner turns it back on", [req(OWNER, "safeword-on")?.ok, S.safewordIsOff()], [true, false]);

// A reset brings it back.
storage.setSafewordOff(ME, "Missy");
storage.resetSettings();
check("/echs reset confirm brings the safeword back", S.safewordIsOff(), false);

console.log(`safeword-off: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
