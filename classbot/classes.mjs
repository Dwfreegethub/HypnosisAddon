// Classes (job11.md): plain-text scripts the teacher and the acted subject play out in the room,
// at a reading pace, for whoever is watching. Pure on purpose, like testbot/runner.mjs: it never
// touches a socket. classbot.mjs hands it an `io` object, so all of it is tested offline in
// test-classes.mjs with a fake clock. The language is in classes/README.md.
//
// DW's decisions (job11.md, 2026-12-11/12):
//  - two bots: the teacher (the test bot's account) and an acted subject with no ECHS;
//  - classes run in whatever room the bots are in, one at a time; a second request is queued and
//    told how many are in front; at most 5 queued;
//  - lines play by themselves at a reading pace; the person who started the class can pause, skip
//    the wait (next) and stop; everyone else watches;
//  - the teacher explains the harder parts as out-of-character notes (`explain`);
//  - each class has the skill level it teaches and its points (default by level, a class may set
//    more). Credit itself is part 2: nothing here sends any.

/** Skill levels (job14.md) and what a class teaching each is worth by default (DW 2026-12-12). */
export const LEVELS = ["Novice", "Apprentice", "Practiced", "Skilled", "Expert", "Master"];
export const DEFAULT_POINTS = { Novice: 1, Apprentice: 2, Practiced: 3, Skilled: 5, Expert: 5, Master: 5 };

const SPEAKER_ACTS = {
	teacher: new Set(["say", "emote"]),
	subject: new Set(["say", "emote", "pose", "item", "remove"]),
};
/** Commands with how many words they need at least. */
const COMMANDS = { title: 1, about: 1, level: 1, points: 1, teacher: 2, subject: 2, explain: 1, wait: 1, pause: 0 };

const lc = (s) => String(s ?? "").toLowerCase();

