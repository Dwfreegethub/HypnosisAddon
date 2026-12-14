// The classroom (job11.md), independent of who hosts it. Two hosts use it:
//  - GreeterBot (Missys Helper, ../GreeterBot): the greeter is the teacher in its own room, and the
//    subject bot logs in only while classes are open (DW 2026-12-12: "merge it into the existing
//    Missys Helper bot for now");
//  - classbot.mjs: both accounts on their own, for a room of their own later.
// Which account plays the subject (and, standalone, the teacher) is the host's config, one place.
//
// The host hands in the teacher as an adapter and passes every ChatRoomMessage it gets to handle();
// handle() says whether the message was for the classroom, so the host's own commands (GreeterBot's
// feedback, its watch-list answers) still reach the host.
//
// createClassroom({
//   teacher: {
//     me(), name()                        the teacher's member number and name
//     inRoom(member), people()            who is here (people(): not the teacher, not the subject)
//     nameOf(member)
//     say(text), emote(text), whisper(member, text)    raw sends; the classroom paces them
//   },
//   subjectLogin: { username, password }  the subject bot's account (none: classes cannot run)
//   origin, roomName                      for the subject's login and the room it joins
//   admins: [member numbers]
//   classesDir, stateFile, log(kind, text)
//   outfitFile                            her default outfit (default: beside stateFile)
//   extraHelp: [lines]                    the host's own commands, shown in /bot help
//   answerUnknown                         say "I don't know X" (standalone) or stay quiet (GreeterBot)
//   defaultOpen                           when stateFile has no answer yet
//   makeSubject(opts)                     tests only: stands in for createClient
// }) -> { handle(data) -> boolean, roomChanged(), close() }

import fs from "node:fs";
import path from "node:path";
import { createClient, SEND_GAP_MS } from "./client.mjs";
import { parseClass, ClassRun, Classroom, oocNote } from "./classes.mjs";
import { COMMANDS, helpLines, classListLines } from "./help.mjs";

const lc = (s) => String(s ?? "").toLowerCase();
const first = (name) => String(name ?? "").split(/\s+/)[0];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A command as typed: "(/bot class 2)" or "!class 2" -> "class 2". */
export function cleanCommand(raw) {
	return String(raw ?? "")
		.trim()
		.replace(/^[([]+\s*/, "")
		.replace(/\s*[)\]]+$/, "")
		.replace(/^[!/]+/, "")
		.trim();
}

/** Is this the start of something the classroom answers? */
export function isClassCommand(text) {
	const word = lc(cleanCommand(text).split(/\s+/)[0]);
	return COMMANDS.some((c) => c.word === word);
}

