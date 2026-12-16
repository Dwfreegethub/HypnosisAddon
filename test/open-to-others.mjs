// Open to others (v1.32.0; DW 2026-12-01). Her hypnotist can let others in the room command her:
// "Missy, you obey Ella too", or "you obey everyone in the room". They give suggestions only (no
// planting, deepening, waking or opening her further). Blocked and BC-blacklisted people never get
// in. Their commands queue at least 8 seconds apart, one waiting each (a newer one replaces it), five
// at most; her hypnotist's go to the top. Her setting is No by default; Extreme sets Yes. It ends with
// the trance, "Ella no longer commands you", or "only I command you".
//
// Failure looks like: someone else's command landing with her setting at No, without being named,
// after being shut out, or after the trance ended; one of the others planting, deepening, waking her
// or opening her to someone else; a blocked or blacklisted person getting in through "everyone"; a
// queued command from someone else recorded into the hypnotist's trigger; the hypnotist's command
// waiting behind the others; two of one person's commands waiting; "kiss me" from one of the others
// getting round "Made to touch others".
const ME = 1, HYP = 7, ELLA = 8, ZED = 9, VEX = 10;
globalThis.Player = {
	MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }],
	HasOnBlacklist: (C) => C?.MemberNumber === VEX,
};
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: ELLA, Name: "Ella" }, { MemberNumber: ZED, Name: "Zed" }, { MemberNumber: VEX, Name: "Vex" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
let emotes = [];
globalThis.ChatRoomSendEmote = (m) => emotes.push(String(m));
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
let pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
let clock = 80_000_000;
Date.now = () => clock;

const { others: O, storage, session, voice, carry, wizard, menu } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction", "speechRestriction", "postureControl", "compelActivity"]) storage.setFeature(k, true);

const say = (who, line) => voice.handleSpokenLine(who, line);
const MUTE = voice.matchSuggestion("Missy, you cannot speak");
const muted = () => carry.appliedSuggestions().includes(MUTE);
const unmute = () => say(HYP, "Missy, you can speak again");
const toWho = (who) => hidden.filter((m) => m.to === who).map((m) => m.text).join(" | ");
const under = () => session.forceTrance(HYP, 85);

// --- the lines ---
const P = O.parseOpenLine;
check(
	"opening wordings",
	["Missy, you obey Ella too", "Missy, you will listen to Ella as well", "Missy, Ella can command you too", "Missy, you obey everyone in the room", "Missy, anyone here can command you now", "Missy, you answer to everybody"].map(P),
	[{ kind: "open", who: "ella" }, { kind: "open", who: "ella" }, { kind: "open", who: "ella" }, { kind: "open", who: "everyone" }, { kind: "open", who: "everyone" }, { kind: "open", who: "everyone" }],
);
check(
	"closing wordings",
	["Missy, only I command you", "Missy, you obey only me again", "Missy, Ella no longer commands you", "Missy, you no longer obey Ella", "Missy, stop listening to Ella"].map(P),
	[{ kind: "close", who: "all" }, { kind: "close", who: "all" }, { kind: "close", who: "ella" }, { kind: "close", who: "ella" }, { kind: "close", who: "ella" }],
);
check("not an opening", ["Missy, you obey me", "Missy, you obey me too", "Missy, you listen to my voice too", "Missy, kneel", "Missy, you cannot speak"].map(P), [null, null, null, null, null]);

// --- her setting at No (the default) ---
under();
check("No by default", storage.getOpenToOthers(), "no");
hidden = [];
say(HYP, "Missy, you obey Ella too");
check("refused, and Rei is told", /does not let a hypnotist open her/.test(toWho(HYP)), true);
say(ELLA, "Missy, you cannot speak");
check("  Ella's command does nothing", muted(), false);
session.safeword();

// --- opened to Ella ---
storage.setOpenToOthers("yes");
under();
say(ELLA, "Missy, you cannot speak");
check("before she is named: nothing", muted(), false);
hidden = [];
emotes = [];
local = [];
say(HYP, "Missy, you obey Ella too");
check("Rei is told what it means", /takes suggestions from Ella too/.test(toWho(HYP)), true);
check("  the room hears it", emotes.some((e) => /Missy will obey Ella too now/.test(e)), true);
check("  she feels it", local.some((l) => /Ella's voice can reach you/.test(l)), true);
say(ELLA, "Missy, you cannot speak");
check("Ella's suggestion lands", muted(), true);
unmute();
say(ZED, "Missy, you cannot speak");
check("Zed was not named: nothing", muted(), false);

// --- suggestions only ---
say(ELLA, "Missy, your trigger word is pebble");
say(ELLA, "Missy, you cannot move");
say(ELLA, "Missy, remember trigger");
check("Ella cannot plant", storage.listTriggers().some((t) => t.phrase === "pebble"), false);
session.safeword();
session.forceTrance(HYP, 45);
say(HYP, "Missy, you obey Ella too");
const depthBefore = session.currentTier();
say(ELLA, "Missy, sink deeper");
check("Ella cannot deepen", session.currentTier(), depthBefore);
say(ELLA, "Missy, wake up");
check("Ella cannot wake her", session.isHypnotized(), true);
say(ELLA, "Missy, you obey Zed too");
check("Ella cannot open her to anyone else", O.isOpenTo(ZED), false);
hidden = [];
say(HYP, "Missy, you obey Rei too");
check("Rei naming themselves", /You already command Missy/.test(toWho(HYP)), true);

// --- "kiss me" from Ella is touching someone else ---
storage.setFeature("compelTouchOthers", false);
hidden = [];
say(ELLA, "Missy, kiss me");
check("Ella's \"kiss me\" needs Made to touch others", /Made to touch others/.test(toWho(ELLA)), true);
session.safeword();

// --- everyone; blocked and blacklisted never ---
under();
storage.setAccessLevel(ZED, "Zed", "blocked");
say(HYP, "Missy, you obey everyone in the room");
check("everyone: Ella in", O.isOpenTo(ELLA), true);
check("  Zed (blocked) never", O.isOpenTo(ZED), false);
check("  Vex (BC blacklist) never", O.isOpenTo(VEX), false);
hidden = [];
say(HYP, "Missy, you obey Vex too");
check("naming Vex: refused, without saying why", /does not take commands from Vex/.test(toWho(HYP)), true);
storage.setAccessLevel(ZED, "Zed", "normal");
check("Zed unblocked: in", O.isOpenTo(ZED), true);
say(HYP, "Missy, Zed no longer commands you");
check("Zed shut out while everyone else stays in", [O.isOpenTo(ZED), O.isOpenTo(ELLA)], [false, true]);
say(HYP, "Missy, you obey Zed too");
check("  named again: back in", O.isOpenTo(ZED), true);
say(HYP, "Missy, only I command you");
check("only I command you: everyone out", [O.isOpenTo(ELLA), O.isOpenTo(ZED)], [false, false]);
say(HYP, "Missy, you obey Ella too");
storage.setOpenToOthers("no");
check("her setting turned off mid-trance: out at once", O.isOpenTo(ELLA), false);
storage.setOpenToOthers("yes");
session.safeword();
under();
check("a new trance starts closed", O.isOpenTo(ELLA), false);

// --- someone leaving drops out ---
say(HYP, "Missy, you obey Ella too");
const ella = ChatRoomCharacter.splice(2, 1)[0];
check("Ella left: out", O.isOpenTo(ELLA), false);
ChatRoomCharacter.splice(2, 0, ella);

// --- a trigger being recorded never takes someone else's command ---
say(HYP, "Missy, your trigger word is lantern");
say(ELLA, "Missy, you cannot speak");
check("Ella's command waits while Rei records", [voice.waitingCommands().map((c) => c.sender), muted()], [[ELLA], false]);
say(HYP, "Missy, you cannot move");
say(HYP, "Missy, remember trigger");
const lantern = storage.listTriggers().find((t) => t.phrase === "lantern");
check("  and is not in Rei's trigger", [!!lantern, lantern?.actions.includes(MUTE)], [true, false]);
for (const t of pending.filter((t) => t.live)) (t.live = false), t.fn();
check("  it lands once the recording is done", muted(), true);
unmute();
session.safeword();

// --- the queue ---
voice.setCommandPacing(true);
pending = [];
under();
say(HYP, "Missy, you obey everyone in the room");
say(ELLA, "Missy, kneel");
say(ZED, "Missy, stand up");
say(ELLA, "Missy, you cannot speak");
check("one waiting each: Ella's newer one replaces hers", voice.waitingCommands().map((c) => [c.sender, c.line]), [[ELLA, "Missy, you cannot speak"], [ZED, "Missy, stand up"]]);
say(HYP, "Missy, smile");
check("Rei's goes to the top", voice.waitingCommands().map((c) => c.sender), [HYP, ELLA, ZED]);
// The first timer was set when Ella's came in; land it, then the next must be at least 8 seconds on.
const live = () => pending.filter((t) => t.live);
let t = live().at(-1);
t.live = false;
t.fn();
check("Rei's landed first", voice.waitingCommands().map((c) => c.sender), [ELLA, ZED]);
t = live().at(-1);
check("  Ella's waits at least 8 seconds after it", t.ms >= 8000, true);
t.live = false;
t.fn();
check("  then Ella's lands", muted(), true);
t = live().at(-1);
check("  and Zed's is 8 seconds after that", [t.ms >= 8000, voice.waitingCommands().map((c) => c.sender)], [true, [ZED]]);
// Five others at most.
globalThis.ChatRoomCharacter.push(...[11, 12, 13, 14, 15].map((n) => ({ MemberNumber: n, Name: `P${n}` })));
for (const n of [11, 12, 13, 14, 15]) say(n, "Missy, kneel");
check("five others at most; more are dropped", voice.waitingCommands().filter((c) => c.sender !== HYP).length, 5);
session.safeword();
check("the trance ends: nothing waits", voice.waitingCommands().length, 0);
voice.setCommandPacing(false);

// --- the setting ---
storage.setOpenToOthers("handover");
check("at Suggestions and hand-over, people can be let in too", (session.forceTrance(HYP, 85), say(HYP, "Missy, you obey Ella too"), O.isOpenTo(ELLA)), true);
session.safeword();
storage.setOpenToOthers("no");
wizard.applyPreset("extreme");
storage.clearExtremeLock();
check("Extreme sets Suggestions and hand-over", storage.getOpenToOthers(), "handover");
check("three choices", menu.remoteChoices().find((c) => c.key === "openToOthers")?.options.map((o) => o.key), ["no", "yes", "handover"]);
check("a keyholder has the choice", menu.remoteChoices().some((c) => c.key === "openToOthers"), true);

console.log(`open-to-others: ${pass} passed, ${fail} failed`);
