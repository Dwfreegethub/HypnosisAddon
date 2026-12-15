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

/** A clean Missy with only these permissions, ready in 10 seconds. `more` is code on `s`. */
async function newSubject(allowed = [], more = "") {
	await setUp(`s.trust = []; s.experience = 0; s.triggers = []; s.depthGates = {}; s.relationshipOverride = {}; s.chemicalScope = "arousal"; delete s.chemicalLevels;
		for (const k of Object.keys(s.features)) s.features[k] = false;
		for (const k of ["hypnoEnabled", "roomSeesReactions", "showEchsIcon", ...${JSON.stringify(allowed)}]) s.features[k] = true;
		for (const k of ["toyMode", "awayStance", "defaultStance"]) delete s[k];
		s.starterState = "done"; // or the settings button opens the setup instead
		s.fractionation = "off"; // or a wake by Helper in the test before makes the next landing deeper
		s.inductionSeconds = 10; ${more}`);
	await missy("eval", "Player.ArousalSettings.Progress = 0");
}
/** Straight under, at a depth, with ECHS's own testing-room command. */
async function putUnder(h, depth) {
	const line = await doThen(() => missy("say", `/echs trance ${h.number} ${depth} ${depth}`), { missy: "slip under|trance|Not available" });
	const phase = line.missy ?? "";
	if (/Not available/.test(phase) || !phase) throw new Error(`Missy could not be put under: ${phase}`);
	await pause(1500);
}
const wakeUp = async () => {
	await missy("say", "/echs safeword");
	await pause(1500);
};
/** A whole induction that takes, with this answer. Returns what Missy was told. */
async function induceAs(h, answer) {
	const asked = await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "is attempting to hypnotize you" });
	if (!asked.missy) throw new Error("Missy was not asked");
	await pause(1000);
	await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.0001; 1");
	try {
		return (await doThen(() => missy("say", `/echs ${answer}`), { missy: "You slip under|slips away" }, 30)).missy ?? "nothing";
	} finally {
		await missy("eval", "Math.random = window.__random; 1");
	}
}
/** Out of the settings, however many screens deep. */
async function backToRoom() {
	for (let i = 0; i < 8 && (await missy("status")).screen !== "ChatRoom"; i++) {
		await missy("click", "1860", "120");
		await pause(1200);
	}
	if ((await missy("status")).screen !== "ChatRoom") throw new Error("Missy is stuck outside the room");
	await pause(1000);
}
const oddsOf = async (h, answer) => {
	const from = await missy("seq");
	await missy("say", `/echs chance ${h.number}`);
	return Number(/([\d.]+)% per attempt/.exec((await missy("waitfrom", String(from), "10", `${answer} +[\\d.]+% per`)) ?? "")?.[1]);
};
const savedSettings = () => missy("eval", "JSON.parse(LZString.decompressFromBase64(Player.ExtensionSettings.HypnosisAddon))");
const poseIs = async (number, re, want = true) => {
	let pose = "";
	for (let i = 0; i < 16; i++, await pause(500)) if (re.test((pose = JSON.stringify((await her(number)).pose))) === want) return { ok: true, pose };
	return { ok: false, pose };
};
/** Which colour her top is on Missy's own screen, from the picture itself. */
const topSeen = () => missy("eval", `(() => {
	const c = document.getElementById("MainCanvas");
	const copy = document.createElement("canvas"); copy.width = c.width; copy.height = c.height;
	const x = copy.getContext("2d"); x.drawImage(c, 0, 0);
	const i = ChatRoomCharacter.findIndex((p) => p.IsPlayer());
	const d = x.getImageData(Math.round((i * 500 + 100) / 2000 * c.width), Math.round(c.height * 0.2), Math.round(300 / 2000 * c.width), Math.round(c.height * 0.35)).data;
	let red = 0, blue = 0;
	for (let p = 0; p < d.length; p += 4) { if (d[p] > 90 && d[p] > 2.5 * d[p + 1] && d[p] > 2.5 * d[p + 2]) red++; if (d[p + 2] > 90 && d[p + 2] > 2.5 * d[p] && d[p + 2] > 2.5 * d[p + 1]) blue++; }
	return red > 400 && red > 4 * blue ? "red" : blue > 400 && blue > 4 * red ? "blue" : "unclear: red " + red + ", blue " + blue;
})()`);
const wear = (bot, number, colour) => bot("eval", `(() => {
	const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${number});
	InventoryWear(C, "TShirt1", "Cloth", "${colour}"); CharacterRefresh(C, false); ChatRoomCharacterUpdate(C); return "sent"; })()`);
