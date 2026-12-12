// The ECHS class bot (job11.md): a teacher and an acted subject, two BC accounts in one process,
// playing plain-text classes from classes/ for whoever is in the room.
//
//   npm install
//   node classbot.mjs          (only when DW starts it; rule 12)
//
// Anyone in the room drives it with BC's own `/bot <command>` (only the bot sees it), by whispering
// the teacher, or with a leading `!` in room chat. help.mjs holds the command list.
//
// The teacher is the test bot's account, which is also the BC-Bot panel's WinnersDice Room 1: only
// one of the three can be logged in at a time. The subject is an account of its own, with no ECHS.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "./client.mjs";
import { parseClass, ClassRun, Classroom, oocNote } from "./classes.mjs";
import { COMMANDS, helpLines, classListLines } from "./help.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLASSES_DIR = path.join(HERE, "classes");
const LOG_FILE = path.join(HERE, "session.log");
const STATE_FILE = path.join(HERE, "state.json");

// --- logging --------------------------------------------------------------------------------
function log(kind, text, data) {
	const stamp = new Date().toISOString().slice(11, 23);
	const line = `[${stamp}] ${kind.padEnd(14)} ${text}${data ? " " + JSON.stringify(data) : ""}`;
	console.log(line);
	try {
		fs.appendFileSync(LOG_FILE, line + "\n");
	} catch {
		/* never let logging break a class */
	}
}

// --- config -----------------------------------------------------------------------------------
function readJson(file, what) {
	let raw;
	try {
		raw = fs.readFileSync(file, "utf-8");
	} catch {
		return null;
	}
	try {
		return JSON.parse(raw);
	} catch (err) {
		console.error(`${file} is not valid JSON (${what}): ${err.message}`);
		process.exit(1);
	}
}
const secrets = readJson(path.join(HERE, "secrets.json"), "copy secrets.example.json and fill it in");
if (!secrets) {
	console.error(`No ${path.join(HERE, "secrets.json")}. Copy secrets.example.json to secrets.json and fill it in.`);
	process.exit(1);
}
const {
	teacher: teacherLogin = {},
	subject: subjectLogin = {},
	roomName = "ECHS Classes",
	origin = "https://www.bondageprojects.elementfx.com",
	admins = [],
	space = "X",
	publicRoom = true,
} = secrets;
for (const [who, l] of [["teacher", teacherLogin], ["subject", subjectLogin]]) {
	if (!l.username || !l.password) {
		console.error(`secrets.json: "${who}" needs a username and password.`);
		process.exit(1);
	}
}
const isAdmin = (n) => Array.isArray(admins) && admins.includes(n);

// --- classes ----------------------------------------------------------------------------------
let classes = [];
function loadClasses() {
	try {
		classes = fs
			.readdirSync(CLASSES_DIR)
			.filter((f) => f.endsWith(".txt"))
			.sort()
			.map((f) => parseClass(fs.readFileSync(path.join(CLASSES_DIR, f), "utf-8"), f));
	} catch (err) {
		log("ERROR", `cannot read ${CLASSES_DIR}: ${err.message}`);
		classes = [];
	}
	for (const c of classes) for (const e of c.errors) log("WARN", e);
	return classes.filter((c) => !c.errors.length);
}
const playable = () => classes.filter((c) => !c.errors.length);
function findClass(arg) {
	const list = playable();
	const n = /^\d+$/.test(arg) ? Number(arg) : NaN;
	if (Number.isInteger(n)) return list[n - 1] ?? null;
	const want = arg.toLowerCase();
	const bare = (f) => f.replace(/\.txt$/, "").replace(/^\d+-/, "");
	return list.find((c) => c.title.toLowerCase() === want || bare(c.file) === want) ?? list.find((c) => c.title.toLowerCase().includes(want)) ?? null;
}

// --- the classroom ----------------------------------------------------------------------------
const saved = readJson(STATE_FILE, "classroom state") ?? {};
const classroom = new Classroom({ max: 5, open: saved.open !== false });
function saveState() {
	try {
		fs.writeFileSync(STATE_FILE, JSON.stringify({ open: classroom.open }, null, 2));
	} catch (err) {
		log("ERROR", `state not saved: ${err.message}`);
	}
}

