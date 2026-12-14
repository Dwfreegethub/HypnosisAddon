// Offline tests for runner.mjs: no BC, no socket. A fake io stands in for bot.mjs, with a clock
// that jumps instead of waiting. Every block states what failure looks like.
//
//   node test-runner.mjs      (or: npm test, in testbot/)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseScript, Run, versionAtLeast, matches, cleanInput } from "./runner.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

/** A pretend subject: a few lines of ECHS behaviour, enough to drive the runner. */
function fakeIo({ version = "1.42.0" } = {}) {
	let clock = 0;
	const st = { phase: "Idle", pose: [], items: { Cloth: "Blouse" }, effects: [] };
	const ev = [];
	const sent = [];
	const notes = [];
	let run = null;
	const setPhase = (p) => {
		st.phase = p;
		run?.phaseChanged(p);
	};
	const io = {
		attach: (r) => (run = r),
		st, ev, sent, notes, setPhase,
		say(text) {
			sent.push(["say", text]);
			if (/you cannot move/i.test(text)) st.effects = ["Freeze"];
			if (/you can move again/i.test(text) && !/^\(/.test(text)) st.effects = [];
			if (/kneel/i.test(text)) st.pose = ["Kneel"];
			if (/trigger word/i.test(text)) ev.push({ kind: "hidden", type: "trigger-status", text: "[trigger] Refused — needs Deep (60), at Yielding (30).", message: { text: "[trigger] Refused — needs Deep (60), at Yielding (30)." } });
			if (/wake up/i.test(text)) setPhase("Idle");
		},
		whisper: (t) => sent.push(["whisper", t]),
		emote: (t) => sent.push(["emote", t]),
		hidden(m) {
			sent.push(["hidden", m.type]);
			if (m.type === "test-trance") setPhase("Hypnotized");
			if (m.type === "session-wake") setPhase("Idle");
		},
		note: (t) => notes.push(t),
		state: () => st,
		events: () => ev,
		subjectName: () => "Sam",
		botName: () => "Bot",
		version: async () => version,
		sleep: async (ms) => {
			clock += ms;
			await new Promise((r) => setImmediate(r));
		},
		now: () => clock,
		log: () => {},
	};
	return io;
}
/** Let the run go on until it waits on her, or ends. */
async function settle(run) {
	for (let i = 0; i < 2000 && !run.waitingFor && run.status !== "done" && run.status !== "stopped"; i++) await new Promise((r) => setImmediate(r));
}
/** Start a run and get past the pause after the rules, as the subject would by whispering next. */
const start = async (text, opts, { setUp } = {}) => {
	const io = fakeIo(opts);
	const run = new Run(parseScript(text, "t.txt"), io);
	io.attach(run);
	setUp?.(io);
	const done = run.start();
	await settle(run);
	if (run.waitingFor === "next") run.input("next");
	return { io, run, done };
};

// --- every shipped script parses --------------------------------------------------------------
// Failure: a script the bot would refuse to run.
const dir = path.join(HERE, "scripts");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".txt"));
check("there are scripts", files.length >= 11, true);
for (const f of files) {
	const s = parseScript(fs.readFileSync(path.join(dir, f), "utf-8"), f);
	check(`${f} parses cleanly`, s.errors, []);
	check(`${f} has an about line`, !!s.about, true);
}

// --- mistakes are caught, with line numbers ----------------------------------------------------
const bad = parseScript("title X\nsya hello\nexpect colour red\nexpect pose Kneel within soon\nwait forever\nhidden test-trance {depth:}\nexpect phase Asleep\nallow sleep\nneeds soon", "bad.txt");
check("an unknown command", bad.errors.some((e) => e.startsWith("bad.txt:2:") && /unknown command/.test(e)), true);
check("an unknown expect", bad.errors.some((e) => e.startsWith("bad.txt:3:")), true);
check("a bad within", bad.errors.some((e) => e.startsWith("bad.txt:4:")), true);
check("bad seconds", bad.errors.some((e) => e.startsWith("bad.txt:5:")), true);
check("bad JSON", bad.errors.some((e) => e.startsWith("bad.txt:6:")), true);
check("an unknown phase", bad.errors.some((e) => e.startsWith("bad.txt:7:")), true);
check("only allow wake", bad.errors.some((e) => e.startsWith("bad.txt:8:")), true);
check("a bad version", bad.errors.some((e) => e.startsWith("bad.txt:9:")), true);
const comments = parseScript("# just a comment\nsay hello   # trailing comment\n\n", "c.txt");
check("comments and blanks are skipped", comments.steps.map((s) => s.arg), ["hello"]);
check("the title defaults to the file name", comments.title, "c");

