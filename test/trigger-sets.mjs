// Trigger sets, the hypnotist's side (v1.26.0; DW 2026-11-28): recording the planting lines said to
// someone into a named set, and planting the set in someone else, 4 s a line, after their ECHS agrees.
//
// Failure looks like: a line that is not planting kept, or a valid one dropped; her name left in a
// stored line, or the planter's name not kept as {me}; a cancelled trigger, or one with nothing to do,
// kept; lines said before her ECHS agreed, or to someone too old to ask, or not under; the set going on
// after she woke, or after the hypnotist typed; a trigger left half-said when stopped; a summary that
// counts what was said rather than what took.
const ME = 1, MISSY = 2, ELLA = 3;
globalThis.Player = { MemberNumber: ME, Name: "Rei", ExtensionSettings: {}, IsPlayer: () => true, Appearance: [] };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: MISSY, Name: "Missy" }, { MemberNumber: ELLA, Name: "Ella", Nickname: "Elle" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendLocal = (t) => local.push(t);
let local = [];
let said = [];
let hidden = [];
let hooked = null;
const rawSend = (type, data) => {
	if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data.Dictionary[0].message });
	if (type === "ChatRoomChat" && data?.Type === "Chat") said.push(data.Content);
};
// BC's ServerSend as the mod SDK leaves it: our hook wrapped round the original.
globalThis.ServerSend = (type, data) => (hooked ? hooked([type, data], (a) => rawSend(...a)) : rawSend(type, data));
// A clock the timers run on: tick() moves it to the next timer due and runs it.
let clock = 1_000_000;
Date.now = () => clock;
const timers = [];
globalThis.setTimeout = (fn, ms = 0) => { timers.push({ fn, due: clock + ms, live: true }); return timers.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && timers[id - 1]) timers[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
/** Run the next timer due; returns how far the clock moved, or null. */
const tick = () => {
	const live = timers.filter((x) => x.live).sort((a, b) => a.due - b.due);
	const t = live[0];
	if (!t) return null;
	const moved = t.due - clock;
	clock = Math.max(clock, t.due);
	t.live = false;
	t.fn();
	return moved;
};
/** Run timers until the set's next line has gone (or none is left); how long that took. */
const nextLine = () => {
	const n = said.length, from = clock;
	for (let g = 0; g < 20 && said.length === n && tick() !== null; g++);
	return clock - from;
};

const { triggerSets: T, storage, messaging, session, badge, voice, planted, update } = await import("./harness-bundle.mjs");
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

// --- the pure parts ---
check("her name out of the front", T.storedLine("Missy, your trigger word is sleepy time", ["Missy"], ["Rei"]), "your trigger word is sleepy time");
check("  and out of the end", T.storedLine("your trigger word is sleepy time, Missy", ["Missy"], ["Rei"]), "your trigger word is sleepy time");
check("  and not out of another word", T.storedLine("Missy, Missyland is far", ["Missy"], ["Rei"]), "Missyland is far");
check("the planter's own name kept as {me}", T.storedLine("Missy, whenever Rei speaks, kneel", ["Missy"], ["Rei"]), "whenever {me} speaks, kneel");
check("said again with her name, and {me} as the planter", T.spokenLine("whenever {me} speaks, kneel", "Ella", "Kai"), "Ella, whenever Kai speaks, kneel");
check("version 1.26.0 is new enough", update.versionAtLeast("1.26.0", "1.26.0"), true);
check("  1.27.1 is", update.versionAtLeast("1.27.1", "1.26.0"), true);
check("  1.25.9 is not", update.versionAtLeast("1.25.9", "1.26.0"), false);
check("  nothing known is not", update.versionAtLeast(undefined, "1.26.0"), false);
const kind = (l) => voice.classifyPlantingLine(l)?.kind ?? null;
check("a start line is planting", voice.classifyPlantingLine("your trigger word is sleepy time"), { kind: "start", phrase: "sleepy time", acts: false });
check("  a start with its action after a pause acts", voice.classifyPlantingLine("your trigger word is velvet, kneel")?.acts, true);
check("  remember trigger", kind("remember trigger"), "commit");
check("  forget the trigger", kind("forget the trigger"), "cancel");
check("  an option", kind("this trigger works only once"), "option");
check("  a suggestion", kind("you cannot move"), "action");
check("  a compulsion", voice.classifyPlantingLine("whenever anyone gropes you, come for me"), { kind: "condition", person: true, acts: true });
check("  talk is not", kind("you look lovely tonight"), null);
check("  a deepener is not (a trigger cannot hold one)", kind("sink deeper"), null);

// --- recording ---
check("recording needs a name", T.startSetRecording("  ", MISSY), "Give the set a name first.");
check("recording starts", T.startSetRecording("Pet Kit", MISSY), null);
type("Missy, your trigger word is sleepy time");
type("Missy, you cannot move");
type("hello everyone"); // not to her: not even a mark
type("Missy, you look lovely tonight"); // to her, inside a trigger, not planting: marked, left out
type("Missy, this trigger works only once");
type("(ooc: brb)");
type("Missy, remember trigger");
const notes = T.setRecording().notes.map((n) => `${n.ok ? "+" : "-"} ${n.text}`);
type("Missy, your trigger word is bell");
type("Missy, cancel the trigger");
type("Missy, your trigger word is empty");
type("Missy, remember trigger");
type("Ella, your trigger word is other"); // to someone else
type("Missy, whenever anyone gropes you, come for me");
type("Missy, remember trigger");
type("your trigger word is velvet, kneel", "Whisper", MISSY); // a whisper to her needs no name
type("remember trigger", "Whisper", MISSY);
type("Missy, whenever Rei speaks, kneel");
type("Missy, remember trigger");
const later = T.setRecording().notes.map((n) => `${n.ok ? "+" : "-"} ${n.text}`);
check("the marks it showed", notes, [
	'+ started "sleepy time"',
	"+ you cannot move",
	'- not something a trigger holds, left out: "you look lovely tonight"',
	"+ this trigger works only once",
	'+ kept "sleepy time" (1 of 10)',
]);
check("  a cancelled one is not kept", later.includes('- "bell" cancelled, not kept'), true);
check("  one with nothing to do is not kept", later.includes('- "empty" had nothing to do, not kept'), true);
check("stop and save", T.stopSetRecording(), 'Saved the set "Pet Kit": 4 triggers.');
const set = storage.findTriggerSet("pet kit");
check("what was kept, by trigger", set.triggers.map((t) => t.label), ['"sleepy time"', "whenever anyone gropes you, come for me", '"velvet"', "whenever {me} speaks, kneel"]);
check("  the lines, her name out", set.triggers[0].lines, ["your trigger word is sleepy time", "you cannot move", "this trigger works only once", "remember trigger"]);
check("  the whisper kept as said", set.triggers[2].lines, ["your trigger word is velvet, kneel", "remember trigger"]);
check("a second set may not take the name", T.startSetRecording("PET KIT", MISSY), 'You already have a set called "Pet Kit". Pick another name.');
check("recording with nothing finished saves nothing", (T.startSetRecording("Nothing", MISSY), type("Missy, your trigger word is unfinished"), T.stopSetRecording()), 'Nothing was kept for "Nothing": no trigger was finished with "remember trigger". The trigger still open ("unfinished") was not finished, so it was left out.');
check("  and keeps no set", storage.findTriggerSet("Nothing"), undefined);
// The set is full at ten.
T.startSetRecording("Big", MISSY);
for (let i = 0; i < 11; i++) {
	type(`Missy, your trigger word is word number ${i}`);
	type("Missy, you cannot move");
	type("Missy, remember trigger");
}
check("a set holds ten", T.setRecording().kept.length, 10);
check("  the eleventh is turned away", T.setRecording().notes.some((n) => /the set is full \(10 triggers\)/.test(n.text)), true);
T.cancelSetRecording();
check("cancelling keeps nothing", storage.findTriggerSet("Big"), undefined);

// --- planting ---
said = []; hidden = [];
check("only in someone under you", T.plantSet("Pet Kit", ELLA), "Elle is not under with you.");
incoming(ELLA, { type: "session-update", phase: "Hypnotized", attempts: 1 });
badge.notePeer(ELLA, { type: "state-response", version: "1.25.0" });
check("not to an ECHS too old to ask", T.plantSet("Pet Kit", ELLA), "Elle's ECHS is v1.25.0; trigger sets need v1.26.0 or newer on both sides.");
check("  and nothing was sent", [said.length, hidden.length], [0, 0]);
badge.notePeer(ELLA, { type: "state-response", version: "1.26.0" });
check("a set you do not have", T.plantSet("nope", ELLA), 'You have no set called "nope".');
check("planting begins by asking", T.plantSet("Pet Kit", ELLA), null);
check("  her ECHS is asked, by name and size", hidden.map((h) => [h.to, h.type, h.name, h.count]), [[ELLA, "trigger-set-ask", "Pet Kit", 4]]);
check("  no line yet", said, []);
type("one moment, Elle"); // talking while she decides is fine
check("  talking while she decides does not stop it", T.setPlaying()?.phase, "asking");
said = [];
check("  a second set waits", T.plantSet("Pet Kit", ELLA), '"Pet Kit" is still being planted.');
// She refuses.
incoming(ELLA, { type: "trigger-set-answer", name: "Pet Kit", answer: "refuse", why: "their settings refuse trigger sets" });
check("a refusal says why, and nothing is said", [T.lastSetSummary(), said], ['"Pet Kit" was not planted in Elle: their settings refuse trigger sets.', []]);
// She agrees: the lines go, 4 s apart, her name on each and the planter's for {me}.
T.plantSet("Pet Kit", ELLA);
incoming(ELLA, { type: "trigger-set-answer", name: "Pet Kit", answer: "accept", planted: [{ word: "old one", when: "", does: [], strength: "", once: false, holding: false }] });
check("the first line goes at once", said, ["Elle, your trigger word is sleepy time"]);
check("  the next after 4 s", nextLine(), 4000);
check("  said", said[1], "Elle, you cannot move");
let guard = 0;
while (T.setPlaying()?.phase === "sending" && guard++ < 50) nextLine();
check("every line said, in order", said.length, 10);
check("  {me} said as the planter", said[8], "Elle, whenever Rei speaks, kneel");
check("then it checks what took", T.setPlaying()?.phase, "checking");
while (!hidden.some((h) => h.type === "state-query") && tick() !== null); // ask her list
check("  her list is asked for", hidden.filter((h) => h.type === "state-query" && h.planted).length, 1);
// Her answer, as remote.ts's state-response handler passes it on.
planted.receivePlanted(ELLA, "Elle", [
	{ word: "old one", when: "", does: [], strength: "", once: false, holding: false },
	{ word: "sleepy time", when: "", does: [], strength: "", once: true, holding: false },
	{ word: "", when: "when anyone gropes you", does: [], strength: "", once: false, holding: false },
]);
while (T.setPlaying() && tick() !== null);
check("the summary says what took, from her list", T.lastSetSummary(), '"Pet Kit" planted in Elle: 2 of 4 triggers took. Not in them: "velvet". 1 compulsion did not take. Their ECHS said why for each one above.');
check("  and it is done", T.setPlaying(), null);

// Typing stops it, and a half-said trigger is let go.
said = [];
T.plantSet("Pet Kit", ELLA);
incoming(ELLA, { type: "trigger-set-answer", name: "Pet Kit", answer: "accept" });
nextLine();
type("wait, Elle");
check("typing stops the set", T.setPlaying(), null);
// The let-go goes out first, so she is not left recording while the hypnotist talks.
check("  the half-said trigger is let go", said, ["Elle, your trigger word is sleepy time", "Elle, you cannot move", "Elle, cancel the trigger", "wait, Elle"]);
check("  and the hypnotist is told how far it got", T.lastSetSummary(), 'You spoke, so the set stopped. 2 of 10 lines of "Pet Kit" were said.');

// Her waking stops it, with nothing more said to her.
said = [];
T.plantSet("Pet Kit", ELLA);
incoming(ELLA, { type: "trigger-set-answer", name: "Pet Kit", answer: "accept" });
incoming(ELLA, { type: "session-update", phase: "Idle", attempts: 1 });
nextLine();
check("her waking stops it", [said.length, T.setPlaying()], [1, null]);
check("  and says so", T.lastSetSummary(), 'Elle is not under with you any more. 1 of 10 lines of "Pet Kit" were said.');

// No answer at all.
incoming(ELLA, { type: "session-update", phase: "Hypnotized", attempts: 1 });
said = [];
T.plantSet("Pet Kit", ELLA);
const asked = clock;
while (T.setPlaying() && tick() !== null);
check("no answer waits 40 s, then gives up", clock - asked, 40_000);
check("  saying nothing was planted", [T.lastSetSummary(), said], ["No answer from Elle's ECHS, so nothing was planted.", []]);
// An answer from someone else, or for another set, is not hers.
T.plantSet("Pet Kit", ELLA);
incoming(MISSY, { type: "trigger-set-answer", name: "Pet Kit", answer: "accept" });
incoming(ELLA, { type: "trigger-set-answer", name: "Other", answer: "accept" });
check("only her answer, for this set, counts", [T.setPlaying()?.phase, said], ["asking", []]);
T.stopSet();

// Forgetting a set.
check("forget a set", storage.forgetTriggerSet("pet kit"), true);
check("  gone", storage.listTriggerSets(), []);
// Sets come back cleaned (they will travel between players).
check("a set is cleaned on the way in", storage.cleanTriggerSets([{ name: " A ", triggers: [{ label: "x", lines: ["  one  ", 5, ""] }, { lines: [] }] }, { name: "a", triggers: [{ lines: ["two"] }] }, "junk"]).map((s) => [s.name, s.triggers]), [["A", [{ label: "x", lines: ["one"] }]]]);

// --- remembering what you plant (v1.72.0) -----------------------------------------------------------------
// Earlier in this file plenty was typed to Missy while she was not under with us; none of it counts.
for (const r of storage.listRemembered()) storage.forgetRemembered(r.at);
T.resetRememberingForTest();
incoming(MISSY, { type: "session-update", phase: "Idle", attempts: 1 });
type("Missy, your trigger word is ghost");
type("Missy, kneel");
type("Missy, remember trigger");
check("not under you: nothing remembered", storage.listRemembered().length, 0);
incoming(MISSY, { type: "session-update", phase: "Hypnotized", attempts: 1 });
type("Missy, your trigger word is sleepy");
type("Missy, you cannot move");
type("Missy, you look lovely tonight");
clock += 1000;
type("Missy, remember trigger");
let rem = storage.listRemembered();
check("under you: the trigger is remembered", rem.map((r) => [r.subject, r.label, r.lines]), [[MISSY, '"sleepy"', ["your trigger word is sleepy", "you cannot move", "remember trigger"]]]);
type("Missy, your trigger word is half");
type("Missy, kneel");
check("  one not finished is not", storage.listRemembered().length, 1);
type("Missy, forget the trigger");
type("Missy, whenever Rei speaks, kneel");
clock += 1000;
type("Missy, remember trigger");
check("  a compulsion, your name as {me}", storage.listRemembered()[1]?.lines[0], "whenever {me} speaks, kneel");
check("  saved in her name", storage.listRemembered()[1]?.subjectName, "Missy");
for (let i = 0; i < 35; i++) {
	clock += 1000;
	type(`Missy, your trigger word is w${i}`);
	type("Missy, kneel");
	type("Missy, remember trigger");
}
rem = storage.listRemembered();
check("only the last 30 kept", rem.length, storage.MAX_REMEMBERED);
check("  the oldest went first", rem[0].label, '"w5"');
check("forget one", storage.forgetRemembered(rem[0].at) && storage.listRemembered().length, 29);
check("  it is gone", storage.listRemembered().some((r) => r.label === '"w5"'), false);
storage.rememberTrigger({ subject: MISSY, subjectName: "Missy", label: "", lines: ["  kneel  ", "", "remember trigger"], at: 5 });
check("cleaned on the way in: blank lines out, a label from its first line", storage.listRemembered().at(-1), { subject: MISSY, subjectName: "Missy", label: "kneel", lines: ["kneel", "remember trigger"], at: 5 });
check("  and the oldest past 30 dropped at once", storage.listRemembered().length, 30);

console.log(`trigger-sets: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
