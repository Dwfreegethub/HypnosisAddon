// A planted release word (v1.81.0; DW 2026-12-18, job17 item 12). "Missy, your release word is pineapple" from the
// one she is under; later anyone who says it wakes her from that hypnotist's trance and lets go of what their
// triggers hold. Their triggers stay; one word a hypnotist.
//
// Failure looks like: a word planted by someone she isn't under; her own saying it working; it waking her from
// someone else's trance; triggers forgotten; a second word kept beside the first; a trigger set off by the word.
const ME = 1, HYP = 7, ZED = 9, KAI = 11;
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }, { MemberNumber: KAI, Name: "Kai" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let told = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") told.push([d.Target, m.text]); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
for (const f of ["ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
let said = [];
globalThis.ChatRoomSendChatMessage = (t) => { said.push(t); return true; };
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};

const { storage, session, voice, releaseWord: R, held } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech", "speechRestriction"]) storage.setFeature(k, true);
const from = (who, line) => voice.handleSpokenLine(who, line);
const lastTold = (to) => told.filter((t) => t[0] === to).at(-1)?.[1] ?? "";

// --- reading ---
check("a word", R.parseReleaseWord("missy your release word is pineapple"), "pineapple");
check("  a phrase", R.parseReleaseWord("your release phrase is silver moon"), "silver moon");
check("  will be", R.parseReleaseWord("your release word will be bluebird"), "bluebird");
check("  no word", R.parseReleaseWord("your release word is it"), "");
check("  too long", R.parseReleaseWord("your release word is one two three four"), "");
check("  not a line", R.parseReleaseWord("you are released from frozen"), null);
check("forget", R.isForgetReleaseWord("missy forget your release word"), true);

// --- planting ---
from(HYP, "Missy, your release word is pineapple");
check("not under: not planted", [storage.listReleaseWords().length, lastTold(HYP)], [0, "[trigger] They must be under with you to plant a release word.".replace("[trigger]", "[release]")]);
session.forceTrance(HYP, 85);
from(HYP, "Missy, your release word is pineapple");
check("under: planted", storage.listReleaseWords().map((r) => [r.by, r.word]), [[HYP, "pineapple"]]);
check("  and the hypnotist told", /Saved: your release word for them is "pineapple"/.test(lastTold(HYP)), true);
from(HYP, "Missy, your release word is mango");
check("a new one replaces it", storage.listReleaseWords().map((r) => r.word), ["mango"]);
check("listed in her triggers", voice.describeTriggerList(false).at(-1), 'Release words: "mango" (Rei). Anyone saying one wakes you from that hypnotist\'s trance.');

// --- saying it ---
from(HYP, "Missy, your trigger word is velvet");
from(HYP, "Missy, you cannot speak");
from(HYP, "Missy, remember trigger");
from(ME, "mango");
check("her own saying it does nothing", session.isHypnotized(), true);
local = [];
from(ZED, "Mango!");
check("anyone saying it wakes her", session.isHypnotized(), false);
check("  she is told", local.some((l) => l.includes('"mango". You come back to yourself')), true);
check("  the hypnotist is told who", /Zed said your release word: they are awake/.test(lastTold(HYP)), true);
check("  her triggers stay", storage.listTriggers().length, 1);
check("  nothing said on its own does nothing now", (from(ZED, "mango"), session.isHypnotized()), false);

// A trigger holding her, awake.
from(HYP, "velvet");
check("velvet holds her", held.anythingHeld(), true);
from(KAI, "oh, mango, yes");
check("the word lets go of what their trigger holds", held.anythingHeld(), false);
check("  and velvet is still planted", storage.listTriggers().length, 1);

// Under someone else: not theirs to end.
session.forceTrance(KAI, 85);
from(ZED, "mango");
check("under Kai, Rei's word does not wake her", session.isHypnotized(), true);
session.wakeByHypnotist(KAI);

// Forgetting.
from(ZED, "Missy, forget your release word");
check("someone else can't forget it", storage.listReleaseWords().length, 1);
from(HYP, "Missy, forget your release word");
check("the hypnotist can", [storage.listReleaseWords().length, lastTold(HYP)], [0, "[release] Your release word is forgotten."]);

console.log(`release-word: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