// --- the two accounts ---------------------------------------------------------------------------
function roomConfig(me) {
	const roles = publicRoom ? ["All"] : ["Admin"];
	return {
		Name: roomName,
		Description: "ECHS classes: type /bot help",
		Background: "IntroductionDark",
		Space: space,
		Game: "",
		Admin: [...new Set([me, ...(Array.isArray(admins) ? admins : [])])].filter((n) => Number.isInteger(n) && n > 0),
		Ban: [],
		Limit: 20,
		BlockCategory: [],
		Language: "EN",
		Visibility: roles,
		Access: roles,
	};
}

const teacher = createClient({
	label: "teacher",
	...teacherLogin,
	origin,
	roomName,
	mayCreate: true,
	roomConfig,
	log,
	onMessage: (data) => heard(data),
	onRoom: () => roomChanged(),
});
// The subject only stands in the room and acts; it answers nothing. It waits for the teacher to
// have made the room.
const subject = createClient({ label: "subject", ...subjectLogin, origin, roomName, mayCreate: false, log });

const first = (name) => String(name ?? "").split(/\s+/)[0];
/** People in the room who are not one of the two bots. */
const people = () => [...teacher.room.keys()].filter((n) => n !== teacher.me && n !== subject.me);

// --- talking to people --------------------------------------------------------------------------
function tell(member, text) {
	// BC reads chat as HTML: keep angle brackets from swallowing words.
	return teacher.whisper(member, String(text).replace(/</g, "‹").replace(/>/g, "›"));
}
async function tellLines(member, lines) {
	for (const l of lines) await tell(member, l);
}

// --- playing a class ------------------------------------------------------------------------------
async function play(member, name, cls) {
	const run = new ClassRun(cls, {
		teacher: { say: (t) => teacher.say(t), emote: (t) => teacher.emote(t) },
		subject: {
			say: (t) => subject.say(t),
			emote: (t) => subject.emote(t),
			pose: (p) => subject.pose(p),
			item: (g, a) => subject.item(g, a),
			removeItem: (g) => subject.removeItem(g),
		},
		names: () => ({ teacher: first(teacher.name), subject: first(subject.name), student: first(name) }),
		tell: (t) => tell(member, t),
		sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
		now: () => Date.now(),
		log,
	});
	classroom.current = { member, name, cls, run };
	try {
		await run.start();
	} catch (err) {
		log("ERROR", `class threw: ${err?.stack ?? err}`);
		run.stop(`the bot broke: ${err?.message ?? err}`);
	}
	if (run.status === "stopped") await teacher.say(oocNote(`"${cls.title}" stopped (${run.stoppedBecause}).`));
	// The subject is left as the class found her: standing, nothing the class put on.
	await resetSubject(cls);
	classroom.current = null;
	startNext();
}

/** Undo what a class did to the subject bot: her pose, and any item it put on. */
async function resetSubject(cls) {
	if (cls.steps.some((s) => s.cmd === "subject" && s.act === "pose")) await subject.pose([]);
	const groups = new Set(cls.steps.filter((s) => s.cmd === "subject" && s.act === "item").map((s) => s.group));
	for (const g of groups) await subject.removeItem(g);
}

function startNext() {
	const next = classroom.takeNext((m) => teacher.room.has(m));
	if (!next) return;
	void teacher.say(oocNote(`Next: "${next.cls.title}", asked for by ${first(next.name)}.`));
	void play(next.member, next.name, next.cls);
}

/** Someone left: their queued class goes; a class with nobody left to watch stops. */
function roomChanged() {
	classroom.queue = classroom.queue.filter((q) => teacher.room.has(q.member));
	if (classroom.current && !classroom.current.run.over && teacher.joined && people().length === 0) {
		classroom.current.run.stop("nobody is left in the room");
	}
}

// --- commands -----------------------------------------------------------------------------------
const lc = (s) => String(s ?? "").toLowerCase();

