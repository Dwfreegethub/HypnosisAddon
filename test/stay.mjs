// Stay in the room (v1.36.0, DW 2026-12-11): "you cannot leave this room" blocks BC's Leave button
// while she is in that room, without freezing her. See src/stay.ts. Each check says what failure
// looks like. BC's own ChatRoomCanLeave is stood in for by the `next` each hook is given.
const HYP = 246108;

const emoticon = { Asset: { Name: "Emoticon", AllowEffect: ["Freeze", "DenialMode", "BlockWardrobe"] }, Property: { Effect: [] } };
globalThis.CurrentTime = 1_000_000;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {},
	Appearance: [emoticon], Effect: [], ActivePose: [],
	OnlineSharedSettings: { AllowPlayerLeashing: true },
	ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0 },
	IsPlayer: () => true,
	HasEffect(e) { return this.Effect.includes(e); },
};
const hyp = { MemberNumber: HYP, Name: "GameBot", IsPlayer: () => false };
globalThis.Asset = [emoticon.Asset];
globalThis.ChatRoomCharacter = [Player, hyp];
globalThis.ChatRoomData = { Name: "Hypno Testing", BlockCategory: [] };
globalThis.ChatRoomLeashPlayer = null;
globalThis.ChatRoomLeashList = [];
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = (C) => (C.Effect = [...emoticon.Property.Effect]);
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const local = [];
const room = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = (m) => room.push(String(m));
const toHyp = [];
globalThis.ServerSend = (t, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (m?.type === "trigger-status") toHyp.push(m.text);
};

const { voice, storage, session, stay, follow, recovery, effects } = await import("./harness-bundle.mjs");
session.installSession();
const hooks = {};
const bcHooks = (name, _p, fn) => (hooks[name] = hooks[name] ? [...hooks[name], fn] : [fn]);
follow.installFollow({ hookFunction: bcHooks });
stay.installStay({ hookFunction: bcHooks });
// Both modules hook ChatRoomCanLeave; chain them as the mod SDK would, ending in BC's answer.
const chain = (name, bc) => (args) => hooks[name].reduceRight((next, fn) => (a) => fn(a, next), bc)(args);
const canLeave = () => chain("ChatRoomCanLeave", () => true)([]);
let bcLeft = 0;
const attemptLeave = () => chain("ChatRoomAttemptLeave", () => { bcLeft++; })([]);

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const hear = (line) => voice.handleSpokenLine(HYP, line);

// --- wording: what each line is read as. Failure: a clash with freeze, follow or walking. --------
const m = (line) => voice.matchSuggestion(line);
check("'you cannot leave this room'", m("Missy, you cannot leave this room"), "stay-block");
check("'you can't leave'", m("Missy, you can't leave"), "stay-block");
check("'you will not be able to leave the room'", m("Missy, you will not be able to leave the room"), "stay-block");
check("'you will stay in this room'", m("Missy, you will stay in this room"), "stay-block");
check("'stay in the room'", m("Missy, stay in the room"), "stay-block");
check("'don't leave this room'", m("Missy, don't leave this room"), "stay-block");
check("'you are trapped in this room'", m("Missy, you are trapped in this room"), "stay-block");
check("'you cannot leave my side' is still follow", m("Missy, you cannot leave my side"), "follow-block");
check("'you can't leave me' is still follow", m("Missy, you can't leave me"), "follow-block");
check("'stay where you are' is still the freeze", m("Missy, stay where you are"), "movement-block");
check("'stay close' is still follow", m("Missy, stay close"), "follow-block");
check("'you can leave the room' releases only the stay", m("Missy, you can leave the room"), "stay-release");
check("'you are free to leave this room'", m("Missy, you are free to leave this room"), "stay-release");
check("'you can leave' is follow's release, which ends both", m("Missy, you can leave"), "follow-release");
check("'you may go' likewise", m("Missy, you may go"), "follow-release");
check("walking trance: 'stay in this room' is not 'be still'", voice.walkingLineKind("stay in this room"), null);
check("walking trance: a bare 'stay' still is", voice.walkingLineKind("stay"), "leave");