// --- versions ----------------------------------------------------------------------------------
check("1.42.0 >= 1.41.9", versionAtLeast("1.42.0", "1.41.9"), true);
check("1.9.0 < 1.10.0", versionAtLeast("1.9.0", "1.10.0"), false);
check("equal counts", versionAtLeast("1.42.0 D", "1.42.0"), true);
check("unreadable is too old", versionAtLeast(null, "1.0.0"), false);

// --- a passing run -------------------------------------------------------------------------------
// Failure: a pause that does not wait, a check that passes on nothing, {name} not filled.
{
	const { io, run, done } = await start("title Pass\nneeds 1.40.0\nsetup Tick things.\npause Ready?\ntrance 30\nsay {name}, you cannot move.\nexpect effect Freeze\nask Did it show? (yes/no)\nwake\nexpect phase Idle");
	await settle(run);
	check("setup told first, numbered under a heading", [io.notes.includes("Before we start, one thing:"), io.notes.includes("  1. Tick things.")], [true, true]);
	check("it waits at the pause", run.waitingFor, "next");
	check("  nothing sent before next", io.sent.length, 0);
	check("an answer is not next", run.input("hello"), false);
	run.input("next");
	await settle(run);
	check("{name} filled in", io.sent.some(([k, t]) => k === "say" && t === "Sam, you cannot move."), true);
	check("it waits on the question", run.waitingFor, "answer");
	run.input("yes");
	const line = await done;
	check("all passed", line, '"Pass": 5 passed, 0 failed.');
	check("  the answer is in the report", /Did it show\? \(yes\/no\) -> yes/.test(run.report()), true);
	check("  the summary was told", io.notes.at(-1), '"Pass": 5 passed, 0 failed.');
}

// --- a failing check, retry, next ----------------------------------------------------------------
// Failure: a check that cannot fail, or retry not going back to the line that set it up.
{
	const { io, run, done } = await start("title Fail\ntrance 30\nsay {name}, sit still.\nexpect pose Kneel within 2\nsay {name}, kneel.\nexpect pose Kneel");
	await settle(run);
	check("a check that is not met fails and waits", run.waitingFor, "decision");
	check("  she is told what was expected and seen", io.notes.some((n) => /Line 4 FAILED: expected pose Kneel, saw pose none/.test(n)), true);
	const said = io.sent.filter(([k]) => k === "say").length;
	run.input("retry");
	await settle(run);
	check("retry says the setting-up line again", io.sent.filter(([k]) => k === "say").length, said + 1);
	check("  and fails again, waiting", run.waitingFor, "decision");
	run.input("next");
	const line = await done;
	check("next carries on to the end", line, '"Fail": 2 passed, 2 failed.');
}

// --- expect not -------------------------------------------------------------------------------------
{
	const { run, done } = await start("trance 30\nsay {name}, you cannot move.\nexpect not effect Freeze");
	await settle(run);
	check("'expect not' fails when it appears", run.waitingFor, "decision");
	run.input("stop");
	await done;
	check("stop ends it", run.status, "stopped");
}

// --- effects come from asking ECHS, never from the room ------------------------------------------------
/** Her ECHS's real effects live in `truth`; the bot only learns them by asking, one answer per ask. */
function askable(io, truth) {
	let seq = 0;
	io.st.effects = null;
	io.asked = 0;
	io.effectsSeq = () => seq;
	io.refreshEffects = () => { io.asked++; io.st.effects = [...truth()]; seq++; };
}
{
	const { io, run, done } = await start("trance 30\nexpect effect Freeze");
	askable(io, () => ["Freeze"]);
	await settle(run);
	await done;
	check("an effect check asks ECHS", io.asked > 0, true);
	check("  and passes on its answer", run.results.every((r) => r.ok), true);
}
{
	// The live failure: the last answer said Freeze (from before the release); ECHS now holds none.
	// Read stale, "expect not" failed. Only an answer from after the check began may count.
	const { io, run, done } = await start("trance 30\nexpect not effect Freeze");
	let real = ["Freeze"];
	askable(io, () => real);
	io.refreshEffects();
	real = [];
	await settle(run);
	await done;
	check("a stale Freeze from before the line does not fail 'expect not'", run.results.every((r) => r.ok), true);
}
{
	const { io, run, done } = await start("trance 30\nexpect not effect Freeze");
	askable(io, () => ["Freeze"]);
	await settle(run);
	check("'expect not effect' still fails when ECHS really holds it", run.waitingFor, "decision");
	run.input("stop");
	await done;
}
{
	const { io, run, done } = await start("trance 30\nexpect effect Freeze within 2");
	askable(io, () => ["Freeze"]);
	io.refreshEffects = () => {}; // an old ECHS: asked, never answers
	await settle(run);
	check("an old ECHS that never answers: the failure says why", io.notes.some((n) => n.includes("needs 1.42.1")), true);
	run.input("stop");
	await done;
}

