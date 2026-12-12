// Offline tests for classes.mjs and help.mjs: no BC, no login, a fake clock.
//   node classbot/test-classes.mjs      (also part of npm run check:classes)
import { parseClass, classPoints, readingSeconds, oocNote, ClassRun, Classroom } from "./classes.mjs";
import { helpLines, classListLines, renderPage, COMMANDS } from "./help.mjs";

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
	if (ok) passed++;
	else {
		failed++;
		console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
	}
}

// --- parsing -----------------------------------------------------------------------------------
const good = parseClass(
	[
		"# comment",
		"title Kneeling",
		"about How a pose works",
		"level apprentice",
		"teacher say {subject}, kneel for {teacher}.  # trailing comment",
		"teacher emote smiles at {student}.",
		"explain She kneels because her settings allow it.",
		"subject pose Kneel",
		"subject item ItemArms LeatherCuffs",
		"subject remove ItemArms",
		"subject pose reset",
		"subject say Yes.",
		"wait 2",
		"pause Read that.",
	].join("\n"),
	"02-kneel.txt",
);
check("good class parses", good.errors.length === 0, good.errors.join("; "));
check("title/about/level", good.title === "Kneeling" && good.about === "How a pose works" && good.level === "Apprentice");
check("level default points", classPoints(good) === 2);
check("10 steps", good.steps.length === 10, String(good.steps.length));
check("teacher say text", good.steps[0].act === "say" && good.steps[0].arg === "{subject}, kneel for {teacher}.", good.steps[0].arg);
check("pose list", JSON.stringify(good.steps[3].pose) === '["Kneel"]');
check("item group/asset", good.steps[4].group === "ItemArms" && good.steps[4].asset === "LeatherCuffs");
check("pose reset is empty", Array.isArray(good.steps[6].pose) && good.steps[6].pose.length === 0);
check("wait seconds", good.steps[8].seconds === 2);

const titled = parseClass("level Novice\nexplain hi", "03-some-name.txt");
check("title from file name", titled.title === "some-name", titled.title);
check("points override", classPoints(parseClass("level Novice\npoints 4\nexplain hi")) === 4);

const bad = parseClass(
	["level Wizard", "teacher pose Kneel", "subject dance now", "subject item ItemArms", "points 0", "wait x", "shout hi", "subject remove A B"].join("\n"),
	"bad.txt",
);
const errs = bad.errors.join("\n");
check("bad level", /bad.txt:1: "level" is one of/.test(errs));
check("teacher cannot pose", /bad.txt:2: "teacher" can: say, emote/.test(errs));
check("subject dance", /bad.txt:3: "subject" can/.test(errs));
check("item needs two words", /bad.txt:4: "subject item" takes a group and an item/.test(errs));
check("points range", /bad.txt:5: "points" takes/.test(errs));
check("wait number", /bad.txt:6: "wait" takes seconds/.test(errs));
check("unknown command", /bad.txt:7: unknown command "shout"/.test(errs));
check("remove one group", /bad.txt:8: "subject remove" takes one group/.test(errs));
check("missing level reported", /no "level" line/.test(parseClass("explain hi", "x.txt").errors.join()));
check("empty class reported", /has no lines/.test(parseClass("level Novice", "x.txt").errors.join()));

// --- pacing and notes ----------------------------------------------------------------------------
check("reading floor 3 s", readingSeconds("Hi.") === 3);
check("reading grows with words", readingSeconds("one two three four five six seven eight nine ten") === 5.5);
check("reading cap 20 s", readingSeconds("word ".repeat(100)) === 20);
check("ooc brackets", oocNote("Note") === "(Note)" && oocNote("(Note)") === "(Note)");

// --- a run on a fake clock -------------------------------------------------------------------------
function fakeIo() {
	const sent = [];
	const told = [];
	let clock = 0;
	const io = {
		sent,
		told,
		teacher: { say: async (t) => void sent.push(["teacher say", t]), emote: async (t) => void sent.push(["teacher emote", t]) },
		subject: {
			say: async (t) => void sent.push(["subject say", t]),
			emote: async (t) => void sent.push(["subject emote", t]),
			pose: async (p) => void sent.push(["subject pose", p.join(",")]),
			item: async (g, a) => void sent.push(["subject item", `${g} ${a}`]),
			removeItem: async (g) => void sent.push(["subject remove", g]),
		},
		names: () => ({ teacher: "Helper", subject: "Dolly", student: "Sam" }),
		tell: (t) => told.push(t),
		hooks: [],
		sleep: async (ms) => {
			clock += ms;
			for (const h of io.hooks.splice(0)) h();
			await null;
		},
		now: () => clock,
		log: () => {},
		get clock() {
			return clock;
		},
	};
	return io;
}

