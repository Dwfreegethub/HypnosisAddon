// Offline check of every test script (job10.md, "offline phrase check"): no BC, no login.
//
//   npm run check:scripts      (repo root: builds the test harness, then runs this)
//
// 1. Every script parses (the same parser the bot uses), or the line numbers are printed.
// 2. Every `say` line is spoken to ECHS's real code (test/harness-bundle.mjs, the bundle the
//    suites use) with a pretend subject put under at the script's own depth, and the check fails
//    if a line got no reaction at all: no reply to the hypnotist, no notice to her, nothing.
//    That is how a phrase that stopped matching after a voice.ts change shows up before a live run.
// 3. Every `expect effect` (with or without `not`) against the effects ECHS really holds.
// 5. The house rules (scripts/README.md, "Writing a test"): what live runs taught us.
// 4. Every `expect refused` and `expect hidden` is checked against the hidden replies ECHS really
//    sent since the last action, with the bot's own matcher, at ECHS's default depths. Live, a
//    refusal check written as "an illusion" failed against ECHS's real wording ('"illusion-block"
//    needs ...', 2026-12-11); this is where such a line now fails first.
//
// Skipped on purpose: lines wholly in brackets (OOC must do nothing), a line followed straight away
// by an `expect not` (the test wants nothing to happen), and induction roleplay lines between
// `induce` and the landing (they only add to the roll, with no reply).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseScript, matches, describe, versionAtLeast } from "./runner.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOT = 4242, SUBJECT = 1;

// --- a pretend BC, as the suites set it up ---------------------------------------------------
let replies = 0;
globalThis.Player = {
	MemberNumber: SUBJECT, Name: "Sam", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	HasOnWhitelist: () => false, HasOnBlacklist: () => false, GetPronouns: () => "SheHer", Appearance: [], ActivePose: [],
	CanInteract: () => true, CanTalk: () => true, CanWalk: () => true, IsRestrained: () => false,
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: BOT, Name: "Bot", Appearance: [] }];
// Not the testing room, so ECHS keeps its debug log quiet; forced trances still work (the bundle pins testing on).
globalThis.ChatRoomData = { Name: "Script check" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
/** Hidden replies to the bot since the last action, as the bot would see them. */
let sinceMark = [];
globalThis.ServerSend = (type, data) => {
	replies++;
	const message = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && message?.type) sinceMark.push({ kind: "hidden", type: message.type, text: message.text ?? "", message });
};
globalThis.ChatRoomSendLocal = () => { replies++; };
// What ECHS says FOR her ("you will say 'thank you'") goes out through BC's own send.
globalThis.ChatRoomSendChatMessage = () => { replies++; };
globalThis.ChatRoomSendEmote = () => { replies++; };
globalThis.ChatRoomCharacterUpdate = () => { replies++; };
globalThis.CharacterSetActivePose = () => { replies++; };
globalThis.CharacterRefresh = () => {};
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
// Timers queue up and run after each line (a compelled act lands on a short timer), at most a
// few rounds, so nothing that re-arms itself can loop forever.
const realSetTimeout = globalThis.setTimeout;
let timerQueue = [];
globalThis.setTimeout = (fn, ms = 0) => { timerQueue.push({ fn, ms, live: true }); return timerQueue.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && timerQueue[id - 1]) timerQueue[id - 1].live = false; };
function flushTimers() {
	for (let round = 0; round < 5; round++) {
		const due = timerQueue.filter((t) => t.live && t.ms <= 10_000);
		if (!due.length) return;
		for (const t of due) {
			t.live = false;
			try { t.fn(); } catch { /* a stubbed BC can throw; the reaction count is what matters */ }
		}
	}
}

const bundle = path.join(HERE, "..", "test", "harness-bundle.mjs");
if (!fs.existsSync(bundle)) {
	console.error("No test/harness-bundle.mjs: run `npm run check:scripts` from the repo root (it builds it first).");
	process.exit(1);
}
const { voice, storage, session, depth, timers, effects } = await import(pathToFileURL(bundle).href);
session.installSession();
storage.setFeature("hypnoEnabled", true);
for (const g of depth.DEPTH_GATES) storage.setFeature(g.key, true);
// Scripts that say so in their setup line ("Cannot move during trance" ticked).
storage.setFeature("tranceCannotMove", true);

