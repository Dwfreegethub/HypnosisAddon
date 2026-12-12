// The script runner (job10.md): plain-text test scripts, one command per line.
//
// Pure on purpose: it never touches the socket. bot.mjs hands it an `io` object (send things,
// read what the bot has seen, sleep) and feeds it the subject's commands, so the whole runner is
// tested offline in test-runner.mjs against a fake io. See scripts/README.md for the language.
//
// DW's decisions (job10.md):
//  - the subject drives it: `next` after a pause, `retry` / `stop` after a failed check;
//  - a failed check is logged, whispered as "expected X, saw Y", and then waits;
//  - a report per run, and a one-line summary at the end;
//  - the safeword (or any wake the script did not ask for) stops the script at once (rule 2);
//  - a script can say `needs 1.37.0` and the bot warns before running against an older build.

/** Lines that make something happen: what a `retry` goes back to. */
const ACTIONS = new Set(["say", "whisper", "emote", "hidden", "trance", "wake", "induce"]);
/** Every command, with how many words it needs at least. */
const COMMANDS = {
	title: 1, about: 1, needs: 1, setup: 1,
	say: 1, whisper: 1, emote: 1, hidden: 1, trance: 0, wake: 0, induce: 0,
	wait: 1, expect: 1, ask: 1, note: 1, pause: 0, allow: 1, settle: 1,
};
const EXPECTS = ["pose", "item", "effect", "said", "whisper", "hidden", "refused", "phase"];
/** Expects that need something after the kind. */
const EXPECT_NEEDS_ARG = new Set(["pose", "item", "effect", "said", "whisper", "hidden", "phase"]);
const PHASES = ["Idle", "AttemptMade", "InductionInProgress", "AttemptFailed", "CooldownRequired", "Hypnotized"];

// ECHS waits 2 to 5 s before acting on a spoken command (voice.ts commandDelayMs), and lines queue
// behind each other: room for a few queued lines, and a settle longer than the longest wait, or an
// `expect not` would pass before ECHS had even acted.
export const DEFAULT_WITHIN = 20;
export const DEFAULT_SETTLE = 6;

/** Read a script. Never throws: problems come back in `errors`, with line numbers. */
export function parseScript(text, file = "script") {
	const out = { file, title: "", about: "", needs: "", setup: [], steps: [], errors: [] };
	const lines = String(text).split(/\r?\n/);
	lines.forEach((rawLine, i) => {
		const line = i + 1;
		const raw = rawLine.replace(/(^|\s)#.*$/, "").trim();
		if (!raw) return;
		const [word, ...rest] = raw.split(/\s+/);
		const cmd = word.toLowerCase();
		const arg = raw.slice(word.length).trim();
		const err = (why) => out.errors.push(`${file}:${line}: ${why}`);
		if (!(cmd in COMMANDS)) return err(`unknown command "${word}"`);
		if (rest.length < COMMANDS[cmd]) return err(`"${cmd}" needs more after it`);
		if (cmd === "title") return void (out.title = arg);
		if (cmd === "about") return void (out.about = arg);
		if (cmd === "needs") {
			if (!/^\d+\.\d+\.\d+$/.test(arg)) return err(`"needs" takes a version like 1.37.0`);
			return void (out.needs = arg);
		}
		if (cmd === "setup") return void out.setup.push(arg);
		const step = { line, cmd, arg, raw };
		if (cmd === "wait" || cmd === "settle") {
			const n = Number(arg);
			if (!Number.isFinite(n) || n < 0) return err(`"${cmd}" takes seconds`);
			step.seconds = n;
		}
		if (cmd === "trance") {
			const nums = arg ? arg.split(/\s+/).map(Number) : [];
			if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 100)) return err(`"trance" takes a depth 0-100, and optionally an earned depth`);
			step.depth = nums[0] ?? 80;
			step.earned = nums[1] ?? step.depth;
		}
		if (cmd === "hidden") {
			const m = arg.match(/^(\S+)\s*(.*)$/);
			step.type = m[1];
			if (m[2]) {
				try {
					step.extra = JSON.parse(m[2]);
				} catch {
					return err(`"hidden ${m[1]}" extra must be JSON, e.g. {"depth": 40}`);
				}
			}
		}
		if (cmd === "allow" && arg.toLowerCase() !== "wake") return err(`only "allow wake" exists`);
		if (cmd === "expect") {
			const parsed = parseExpect(arg);
			if (typeof parsed === "string") return err(parsed);
			Object.assign(step, parsed);
		}
		out.steps.push(step);
	});
	if (!out.title) out.title = file.replace(/\.txt$/, "");
	return out;
}