const topWorn = () => missy("eval", 'String(InventoryGet(Player, "Cloth")?.Color)');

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
			await newSubject(["postureControl", "tranceScreenFade"]);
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
	3: {
		title: "Part A: Ignore and Fight land too, lightly, and never slip away (U.3)",
		async run({ h }) {
			for (const answer of ["ignore", "fight"]) {
				step(`A new subject, who answers ${answer}. The lowest possible roll.`);
				await newSubject(["tranceScreenFade"]);
				await pause(BEAT);
				const told = await induceAs(h, answer);
				check("she goes under, drifting", /You slip under.*drifting/.test(told), told);
				await pause(BEAT);
				await wakeUp();
			}
		},
	},
	4: {
		title: "Part A: how strongly arousal counts, changed on the settings screen (U.4)",
		async run({ h }) {
			await newSubject(["postureControl"]);
			const arousal = "#HypnosisAddonArousalStrength";
			for (const [strength, want] of [["Off", 35], ["Low", 47.5], ["High", 72.5], ["Medium", 60]]) {
				step(`Missy sets "Arousal makes me easier to hypnotize" to ${strength}.`);
				if (!(await missy("eval", '!!document.querySelector(".echs-pop-gear")?.offsetParent'))) await missy("press", "#echs-popup-launcher");
				await missy("press", ".echs-pop-gear");
				await pause(2500);
				await missy("click", "340", "293");
				for (let i = 0; i < 40 && !(await missy("eval", `!!document.querySelector("${arousal}")?.offsetParent`)); i++) await missy("click", "1757", "858");
				await missy("choose", `${arousal} = ${strength}`);
				await pause(1000);
				if (strength === "Off") console.log(`    picture: ${await missy("shot", "test4-settings")}`);
				await backToRoom();
				await missy("eval", "Player.ArousalSettings.Progress = 100");
				const got = await oddsOf(h, "ignore");
				check(`fully aroused, Ignore is ${want}%`, Math.abs(got - want) <= 1, got);
			}
			await missy("eval", "Player.ArousalSettings.Progress = 0");
		},
	},
	5: {
		title: "Part A: the dev message shows once (U.1). Missy reloads twice",
		async run() {
			await newSubject([], 's.lastSeenVersion = "1.55.2"; s.welcomeShown = true;');
			await pause(6000); // BC saves a moment later
			for (const [when, want] of [["first", true], ["second", false]]) {
				step(`Missy reloads: the ${when} time.`);
				const from = await missy("seq");
				await missy("reload");
				await pause(6000);
				const line = await missy("waitfrom", String(from), "1", "^[^{]*ECHS dev build updated to");
				check(want ? "the message is there, with the room and the way back" : "nothing this time", want ? /Erotic Chat Hypnosis and type/.test(line ?? "") && /stable in FUSAM/.test(line ?? "") : !line, line);
			}
		},
	},
	6: {
		title: "Part A: going back to stable and forth again keeps her choice (U.5)",
		async run() {
			await newSubject([], 's.chemicalLevels = { arousal: "high" };');
			await pause(6000);
			step("Missy goes back to the stable build.");
			const from = await missy("seq");
			await missy("reload", "stable");
			await pause(5000);
			try {
				const hello = (await missy("waitfrom", String(from), "5", "ECHS\\) · v")) ?? "";
				check("stable is running (no D)", /v[\d.]+ ·/.test(hello), hello);
				const there = await savedSettings();
				check("stable reads it as Arousal only", there.chemicalScope === "arousal", there.chemicalScope);
				// Make stable save, as any ordinary use would.
				await doThen(() => missy("say", "/echs import " + "x"), { missy: "Import failed" });
				await importBlob(await missy("eval", "Player.ExtensionSettings.HypnosisAddon"));
				await pause(6000);
			} finally {
				step("And returns to this build.");
				await missy("reload", "local");
				await pause(5000);
			}
			const back = await savedSettings();
			check("still High", back.chemicalLevels?.arousal === "high", back.chemicalLevels);
		},
	},
	7: {
		title: "You notice nothing: she keeps seeing the old top (section T, v1.53.3)",
		async run({ m }) {
			const before = await missy("eval", "JSON.stringify({ look: ServerAppearanceBundle(Player.Appearance), full: Player.OnlineSharedSettings.AllowFullWardrobeAccess })");
			const h = await helper("status");
			const change = async (colour, hex) => {
				await wear(helper, m.number, hex);
				for (let i = 0; i < 16 && !(await topWorn()).toLowerCase().includes(hex); i++) await pause(500);
				if (!(await topWorn()).toLowerCase().includes(hex)) throw new Error(`BC did not let Helper change Missy's top to ${colour}. Missy's item permission has to allow Helper`);
				await pause(1500);
			};
			try {
				await missy("eval", "Player.OnlineSharedSettings.AllowFullWardrobeAccess = true; ServerAccountUpdate.QueueData({ OnlineSharedSettings: Player.OnlineSharedSettings }); 1");
				for (const illusions of [true, false]) {
					step(`Missy, in a red top, ${illusions ? "with" : "without"} Illusions allowed. Deep under.`);
					await newSubject(["suppressClothing", "postureControl", "undressControl", "clothingRestriction", ...(illusions ? ["illusionControl", "hideBondageSight"] : [])]);
					await wear(missy, m.number, "#ff0000");
					await pause(3000);
					check("the red top is on her screen", (await topSeen()) === "red", await topSeen());
					await putUnder(h, 80);
					step(`${h.player}: "${m.player}, you notice nothing." Then Helper changes her top to blue.`);
					// A command takes a few seconds to sink in, and the outfit is kept as it is at that moment.
					const landed = await doThen(() => helper("say", `${m.player}, you notice nothing`), { helper: "Their own screen (keeps the outfit|still shows changes)" });
					check(illusions ? "Helper is told her screen keeps the outfit" : "Helper is told her screen still shows changes", (illusions ? /keeps the outfit/ : /still shows changes/).test(landed.helper ?? ""), landed.helper);
					await pause(BEAT);
					const from = await missy("seq");
					await change("blue", "#0000ff");
					const told = await missy("waitfrom", String(from), "1", "^\\d+:\\d+ .*(top|clothes|shirt|outfit|wearing)");
					check(illusions ? "she still sees red" : "she sees blue", (await topSeen()) === (illusions ? "red" : "blue"), await topSeen());
					check("  and is told nothing about it", !told, told);
					console.log(`    picture: ${await missy("shot", `test7-${illusions ? "held" : "not-held"}`)}`);
					if (illusions) {
						await pause(BEAT);
						step(`${h.player}: "${m.player}, put your hands up."`);
						await helper("say", `${m.player}, put your hands up`);
						const up = await poseIs(m.number, /OverTheHead|Yoked/);
						check("her hands go up", up.ok, up.pose);
						await pause(1500);
						check("  still red", (await topSeen()) === "red", await topSeen());
						await pause(BEAT);
						step(`${h.player}: "${m.player}, you notice everything again."`);
						await helper("say", `${m.player}, you notice everything again`);
						await pause(3000);
						check("the blue top appears", (await topSeen()) === "blue", await topSeen());
					}
					await pause(BEAT);
					await wakeUp();
				}
			} finally {
				await missy("say", "/echs safeword");
				await missy("eval", `(() => { const b = ${before}; ServerAppearanceLoadFromBundle(Player, "Female3DCG", b.look, Player.MemberNumber); Player.OnlineSharedSettings.AllowFullWardrobeAccess = b.full;
					ServerAccountUpdate.QueueData({ OnlineSharedSettings: Player.OnlineSharedSettings }); PoseSetActive(Player, null); CharacterRefresh(Player); ChatRoomCharacterUpdate(Player); return 1; })()`);
			}
		},
	},
	8: {
		title: "Three fixes: quotes, on your feet, waking on a count (section S, v1.53.1)",
		async run({ m, h }) {
			await newSubject(["postureControl", "forcedSpeech", "movementRestriction"]);
			await putUnder(h, 70);
			step(`${h.player}: "${m.player}, you will say 'thank you'."`);
			const spoken = await doThen(() => helper("say", `${m.player}, you will say 'thank you'.`), { helper: `"Content":"(?![^"]*you will say)[^"]*thank you` });
			const line = (await helper("chat", "5")).split("\n").filter((l) => /thank you/i.test(l) && !/you will say/.test(l)).pop() ?? "";
			check("she says it, without the quotes", /thank you/i.test(line) && !/['"]thank you/i.test(line), line || spoken.helper);
			await pause(BEAT);
			step(`${h.player}: "${m.player}, kneel", then "${m.player}, on your feet".`);
			await helper("say", `${m.player}, kneel`);
			const down = await poseIs(m.number, /Kneel/);
			check("she kneels", down.ok, down.pose);
			await pause(BEAT);
			await helper("say", `${m.player}, on your feet`);
			const up = await poseIs(m.number, /Kneel/, false);
			check("she stands", up.ok, up.pose);
			await pause(BEAT);
			step(`${h.player}: counts her up, and says "wake up now" on two.`);
			await helper("say", `${m.player}, on the count of five you will wake up`);
			await pause(BEAT);
			await helper("say", "one");
			await pause(BEAT);
			const woke = await doThen(() => helper("say", `Two, wake up now, ${m.player}`), { missy: "You come out of trance" });
			check("she wakes at once", !!woke.missy);
		},
	},
};

// --- running them ------------------------------------------------------------------------------------
const argv = process.argv.slice(2);
const picked = argv.includes("all") ? Object.keys(TESTS) : argv.filter((a) => Object.hasOwn(TESTS, a));
if (!picked.length) {
	console.log("node live.mjs <number> [...]   or: all\n");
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
			await backToRoom().catch(() => {});
			await missy("say", "/echs safeword").catch(() => {});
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
