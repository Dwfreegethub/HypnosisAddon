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
import { parseScript, matches, describe } from "./runner.mjs";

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

const dir = path.join(HERE, "scripts");
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".txt")).sort()) {
	const script = parseScript(fs.readFileSync(path.join(dir, file), "utf-8"), file);
	for (const e of script.errors) {
		console.log(`  ERROR ${e}`);
		problems++;
	}
	if (script.errors.length) continue;
	session.safeword();
	timers.clearAllTimers?.();
	storage.forgetAllTriggers?.();
	let inducing = false;
	let checked = 0;
	// After a `pause` the subject has done something by hand (unticked a setting, say) that this
	// pretend room cannot copy, so the checks after it are not judged here.
	let byHand = false;
	script.steps.forEach((step, i) => {
		const next = script.steps[i + 1];
		if (["say", "trance", "wake", "induce"].includes(step.cmd)) sinceMark = [];
		if (step.cmd === "pause") byHand = true;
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
		if (step.cmd === "trance") session.forceTrance(BOT, step.depth, step.earned);
		if (step.cmd === "wake") session.wakeByHypnotist(BOT);
		if (step.cmd === "induce") inducing = true;
		if (step.cmd === "expect" && step.kind === "phase" && step.what === "Hypnotized" && inducing) {
			inducing = false;
			session.forceTrance(BOT, 40, 40);
		}
		if (step.cmd !== "say") return;
		const text = step.arg.replace(/\{name\}/gi, "Sam");
		const why = say(text);
		// Spoken either way, so the state stays true to the script; only judged where a reply is due.
		if (/^\(.*\)$/.test(text.trim()) || inducing || (next?.cmd === "expect" && next.not)) return;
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
