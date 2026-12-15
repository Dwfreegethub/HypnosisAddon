// Live tests with two playbots: Helper hypnotizes, Missy is the subject, both running ECHS.
//
//   node live.mjs              the tests
//   node live.mjs 1            run one (or: 1 2). Both bots must be running with --act
//   node live.mjs 1 2 --offline [--headless]     the same, no logins: two pretend players
//
// Missy's own settings are saved to backup-missy.txt first and put back at the end.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Playbot, ask } from "./playbot.mjs";
import { Hub, HER, OTHER } from "./offline-server.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BACKUP = path.join(HERE, "backup-missy.txt");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Slow enough to follow by eye. */
const BEAT = 2500;

let failed = 0;
const step = (text) => console.log(`\n  ${text}`);
const check = (name, ok, got) => {
	if (!ok) failed++;
	console.log(`    ${ok ? "PASS" : "FAIL"}  ${name}${ok || got === undefined ? "" : `\n          saw: ${typeof got === "string" ? got : JSON.stringify(got)}`}`);
	return !!ok;
};

// --- the two bots ------------------------------------------------------------------------------------
let missy, helper;
const seqs = async () => ({ missy: await missy("seq"), helper: await helper("seq") });
/** Does `what`, then waits for each bot to see its line. Returns the lines ({missy, helper}). */
async function doThen(what, want, seconds = 15) {
	const from = await seqs();
	const answer = await what();
	if (answer !== "sent") throw new Error(`the line was not sent: ${answer}`);
	const [m, h] = await Promise.all([want.missy && missy("waitfrom", String(from.missy), String(seconds), want.missy), want.helper && helper("waitfrom", String(from.helper), String(seconds), want.helper)]);
	return { missy: m, helper: h, from };
}
const her = async (number) => (await missy("look")).find((c) => c.number === number);

/** ECHS's own import, called directly: typed, BC puts everything after a command in small letters, which
 * ruins the blob (found 2026-12-15; `/echs import` has no PreserveCase). Its lock checks still apply. */
const importBlob = (blob) => missy("eval", `GetCommands().find((c) => c.Tag === "echs").Subcommands.find((c) => c.Tag === "import").Action(${JSON.stringify(blob)}); "sent"`);

/** Load Missy's settings with changes, through ECHS's own import. `change` is code on `s`. */
async function setUp(change) {
	const blob = await missy("eval", `(() => {
		const raw = Player.ExtensionSettings?.HypnosisAddon;
		const s = raw ? JSON.parse(LZString.decompressFromBase64(raw)) : { trust: [], features: {} };
		${change}
		return LZString.compressToBase64(JSON.stringify(s));
	})()`);
	const { missy: line } = await doThen(() => importBlob(blob), { missy: "Imported:|Import failed|locked" });
	if (!/Imported:/.test(line ?? "")) throw new Error(`Missy's settings could not be set: ${line}`);
}

