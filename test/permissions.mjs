// The tick boxes, described once (permissions.ts, v1.60.2).
//
//   1. Every entry is whole, and nothing others may do to her is ever on by itself.
//      Failure: a new permission arrives ticked, or with no words on the screen.
//   2. The lists made from it hold what they should: the groups, the depths, the keyholder's rows.
//   3. Unticking a permission lets go of it at once, or is known to have nothing to let go of.
//      Failure: she takes back Follow / Leash and is still led out of the room.
//   4. A setup turns off everything it does not name, and leaves her own preferences alone.
import { readFileSync } from "node:fs";

let pass = 0, fail = 0;
const check = (name, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else {
		fail++;
		console.log(`FAIL ${name}: got ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
	}
};
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", Nickname: "", ExtensionSettings: {}, Appearance: [], OnlineSharedSettings: { AllowPlayerLeashing: true } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerSend = () => {};
globalThis.ServerPlayerIsInChatRoom = () => false;
globalThis.ChatRoomSendLocal = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomCharacter = [{ MemberNumber: 2, Name: "Helper" }];
globalThis.ChatRoomData = { Name: "Testing", BlockCategory: [] };
globalThis.CurrentScreen = "ChatRoom";
globalThis.setTimeout = () => 0;
globalThis.document = { getElementById: () => null };

const { storage, menu, depth, popupSuggest, wizard, follow, stay, session, voice, triggers, held } = await import("./harness-bundle.mjs");
const { TOGGLES } = storage;
const keys = (fits) => TOGGLES.filter(fits).map((t) => t.key);

// --- 1. Whole ---
check("no two share a key", new Set(TOGGLES.map((t) => t.key)).size, TOGGLES.length);
check("NOTHING others may do to her is on by itself", keys((t) => (t.heading || t.lasting || t.depth !== undefined) && t.on), []);
check("  nor the master switch", keys((t) => t.key === "hypnoEnabled" && t.on), []);
check("every box has a label", keys((t) => t.tab && !t.label), []);
check("every permission says what it allows, and where a suggestion would list it or why not", keys((t) => t.heading && !t.tip), []);
check("what one needs is another of them", keys((t) => t.needs && !TOGGLES.some((o) => o.key === t.needs)), []);
check("popup groups exist", keys((t) => t.popup && !popupSuggest.CATEGORY_TITLES.some(([k]) => k === t.popup)), []);
check("everything in a setup's hands that lets others act is asked for by depth, or needs one that is", keys((t) => t.heading && t.depth === undefined && !t.needs), []);

// --- 2. The lists ---
const rows = menu.remoteRows();
check("every box with a tab reaches a keyholder's list", keys((t) => t.tab && !rows.some((r) => r.key === t.key)), []);
check("the Permissions groups, in order", [...new Set(rows.filter((r) => r.heading).map((r) => r.heading))], ["Body", "Voice & senses", "Touch & arousal"]);
check("each group in one piece", rows.filter((r, i) => r.heading && i && rows[i - 1].heading !== r.heading).length, 3);
check("the depth list runs shallow to deep", depth.DEPTH_GATES.every((g, i, all) => !i || all[i - 1].depth <= g.depth), true);
check("the lasting ones", keys((t) => t.lasting).sort(), ["carryForward", "illusionControl", "triggerControl"]);

// --- 3. Taking it back ---
const source = readFileSync(new URL("../src/menu-toggle.ts", import.meta.url), "utf8");
const covered = held.HELD_STATES.flatMap((h) => h.permissions ?? []);
// Over as soon as it happens, or a matter of what may be given from now on.
const NOTHING_HELD = ["undressControl", "compelActivity", "compelTouchOthers", "carryForward"];
check("every permission is released when unticked", keys((t) => (t.heading || t.depth !== undefined) && !NOTHING_HELD.includes(t.key) && !covered.includes(t.key) && !source.includes(`key === "${t.key}"`)), []);
follow.applyFollow(2, { quiet: true });
check("led", follow.isFollowActive(), true);
menu.onToggle("followControl", false);
check("  Follow / Leash unticked: not led any more", follow.isFollowActive(), false);
stay.applyStay("Testing");
check("kept in the room", stay.isStayActive(), true);
menu.onToggle("stayControl", false);
check("  Stay in the Room unticked: free to leave", stay.isStayActive(), false);
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl"]) storage.setFeature(k, true);
const startOne = () => { session.forceTrance(2, 85); voice.handleSpokenLine(2, "Missy, your trigger word is sleepy"); voice.handleSpokenLine(2, "Missy, you cannot move"); };
startOne();
check("a trigger is being set up", triggers.isRecording(), true);
storage.setFeature("triggerControl", false);
menu.onToggle("triggerControl", false);
check("  Triggers unticked: the setting up stops", triggers.isRecording(), false);
voice.handleSpokenLine(2, "Missy, remember trigger");
check("  and nothing is saved", storage.listTriggers().length, 0);
storage.setFeature("triggerControl", true);
startOne();
storage.setLastingFor("owner");
voice.handleSpokenLine(2, "Missy, remember trigger");
check("  nor once its hypnotist may not give lasting effects", [storage.listTriggers().length, triggers.isRecording()], [0, false]);
session.safeword();
storage.setLastingFor("everyone");

// --- 4. A setup ---
for (const t of TOGGLES) storage.setFeature(t.key, !t.on); // everything the other way round
wizard.applyPreset("light");
const f = storage.getFeatures();
const light = ["hypnoEnabled", "movementRestriction", "postureControl"];
check("Light: only what it names, and the standards", keys((t) => t.setup === "standard" && f[t.key] !== (light.includes(t.key) || (!!t.on && t.key !== "tranceCannotSpeak"))), []);
check("  her own preferences are as she had them", keys((t) => t.setup === "leave" && t.key !== "hypnoEnabled" && f[t.key] !== !t.on), []);

console.log(`permissions: ${pass}/${pass + fail} passed`);
process.exitCode = fail ? 1 : 0;