export function createClassroom(opts) {
	const { teacher, subjectLogin, origin, roomName, classesDir, stateFile, log, extraHelp = [], answerUnknown = false } = opts;
	const admins = Array.isArray(opts.admins) ? opts.admins : [];
	const isAdmin = (n) => admins.includes(n);

	// --- the teacher's sends, paced: the host's own connection may not pace ---------------------
	const outbox = [];
	let sending = false;
	function paced(fn) {
		return new Promise((resolve) => {
			outbox.push({ fn, resolve });
			if (!sending) pump();
		});
	}
	async function pump() {
		sending = true;
		while (outbox.length) {
			const m = outbox.shift();
			try {
				m.fn();
			} catch (err) {
				log("ERROR", `send failed: ${err?.message ?? err}`);
			}
			m.resolve();
			await wait(SEND_GAP_MS);
		}
		sending = false;
	}
	const say = (t) => paced(() => teacher.say(t));
	const emote = (t) => paced(() => teacher.emote(t));
	// BC reads chat as HTML: keep angle brackets from swallowing words.
	const tell = (member, text) => paced(() => teacher.whisper(member, String(text).replace(/</g, "‹").replace(/>/g, "›")));
	async function tellLines(member, lines) {
		for (const l of lines) await tell(member, l);
	}

	// --- classes ------------------------------------------------------------------------------------
	let classes = [];
	function loadClasses() {
		try {
			classes = fs
				.readdirSync(classesDir)
				.filter((f) => f.endsWith(".txt"))
				.sort()
				.map((f) => parseClass(fs.readFileSync(path.join(classesDir, f), "utf-8"), f));
		} catch (err) {
			log("ERROR", `cannot read ${classesDir}: ${err.message}`);
			classes = [];
		}
		for (const c of classes) for (const e of c.errors) log("WARN", e);
		return playable().length;
	}
	const playable = () => classes.filter((c) => !c.errors.length);
	function findClass(arg) {
		const list = playable();
		const n = /^\d+$/.test(arg) ? Number(arg) : NaN;
		if (Number.isInteger(n)) return list[n - 1] ?? null;
		const want = lc(arg);
		const bare = (f) => f.replace(/\.txt$/, "").replace(/^\d+-/, "");
		return list.find((c) => lc(c.title) === want || bare(c.file) === want) ?? list.find((c) => lc(c.title).includes(want)) ?? null;
	}

	// --- open or closed, kept across restarts -------------------------------------------------------
	let saved = {};
	try {
		saved = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
	} catch {
		/* first run */
	}
	const classroom = new Classroom({ max: 5, open: typeof saved.open === "boolean" ? saved.open : !!opts.defaultOpen });
	function saveState() {
		try {
			fs.writeFileSync(stateFile, JSON.stringify({ open: classroom.open }, null, 2));
		} catch (err) {
			log("ERROR", `classroom state not saved: ${err.message}`);
		}
	}

	// --- the subject bot: logged in only while classes are open ---------------------------------------
	let subject = null;
	const haveSubject = !!(subjectLogin?.username && subjectLogin?.password);
	function subjectIn() {
		if (subject || !haveSubject) return;
		subject = (opts.makeSubject ?? createClient)({ label: "subject", ...subjectLogin, origin, roomName, mayCreate: false, log, onJoined: () => subjectArrived() });
	}
	function subjectOut() {
		if (!subject) return;
		subject.close();
		subject = null;
	}
	const subjectHere = () => !!subject?.joined && teacher.inRoom(subject.me);

	// --- her default outfit (DW 2026-12-12): back to it after every class, dressed and untied --------
	// Saved the first time she walks in, or by an admin's /bot outfit save. The whole appearance is
	// replaced, so whatever a class or a player put on her or took off is put right.
	const outfitFile = opts.outfitFile ?? stateFile.replace(/(\.json)?$/, "_outfit.json");
	let outfit = null;
	try {
		const saved = JSON.parse(fs.readFileSync(outfitFile, "utf-8"));
		if (Array.isArray(saved) && saved.length) outfit = saved;
	} catch {
		/* none saved yet */
	}
	function saveOutfit(bundle) {
		outfit = JSON.parse(JSON.stringify(bundle));
		try {
			fs.writeFileSync(outfitFile, JSON.stringify(outfit, null, 1));
		} catch (err) {
			log("ERROR", `outfit not saved: ${err.message}`);
		}
	}
	async function restoreOutfit(s = subject) {
		if (!s || !outfit) return false;
		await s.setAppearance(outfit);
		log("classroom", "subject back in her default outfit");
		return true;
	}
	function subjectArrived() {
		if (!subject) return;
		if (!outfit && subject.appearance?.length) {
			saveOutfit(subject.appearance);
			log("classroom", `saved her outfit as the default (${outfit.length} items); /bot outfit save changes it`);
			return;
		}
		// Between classes she may have been tied up or undressed: she comes in as she should be.
		if (!classroom.current) void restoreOutfit().catch((err) => log("ERROR", `outfit: ${err?.message ?? err}`));
	}
	const people = () => teacher.people().filter((n) => n !== subject?.me);

	// --- playing ----------------------------------------------------------------------------------------
	async function play(member, name, cls) {
		const s = subject;
		const run = new ClassRun(cls, {
			teacher: { say, emote },
			subject: {
				say: (t) => s.say(t),
				emote: (t) => s.emote(t),
				pose: (p) => s.pose(p),
				item: (g, a) => s.item(g, a),
				removeItem: (g) => s.removeItem(g),
			},
			// Full names for the two bots ("Missys Helper", not "Missys"); the student by first name.
			names: () => ({ teacher: teacher.name(), subject: s.name, student: first(name) }),
			tell: (t) => tell(member, t),
			sleep: wait,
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
		try {
			if (run.status === "stopped") await say(oocNote(`"${cls.title}" stopped (${run.stoppedBecause}).`));
			// Back to her default (DW 2026-12-12): dressed, any bondage off, standing. With no default
			// saved, at least undo what the class itself did.
			if (!(await restoreOutfit(s))) {
				if (cls.steps.some((st) => st.cmd === "subject" && st.act === "pose")) await s.pose([]);
				for (const g of new Set(cls.steps.filter((st) => st.cmd === "subject" && st.act === "item").map((st) => st.group))) await s.removeItem(g);
			}
		} catch (err) {
			log("ERROR", `after the class: ${err?.message ?? err}`);
		}
		classroom.current = null;
		startNext();
	}

	function startNext() {
		const next = classroom.takeNext((m) => teacher.inRoom(m));
		if (!next) {
			// Closed while it played: the subject goes once the last class is over.
			if (!classroom.open) subjectOut();
			return;
		}
		void say(oocNote(`Next: "${next.cls.title}", asked for by ${first(next.name)}.`));
		void play(next.member, next.name, next.cls);
	}

	function roomChanged() {
		classroom.queue = classroom.queue.filter((q) => teacher.inRoom(q.member));
		if (classroom.current && !classroom.current.run.over && people().length === 0) classroom.current.run.stop("nobody is left in the room");
	}

	// --- commands -----------------------------------------------------------------------------------------
	async function command(member, text) {
		const name = teacher.nameOf(member);
		const [word, ...rest] = text.split(/\s+/);
		const arg = rest.join(" ");
		const admin = isAdmin(member);
		log("CMD", `${name} (${member}): ${text}`);
		if (COMMANDS.find((c) => c.word === lc(word))?.admin && !admin) return tell(member, "Only the bot's admins can do that.");
		switch (lc(word)) {
			case "help":
				return tellLines(member, [...helpLines(admin), ...extraHelp]);
			case "classes":
				return tellLines(member, classroom.open ? classListLines(classes) : ["Classes are closed right now.", ...classListLines(classes)]);
			case "class": {
				if (!arg) return tellLines(member, classListLines(classes));
				const cls = findClass(arg);
				if (!cls) return tell(member, `No class "${arg}". /bot classes lists them.`);
				if (classroom.open && !haveSubject) return tell(member, "Classes are not set up yet: there is no subject bot.");
				if (classroom.open && !subjectHere()) return tell(member, "The subject bot is not in the room yet. Try again in a minute.");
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
				if (lc(word) === "stop") return run.stop(member === classroom.current.member ? `stopped by ${first(name)}` : "stopped by an admin");
				const ok = lc(word) === "pause" ? run.pause() : run.next();
				return ok ? undefined : tell(member, lc(word) === "pause" ? "It is already paused." : "Nothing to skip right now.");
			}
			case "classroom": {
				if (!/^(on|off)$/i.test(arg)) return tell(member, `Classes are ${classroom.open ? "open" : "closed"}. /bot classroom on or /bot classroom off.`);
				classroom.open = lc(arg) === "on";
				saveState();
				if (classroom.open) {
					if (!haveSubject) return tell(member, "Classes are open, but no subject bot is set up, so none can run.");
					subjectIn();
					return tell(member, "Classes are open. The subject bot is coming in.");
				}
				if (!classroom.current) subjectOut();
				return tell(member, `Classes are closed.${classroom.current ? " The class playing finishes, then the subject bot leaves." : " The subject bot has left."} The queue stays until you /bot clear it.`);
			}
			case "clear":
				classroom.queue = [];
				return tell(member, "The queue is empty.");
			case "reload": {
				const n = loadClasses();
				const broken = classes.length - n;
				return tell(member, `${n} class${n === 1 ? "" : "es"} loaded${broken ? `, ${broken} with errors (see the log)` : ""}.`);
			}
			case "status":
				return tellLines(member, [
					`Classes ${classroom.open ? "open" : "closed"}. ${playable().length} classes. Subject bot: ${!haveSubject ? "not set up" : subjectHere() ? "here" : subject ? "on the way" : "not logged in"}.`,
					classroom.current ? `Playing "${classroom.current.cls.title}" (${classroom.current.run.status}), line ${classroom.current.run.at + 1} of ${classroom.current.cls.steps.length}.` : "Nothing playing.",
					`${classroom.queue.length} in the queue.`,
				]);
			case "outfit": {
				if (lc(arg) === "save") {
					if (!subjectHere()) return tell(member, "The subject bot is not in the room.");
					saveOutfit(subject.appearance);
					return tell(member, `Saved what she is wearing now as her default (${outfit.length} items). Every class ends with her back in it.`);
				}
				if (lc(arg) === "reset") {
					if (!subjectHere()) return tell(member, "The subject bot is not in the room.");
					if (classroom.current) return tell(member, "A class is playing; she goes back to her default when it ends.");
					return tell(member, (await restoreOutfit()) ? "She is back in her default outfit." : "No default outfit is saved yet. Dress her, then /bot outfit save.");
				}
				return tell(member, `${outfit ? `A default outfit is saved (${outfit.length} items).` : "No default outfit is saved yet."} /bot outfit save keeps what she wears now; /bot outfit reset puts it back on her.`);
			}
			case "join":
				if (!subject) return tell(member, "The subject bot is not logged in (classes are closed).");
				subject.rejoin();
				return tell(member, "The subject bot is rejoining.");
			default:
				if (answerUnknown) return tell(member, `I don't know "${word}". /bot help lists what I do.`);
		}
	}

	/** Every ChatRoomMessage the host gets. True when it was for the classroom. */
	function handle(data) {
		const from = data?.Sender;
		if (!from || from === teacher.me() || from === subject?.me) return false;
		let text = null;
		// BC's own `/bot <text>` (CommandsDefault.js) arrives at everyone in the room as a hidden
		// "ChatRoomBot <text>"; the subject gets it too, but only the teacher listens.
		if (data.Type === "Hidden" && typeof data.Content === "string" && data.Content.startsWith("ChatRoomBot")) text = data.Content.slice("ChatRoomBot".length);
		else if (data.Type === "Whisper" && typeof data.Content === "string") text = data.Content;
		// Room chat only with a leading "!" (brackets allowed): anything else said aloud is just talk.
		else if (data.Type === "Chat" && typeof data.Content === "string" && /^[([]*\s*!/.test(data.Content.trim())) text = data.Content;
		if (text == null) return false;
		const cleaned = cleanCommand(text);
		if (!cleaned) return false;
		if (!isClassCommand(cleaned) && !answerUnknown) return false;
		void command(from, cleaned).catch((err) => log("ERROR", `command failed: ${err?.message ?? err}`));
		return true;
	}

	const n = loadClasses();
	log("classroom", `${n} class(es), classes ${classroom.open ? "open" : "closed"}, subject ${haveSubject ? subjectLogin.username : "not set up"}`);
	if (classroom.open) subjectIn();

	return {
		handle,
		roomChanged,
		close: () => {
			classroom.current?.run.stop("the bot is shutting down");
			subjectOut();
		},
		get open() {
			return classroom.open;
		},
	};
}
