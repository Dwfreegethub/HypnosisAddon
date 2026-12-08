// Handing her over (v1.33.0; DW 2026-12-01, co-hypnotist part 2). "Missy, I give you to Ella": Ella
// is offered her and must take her ("I take Missy") within 2 minutes; until then nothing changes.
// Taken, Ella is her only hypnotist and Rei has no control left. Same setting as opening her to
// others; never someone blocked or blacklisted. Depth and the trance carry over.
//
// Failure looks like: the trance changing hands before Ella takes it; anyone but Ella taking it; a
// lapsed or taken-back offer still working; Rei still able to command or wake her afterwards; her
// one-voice hearing left on Rei, or Ella's acceptance unheard because of it; whom Rei opened her to
// carried over; Ella's client crediting a success it didn't earn; Ella's "you hear only my voice"
// working while she was only one of the others.
const ME = 1, HYP = 7, ELLA = 8, ZED = 9;
globalThis.Player = {
	MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }],
	HasOnBlacklist: () => false,
};
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: ELLA, Name: "Ella" }, { MemberNumber: ZED, Name: "Zed" }];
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
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
let clock = 90_000_000;
Date.now = () => clock;

const { others: O, storage, session, voice, carry, suppression } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction", "speechRestriction", "hearingControl"]) storage.setFeature(k, true);

const say = (who, line) => voice.handleSpokenLine(who, line);
const MUTE = voice.matchSuggestion("Missy, you cannot speak");
const muted = () => carry.appliedSuggestions().includes(MUTE);
const toWho = (who) => hidden.filter((m) => m.to === who && m.type === "trigger-status").map((m) => m.text).join(" | ");
const holder = () => [HYP, ELLA, ZED].find((m) => session.isSessionActiveWith(m)) ?? null;

// --- the lines ---
const P = O.parseHandLine;
check(
	"wordings",
	["Missy, I give you to Ella", "Missy, I'm handing you over to Ella now", "Missy, you belong to Ella now", "Missy, I keep you", "I take Missy", "I'll take Missy", "Missy is mine now", "I accept Missy"].map(P),
	[{ kind: "give", who: "ella" }, { kind: "give", who: "ella" }, { kind: "give", who: "ella" }, { kind: "keep" }, { kind: "take" }, { kind: "take" }, { kind: "take" }, { kind: "take" }],
);
check("not hand-over lines", ["Missy, you belong to me now", "Missy, I give you a gift", "Missy, kneel", "I take a sip"].map(P), [null, null, null, null]);

// --- her setting at No (the default) ---
session.forceTrance(HYP, 85, 85);
hidden = [];
say(HYP, "Missy, I give you to Ella");
check("No: refused", /does not let a hypnotist hand her/.test(toWho(HYP)), true);
say(ELLA, "I take Missy");
check("  and Ella cannot take her", holder(), HYP);
// Suggestions only (v1.33.1, DW): others may be let in, but she is never handed over.
storage.setOpenToOthers("yes");
hidden = [];
say(HYP, "Missy, I give you to Ella");
check("Suggestions only: no hand-over", /does not let a hypnotist hand her/.test(toWho(HYP)), true);
say(HYP, "Missy, you obey Ella too");
check("  but Ella can still be let in", O.isOpenTo(ELLA), true);
say(HYP, "Missy, only I command you");
storage.setOpenToOthers("handover");

// --- the offer changes nothing until taken ---
say(HYP, "Missy, you obey Zed too");
say(HYP, "Missy, you hear only my voice");
check("set up: Rei opened her to Zed, she hears only Rei", [O.isOpenTo(ZED), suppression.hearingMode()], [true, { kind: "voice", member: HYP }]);
hidden = [];
emotes = [];
say(HYP, "Missy, I give you to Ella");
check("offered: Ella told how to take her", /Say "I take Missy" within 2 minutes/.test(toWho(ELLA)), true);
check("  the room hears it", emotes.some((e) => /Rei offers Missy to Ella/.test(e)), true);
check("  nothing changes yet", [holder(), O.isOpenTo(ELLA)], [HYP, false]);
say(ELLA, "Missy, you cannot speak");
check("  Ella cannot command her yet", muted(), false);
say(ZED, "I take Missy");
check("Zed cannot take Ella's offer", holder(), HYP);

// --- lapsed ---
clock += 3 * 60_000;
hidden = [];
say(ELLA, "I take Missy");
check("after 2 minutes: lapsed", [holder(), /has lapsed/.test(toWho(ELLA))], [HYP, true]);

// --- taken back ---
say(HYP, "Missy, I give you to Ella");
say(HYP, "Missy, I keep you");
say(ELLA, "I take Missy");
check("taken back: Ella's take does nothing", holder(), HYP);

// --- taken ---
const tierBefore = session.currentTier();
say(HYP, "Missy, I give you to Ella");
hidden = [];
emotes = [];
local = [];
say(ELLA, "I take Missy");
check("Ella takes her, heard although she hears only Rei", holder(), ELLA);
check("  her depth carries over", session.currentTier(), tierBefore);
check("  her one voice is Ella's now", suppression.hearingMode(), { kind: "voice", member: ELLA });
check("  whom Rei opened her to does not carry over", O.isOpenTo(ZED), false);
check("  taking needs the setting still at hand-over", storage.getOpenToOthers(), "handover");
check("  Ella is told", /Missy is yours now/.test(toWho(ELLA)), true);
check("  Rei is told, and their client ends the session", [/no longer answers to you/.test(toWho(HYP)), hidden.some((m) => m.to === HYP && m.type === "session-update" && m.phase === "Idle")], [true, true]);
check("  Ella's client learns it has her, as a hand-over", hidden.some((m) => m.to === ELLA && m.type === "session-update" && m.phase === "Hypnotized" && m.handedOver), true);
check("  the room sees it", emotes.some((e) => /Rei hands Missy over to Ella/.test(e)), true);
say(HYP, "Missy, you cannot speak");
check("Rei cannot command her", muted(), false);
say(HYP, "Missy, wake up");
check("Rei cannot wake her", session.isHypnotized(), true);
say(ELLA, "Missy, you cannot speak");
check("Ella can", muted(), true);

// --- blocked people can never be offered her ---
storage.setAccessLevel(ZED, "Zed", "blocked");
hidden = [];
say(ELLA, "Missy, I give you to Zed");
check("blocked: refused", /cannot be handed to Zed/.test(toWho(ELLA)), true);
storage.setAccessLevel(ZED, "Zed", "normal");
session.safeword();
check("the trance ends: no offer left", session.handOffer(), null);

// --- "you hear only my voice" is the hypnotist's alone ---
session.forceTrance(HYP, 85, 85);
say(HYP, "Missy, you obey Ella too");
hidden = [];
say(ELLA, "Missy, you hear only my voice");
check("one of the others cannot take her hearing", [suppression.hearingMode(), /only her hypnotist can take her hearing/.test(hidden.filter((m) => m.to === ELLA).map((m) => m.text).join(" "))], [null, true]);
session.safeword();

console.log(`hand-over: ${pass} passed, ${fail} failed`);