{
	const io = fakeIo();
	const run = new ClassRun(good, io);
	const status = await run.start();
	check("run finishes", status === "done", status);
	const texts = io.sent.map((s) => s.join(": "));
	check("opening note", texts[0] === "teacher say: (Class: Kneeling — How a pose works. Level Apprentice.)", texts[0]);
	check("placeholders filled", texts.includes("teacher say: Dolly, kneel for Helper.") && texts.includes("teacher emote: smiles at Sam."));
	check("explain is OOC", texts.includes("teacher say: (She kneels because her settings allow it.)"));
	check("pose sent", texts.includes("subject pose: Kneel") && texts.includes("subject pose: "));
	check("item on and off", texts.includes("subject item: ItemArms LeatherCuffs") && texts.includes("subject remove: ItemArms"));
	check("closing note", texts.at(-1) === 'teacher say: (That is the end of "Kneeling". Thank you for watching.)', texts.at(-1));
	check("pause told the starter", io.told.some((t) => /Read that\. Paused: say \/bot next/.test(t)));
	check("pause goes on by itself after 2 min", io.clock >= 120_000);
}

{
	// next skips a wait; pause holds; stop ends.
	const cls = parseClass("level Novice\nexplain one\nwait 60\nexplain two\nwait 60\nexplain three", "t.txt");
	const io = fakeIo();
	const run = new ClassRun(cls, io);
	let skipped = false;
	io.hooks.push(() => {}); // first sleep
	const p = run.start();
	// Let it reach the first wait, then skip it.
	for (let i = 0; i < 30; i++) await io.sleep(250);
	skipped = run.next();
	for (let i = 0; i < 30; i++) await io.sleep(250);
	check("next skips a wait", skipped && io.sent.some((s) => s[1] === "(two)") && io.clock < 60_000, String(io.clock));
	check("pause works while running", run.pause() === true && run.status === "paused");
	const before = io.sent.length;
	for (let i = 0; i < 400; i++) await io.sleep(250);
	check("paused sends nothing", io.sent.length === before);
	check("next resumes", run.next() === true && run.status === "running");
	run.stop("test over");
	const status = await p;
	check("stop ends it", status === "stopped" && run.stoppedBecause === "test over");
	check("stopped class has no closing note", !io.sent.some((s) => /end of/.test(s[1])));
}

// --- the queue -------------------------------------------------------------------------------------
{
	const room = new Classroom({ max: 2 });
	const c = { title: "A" };
	check("first request starts", room.request(1, "One", c).start === true);
	room.current = { member: 1, name: "One", cls: c };
	check("starter asking again is refused", /still going/.test(room.request(1, "One", c).refused));
	check("second is queued 1", room.request(2, "Two", c).queued === 1);
	check("double queue refused", /already have a class in the queue \(place 1\)/.test(room.request(2, "Two", c).refused));
	check("third is queued 2", room.request(3, "Three", c).queued === 2);
	check("full", /queue is full \(2 waiting\)/.test(room.request(4, "Four", c).refused));
	check("cancel", room.cancel(2) && !room.cancel(2) && room.position(3) === 1);
	check("only starter or admin drives", room.mayDrive(1, false) && !room.mayDrive(3, false) && room.mayDrive(3, true));
	room.request(5, "Five", c);
	check("takeNext skips the absent", room.takeNext((m) => m === 5)?.member === 5 && room.queue.length === 0);
	room.open = false;
	check("closed", /closed/.test(room.request(6, "Six", c).refused));
}

// --- help ------------------------------------------------------------------------------------------
{
	const player = helpLines(false).join("\n");
	const admin = helpLines(true).join("\n");
	check("players do not see admin commands", !/classroom on/.test(player) && /classroom on/.test(admin));
	check("every command in the admin help", COMMANDS.every((c) => admin.includes(`/bot ${c.usage}`)));
	const list = classListLines([good, bad]).join("\n");
	check("class list skips broken classes", /1\. Kneeling \(Apprentice, 2 pts\): How a pose works/.test(list) && !/bad/.test(list));
	const page = renderPage([good]);
	check("page lists the class", /\| 1 \| Kneeling \| Apprentice \| 2 \| How a pose works \|/.test(page));
	check("page has no admin commands", !/classroom/.test(page));
}

console.log(`classes: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