// --- setup --------------------------------------------------------------------------------------
storage.setFeature("hypnoEnabled", true);
// The trance's own Cannot Move would freeze her anyway; off, so "not frozen" tests the hold alone.
storage.setFeature("tranceCannotMove", false);
check("setup: under with the hypnotist", session.forceTrance(HYP, 50, 50), null);

// Permission off: nothing lands.
hear("Missy, you cannot leave this room");
check("without Stay in the Room ticked, nothing holds her", stay.isStayActive(), false);
check("  and she may leave", canLeave(), true);
storage.setFeature("stayControl", true);

// --- the hold -----------------------------------------------------------------------------------
local.length = 0;
hear("Missy, you cannot leave this room");
check("'you cannot leave this room' holds her", stay.isStayActive(), true);
check("  for this room", stay.stayRoom(), "Hypno Testing");
check("  BC's Leave is blocked", canLeave(), false);
check("  she is not frozen", effects.isHeldStill(), false);
check("  she is told", local.some((l) => l.includes("leaving") || l.includes("way out") || l.includes("Out is")), true);
local.length = 0;
bcLeft = 0;
attemptLeave();
check("clicking Leave: BC's leave does not run", bcLeft, 0);
check("  and she is told why (rule 5)", local.some((l) => l.includes("can't make yourself leave this room")), true);
local.length = 0;
attemptLeave();
check("  a second click straight after is not told again", local.length, 0);

// DW: it stays when the hypnotist leaves.
ChatRoomCharacter = [Player];
check("the hypnotist leaves: she is still held", canLeave(), false);
ChatRoomCharacter = [Player, hyp];

// Taken elsewhere (kicked, led out): free there; back in the room, held again.
ChatRoomData = { Name: "Elsewhere", BlockCategory: [] };
check("in another room the hold does not block her", canLeave(), true);
bcLeft = 0;
attemptLeave();
check("  and Leave there is BC's", bcLeft, 1);
ChatRoomData = { Name: "Hypno Testing", BlockCategory: [] };
check("back in the held room it holds again", canLeave(), false);

// BC's own reasons still count when the hold is off.
// Saved for a reload.
check("a reload's save carries the room", recovery.snapshotLocalState().stay, { room: "Hypno Testing" });

// --- releases ----------------------------------------------------------------------------------
hear("Missy, you can leave the room");
check("'you can leave the room' lets go", stay.isStayActive(), false);
check("  she may leave", canLeave(), true);
check("  the save no longer has it", recovery.snapshotLocalState().stay, undefined);

hear("Missy, you cannot leave this room");
hear("Missy, you can leave");
check("'you can leave' (follow's words) lets go too (DW)", stay.isStayActive(), false);

// A stay alongside a follow: the plain words end both, the room words only the stay.
storage.setFeature("followControl", true);
hear("Missy, follow me");
hear("Missy, you cannot leave this room");
hear("Missy, you can leave the room");
check("room words with both on: the stay ends", stay.isStayActive(), false);
check("  the follow stays", follow.isFollowActive(), true);
hear("Missy, you cannot leave this room");
hear("Missy, you may go");
check("'you may go' with both on: both end", [stay.isStayActive(), follow.isFollowActive()], [false, false]);

// --- not in a room: rule 5 -----------------------------------------------------------------------
const saved = ChatRoomData;
ChatRoomData = null;
check("out of a room, nothing to hold her in", stay.applyStay(), false);
ChatRoomData = saved;

// --- reload restore ---------------------------------------------------------------------------
hear("Missy, you cannot leave this room");
const snap = recovery.snapshotLocalState();
stay.releaseStay();
stay.applyStay(snap.stay.room);
check("a reload puts it back for the same room", stay.stayRoom(), "Hypno Testing");

// --- the safeword -------------------------------------------------------------------------------
session.safeword();
check("the safeword ends it", stay.isStayActive(), false);
check("  and she can leave", canLeave(), true);

// --- trance end ---------------------------------------------------------------------------------
check("setup: under again", session.forceTrance(HYP, 50, 50), null);
hear("Missy, you cannot leave this room");
check("setup: held", stay.isStayActive(), true);
hear("Missy, wake up");
check("waking ends a spoken hold", stay.isStayActive(), false);

console.log(`stay: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