/** `[not] <kind> <what> [within <s>]`. A string back is an error. */
function parseExpect(arg) {
	let words = arg.split(/\s+/);
	let not = false;
	if (words[0].toLowerCase() === "not") {
		not = true;
		words = words.slice(1);
	}
	let within = null;
	const w = words.findIndex((x, i) => x.toLowerCase() === "within" && i === words.length - 2);
	if (w >= 0) {
		within = Number(words[w + 1]);
		if (!Number.isFinite(within) || within <= 0) return `"within" takes seconds`;
		words = words.slice(0, w);
	}
	const kind = (words[0] ?? "").toLowerCase();
	if (!EXPECTS.includes(kind)) return `unknown expect "${words[0] ?? ""}" (one of: ${EXPECTS.join(", ")})`;
	const what = words.slice(1).join(" ");
	if (EXPECT_NEEDS_ARG.has(kind) && !what) return `"expect ${kind}" needs something to look for`;
	if (kind === "phase" && !PHASES.includes(what)) return `phase is one of: ${PHASES.join(", ")}`;
	if (kind === "phase" && not) return `"expect not phase" is not supported; expect the phase you want`;
	return { kind, what, not, within };
}

/** Is version `have` at least `want`? Both "1.2.3"; anything unreadable counts as too old. */
/** What she whispered, as she meant it. Live 2026-12-11: "run 8" arrived as "r-run 8" (BC's
 * arousal stutter, added on her client) and as "(run 8)" (typed out of character), and neither was
 * recognised. Undoes the stutter exactly as ECHS's unstutter does (voice-common.ts: a letter and a
 * dash before a word starting with that letter, repeated or not, only at the start of a word), and
 * takes off brackets round the whole thing. */