/** Read a class. Never throws: problems come back in `errors`, with line numbers. */
export function parseClass(text, file = "class") {
	const out = { file, title: "", about: "", level: "", points: null, steps: [], errors: [] };
	String(text)
		.split(/\r?\n/)
		.forEach((rawLine, i) => {
			const line = i + 1;
			const raw = rawLine.replace(/(^|\s)#.*$/, "").trim();
			if (!raw) return;
			const words = raw.split(/\s+/);
			const cmd = lc(words[0]);
			const arg = raw.slice(words[0].length).trim();
			const err = (why) => out.errors.push(`${file}:${line}: ${why}`);
			if (!(cmd in COMMANDS)) return err(`unknown command "${words[0]}"`);
			if (words.length - 1 < COMMANDS[cmd]) return err(`"${cmd}" needs more after it`);
			if (cmd === "title") return void (out.title = arg);
			if (cmd === "about") return void (out.about = arg);
			if (cmd === "level") {
				const level = LEVELS.find((l) => lc(l) === lc(arg));
				if (!level) return err(`"level" is one of: ${LEVELS.join(", ")}`);
				return void (out.level = level);
			}
			if (cmd === "points") {
				const n = Number(arg);
				if (!Number.isInteger(n) || n < 1 || n > 30) return err(`"points" takes a whole number 1-30`);
				return void (out.points = n);
			}
			const step = { line, cmd, arg };
			if (cmd === "teacher" || cmd === "subject") {
				const act = lc(words[1]);
				if (!SPEAKER_ACTS[cmd].has(act)) return err(`"${cmd}" can: ${[...SPEAKER_ACTS[cmd]].join(", ")}`);
				step.act = act;
				step.arg = raw.slice(raw.toLowerCase().indexOf(act, words[0].length) + act.length).trim();
				if (act === "item") {
					const [group, asset, ...more] = step.arg.split(/\s+/);
					if (!group || !asset || more.length) return err(`"subject item" takes a group and an item, e.g. subject item ItemArms LeatherCuffs`);
					step.group = group;
					step.asset = asset;
				}
				if (act === "remove" && step.arg.split(/\s+/).length !== 1) return err(`"subject remove" takes one group, e.g. subject remove ItemArms`);
				if (act === "pose") step.pose = lc(step.arg) === "reset" ? [] : step.arg.split(/\s+/);
				if (!step.arg && act !== "pose") return err(`"${cmd} ${act}" needs more after it`);
			}
			if (cmd === "wait") {
				const n = Number(arg);
				if (!Number.isFinite(n) || n < 0 || n > 300) return err(`"wait" takes seconds (0-300)`);
				step.seconds = n;
			}
			out.steps.push(step);
		});
	if (!out.title) out.title = file.replace(/\.txt$/, "").replace(/^\d+-/, "");
	if (!out.level) out.errors.push(`${file}: no "level" line (one of: ${LEVELS.join(", ")})`);
	if (!out.steps.length) out.errors.push(`${file}: the class has no lines`);
	return out;
}

/** What a class is worth: its own `points`, or the default for its level. */
export function classPoints(cls) {
	return cls.points ?? DEFAULT_POINTS[cls.level] ?? 1;
}

/** Seconds to leave after a line so the room can read it: about 150 words a minute, at least 3 s,
 * at most 20. A pose or an item needs a moment to be seen, not read. */
export function readingSeconds(text) {
	const words = String(text ?? "").split(/\s+/).filter(Boolean).length;
	return Math.min(20, Math.max(3, 1.5 + words * 0.4));
}

/** Whole lines wrapped in brackets are out of character in BC, and ECHS ignores them. */
export function oocNote(text) {
	return `(${String(text).replace(/^\(+|\)+$/g, "").trim()})`;
}

/**
 * One class, played once. `io` (all required):
 *   teacher: { say(text), emote(text) }               promises, resolved when sent
 *   subject: { say(text), emote(text), pose(list), item(group, name), removeItem(group) }
 *   names(): { teacher, subject, student }              first names, for {teacher} {subject} {student}
 *   tell(text)          a private line to whoever started it
 *   sleep(ms), now(), log(kind, text)
 */
export class ClassRun {
	constructor(cls, io) {
		this.cls = cls;
		this.io = io;
		this.status = "idle"; // running | paused | done | stopped
		this.at = 0;
		this.skip = false;
		this.stoppedBecause = "";
		this.startedAt = 0;
		this.endedAt = 0;
	}

	fill(text) {
		const n = this.io.names();
		return String(text)
			.replace(/\{subject\}/gi, n.subject || "the subject")
			.replace(/\{teacher\}/gi, n.teacher || "the teacher")
			.replace(/\{student\}/gi, n.student || "you");
	}

	/** Starter's `pause`: holds after the line being played. */
	pause() {
		if (this.status !== "running") return false;
		this.status = "paused";
		this.io.log("CLASS", "paused");
		return true;
	}
	/** Starter's `next`: carries on after a pause, or cuts the current wait short. */
	next() {
		if (this.status === "paused") {
			this.status = "running";
			this.io.log("CLASS", "carrying on");
			return true;
		}
		if (this.status === "running") {
			this.skip = true;
			return true;
		}
		return false;
	}
	stop(why) {
		if (this.status === "done" || this.status === "stopped") return;
		this.status = "stopped";
		this.stoppedBecause = why;
		this.endedAt = this.io.now();
		this.io.log("CLASS", `stopped: ${why}`);
	}
	get over() {
		return this.status === "done" || this.status === "stopped";
	}

	/** Wait `seconds`, cut short by next or stop; then hold while paused. */
	async hold(seconds) {
		const io = this.io;
		const end = io.now() + seconds * 1000;
		this.skip = false;
		while (!this.over && !this.skip && io.now() < end) await io.sleep(250);
		this.skip = false;
		while (this.status === "paused") await io.sleep(250);
	}

	/** Play it to the end. Resolves with "done" or "stopped". */
	async start() {
		const { cls, io } = this;
		this.status = "running";
		this.startedAt = io.now();
		io.log("CLASS", `${cls.title} (${cls.file})`);
		await io.teacher.say(oocNote(`Class: ${cls.title}${cls.about ? ` — ${cls.about}` : ""}. Level ${cls.level}.`));
		await this.hold(4);
		for (this.at = 0; this.at < cls.steps.length && !this.over; this.at++) {
			const step = cls.steps[this.at];
			const pauseFor = await this.exec(step);
			if (this.over) break;
			if (pauseFor > 0) await this.hold(pauseFor);
		}
		if (this.over) return this.status;
		this.status = "done";
		this.endedAt = io.now();
		await io.teacher.say(oocNote(`That is the end of "${cls.title}". Thank you for watching.`));
		io.log("CLASS", `done: ${cls.title}`);
		return this.status;
	}

	/** Play one line. Returns the seconds to leave before the next. */
	async exec(step) {
		const io = this.io;
		const text = this.fill(step.arg);
		switch (step.cmd) {
			case "teacher":
				await io.teacher[step.act](text);
				return readingSeconds(text);
			case "explain":
				await io.teacher.say(oocNote(text));
				return readingSeconds(text);
			case "subject":
				if (step.act === "pose") return await io.subject.pose(step.pose), 3;
				if (step.act === "item") return await io.subject.item(step.group, step.asset), 3;
				if (step.act === "remove") return await io.subject.removeItem(step.arg), 3;
				await io.subject[step.act](text);
				return readingSeconds(text);
			case "wait":
				return step.seconds;
			case "pause": {
				// Waits for the starter's `next`, at most two minutes, so a class nobody drives does
				// not sit forever in front of the room.
				io.tell(`${step.arg ? text + " " : ""}Paused: say /bot next to go on (it goes on by itself in 2 minutes).`);
				this.status = "paused";
				const end = io.now() + 120_000;
				while (this.status === "paused" && io.now() < end) await io.sleep(250);
				if (this.status === "paused") this.status = "running";
				return 0;
			}
		}
		return 0;
	}
}

/** The queue and who may do what (job11.md: one class at a time, at most 5 queued). Pure. */
export class Classroom {
	constructor({ max = 5, open = true } = {}) {
		this.max = max;
		this.open = open;
		/** The class playing: { member, name, cls, run } */
		this.current = null;
		/** Waiting: [{ member, name, cls }] */
		this.queue = [];
	}

	/** Someone asks for a class. Returns what to tell them: { start } | { queued: n } | { refused: why }. */
	request(member, name, cls) {
		if (!this.open) return { refused: "Classes are closed right now." };
		if (this.current?.member === member) return { refused: `Your class "${this.current.cls.title}" is still going. /bot stop ends it.` };
		if (this.queue.some((q) => q.member === member)) return { refused: `You already have a class in the queue (place ${this.position(member)}). /bot cancel takes it out.` };
		if (!this.current) return { start: true };
		if (this.queue.length >= this.max) return { refused: `The queue is full (${this.max} waiting). Try again after the next class.` };
		this.queue.push({ member, name, cls });
		return { queued: this.queue.length };
	}

	position(member) {
		return this.queue.findIndex((q) => q.member === member) + 1;
	}

	cancel(member) {
		const before = this.queue.length;
		this.queue = this.queue.filter((q) => q.member !== member);
		return this.queue.length < before;
	}

	/** The next request whose person is still in the room (`present(member)`); the rest are dropped. */
	takeNext(present) {
		while (this.queue.length) {
			const q = this.queue.shift();
			if (present(q.member)) return q;
		}
		return null;
	}

	/** May this person pause / skip / stop the current class? Its starter, or an admin. */
	mayDrive(member, isAdmin) {
		return !!this.current && (this.current.member === member || isAdmin);
	}
}