async function command(member, raw) {
	const name = teacher.room.get(member) ?? String(member);
	const text = String(raw ?? "")
		.trim()
		.replace(/^\(+|\)+$/g, "")
		.replace(/^[!/]+/, "")
		.trim();
	if (!text) return;
	const [word, ...rest] = text.split(/\s+/);
	const arg = rest.join(" ");
	const admin = isAdmin(member);
	log("CMD", `${name} (${member}): ${text}`);
	const adminOnly = COMMANDS.find((c) => c.word === lc(word))?.admin;
	if (adminOnly && !admin) return tell(member, "Only the bot's admins can do that.");
	switch (lc(word)) {
		case "help":
			return tellLines(member, helpLines(admin));
		case "classes":
			return tellLines(member, classListLines(classes));
		case "class": {
			if (!arg) return tellLines(member, classListLines(classes));
			const cls = findClass(arg);
			if (!cls) return tell(member, `No class "${arg}". /bot classes lists them.`);
			if (!subject.joined || !teacher.room.has(subject.me)) return tell(member, "The subject bot is not in the room yet. Try again in a minute.");
			const answer = classroom.request(member, name, cls);
			if (answer.refused) return tell(member, answer.refused);
			if (answer.queued) {
				const ahead = answer.queued - 1 + (classroom.current ? 1 : 0);
				return tell(member, `"${cls.title}" is in the queue. ${ahead === 1 ? "1 class is" : `${ahead} classes are`} in front of it.`);
			}
			void play(member, name, cls);
			return tell(member, `Starting "${cls.title}". /bot pause, /bot next and /bot stop are yours while it plays.`);
		}
		case "queue": {
			const lines = [classroom.current ? `Playing: "${classroom.current.cls.title}" (${first(classroom.current.name)}).` : "Nothing is playing."];
			classroom.queue.forEach((q, i) => lines.push(`${i + 1}. "${q.cls.title}" (${first(q.name)})`));
			if (!classroom.queue.length) lines.push("Nobody is waiting.");
			return tellLines(member, lines);
		}
		case "cancel":
			return tell(member, classroom.cancel(member) ? "Your class is out of the queue." : "You have no class in the queue.");
		case "pause":
		case "next":
		case "stop": {
			if (!classroom.current) return tell(member, "No class is playing.");
			if (!classroom.mayDrive(member, admin)) return tell(member, `Only ${first(classroom.current.name)}, who started it, can do that.`);
			const run = classroom.current.run;
			if (lc(word) === "stop") return run.stop(member === classroom.current.member ? `stopped by ${first(name)}` : `stopped by an admin`);
			const ok = lc(word) === "pause" ? run.pause() : run.next();
			return ok ? undefined : tell(member, lc(word) === "pause" ? "It is already paused." : "Nothing to skip right now.");
		}
		case "classroom": {
			if (!/^(on|off)$/i.test(arg)) return tell(member, `Classes are ${classroom.open ? "open" : "closed"}. /bot classroom on or /bot classroom off.`);
			classroom.open = lc(arg) === "on";
			saveState();
			return tell(member, `Classes are now ${classroom.open ? "open" : "closed"}.${classroom.open ? "" : " A class playing finishes; the queue stays until you /bot clear it."}`);
		}
		case "clear":
			classroom.queue = [];
			return tell(member, "The queue is empty.");
		case "reload": {
			const n = loadClasses().length;
			const broken = classes.length - n;
			return tell(member, `${n} class${n === 1 ? "" : "es"} loaded${broken ? `, ${broken} with errors (see session.log)` : ""}.`);
		}
		case "status":
			return tellLines(member, [
				`Classes ${classroom.open ? "open" : "closed"}. ${playable().length} classes. Room "${teacher.roomName}", ${people().length} people.`,
				classroom.current ? `Playing "${classroom.current.cls.title}" (${classroom.current.run.status}), line ${classroom.current.run.at + 1} of ${classroom.current.cls.steps.length}.` : "Nothing playing.",
				`${classroom.queue.length} in the queue.`,
			]);
		case "join":
			teacher.rejoin();
			subject.rejoin();
			return;
		default:
			return tell(member, `I don't know "${word}". /bot help lists what I do.`);
	}
}

// --- listening (the teacher only; the subject ignores everything) --------------------------------
function heard(data) {
	const from = data.Sender;
	if (!from || from === subject.me) return;
	// BC's own `/bot <text>` (CommandsDefault.js) arrives at everyone in the room as a hidden
	// "ChatRoomBot <text>". Both bots get it; only the teacher answers.
	if (data.Type === "Hidden" && typeof data.Content === "string" && data.Content.startsWith("ChatRoomBot ")) {
		return void command(from, data.Content.slice("ChatRoomBot ".length));
	}
	const text = typeof data.Content === "string" ? data.Content.trim() : "";
	// The server only hands a whisper to the one it is for, so every whisper here is to the teacher.
	if (data.Type === "Whisper") return void command(from, text);
	if (data.Type === "Chat" && text.startsWith("!")) return void command(from, text);
}

// --- start ----------------------------------------------------------------------------------------
{
	const n = loadClasses().length;
	log("boot", `starting: room "${roomName}" (${publicRoom ? "public" : "admins only"}), ${n} class(es), classes ${classroom.open ? "open" : "closed"}`);
	log("boot", `log: ${LOG_FILE}`);
}
