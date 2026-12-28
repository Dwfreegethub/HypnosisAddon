// "On you now" on her own Me tab (v1.98.2, DW job18 item 12): what is on her, but nothing secret and nothing
// said while she could not catch the words; then only a note that there are hidden effects.
//
// What a player would try, and what must happen (every Trance Default off, only the permissions named here):
//   - be told to kneel, be silenced: both listed, no note
//   - something secret by nature (clothes look unchanged, forgetting, not noticing): the note, never its name
//   - words that slip past her, then an order: the note, the order not listed, under any of its names
//   - the same order said again once she can hear: listed after all
//   - find the secret out by a reload, a release and a new order, or by the wait before a command lands
//   - a heavy hood (BC deafness): not caught; a light one: caught
//   - a trigger word she did not catch: its later actions are hidden too
//   - the safeword: nothing listed, no note
const HYP = 246108;
let deaf = 0;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, GetDeafLevel: () => deaf, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerSend = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
// She really kneels: a pose that didn't take is not listed (v1.101.0).
globalThis.CharacterSetActivePose = (C, pose) => { C.ActivePose = pose ? [pose] : []; };
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomSendChatMessage = () => true;
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drain = () => { for (let g = 0; g < 1000; g++) { const i = pending.findIndex((t) => t.live && t.ms < 30_000); if (i < 0) return; pending[i].live = false; pending[i].fn(); } };

const { voice, storage, session, timers, popup, onNow, popupSuggest } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
storage.setLastingFor("everyone");
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(0);
for (const k of ["hypnoEnabled", "postureControl", "speechRestriction", "hearingControl", "triggerControl"]) storage.setFeature(k, true);
for (const k of Object.keys(storage.getFeatures())) if (/^trance/.test(k)) storage.setFeature(k, false);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
const say = (line) => { hear(line); drain(); };
const see = () => { const v = popup.meView().onYou; return v && [v.labels, v.hidden]; };
const fresh = () => { session.safeword(); timers.clearAllTimers(); drain(); storage.forgetAllTriggers(); deaf = 0; session.forceTrance(HYP, 95); };

fresh();
check("under, nothing on her: nothing, no note", see(), [[], false]);
say("you cannot speak");
check("told she cannot speak: listed", see(), [["you cannot speak"], false]);
say("kneel");
check("and kneeling, no note", see(), [["you cannot speak", "kneel"], false]);

// Secret by nature.
const items = popupSuggest.suggestCategories().flatMap((c) => c.items);
const secret = ["illusion-block", "held:illusion", "clothing-awareness-block", "held:untold-clothing", "bondage-awareness-block", "held:untold-bondage", "awareness-block", "touch-block", "held:untold-activity", "words-veil", "held:veiled", "forget-this", "held:forget", "see:naked", "see:real"];
check("everything secret by nature: only the note", secret.filter((id) => { const v = onNow.onYouNow(items, [id]); return v.labels.length || !v.hidden; }), []);
check("beside something open: that, and the note", onNow.onYouNow(items, ["trance", "speech-block", "held:silence", "held:illusion"]), { labels: ["you cannot speak"], hidden: true });
check("no secret's words in the popup's awareness group are missed", popupSuggest.suggestCategories().find((c) => (c.title ?? c.key) === "Awareness").items.filter((i) => !i.release).map((i) => i.id).filter((id) => onNow.onYouNow(items, [id]).labels.length), []);
check("a freeze reads as hers", onNow.onYouNow(items, ["held:freeze+full"]).labels, ["can't move, no one else can move you"]);

// Words that slip past her.
fresh();
say("my words slip past you");
check("the veil itself: only the note", see(), [[], true]);
say("you cannot speak");
check("an order she did not catch: not listed", see(), [[], true]);
say("you can hear my words again");
check("the veil gone: still not listed, still the note", see(), [[], true]);
say("kneel");
check("one she hears is", see(), [["kneel"], true]);
const saved = onNow.unheardSnapshot();
onNow.restoreUnheard([]);
onNow.restoreUnheard(JSON.parse(JSON.stringify(saved)));
check("a reload keeps it hidden", see(), [["kneel"], true]);
onNow.restoreUnheard("junk");
check("  a broken save: no crash", see()[0].includes("kneel"), true);
onNow.restoreUnheard(saved);
say("you cannot speak");
check("said again so she hears it: listed, no note", see(), [["kneel", "you cannot speak"], false]);

// The wait before it lands: what counts is what she could hear when it was said.
fresh();
say("my words slip past you");
hear("you cannot speak");
onNow.landing(false, () => {}); // another line in between changes nothing
hear("you can hear my words again");
drain();
check("said while veiled, landed after: hidden", see(), [[], true]);
say("you can speak again");
check("released: no note left", see(), [[], false]);
say("you cannot speak");
check("  and a new order she hears is listed", see(), [["you cannot speak"], false]);

// BC deafness.
fresh();
deaf = 3; say("you cannot speak");
check("heavily deafened: not caught", see(), [[], true]);
fresh();
deaf = 1; say("you cannot speak");
check("lightly: caught", see(), [["you cannot speak"], false]);

// A trigger word she did not catch: set off awake (its planter's own trance does not fire it), then put under.
const wake = () => { session.wakeByHypnotist(HYP); drain(); };
const list = () => { const v = onNow.onYouNow(items); return [v.labels, v.hidden]; };
fresh();
say("your trigger word is velvet rope"); say("kneel"); say("you cannot speak"); say("remember trigger");
wake();
deaf = 4;
voice.handleSpokenLine(HYP, "velvet rope"); 
deaf = 0;
drain();
check("a word she did not catch: its later action is on her, and hidden", [onNow.onNowList().includes("held:silence"), ...list()], [true, [], true]);
fresh();
say("your trigger word is velvet rope"); say("you cannot speak"); say("remember trigger");
wake();
voice.handleSpokenLine(HYP, "velvet rope"); drain();
check("  planted at all", storage.listTriggers().map((t) => t.actions), [["speech-block"]]);
check("one she heard: listed", list(), [["can't speak"], false]);

session.safeword();
session.forceTrance(HYP, 95);
check("after the safeword: nothing, no note", see(), [[], false]);

console.log(`on-you: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