// --- refusals and hidden replies --------------------------------------------------------------------
{
	const { run, done } = await start("trance 30\nsay {name}, your trigger word is buttercup.\nexpect refused needs deep\nexpect hidden trigger-status refused");
	const line = await done;
	check("a refusal is seen, text included", line, '"t": 3 passed, 0 failed.');
}
check("a refusal with other text does not match", matches("refused", "arousal", {}, [{ kind: "hidden", type: "trigger-status", message: { text: "[trigger] Refused — needs Deep (60)" } }]), false);

// --- the safeword stops everything ------------------------------------------------------------------
// Failure: the bot carries on talking to someone who safeworded (rule 2).
{
	const { io, run, done } = await start("trance 60\npause Wait here.\nsay {name}, kneel.");
	await settle(run);
	io.setPhase("Idle");
	await done;
	check("a wake nobody asked for stops the run", run.status, "stopped");
	check("  she is told why", io.notes.some((n) => /safeword/.test(n)), true);
	check("  and nothing more is said", io.sent.some(([k]) => k === "say"), false);
}
{
	const { run, done } = await start("trance 60\nsay {name}, wake up.\nexpect phase Idle");
	const line = await done;
	check("a line with 'wake' in it allows the wake", [run.status, line], ["done", '"t": 2 passed, 0 failed.']);
}
{
	const { io, run, done } = await start("trance 60\nallow wake\npause Untick it.\nexpect phase Idle");
	await settle(run);
	io.setPhase("Idle");
	run.input("next");
	await done;
	check("'allow wake' lets one wake through", run.status, "done");
}

// --- a question waits for the line before it to land (live: test 9's questions came first) -----------
{
	const { io, run, done } = await start("say {name}, touch your breasts.\nask Did it happen? (yes/no)");
	const t0 = io.now();
	await settle(run);
	check("a question right after a line waits the settle time first", io.now() - t0 >= 6000, true);
	run.input("yes");
	await done;
}

{
	const { io, run, done } = await start("say {name}, you cannot move.\nsay {name}, touch your breasts.\nask Did it happen? (yes/no)");
	const t0 = io.now();
	await settle(run);
	check("  two lines in a row: it waits 5 s more for the second", io.now() - t0 >= 11000, true);
	run.input("yes");
	await done;
}
{
	const { io, run, done } = await start("say {name}, kneel.\nexpect pose Kneel\nask Kneeling? (yes/no)");
	const t0 = io.now();
	await settle(run);
	check("  after a check that already waited, no extra 5 s", io.now() - t0 < 11000, true);
	run.input("yes");
	await done;
}

// --- what she whispers, stuttered or in brackets (live: "r-run 8", "(run 8)") -------------------------
check("stutter undone", cleanInput("r-run 8"), "run 8");
check("  a repeated stutter too", cleanInput("n-n-next"), "next");
check("  an answer", cleanInput("y-yes"), "yes");
check("  brackets round the whole thing", cleanInput("(run 8)"), "run 8");
check("  double brackets", cleanInput("((stop))"), "stop");
check("  a word with a dash inside is left alone", cleanInput("re-read it"), "re-read it");
check("  brackets inside are left alone", cleanInput("run 8 (now)"), "run 8 (now)");

// --- the pause after the rules (DW 2026-12-11) ------------------------------------------------------
{
	const io = fakeIo();
	const run = new Run(parseScript("setup Tick things.\nsay hello", "t.txt"), io);
	io.attach(run);
	const done = run.start();
	await settle(run);
	check("after the rules it waits for next, having sent nothing", [run.waitingFor, io.sent.length], ["next", 0]);
	check("  and says so", io.notes.at(-1), "Set those up, then whisper next to start.");
	run.input("next");
	await done;
	check("  next starts it", io.sent.length, 1);
}

// --- an older ECHS --------------------------------------------------------------------------------------
{
	const { io, run, done } = await start("needs 1.50.0\nsay hello", { version: "1.42.0" });
	await settle(run);
	check("an older build is asked about", io.notes.some((n) => /needs ECHS 1\.50\.0; you have 1\.42\.0/.test(n)), true);
	run.input("no");
	await done;
	check("  'no' stops it before anything is said", [run.status, io.sent.length], ["stopped", 0]);
}
{
	const { io, run, done } = await start("needs 1.50.0\nsay hello", { version: null });
	await settle(run);
	run.input("yes");
	await settle(run);
	check("  then the pause after the rules: nothing sent yet", [run.waitingFor, io.sent.length], ["next", 0]);
	run.input("next");
	await done;
	check("  'yes' runs it anyway (no answer from ECHS)", [run.status, io.sent.length], ["done", 1]);
}

// --- a script with errors never runs ----------------------------------------------------------------------
{
	const { io, run, done } = await start("sya hello");
	await done;
	check("errors are told, nothing sent", [run.status, io.sent.length, io.notes.some((n) => /unknown command/.test(n))], ["stopped", 0, true]);
}

console.log(`test-runner: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