let problems = 0;
const quiet = { log: console.log, error: console.error, warn: console.warn };
const say = (text) => {
	const before = replies;
	// A line that is a planted trigger's word counts as reacting: it fires, though what it does
	// (a compelled act, say) needs more of BC than this pretend room has.
	const said = ` ${text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ")} `;
	const firesTrigger = storage.listTriggers().some((t) => t.phrase && said.includes(` ${t.phrase} `));
	console.log = console.error = console.warn = () => {};
	try {
		// main.ts strips OOC before the parser ever sees a line; a line all in brackets never reaches it.
		const inCharacter = voice.stripOOC(text);
		if (inCharacter !== null) voice.handleSpokenLine(BOT, inCharacter);
		flushTimers();
	} catch (err) {
		return `threw ${err?.message ?? err}`;
	} finally {
		Object.assign(console, quiet);
	}
	return replies > before || firesTrigger ? null : "no reaction";
};

// --- house rules: what live runs taught us, so a new script cannot forget them -----------------
// Each rule names the live run that taught it. scripts/README.md "Writing a test" says the same.
const TRIGGER_WORD = /\byour trigger word is ([a-z][a-z ]*?)[.!]?$/i;
/** The word a step really plants: not one the next line expects to be refused. */
function plants(script, i) {
	const st = script.steps[i];
	const m = st.cmd === "say" && TRIGGER_WORD.exec(st.arg ?? "");
	const next = script.steps[i + 1];
	return m && !(next?.cmd === "expect" && next.kind === "refused" && !next.not) ? m[1].toLowerCase() : null;
}
function houseRules(script) {
	const out = [];
	const texts = [...script.setup.map((t) => ["setup", t]), ...script.steps.filter((st) => ["note", "ask", "pause"].includes(st.cmd)).map((st) => [st.cmd, st.arg ?? ""])];
	// Setup lines ran together in chat: one short instruction per line, numbered by the bot.
	for (const t of script.setup) {
		if (t.length > 140) out.push(`setup line too long (${t.length} chars, max 140): split it into one instruction per line`);
		if (/^before we start/i.test(t)) out.push(`setup line starts "Before we start": the bot adds that heading itself`);
	}
	// BC reads chat as HTML: "run <number>" lost its placeholder.
	for (const [cmd, t] of texts) if (/[<>]/.test(t)) out.push(`${cmd} text has < or >: BC swallows it as a tag; use plain words`);
	// The bot pauses after the rules by itself.
	if (script.steps[0]?.cmd === "pause") out.push(`first line is a pause: the bot already waits for next after the setup`);
	// Depth settings are hers: a refusal said "needs 35", not "needs Deep". Match what was refused.
	for (const st of script.steps)
		if (st.cmd === "expect" && st.kind === "refused" && /\b(needs|drifting|yielding|entranced|deep|blank)\b|\d/i.test(st.what ?? ""))
			out.push(`line ${st.line}: refusal check names a depth ("${st.what}"); match what was refused instead, e.g. "planting a trigger"`);
	// ...so a test leaning on refusals says how to get the depths it needs.
	if (script.steps.some((st) => st.cmd === "expect" && st.kind === "refused" && !st.not) && !script.setup.some((t) => /reset to defaults/i.test(t)))
		out.push(`checks a refusal but no setup step says "Reset to defaults" (Depth tab)`);
	// Toy mode lands 10 s in: a question during the induction window races it.
	let inducing = false;
	for (const st of script.steps) {
		if (st.cmd === "induce") inducing = true;
		if (st.cmd === "expect" && st.kind === "phase" && st.what === "Hypnotized") inducing = false;
		if (inducing && st.cmd === "ask") out.push(`line ${st.line}: a question during the induction window; toy mode can land first, so ask after "expect phase Hypnotized"`);
	}
	// A planted trigger outlives the test: it must say how to remove it.
	script.steps.forEach((st, i) => {
		const word = plants(script, i);
		if (word && !script.steps.some((x) => x.cmd === "note" && /remove/i.test(x.arg ?? "") && (x.arg ?? "").toLowerCase().includes(word)))
			out.push(`line ${st.line}: plants "${word}" but no note at the end says to remove it`);
	});
	// ECHS reports its effects only from 1.42.1 (BC never shows them to others).
	if (script.steps.some((st) => st.cmd === "expect" && st.kind === "effect") && script.needs && !versionAtLeast(script.needs, "1.42.1"))
		out.push(`checks an effect but needs ${script.needs}; effect checks need 1.42.1 or newer`);
	return out;
}
const plantedBy = new Map();

