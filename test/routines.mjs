// Routines (v1.78.0; DW 2026-12-18): a set that keeps a stretch of a session, every line said to her, and
// says it again later, 10 s apart or as its "wait" lines say, only while she is under. Her own "Routines"
// setting asks first.
//
// Failure looks like: talk to her dropped, or OOC/emotes/lines to others kept; a wait first or last kept;
// lines closer than 10 s, or a wait not holding the next line; a routine sent to an ECHS too old to read it,
// or to someone not under; her Routines setting ignored, or her trigger sets setting used instead; a routine
// read back from text, a copy or another player as a set of triggers.
const ME = 1, MISSY = 2, ELLA = 3;
globalThis.Player = { MemberNumber: ME, Name: "Rei", ExtensionSettings: {}, IsPlayer: () => true, Appearance: [] };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: MISSY, Name: "Missy" }, { MemberNumber: ELLA, Name: "Ella", Nickname: "Elle" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let local = [];
globalThis.ChatRoomSendLocal = (t) => local.push(String(t));
let said = [];
let hidden = [];
let hooked = null;
const rawSend = (type, data) => {
	if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data.Dictionary[0].message });
	if (type === "ChatRoomChat" && data?.Type === "Chat") said.push(data.Content);
};
globalThis.ServerSend = (type, data) => (hooked ? hooked([type, data], (a) => rawSend(...a)) : rawSend(type, data));
let clock = 1_000_000;
Date.now = () => clock;
const timers = [];
globalThis.setTimeout = (fn, ms = 0) => { timers.push({ fn, due: clock + ms, live: true }); return timers.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && timers[id - 1]) timers[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const tick = () => {
	const live = timers.filter((x) => x.live).sort((a, b) => a.due - b.due);
	const t = live[0];
	if (!t) return null;
	clock = Math.max(clock, t.due);
	t.live = false;
	t.fn();
	return true;
};
const nextLine = () => {
	const n = said.length, from = clock;
	for (let g = 0; g < 20 && said.length === n && tick() !== null; g++);
	return clock - from;
};

const { triggerSets: T, storage, messaging, session, badge, routine: R } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
session.installSession();
T.installTriggerSets({ hookFunction: (name, _p, fn) => { if (name === "ServerSend") hooked = fn; } });
const incoming = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const type = (Content, Type = "Chat", Target = null) => ServerSend("ChatRoomChat", { Content, Type, Target });

// --- wait lines ---
check("wait 30 seconds", R.readWait("wait 30 seconds"), 30_000);
check("  pause for 2 minutes", R.readWait("Pause for 2 minutes."), 120_000);
check("  wait a minute", R.readWait("wait a minute"), 60_000);
check("  wait thirty secs", R.readWait("wait thirty secs"), 30_000);
check("  capped at 10 minutes", R.readWait("wait 45 minutes"), 600_000);
check("  not a wait: talk", R.readWait("wait for me, pet"), null);
check("  not a wait: an order", R.readWait("kneel"), null);
check("written back", [R.waitLine(30_000), R.waitLine(60_000), R.waitLine(120_000)], ["wait 30 seconds", "wait 1 minute", "wait 2 minutes"]);
check("waits first and last are dropped", R.trimRoutine(["wait 1 minute", "kneel", "wait 30 seconds", "sit", "wait 2 minutes"]), ["kneel", "wait 30 seconds", "sit"]);
check("gaps: 10 s, or the waits if longer", R.routineGaps(["a", "b", "wait 5 seconds", "c", "wait 30 seconds", "wait 1 minute", "d"]).map((g) => g.after), [10_000, 10_000, 90_000, 0]);

// --- recording ---
check("a routine is recorded", T.startSetRecording("Opening", MISSY, true), null);
check("  a wait cannot come first", T.addRoutineWait(30_000), "Say something first: a routine does not start with a wait.");
type("Missy, look into my eyes");
type("Missy, sink deeper for me");
type("hello everyone"); // not to her
type("(ooc: brb)");
type("*smiles*");
check("  a wait", T.addRoutineWait(30_000), 'Added "wait 30 seconds".');
type("kneel", "Whisper", MISSY);
type("Missy, whenever Rei speaks, you feel warm");
type("Ella, sit"); // to someone else
const notes = T.setRecording().notes.map((n) => `${n.ok ? "+" : "-"} ${n.text}`);
check("  what it showed", notes, [
	'+ said: "look into my eyes"',
	'+ order: "sink deeper for me"',
	"+ wait 30 seconds",
	'+ order: "kneel"',
	'+ order: "whenever {me} speaks, you feel warm"',
]);
T.addRoutineWait(60_000); // last: dropped on saving
check("stop and save", T.stopSetRecording(), 'Saved the routine "Opening": 4 lines.');
let set = storage.findTriggerSet("opening");
check("  kept as a routine, in order", [set.routine, set.triggers, set.lines], [true, [], ["look into my eyes", "sink deeper for me", "wait 30 seconds", "kneel", "whenever {me} speaks, you feel warm"]]);
check("  its size", T.setSize(set), "routine, 4 lines");
check("a set of triggers is not a routine", (T.startSetRecording("Kit", MISSY), T.setRecording().routine), false);
T.cancelSetRecording();
check("nothing said, nothing kept", (T.startSetRecording("Empty", MISSY, true), T.stopSetRecording()), 'Nothing was kept for "Empty": nothing was said to Missy.');
T.startSetRecording("Long", MISSY, true);
for (let i = 0; i < 42; i++) type(`Missy, line ${i}`);
check("a routine holds 40 lines", T.setRecording().lines.length, 40);
check("  the rest is turned away", T.setRecording().notes.at(-1).text, 'the routine is full (40 lines), left out: "line 41"');
T.cancelSetRecording();

// --- writing, copying, importing ---
const text = "look into my eyes\n\n(ooc) hi\nwait 2 minutes\nsink deeper\nwait for me\nkneel, Rei is here\nwait 1 minute";
let r = T.readRoutineText(text);
check("written: every line kept but OOC and the last wait", r.lines, ["look into my eyes", "wait 2 minutes", "sink deeper", "wait for me", "kneel, {me} is here"]);
check("  OOC marked", r.notes.some((n) => !n.ok && /OOC/.test(n.text)), true);
check("  the end wait marked", r.notes.at(-1).text, "a wait at the start or the end holds nothing, so it is left out");
check("saved as a routine", T.saveWrittenSet("Warmup", text, "", true), { saved: true, text: 'Saved the routine "Warmup": 4 lines.' });
check("  nothing to say, nothing saved", T.saveWrittenSet("Blank", "wait 1 minute", "", true).saved, false);
set = storage.findTriggerSet("Warmup");
const copied = T.exportSetText(set);
check("copied with its kind", copied.split("\n")[0], "ECHS routine: Warmup");
check("  and its lines, your name back", copied.split("\n").at(-1), "kneel, Rei is here");
const back = T.splitImported(copied);
check("pasted back: a routine, by name", [back.name, back.routine], ["Warmup", true]);
check("  a set of triggers pastes as one", T.splitImported("ECHS set: Kit\nyour trigger word is x").routine, false);
check("edited, it stays a routine", T.saveWrittenSet("Warmup 2", "kneel\nsit", "Warmup", true).text, 'Saved the routine "Warmup 2": 2 lines.');
check("  the old name is gone", storage.findTriggerSet("Warmup"), undefined);
check("cleaned on the way in", storage.cleanTriggerSet({ name: "X", routine: true, lines: ["wait 1 minute", " kneel ", 5, "", "wait 30 seconds"] }), { name: "X", triggers: [], madeAt: clock, routine: true, lines: ["kneel"] });
check("  only waits: nothing", storage.cleanTriggerSet({ name: "X", routine: true, lines: ["wait 1 minute"] }), null);

// --- running it ---
said = []; hidden = [];
check("only on someone under you", T.plantSet("Opening", ELLA), "Elle is not under with you.");
incoming(ELLA, { type: "session-update", phase: "Hypnotized", attempts: 1 });
badge.notePeer(ELLA, { type: "state-response", version: "1.77.0" });
check("not to an ECHS without routines", T.plantSet("Opening", ELLA), "Elle's ECHS is v1.77.0; routines need v1.78.0 or newer on both sides.");
badge.notePeer(ELLA, { type: "state-response", version: "1.78.0" });
check("it begins by asking", T.plantSet("Opening", ELLA), null);
check("  as a routine, by name and lines", hidden.map((h) => [h.type, h.name, h.count, h.routine]), [["trigger-set-ask", "Opening", 4, true]]);
incoming(ELLA, { type: "trigger-set-answer", name: "Opening", answer: "refuse", why: "their settings refuse routines" });
check("a refusal says why", T.lastSetSummary(), '"Opening" was not run on Elle: their settings refuse routines.');
T.plantSet("Opening", ELLA);
incoming(ELLA, { type: "trigger-set-answer", name: "Opening", answer: "accept" });
check("the first line at once", said, ["Elle, look into my eyes"]);
check("  the next after 10 s", nextLine(), 10_000);
check("  after a 30 s wait, 30 s", nextLine(), 30_000);
check("  the whisper said aloud with her name", said[2], "Elle, kneel");
check("  then 10 s", nextLine(), 10_000);
check("  {me} as whoever runs it", said[3], "Elle, whenever Rei speaks, you feel warm");
while (T.setPlaying() && tick() !== null);
check("the summary", T.lastSetSummary(), '"Opening" said to Elle: all 4 lines. Their ECHS decided each one.');
check("  no planted list asked for", hidden.some((h) => h.type === "state-query"), false);
// Waking in the middle stops it.
said = [];
T.plantSet("Opening", ELLA);
incoming(ELLA, { type: "trigger-set-answer", name: "Opening", answer: "accept" });
incoming(ELLA, { type: "session-update", phase: "Idle", attempts: 1 });
nextLine();
check("her waking stops it", [said.length, T.lastSetSummary()], [1, 'Elle is not under with you any more. 1 of 4 lines of "Opening" were said.']);
// A trigger planted inside a routine is let go if it is stopped half-way.
incoming(ELLA, { type: "session-update", phase: "Hypnotized", attempts: 1 });
T.saveWrittenSet("Plant", "your trigger word is bell\nyou cannot move\nremember trigger\nkneel", "", true);
said = [];
T.plantSet("Plant", ELLA);
incoming(ELLA, { type: "trigger-set-answer", name: "Plant", answer: "accept" });
nextLine();
type("stop, Elle");
check("stopped inside a trigger: it is let go", said, ["Elle, your trigger word is bell", "Elle, you cannot move", "Elle, cancel the trigger", "stop, Elle"]);

// --- teaching ---
hidden = [];
badge.notePeer(MISSY, { type: "state-response", version: "1.77.0" });
check("not taught to an ECHS without routines", T.teachSet("Opening", MISSY), "Missy's ECHS is too old to learn routines (needs v1.78.0).");
badge.notePeer(MISSY, { type: "state-response", version: "1.78.0" });
check("taught", T.teachSet("Opening", MISSY), null);
check("  sent whole, as a routine", [hidden[0].set.routine, hidden[0].set.lines.length], [true, 5]);
hidden = [];
incoming(MISSY, { type: "set-list-ask" });
check("listed as a routine", hidden[0].sets.find((s) => s.name === "Opening"), { name: "Opening", count: 4, routine: true });

// --- her side ---
// Missy's client this time: Rei runs a routine on her.
storage.setLastingFor("everyone");
storage.setFeature("hypnoEnabled", true);
session.forceTrance(ELLA, 80);
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const askRoutine = async () => { hidden = []; local = []; incoming(ELLA, { type: "trigger-set-ask", name: "Opening", count: 4, routine: true }); await settle(); return hidden.at(-1) ?? null; };
check("Routines starts at Ask", storage.getRoutineMode(), "ask");
storage.setRoutineMode("refuse");
storage.setTriggerSetMode("accept");
let a = await askRoutine();
check("Refuse answers no, whatever trigger sets says", [a.answer, a.why], ["refuse", "their settings refuse routines"]);
check("  and she is told", local.at(-1), "[Elle tried to run a routine on you. Your settings refuse routines.]");
storage.setRoutineMode("accept");
storage.setTriggerSetMode("refuse");
a = await askRoutine();
check("Accept answers yes, with trigger sets refused and triggers off", a.answer, "accept");

console.log(`[routines] ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