export function cleanInput(text) {
	let t = String(text ?? "").trim();
	for (let i = 0; i < 3 && /^[([{].*[)\]}]$/s.test(t); i++) t = t.slice(1, -1).trim();
	return t.replace(/(?<![\p{L}\p{N}'’-])(\p{L})(?:-\1)*-(?=\1)/giu, "");
}

export function versionAtLeast(have, want) {
	const a = String(have ?? "").match(/(\d+)\.(\d+)\.(\d+)/);
	const b = String(want ?? "").match(/(\d+)\.(\d+)\.(\d+)/);
	if (!a || !b) return false;
	for (let i = 1; i <= 3; i++) {
		if (Number(a[i]) !== Number(b[i])) return Number(a[i]) > Number(b[i]);
	}
	return true;
}

const lc = (s) => String(s ?? "").toLowerCase();

/** Words that mean the script itself is waking her, so the wake is not a safeword. */
const WAKE_WORDS = /\b(wake|awake|waken)\b/i;

/** One run of one script. `io` (all required):
 *   say(text) whisper(text) emote(text) hidden(message)    send to the room / subject
 *   note(text)        a private line to the subject (ECHS test-note)
 *   state()           { phase, pose: string[], items: {Group: Name}, effects: string[] }
 *   events()          the subject's messages so far: [{ kind: said|whisper|hidden, text, type?, message? }]
 *   subjectName()     her name, for {name}
 *   version()         Promise<string|null>: her ECHS version
 *   sleep(ms), now()
 *   log(kind, text)   to session.log
 * The bot passes the subject's words in with input(). */
export class Run {
	constructor(script, io) {
		this.script = script;
		this.io = io;
		this.results = []; // { line, ok, text }
		this.answers = []; // { line, question, answer }
		this.status = "idle"; // running | waiting | done | stopped
		this.waitingFor = null; // "next" | "answer" | "decision"
		this.stoppedBecause = "";
		this.at = 0;
		this.markAt = 0;
		this.allowWake = false;
		this.settle = DEFAULT_SETTLE;
		/** When the bot last did something to her (io.now()); a question waits for it to land. */
		this.lastActionAt = -Infinity;
		/** Spoken lines in a row since the last check or question: ECHS works through them one at a time. */
		this.queuedLines = 0;
		this.wasUnder = false;
		this.resolver = null;
	}

	/** What the subject typed (bot.mjs strips "!" and "/bot"). Returns true if the run took it. */
	input(text) {
		const t = String(text ?? "").trim();
		const word = lc(t.split(/\s+/)[0]);
		if (word === "stop" || word === "abort") {
			this.stop("stopped by you");
			return true;
		}
		if (!this.resolver) return false;
		if (this.waitingFor === "answer") return this.resolve(t), true;
		if (this.waitingFor === "next" && word === "next") return this.resolve("next"), true;
		if (this.waitingFor === "decision" && (word === "next" || word === "retry")) return this.resolve(word), true;
		return false;
	}

	resolve(value) {
		const r = this.resolver;
		this.resolver = null;
		this.waitingFor = null;
		r?.(value);
	}

	waitFor(what) {
		this.waitingFor = what;
		return new Promise((r) => (this.resolver = r));
	}

	/** The subject's client says what phase she is in. A wake nobody asked for stops the run. */
	phaseChanged(phase) {
		if (phase === "Hypnotized") this.wasUnder = true;
		if (phase !== "Idle" || !this.wasUnder) return;
		this.wasUnder = false;
		if (this.allowWake) {
			this.allowWake = false;
			return;
		}
		if (this.status === "running" || this.status === "waiting") {
			this.stop("you came out of trance when the script did not wake you (safeword?). Nothing else will be sent");
		}
	}

	stop(why) {
		if (this.status === "done" || this.status === "stopped") return;
		this.status = "stopped";
		this.stoppedBecause = why;
		this.io.log("STOP", why);
		this.io.note(`Stopped: ${why}.`);
		this.resolve("stop");
	}

	get stopped() {
		return this.status === "stopped";
	}

	fill(text) {
		return String(text)
			.replace(/\{name\}/gi, this.io.subjectName() || "you")
			.replace(/\{bot\}/gi, this.io.botName?.() || "the bot");
	}

	/** Run it to the end. Resolves with the summary line. */
	async start() {
		const s = this.script;
		this.status = "running";
		this.io.log("RUN", `${s.title} (${s.file})`);
		if (s.errors.length) {
			this.status = "stopped";
			this.stoppedBecause = "the script has errors";
			for (const e of s.errors) this.io.note(`${e}`);
			return this.summary();
		}
		if (s.needs) {
			const have = await this.io.version();
			if (this.stopped) return this.summary();
			if (!have || !versionAtLeast(have, s.needs)) {
				this.io.note(
					`This test needs ECHS ${s.needs}; ${have ? `you have ${have}` : "your ECHS did not answer"}. Run it anyway? (whisper yes or no)`,
				);
				this.status = "waiting";
				const a = await this.waitFor("answer");
				if (this.stopped) return this.summary();
				this.status = "running";
				if (!/^y/i.test(a)) {
					this.stop("not run on an older ECHS");
					return this.summary();
				}
			}
		}
		this.io.note(`"${s.title}"${s.about ? ` — ${s.about}` : ""}. ${s.steps.length} lines.`);
		// One step per line, numbered, under a heading (DW 2026-12-11: they "kind of run together").
		if (s.setup.length) {
			this.io.note(`Before we start, ${s.setup.length === 1 ? "one thing" : `${s.setup.length} things`}:`);
			s.setup.forEach((line, i) => this.io.note(`  ${i + 1}. ${this.fill(line)}`));
		}
		// Always a pause after the rules, so there is time to set things up before anything is sent
		// (DW 2026-12-11: "pause after giving the rules, before starting the test").
		this.io.note(s.setup.length ? "Set those up, then whisper next to start." : "Whisper next to start.");
		this.status = "waiting";
		await this.waitFor("next");
		if (this.stopped) return this.summary();
		this.status = "running";
		let lastAction = 0;
		this.at = 0;
		while (this.at < s.steps.length && !this.stopped) {
			const step = s.steps[this.at];
			if (ACTIONS.has(step.cmd)) lastAction = this.at;
			const result = await this.exec(step);
			if (this.stopped) break;
			if (result === null) {
				this.at += 1;
				continue;
			}
			this.results.push({ line: step.line, ok: result.ok, text: result.text });
			this.io.log(result.ok ? "PASS" : "FAIL", `line ${step.line}: ${result.text}`);
			if (result.ok) {
				this.at += 1;
				continue;
			}
			this.io.note(`Line ${step.line} FAILED: ${result.text}. Whisper next to carry on, retry to redo from line ${s.steps[lastAction].line}, or stop.`);
			this.status = "waiting";
			const d = await this.waitFor("decision");
			if (this.stopped) break;
			this.status = "running";
			this.at = d === "retry" ? lastAction : this.at + 1;
		}
		if (!this.stopped) this.status = "done";
		const line = this.summary();
		this.io.note(`${line}`);
		this.io.log("DONE", line);
		return line;
	}

	summary() {
		const pass = this.results.filter((r) => r.ok).length;
		const fail = this.results.length - pass;
		const tail = this.stopped ? ` (stopped: ${this.stoppedBecause})` : "";
		return `"${this.script.title}": ${pass} passed, ${fail} failed${tail}.`;
	}

	/** The report file's text. */
	report(startedAt = "") {
		const out = [`Test: ${this.script.title} (${this.script.file})`, startedAt && `Started: ${startedAt}`, `Result: ${this.summary()}`, ""].filter((x) => x !== "");
		for (const r of this.results) out.push(`${r.ok ? "PASS" : "FAIL"} line ${r.line}: ${r.text}`);
		if (this.answers.length) {
			out.push("", "Answers:");
			for (const a of this.answers) out.push(`line ${a.line}: ${a.question} -> ${a.answer}`);
		}
		return out.join("\n") + "\n";
	}

	mark() {
		this.markAt = this.io.events().length;
	}

	/** Run one line. Returns null for lines with no verdict, or { ok, text }. */
	async exec(step) {
		const io = this.io;
		if (ACTIONS.has(step.cmd)) this.lastActionAt = io.now();
		if (step.cmd === "say" || step.cmd === "whisper") this.queuedLines++;
		else if (step.cmd === "expect" || step.cmd === "pause") this.queuedLines = 0;
		switch (step.cmd) {
			case "say":
			case "whisper":
			case "emote": {
				const text = this.fill(step.arg);
				if (step.cmd !== "emote" && WAKE_WORDS.test(text)) this.allowWake = true;
				this.mark();
				io[step.cmd](text);
				return null;
			}
			case "hidden":
				if (step.type === "session-wake") this.allowWake = true;
				this.mark();
				io.hidden({ type: step.type, ...(step.extra ?? {}) });
				return null;
			case "trance": {
				this.mark();
				io.hidden({ type: "test-trance", depth: step.depth, earned: step.earned });
				const ok = await this.until(() => io.state().phase === "Hypnotized", DEFAULT_WITHIN);
				return ok ? { ok: true, text: `under at ${step.depth}/${step.earned}` } : { ok: false, text: `expected her under at ${step.depth}, saw phase ${io.state().phase ?? "none"} (is she in the testing room?)` };
			}
			case "wake": {
				this.allowWake = true;
				this.mark();
				io.hidden({ type: "session-wake" });
				const ok = await this.until(() => io.state().phase === "Idle", DEFAULT_WITHIN);
				return ok ? { ok: true, text: "woke" } : { ok: false, text: `expected her awake, saw phase ${io.state().phase ?? "none"}` };
			}
			case "induce":
				this.mark();
				io.hidden({ type: "session-attempt", hypnotistName: io.botName?.() || "Test bot", skill: 0 });
				return null;
			case "wait":
				await io.sleep(step.seconds * 1000);
				return null;
			case "settle":
				this.settle = step.seconds;
				return null;
			case "allow":
				this.allowWake = true;
				return null;
			case "note":
				io.note(`${this.fill(step.arg)}`);
				return null;
			case "pause":
				io.note(`${step.arg ? this.fill(step.arg) + " " : ""}Whisper next when ready.`);
				this.status = "waiting";
				await this.waitFor("next");
				if (!this.stopped) this.status = "running";
				return null;
			case "ask": {
				// ECHS waits 2 to 5 s before acting on a spoken line, so a question straight after one
				// arrived before what it asks about (live 2026-12-11, made-to-act test). Wait out the
				// settle time since the last thing the bot did.
				// Lines in a row queue in ECHS, each with its own wait (up to 5 s), so add 5 s for each
				// line before the last (the made-to-act test's questions follow two lines).
				const queued = Math.max(0, this.queuedLines - 1);
				const wait = this.lastActionAt + (this.settle + 5 * queued) * 1000 - io.now();
				this.queuedLines = 0;
				if (wait > 0) await io.sleep(wait);
				if (this.stopped) return null;
				const question = this.fill(step.arg);
				io.note(`QUESTION: ${question} (whisper your answer)`);
				this.status = "waiting";
				const answer = await this.waitFor("answer");
				if (this.stopped) return null;
				this.status = "running";
				this.answers.push({ line: step.line, question, answer });
				io.log("ANSWER", `line ${step.line}: ${answer}`);
				// A yes/no question answered no is a failed check; anything else is a note.
				if (/\(yes\s*\/\s*no\)/i.test(question)) {
					const ok = !/^n/i.test(answer.trim());
					return { ok, text: `${question} -> ${answer}` };
				}
				return null;
			}
			case "expect":
				return this.expect(step);
		}
		return null;
	}

	/** Poll until `test()` is true or `seconds` pass. */
	async until(test, seconds) {
		const end = this.io.now() + seconds * 1000;
		for (;;) {
			if (this.stopped) return false;
			if (test()) return true;
			if (this.io.now() >= end) return false;
			await this.io.sleep(250);
		}
	}

	/** True while something is seen during the whole settle time: for `expect not`. */
	async never(test, seconds) {
		const end = this.io.now() + seconds * 1000;
		for (;;) {
			if (this.stopped) return true;
			if (test()) return false;
			if (this.io.now() >= end) return true;
			await this.io.sleep(250);
		}
	}

	/** An effect check. ECHS's effects never reach the room (BC drops item effects from what other
	 * players get), so the bot asks her ECHS. Only an answer that came AFTER the check began counts:
	 * the last one may be from before the line being checked (live 2026-12-11, "expected not effect
	 * Freeze, saw effects Freeze" just after the release, from the answer before it).
	 * An effect is a state, so:
	 *   expect effect X     passes on the first fresh answer holding X, within the usual time;
	 *   expect not effect X waits the settle time (ECHS delays spoken commands), then needs a fresh
	 *                       answer without X. */
	async expectEffect(step, what) {
		const io = this.io;
		const has = () => matches("effect", what, io.state(), []);
		const freshAnswer = async (seconds) => {
			const seq0 = io.effectsSeq();
			let polls = 0;
			return this.until(() => {
				if (polls++ % 4 === 0) io.refreshEffects();
				return io.effectsSeq() > seq0;
			}, seconds);
		};
		if (!step.not) {
			const end = io.now() + (step.within ?? DEFAULT_WITHIN) * 1000;
			for (;;) {
				const left = (end - io.now()) / 1000;
				if (left <= 0 || this.stopped) return false;
				if (!(await freshAnswer(left))) return false;
				if (has()) return true;
			}
		}
		await io.sleep((step.within ?? this.settle) * 1000);
		if (this.stopped) return true;
		if (!(await freshAnswer(5))) {
			io.state().effects = null;
			return false;
		}
		return !has();
	}

	async expect(step) {
		const io = this.io;
		const what = this.fill(step.what);
		const since = () => io.events().slice(this.markAt);
		const name = `${step.not ? "not " : ""}${step.kind}${what ? " " + what : ""}`;
		let ok;
		if (step.kind === "effect" && io.refreshEffects && io.effectsSeq) ok = await this.expectEffect(step, what);
		else {
			const check = () => matches(step.kind, what, io.state(), since());
			ok = step.not ? await this.never(check, step.within ?? this.settle) : await this.until(check, step.within ?? DEFAULT_WITHIN);
		}
		if (this.stopped) return null;
		if (ok) return { ok: true, text: `expect ${name}` };
		return { ok: false, text: `expected ${name}, saw ${describe(step.kind, io.state(), since())}` };
	}
}

/** Does what the bot has seen satisfy one expect? */
export function matches(kind, what, state, events) {
	const w = lc(what);
	switch (kind) {
		case "pose":
			return (state.pose ?? []).some((p) => lc(p) === w);
		case "item": {
			const [group, asset] = what.split(/\s+/);
			const have = (state.items ?? {})[Object.keys(state.items ?? {}).find((g) => lc(g) === lc(group))];
			return !!have && (!asset || lc(have) === lc(asset));
		}
		case "effect":
			return (state.effects ?? []).some((e) => lc(e) === w);
		case "said":
			return events.some((e) => e.kind === "said" && lc(e.text).includes(w));
		case "whisper":
			return events.some((e) => e.kind === "whisper" && lc(e.text).includes(w));
		case "hidden": {
			const [type, ...more] = what.split(/\s+/);
			const text = lc(more.join(" "));
			return events.some((e) => e.kind === "hidden" && e.type === type && (!text || lc(JSON.stringify(e.message ?? {})).includes(text)));
		}
		case "refused":
			return events.some(
				(e) =>
					e.kind === "hidden" &&
					((e.type === "trigger-status" && /refused/i.test(e.message?.text ?? "")) || (e.type === "session-update" && e.message?.refusedReason)) &&
					(!w || lc(JSON.stringify(e.message ?? {})).includes(w)),
			);
		case "phase":
			return state.phase === what;
	}
	return false;
}

/** What the bot actually saw, for the "saw Y" half of a failure. */
export function describe(kind, state, events) {
	const last = (k) => events.filter((e) => e.kind === k).slice(-3).map((e) => `"${e.text}"`).join(", ") || "nothing";
	switch (kind) {
		case "pose":
			return `pose ${(state.pose ?? []).join(", ") || "none"}`;
		case "item":
			return `items in ${Object.keys(state.items ?? {}).length} groups`;
		case "effect":
			if (state.effects == null) return "no effect report from ECHS (it needs 1.42.1 or newer)";
			return `effects ${state.effects.join(", ") || "none"}`;
		case "said":
			return last("said");
		case "whisper":
			return last("whisper");
		case "hidden":
		case "refused": {
			const h = events.filter((e) => e.kind === "hidden").slice(-3).map((e) => e.type + (e.message?.text ? `: ${e.message.text}` : ""));
			// No reply at all to a line that should be refused: ECHS let it through. Live 2026-12-11 the
			// subject's Depth tab allowed it (her settings, not a bug), and "no ECHS replies" alone sent
			// us looking in the wrong place.
			return h.length ? h.join(" | ") : "no refusal: ECHS let it through. Check this test's setup lines (Depth tab) against your settings";
		}
		case "phase":
			return `phase ${state.phase ?? "none"}`;
	}
	return "nothing";
}