// --- the tests ---------------------------------------------------------------------------------------
const TESTS = {
	1: {
		title: "Hello: both in the room, and their ECHS see each other",
		async run({ m, h }) {
			step(`${h.player} says hello.`);
			const said = await doThen(() => helper("say", `Hello ${m.player}, can you hear me?`), { missy: "screen|can you hear me" });
			check("Missy sees it on her screen", /can you hear me/.test(said.missy ?? ""), said.missy);
			await pause(BEAT);
			step(`${m.player} answers.`);
			const back = await doThen(() => missy("say", "Loud and clear!"), { helper: "Loud and clear" });
			check("Helper sees the answer", !!back.helper);
			await pause(BEAT);
			step("Helper opens the ECHS popup: is Missy listed as running ECHS?");
			if (!(await helper("eval", '!!document.querySelector(".echs-pop-gear")?.offsetParent'))) await helper("press", "#echs-popup-launcher");
			await pause(BEAT);
			const list = await helper("eval", 'document.querySelector(".echs-pop-gear")?.parentElement.parentElement.parentElement.innerText ?? ""');
			check("Missy is in the list", list.includes(m.player), list.slice(0, 300));
			console.log(`    picture: ${await helper("shot", "test1-popup")}`);
		},
	},
	2: {
		title: "Going under (Part A): odds, induction, kneel, wake",
		async run({ m, h }) {
			step("Missy becomes a new subject: no trust, no practice, poses allowed, 10-second inductions.");
			await setUp(`s.trust = []; s.experience = 0; s.triggers = []; s.depthGates = {}; s.relationshipOverride = {}; s.chemicalScope = "arousal"; delete s.chemicalLevels;
				for (const k of Object.keys(s.features)) s.features[k] = false;
				Object.assign(s.features, { hypnoEnabled: true, postureControl: true, tranceScreenFade: true, roomSeesReactions: true, showEchsIcon: true });
				for (const k of ["toyMode", "awayStance", "defaultStance"]) delete s[k];
				s.inductionSeconds = 10;`);
			await missy("eval", "Player.ArousalSettings.Progress = 0");
			await pause(BEAT);
			step("Missy asks for her odds.");
			const from = await missy("seq");
			await missy("say", `/echs chance ${h.number}`);
			const odds = {};
			for (const answer of ["agree", "ignore", "fight"]) odds[answer] = /([\d.]+)% per attempt/.exec((await missy("waitfrom", String(from), "10", `\\[?\\s*${answer} +[\\d.]+% per`)) ?? "")?.[1];
			const stranger = await missy("waitfrom", String(from), "1", "no BC relationship");
			if (stranger) check("a stranger: 65 / 35 / 5", Number(odds.agree) === 65 && Number(odds.ignore) === 35 && Number(odds.fight) === 5, odds);
			else console.log(`    note: these two have a BC relationship, so the odds are higher: ${JSON.stringify(odds)}`);
			await pause(BEAT);

			step(`${h.player} starts an induction.`);
			const asked = await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "is attempting to hypnotize you" });
			if (!check("Missy is asked", !!asked.missy)) throw new Error("no induction, so the rest can't be tested");
			console.log(`    picture: ${await missy("shot", "test2-asked")}`);
			await pause(BEAT);
			step("Missy agrees. (Her dice are loaded for this one, so a bad roll can't end the test.)");
			await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.0001; 1");
			let under;
			try {
				under = await doThen(() => missy("say", "/echs agree"), { missy: "You slip under|slips away|did not take|doesn't take", helper: "under" }, 30);
			} finally {
				await missy("eval", "Math.random = window.__random; 1");
			}
			if (!check("she goes under, and it doesn't slip away", /You slip under/.test(under.missy ?? ""), under.missy)) throw new Error("not under, so the rest can't be tested");
			console.log(`    Missy saw: ${under.missy}\n    picture: ${await missy("shot", "test2-under")}`);
			await pause(BEAT);

			step(`${h.player}: "${m.player}, kneel."`);
			await helper("say", `${m.player}, kneel.`);
			let pose;
			for (let i = 0; i < 20 && !/Kneel/.test(pose); i++, await pause(500)) pose = JSON.stringify((await her(m.number)).pose);
			check("she kneels", /Kneel/.test(pose), pose);
			const seen = JSON.stringify((await helper("look")).find((c) => c.number === m.number)?.pose);
			check("  and Helper's screen shows it", /Kneel/.test(seen), seen);
			console.log(`    picture: ${await helper("shot", "test2-kneel")}`);
			await pause(BEAT);

			step(`${h.player}: "${m.player}, wake up."`);
			const woke = await doThen(() => helper("say", `${m.player}, wake up.`), { missy: "You come out of trance" });
			check("she wakes", !!woke.missy);
			const left = (await her(m.number)).effects;
			check("  and nothing is left holding her", !left.includes("Freeze"), left);
		},
	},
};

// --- running them ------------------------------------------------------------------------------------
const argv = process.argv.slice(2);
const picked = argv.filter((a) => Object.hasOwn(TESTS, a));
if (!picked.length) {
	console.log("node live.mjs <number> [...]\n");
	for (const [n, t] of Object.entries(TESTS)) console.log(`  ${n}  ${t.title}`);
	process.exit(0);
}
const pretend = [];
let saved = null;
try {
	if (argv.includes("--offline")) {
		const hub = new Hub();
		for (const [name, who] of [["missy", HER], ["helper", OTHER]]) {
			const bot = new Playbot({ name, who, hub, offline: true, act: true, quiet: true, headless: argv.includes("--headless") });
			pretend.push(bot);
			await bot.start();
			await bot.login();
			await bot.enter();
		}
		[missy, helper] = pretend.map((bot) => (cmd, ...args) => bot.command(cmd, args));
		await pause(4000);
	} else {
		missy = (cmd, ...args) => ask("missy", cmd, args);
		helper = (cmd, ...args) => ask("helper", cmd, args);
	}
	const m = await missy("status");
	const h = { ...(await helper("status")), target: m.number };
	for (const s of [m, h]) if (s.mode !== "act" || !s.room || s.screen !== "ChatRoom") throw new Error(`${s.bot} is not ready: ${JSON.stringify(s)}`);
	if (!(await her(h.number))) throw new Error("they are not in the same room");
	saved = await missy("eval", "Player.ExtensionSettings?.HypnosisAddon ?? null");
	if (saved && !argv.includes("--offline")) fs.writeFileSync(BACKUP, saved);
	for (const n of picked) {
		console.log(`\n=== Test ${n}. ${TESTS[n].title}`);
		try {
			await TESTS[n].run({ m, h });
		} catch (err) {
			check("the test could finish", false, err.message);
			console.log((await missy("chat", "12")).replace(/^/gm, "      "));
		}
	}
} catch (err) {
	failed++;
	console.error(`\nStopped: ${err.message}`);
}
if (saved) {
	// Out of any trance first: a test that failed half way must not leave her held.
	await missy("say", "/echs safeword").catch(() => {});
	await pause(1000);
	const back = await doThen(() => importBlob(saved), { missy: "Imported:|Import failed|locked" }).catch(() => null);
	console.log(/Imported:/.test(back?.missy ?? "") ? "\nMissy's own settings are back." : `\nMissy's settings were NOT put back. They are in ${BACKUP}.`);
}
console.log(failed ? `\n${failed} FAILED` : "\nAll passed");
for (const bot of pretend) await bot.stop();
process.exit(failed ? 1 : 0);