const dir = path.join(HERE, "scripts");
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".txt")).sort()) {
	const raw = fs.readFileSync(path.join(dir, file), "utf-8");
	const script = parseScript(raw, file);
	const rawLines = raw.split(/\r?\n/);
	/** A `# not checked offline: why` comment straight above a line: it acts on something this
	 * pretend room does not have (her chat window, say). It is still run, just not judged. */
	const notChecked = (line) => /^#\s*not checked offline\b/i.test(rawLines[line - 2]?.trim() ?? "");
	for (const e of script.errors) {
		console.log(`  ERROR ${e}`);
		problems++;
	}
	if (script.errors.length) continue;
	for (const rule of houseRules(script)) {
		console.log(`  RULE ${file}: ${rule}`);
		problems++;
	}
	// Two tests planting the same word collide if the first was not removed.
	for (const [i, st] of script.steps.entries()) {
		const word = plants(script, i);
		if (!word) continue;
		if (plantedBy.has(word) && plantedBy.get(word) !== file) {
			console.log(`  RULE ${file}:${st.line}: trigger word "${word}" is also planted by ${plantedBy.get(word)}; use a word of its own`);
			problems++;
		} else plantedBy.set(word, file);
	}
	session.safeword();
	timers.clearAllTimers?.();
	storage.forgetAllTriggers?.();
	// Who may use lasting effects (v1.60.0): as the setup lines have her set it.
	storage.setLastingFor(script.setup.some((t) => /"Owner only"/.test(t)) ? "owner" : "everyone");
	let inducing = false;
	let checked = 0;
	// After a `pause` the subject has done something by hand (unticked a setting, say) that this
	// pretend room cannot copy, so the checks after it are not judged here.
	let byHand = false;
	script.steps.forEach((step, i) => {
		const next = script.steps[i + 1];
		if (["say", "trance", "wake", "induce"].includes(step.cmd)) sinceMark = [];
		// A pause: she changed something by hand. An induce: the landing here is a forced trance, not
		// the real induction (fractionation, the roll), so what follows it cannot be judged.
		if (step.cmd === "pause" || step.cmd === "induce") byHand = true;
		if (byHand && step.cmd === "expect") return;
		if (step.cmd === "expect" && !step.not && (step.kind === "refused" || step.kind === "hidden")) {
			const what = String(step.what ?? "").replace(/\{name\}/gi, "Sam");
			checked++;
			if (!matches(step.kind, what, {}, sinceMark)) {
				console.log(`  FAIL ${file}:${step.line}: expect ${step.kind} ${what} — ECHS sent ${describe(step.kind, {}, sinceMark)}`);
				problems++;
			}
			return;
		}
		// Effect checks against the effects ECHS really holds (what it reports to the bot, v1.42.1).
		if (step.cmd === "expect" && step.kind === "effect") {
			flushTimers();
			const held = effects.ownEffectNames();
			checked++;
			if (matches("effect", step.what, { effects: held }, []) === !!step.not) {
				console.log(`  FAIL ${file}:${step.line}: expect ${step.not ? "not " : ""}effect ${step.what} — ECHS holds ${held.join(", ") || "none"}`);
				problems++;
			}
			return;
		}
		if (step.cmd === "trance") session.forceTrance(BOT, step.depth);
		if (step.cmd === "wake") session.wakeByHypnotist(BOT);
		if (step.cmd === "induce") inducing = true;
		if (step.cmd === "expect" && step.kind === "phase" && step.what === "Hypnotized" && inducing) {
			inducing = false;
			session.forceTrance(BOT, 40);
		}
		if (step.cmd !== "say") return;
		const text = step.arg.replace(/\{name\}/gi, "Sam");
		const why = say(text);
		// Spoken either way, so the state stays true to the script; only judged where a reply is due.
		if (/^\(.*\)$/.test(text.trim()) || inducing || (next?.cmd === "expect" && next.not) || notChecked(step.line)) return;
		checked++;
		if (why) {
			console.log(`  FAIL ${file}:${step.line}: "${text}" — ${why}`);
			problems++;
		}
	});
	console.log(`${file}: ${checked} line(s) checked`);
}
globalThis.setTimeout = realSetTimeout;
console.log(problems ? `check-scripts: ${problems} problem(s)` : "check-scripts: all scripts OK");
if (problems) process.exitCode = 1;
