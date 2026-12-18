// Live tests with two playbots: Helper hypnotizes, Missy is the subject, both running ECHS.
//
//   node live.mjs              the tests
//   node live.mjs 1            run one (or: 1 2). Both bots must be running with --act
//   node live.mjs 1 2 --offline [--headless]     the same, no logins: two pretend players
//
// Missy's own settings are saved to backup-missy.txt first and put back at the end.
import fs from "node:fs";
import path from "node:path";
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Playbot, ask } from "./playbot.mjs";
import { Hub, HER, OTHER } from "./offline-server.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BACKUP = path.join(HERE, "backup-missy.txt");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Slow enough to follow by eye. */
const BEAT = 2500;
/** ECHS's button on BC's profile screen. */
const SHEET_BUTTON = "#echs-information-sheet-remote";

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
	await missy("say", "/echs safeword"); // whatever the test before left on her
	await pause(1000);
	await setUp(`s.trust = []; s.experience = 0; s.triggers = []; s.depthGates = {}; s.relationshipOverride = {}; s.chemicalScope = "arousal"; delete s.chemicalLevels;
		for (const k of Object.keys(s.features)) s.features[k] = false;
		for (const k of ["hypnoEnabled", "roomSeesReactions", "showEchsIcon", ...${JSON.stringify(allowed)}]) s.features[k] = true;
		for (const k of ["toyMode", "awayStance", "defaultStance", "hardLimits", "chainStepLimit", "chainWaitLimitMinutes", "keyholders"]) delete s[k];
		s.starterState = "done"; // or the settings button opens the setup instead
		s.fractionation = "off"; // or a wake by Helper in the test before makes the next landing deeper
		s.lastingFor = "everyone"; // test 33 is the one about who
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
/** Which colour her top is on Missy's own screen, from the picture itself. Only her chest: wider, and the
 * real room's red couch counts too (first live run). */
const topSeen = () => missy("eval", `(() => {
	const c = document.getElementById("MainCanvas");
	const copy = document.createElement("canvas"); copy.width = c.width; copy.height = c.height;
	const x = copy.getContext("2d"); x.drawImage(c, 0, 0);
	const i = ChatRoomCharacter.findIndex((p) => p.IsPlayer());
	const d = x.getImageData(Math.round((i * 500 + 180) / 2000 * c.width), Math.round(c.height * 0.28), Math.round(150 / 2000 * c.width), Math.round(c.height * 0.15)).data;
	let red = 0, blue = 0;
	for (let p = 0; p < d.length; p += 4) { if (d[p] > 90 && d[p] > 2.5 * d[p + 1] && d[p] > 2.5 * d[p + 2]) red++; if (d[p + 2] > 90 && d[p + 2] > 2.5 * d[p] && d[p + 2] > 2.5 * d[p + 1]) blue++; }
	return red > 400 && red > 4 * blue ? "red" : blue > 400 && blue > 4 * red ? "blue" : "unclear: red " + red + ", blue " + blue;
})()`);
const wear = (bot, number, colour) => bot("eval", `(() => {
	const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${number});
	InventoryWear(C, "TShirt1", "Cloth", "${colour}"); CharacterRefresh(C, false); ChatRoomCharacterUpdate(C); return "sent"; })()`);
const topWorn = () => missy("eval", 'String(InventoryGet(Player, "Cloth")?.Color)');
/** Runs `run`, then gives Missy back what she wore, her pose and her arousal meter. */
async function keepingLook(run) {
	const before = await missy("eval", "JSON.stringify({ look: ServerAppearanceBundle(Player.Appearance), arousal: Player.ArousalSettings.Active })");
	try {
		return await run();
	} finally {
		await missy("say", "/echs safeword");
		await missy("eval", `(() => { const b = ${before}; ServerAppearanceLoadFromBundle(Player, "Female3DCG", b.look, Player.MemberNumber); Player.ArousalSettings.Active = b.arousal;
			Player.ArousalSettings.Progress = 0; PoseSetActive(Player, null); CharacterRefresh(Player); ChatRoomCharacterUpdate(Player); return 1; })()`);
		await pause(1500);
	}
}
/** Helper says it, and Helper's side (`tell`) or Missy's (`feel`) gets a line like `want`. The line, or "". */
const tell = async (line, want, seconds = 20) => (await doThen(() => helper("say", line), { helper: want }, seconds)).helper ?? "";
const feel = async (line, want, seconds = 20) => (await doThen(() => helper("say", line), { missy: want }, seconds)).missy ?? "";
/** The same for something Missy types. */
const typed = async (line, want, seconds = 10) => (await doThen(() => missy("say", line), { missy: want }, seconds)).missy ?? "";
/** Plants a trigger: these lines, then "remember trigger". Returns ECHS's "Saved" answer. */
async function plant(m, ...lines) {
	for (const line of lines) {
		const got = await tell(`${m.player}, ${line}`, "\\[trigger\\] ");
		if (!got || /Refused/.test(got)) throw new Error(`"${line}" was not taken: ${got || "no answer"}`);
		await pause(800);
	}
	const saved = await tell(`${m.player}, remember trigger`, "\\[trigger\\] (Saved|Not saved|Nothing was)");
	if (!/Saved/.test(saved)) throw new Error(`the trigger was not saved: ${saved}`);
	return saved;
}
/** Helper hears Missy say these words, after `from` (Helper's `seq`). */
const heardHer = (m, from, words, seconds = 20) => helper("waitfrom", String(from), String(seconds), `^${m.number} \\{.*"Content":"[^"]*${words}`);
/** Missy moves by herself, as with BC's own pose buttons. */
const moveHerself = (pose) => missy("eval", `PoseSetActive(Player, ${JSON.stringify(pose)}); ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose }); 1`);
// The ECHS popup, by the words on its buttons.
const inPopup = (bot, code) => bot("eval", `(() => { const pop = document.getElementById("echs-popup"); if (!pop) return null; ${code} })()`);
/** Does the popup say this, now or at one of its next redraws? Prints what it said if not. */
async function popShows(bot, re, seconds = 5) {
	let text = "";
	for (let i = 0; i < seconds * 4; i++, await pause(250)) if (re.test((text = (await popText(bot)) ?? ""))) return true;
	console.log(`          the popup: ${text.slice(0, 600)}`);
	return false;
}
async function openPopup(bot) {
	if (!(await bot("eval", '!!document.querySelector(".echs-pop-gear")?.offsetParent'))) await bot("press", "#echs-popup-launcher");
	await pause(800);
}
/** The ECHS box stays open over the room until it is closed, so it hides what the next test does. */
async function closePopup(bot) {
	if (await bot("eval", '!!document.querySelector(".echs-pop-gear")?.offsetParent')) await bot("press", "#echs-popup-launcher");
}
const popText = (bot) => inPopup(bot, "return pop.innerText");
/** Clicks the first button whose words match: what it said, or null. */
async function popClick(bot, words, where = "button") {
	const hit = await inPopup(bot, `const b = [...pop.querySelectorAll(${JSON.stringify(where)})].find((b) => ${words}.test(b.textContent)); b?.click(); return b?.textContent ?? null`);
	await pause(700);
	return hit;
}
const popTab = (bot, name) => popClick(bot, new RegExp(`^${name}$`), ".echs-pop-tab");
const tie = (bot, number, group, asset) => bot("eval", `(() => {
	const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${number});
	InventoryWear(C, "${asset}", "${group}"); CharacterRefresh(C, false); ChatRoomCharacterItemUpdate(C, "${group}"); return "sent"; })()`);
const wearing = async (number, group) => (await her(number)).items[group];
/** Every word BC writes on Missy's picture over half a second or so. */
const drawnWords = () => missy("eval", `new Promise((done) => {
	const proto = CanvasRenderingContext2D.prototype, real = proto.fillText, seen = new Set();
	proto.fillText = function (t, ...rest) { seen.add(String(t)); return real.call(this, t, ...rest); };
	setTimeout(() => { proto.fillText = real; done([...seen]); }, 700); })`);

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
			check("Missy is in the list", list.includes(m.player) || list.includes(m.shown), list.slice(0, 300));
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
			const said = /"Content":"([^"]*)"/.exec(spoken.helper ?? "")?.[1] ?? "";
			check("she says it, without the quotes", /^thank you/i.test(said), spoken.helper);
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
			// v1.68.0: an order that ends on a cue.
			step(`${h.player}: "${m.player}, kneel until I snap my fingers", then snaps their fingers.`);
			const told = await doThen(() => helper("say", `${m.player}, kneel until I snap my fingers`), { missy: "This holds until" });
			check("she is told what ends it", /snaps their fingers/.test(told.missy ?? ""), told.missy);
			const down2 = await poseIs(m.number, /Kneel/);
			check("she kneels (and is not stripped or anything else)", down2.ok, down2.pose);
			await pause(BEAT);
			const freed = await doThen(() => helper("say", "*snaps their fingers"), { missy: "The snap of fingers releases you" });
			check("the snap lets her go", !!freed.missy, freed.missy);
			const up2 = await poseIs(m.number, /Kneel/, false);
			check("she stands again", up2.ok, up2.pose);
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
	9: {
		title: "Triggers after the clean-up (v1.53.6-1.55.0): plant, fire, release, compulsion, forget",
		async run({ m, h }) {
			await newSubject(["triggerControl", "postureControl", "forcedSpeech"]);
			await putUnder(h, 90);
			step(`${h.player} plants "silver bells": kneel, and say something.`);
			const saved = await plant(m, "your trigger word is silver bells", "kneel", "you will say 'yes bells'");
			check("saved with both parts", /kneel/i.test(saved) && /yes bells/.test(saved), saved);
			step(`${h.player} plants a compulsion: whenever she kneels, she says something.`);
			const second = await plant(m, "whenever you kneel, you will say 'down again'");
			check("saved", /down again/.test(second), second);
			check("planting alone did nothing", !/Kneel/.test(JSON.stringify((await her(m.number)).pose)));
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(BEAT);
			check("/echs triggers lists two", !!(await typed("/echs triggers", "\\b2[.)] ")), await missy("chat", "6"));
			step(`${h.player}: "silver bells".`);
			let from = await helper("seq");
			await helper("say", "silver bells");
			const down = await poseIs(m.number, /Kneel/);
			check("she kneels", down.ok, down.pose);
			check("  and says it", !!(await heardHer(m, from, "yes bells")));
			await pause(BEAT);
			step(`${h.player} releases her from it.`);
			check("Helper is told", !!(await tell(`${m.player}, I release you from silver bells`, "\\[trigger\\] Released")));
			await moveHerself(null);
			await pause(BEAT);
			step("Missy kneels by herself: the compulsion.");
			from = await helper("seq");
			await moveHerself("Kneel");
			check("she says it", !!(await heardHer(m, from, "down again")));
			await pause(BEAT);
			step(`${h.player}: "${m.player}, forget the trigger silver bells". Then the word again.`);
			const gone = await tell(`${m.player}, forget the trigger silver bells`, "\\[trigger\\] ");
			check("forgotten", /They forgot/.test(gone), gone);
			from = await helper("seq");
			await helper("say", "silver bells");
			check("nothing happens now", !(await heardHer(m, from, "yes bells", 6)));
			await moveHerself(null);
		},
	},
	10: {
		title: "The popup after the clean-up (v1.55.0-1.55.2): every tab, typed lines, skill not paid twice",
		async run({ m, h }) {
			await newSubject(["triggerControl", "postureControl"]);
			const errorsOf = async () => (await Promise.all([missy("errors", "100"), helper("errors", "100")])).join("\n").split("\n").filter((l) => /HypnosisAddon|echs/i.test(l)).length;
			const errors = await errorsOf();
			await putUnder(h, 80);
			for (const [bot, name, tabs] of [[helper, "Helper", ["People", "Suggestions", "Triggers", "Sets", "Access", "Commands"]], [missy, "Missy", ["Me", "People", "Triggers", "Sets", "Access", "Commands"]]]) {
				step(`${name} opens the popup and looks at every tab.`);
				await openPopup(bot);
				const empty = [];
				for (const tab of tabs) if (!(await popTab(bot, tab)) || ((await inPopup(bot, 'return pop.querySelector(".echs-pop-body").innerText')) ?? "").length < 20) empty.push(tab);
				check("every tab opens with something in it", !empty.length, empty);
			}
			step("Helper clicks a suggestion, and sends what it typed.");
			await popTab(helper, "Suggestions");
			const kneel = () => popClick(helper, /^kneel/i, "button.echs-pop-say");
			const clicked = (await kneel()) ?? ((await popClick(helper, /pose|posture|body/i)), await kneel());
			const line = await helper("eval", 'document.getElementById("InputChat").value');
			check("the line is typed, for Missy", /kneel/i.test(line) && (line.includes(m.player) || line.includes(m.shown)), { clicked, line, popup: clicked ? "" : await popText(helper) });
			await helper("say", line);
			const down = await poseIs(m.number, /Kneel/);
			check("sent, she kneels", down.ok, down.pose);
			step("Helper searches the Suggestions for \"blind\" (v1.67.0).");
			const find = (text) => inPopup(helper, `const b = document.getElementById("echs-pop-suggest-find"); if (!b) return null; b.focus(); b.value = ${JSON.stringify(text)}; b.dispatchEvent(new Event("input", { bubbles: true })); return pop.querySelector(".echs-pop-body").innerText`);
			const found = (await find("blind")) ?? "";
			check("only the lines that match", /match/.test(found) && /blind/i.test(found) && !/wake up/i.test(found), found);
			check("  the box keeps focus", (await helper("eval", 'document.activeElement && document.activeElement.id')) === "echs-pop-suggest-find");
			console.log(`    picture: ${await helper("shot", "test10-find")}`);
			const cleared = (await find("")) ?? "";
			check("  emptied, the list is back", /wake up/i.test(cleared) && !/match/.test(cleared), cleared);
			step("The Triggers tab has its planting lines.");
			await popTab(helper, "Triggers");
			const lines = await popText(helper);
			check("the lines are there", /remember trigger/.test(lines), lines);
			step("A real induction, then Helper opens Missy's remote five times: Helper's skill must not move.");
			await wakeUp();
			const took = await induceAs(h, "agree"); // putUnder pays no skill, so it would prove nothing
			check("she goes under", /You slip under/.test(took), took);
			await pause(BEAT);
			const skill = async () => /from ([\d.]+) of practice/.exec(await tell("/echs skill", "from [\\d.]+ of practice"))?.[1];
			const before = await skill();
			for (let i = 0; i < 5; i++) {
				await helper("eval", `InformationSheetLoadCharacter(ChatRoomCharacter.find((c) => c.MemberNumber === ${m.number})); 1`);
				await pause(1500);
				await helper("press", SHEET_BUTTON);
				await pause(1500);
				if (!i) console.log(`    picture: ${await helper("shot", "test10-remote")}`);
				for (let n = 0; n < 6 && (await helper("status")).screen !== "ChatRoom"; n++) {
					await helper("eval", 'window[CurrentScreen + "Exit"]?.(); 1');
					await pause(700);
				}
			}
			const after = await skill();
			check("skill is the same, and not zero", Number(before) > 0 && before === after, { before, after });
			check("no ECHS errors on either screen", (await errorsOf()) === errors, await helper("errors", "5"));
		},
	},
	11: {
		title: "The hypnotist's safeword (section Q, v1.51.0)",
		async run({ m, h }) {
			await keepingLook(async () => {
				await newSubject(["postureControl", "movementRestriction"]);
				await missy("eval", 'for (const g of ["ItemArms", "ItemNeck", "ItemFeet", "ItemLegs"]) InventoryRemove(Player, g, false); ChatRoomCharacterUpdate(Player); 1');
				step("Missy cuffs her own ankles, before the trance."); // not rope: on the feet, BC's rope freezes by itself
				await tie(missy, m.number, "ItemFeet", "LeatherAnkleCuffs");
				check("that alone doesn't freeze her", !(await her(m.number)).effects.includes("Freeze"), (await her(m.number)).effects);
				await openPopup(helper);
				const button = () => inPopup(helper, 'return pop.querySelector(".echs-pop-safeword").textContent');
				check("nobody under: Helper's button is Helper's own", /stop everything/.test(await button()), await button());
				await putUnder(h, 80);
				await pause(1500);
				check("Missy under: the button is for her", /^Safeword for .*release them/.test(await button()), await button());
				step(`${h.player} freezes her and ties her arms. Missy puts a collar on herself.`);
				await helper("say", `${m.player}, you cannot move`);
				await tie(helper, m.number, "ItemArms", "HempRope");
				await pause(2000);
				await tie(missy, m.number, "ItemNeck", "LeatherCollar");
				await pause(5000);
				const held = await her(m.number);
				check("she is frozen, tied and collared", held.effects.includes("Freeze") && !!held.items.ItemArms && !!held.items.ItemNeck, held);
				step("Helper presses the safeword button.");
				const from = await seqs();
				await popClick(helper, /Safeword for/);
				const told = await missy("waitfrom", String(from.missy), "10", "used the safeword for you");
				check("Missy is told, with 2 restraints off", /2 restraints/.test(told ?? ""), told);
				await pause(2000);
				const now = await her(m.number);
				check("awake, nothing holding her", !now.effects.includes("Freeze"), now.effects);
				check("the rope and the collar are off", !now.items.ItemArms && !now.items.ItemNeck, now.items);
				check("the cuffs from before the trance stay", !!now.items.ItemFeet, now.items);
				check("Helper is told", !!(await helper("waitfrom", String(from.helper), "5", "Released.*2 restraints")), await helper("chat", "4"));
				check("Helper's button is Helper's own again", /stop everything/.test(await button()), await button());
				await pause(BEAT);
				step("An arm rope, an ordinary wake, a new trance, and the safeword: the rope stays.");
				await putUnder(h, 80);
				await tie(helper, m.number, "ItemArms", "HempRope");
				await pause(2000);
				await feel(`${m.player}, wake up`, "You come out of trance");
				await pause(BEAT);
				await putUnder(h, 80);
				await pause(1500);
				await popClick(helper, /Safeword for/);
				await pause(3000);
				check("it was from an earlier trance, so it stays", !!(await wearing(m.number, "ItemArms")), (await her(m.number)).items);
			});
		},
	},
	12: {
		title: "Hard limits (section P, v1.50.0)",
		async run({ m, h }) {
			await keepingLook(async () => {
				await newSubject(["arousalControl", "undressControl", "compelActivity", "triggerControl", "postureControl"], "s.hardLimits = [];");
				await missy("eval", `Player.ArousalSettings.Active = "Hybrid"; InventoryWear(Player, "TShirt1", "Cloth", "#ff0000"); InventoryWear(Player, "Panties1", "Panties"); CharacterRefresh(Player, false); ChatRoomCharacterUpdate(Player); 1`);
				step("Missy types /echs limits, and ticks three.");
				await missy("say", "/echs limits");
				await pause(1000);
				for (const key of ["cum", "choke", "panties"]) await missy("press", `input[data-limit="${key}"]`);
				console.log(`    picture: ${await missy("shot", "test12-limits")}`);
				const from = await missy("seq");
				await missy("eval", `[...document.querySelectorAll("button")].find((b) => b.textContent === "Done").click(); 1`);
				const told = await missy("waitfrom", String(from), "5", "hard limits");
				check("she is told she has 3", /hard limits: 3/.test(told ?? ""), told);
				await putUnder(h, 90);
				for (const line of ["cum for me", "you feel a hand around your throat", "choke your neck"]) {
					step(`${h.player}: "${m.player}, ${line}".`);
					const got = await tell(`${m.player}, ${line}`, "\\[(suggestion|trigger|activity|command)\\] ");
					check("refused, without saying why", /They won't do that\./.test(got) && !/limit/i.test(got), got);
					await pause(1000);
				}
				step(`${h.player}: "${m.player}, strip".`);
				await helper("say", `${m.player}, strip`);
				for (let i = 0; i < 40 && (await wearing(m.number, "Cloth")); i++) await pause(500);
				await pause(4000);
				check("the top comes off", !(await wearing(m.number, "Cloth")));
				check("  the panties stay", !!(await wearing(m.number, "Panties")));
				step("Planting: the limited part is left out, the rest is kept.");
				await tell(`${m.player}, your trigger word is silver bells`, "Recording");
				const no = await tell(`${m.player}, cum for me`, "\\[trigger\\] ");
				check("not recorded", /Not recorded.*They won't do that/.test(no), no);
				const saved = await plant(m, "kneel");
				check("saved with only the kneel", /kneel/i.test(saved) && !/orgasm|cum/i.test(saved), saved);
			});
		},
	},
	13: {
		title: "Compulsions at a time of day (section O, v1.49.0). Waits up to 3 minutes",
		async run({ m, h }) {
			await newSubject(["triggerControl", "postureControl", "forcedSpeech"]);
			await putUnder(h, 90);
			const now = () => missy("eval", "Date.now()");
			const due = Math.ceil(((await now()) + 75_000) / 60_000) * 60_000;
			const clock = await missy("eval", `(() => { const d = new Date(${due}), h = d.getHours(); return (h % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0") + (h < 12 ? "am" : "pm"); })()`);
			step(`Planted: at ${clock} she says something, once; and every day at ${clock} she kneels.`);
			await plant(m, `at ${clock}, you will say 'on time'`);
			await plant(m, `every day at ${clock}, you will kneel`);
			const before = await helper("seq");
			await helper("say", `${m.player}, see you tomorrow at 9pm`);
			check("talk about a time starts nothing", !(await helper("waitfrom", String(before), "7", "Recording")));
			await feel(`${m.player}, wake up`, "You come out of trance");
			const list = await typed("/echs triggers", "next in");
			check("/echs triggers says when", /next in/.test(list), list);
			const from = await helper("seq");
			step(`Waiting for ${clock}...`);
			const said = await heardHer(m, from, "on time", Math.ceil((due - (await now())) / 1000) + 25);
			check("she says it", !!said);
			check("  and not early", (await now()) >= due);
			const down = await poseIs(m.number, /Kneel/);
			check("she kneels", down.ok, down.pose);
			await pause(BEAT);
			const left = await typed("/echs triggers", "next in");
			check("the daily one waits for tomorrow", /next in (about )?(2[34] ?h|1 day|a day)/.test(left), left);
			const kept = (await missy("eval", "JSON.parse(LZString.decompressFromBase64(Player.ExtensionSettings.HypnosisAddon)).triggers")).length;
			check("the one-time one is used up", kept === 1, kept);
			await wakeUp();
		},
	},
	14: {
		title: "Waking on a count (section N, v1.48.0). Waits 2 minutes",
		async run({ m, h }) {
			await newSubject(["postureControl"]);
			await putUnder(h, 80);
			step(`${h.player} counts her up to five.`);
			const start = await tell(`${m.player}, on the count of five you will wake up`, "\\[(wake|suggestion)\\]");
			check("Helper is told how it works", /Counting them up.*at 5 they wake/.test(start), start);
			const line = `^\\d+:\\d+ ${m.number} \\[`;
			for (const n of ["one", "two", "three"]) {
				check(`"${n}": she feels it`, !!(await feel(n, line, 12)));
				await pause(1500);
			}
			const no = await tell(`${m.player}, sink deeper`, "\\[deepen\\]");
			check("no deepening in the middle", /Finish the count first/.test(no), no);
			await helper("say", "four");
			await pause(BEAT);
			check("awake on five", !!(await feel("Five, wide awake", "You come out of trance|they woke you")), await missy("chat", "4"));
			await pause(BEAT);

			step("\"Wake up\" in the middle of a count.");
			await putUnder(h, 80);
			await tell(`${m.player}, on the count of three you will wake up`, "\\[wake\\]");
			await helper("say", "one");
			await pause(BEAT);
			check("she wakes at once", !!(await feel(`${m.player}, wake up`, "You come out of trance")));
			await pause(BEAT);

			step("A count left alone for over two minutes lapses.");
			await putUnder(h, 80);
			await tell(`${m.player}, on the count of three you will wake up`, "\\[wake\\]");
			await helper("say", "one");
			await pause(135_000);
			check("\"two\" does nothing", !(await feel("two", line, 6)), await missy("chat", "3"));
			const deeper = await tell(`${m.player}, sink deeper`, "\\[deepen\\]");
			check("deepening works again", !!deeper && !/Finish the count/.test(deeper), deeper);
			await wakeUp();
		},
	},
	15: {
		title: "Delay chains: her limits, keeping one, stopping one (section M, v1.47.0)",
		async run({ m, h }) {
			const chain = "your trigger word is silver bells, you will say 'one', 20 seconds later you will say 'two', 20 seconds later you will say 'three'";
			step("Missy allows 3 later steps, at most 30 minutes apart.");
			await newSubject(["triggerControl", "forcedSpeech", "carryForward", "movementRestriction"], "s.chainStepLimit = 3; s.chainWaitLimitMinutes = 30;");
			await putUnder(h, 90);
			const many = await tell(`${m.player}, your trigger word is copper, you will say 'a', ${["b", "c", "d", "e"].map((x) => `20 seconds later you will say '${x}'`).join(", ")}`, "at most 3");
			check("the step past her limit is refused, and why", /at most 3 later steps/.test(many), many || (await helper("net", "8")));
			await tell(`${m.player}, cancel the trigger`, "\\[trigger\\]");
			await pause(1500);
			const long = await tell(`${m.player}, your trigger word is copper, you will say 'a', 1 hour later you will say 'late'`, "at most 30");
			check("a wait past her limit too", /at most 30 minutes/.test(long), long || (await helper("net", "8")));
			await tell(`${m.player}, cancel the trigger`, "\\[trigger\\]");
			await pause(1500);

			step("A chain, started under, and told to stay with her.");
			await plant(m, chain);
			let from = await helper("seq");
			await helper("say", "silver bells");
			check("she says one", !!(await heardHer(m, from, "one")));
			const kept = await tell(`${m.player}, that will stay with you`, "\\[carry\\]");
			check("Helper is told it keeps going", /keeps going after they wake/.test(kept), kept);
			await feel(`${m.player}, wake up`, "You come out of trance");
			check("awake, \"two\" still comes", !!(await heardHer(m, from, "two", 35)));
			check("  and \"three\"", !!(await heardHer(m, from, "three", 35)));
			await pause(BEAT);

			step("The same chain, not kept: waking her ends it.");
			await putUnder(h, 90);
			from = await helper("seq");
			await helper("say", "silver bells");
			check("she says one", !!(await heardHer(m, from, "one")));
			await feel(`${m.player}, wake up`, "You come out of trance");
			check("\"two\" never comes", !(await heardHer(m, from, "two", 30)));
		},
	},
	16: {
		title: "More kinds of phantom touch (section L, v1.46.0)",
		async run({ m, h }) {
			await keepingLook(async () => {
				await newSubject(["arousalControl"]);
				await missy("eval", 'Player.ArousalSettings.Active = "Hybrid"; 1');
				await putUnder(h, 90);
				const told = [];
				for (const [line, want] of [
					["you feel fingers slide inside you", "fingers (slide slowly inside|push into) your"],
					["you feel someone fucking you hard", "fucked hard and fast|rough and relentless"],
					["you feel a cock slide into your ass", "(fills your|inch by inch, your) (ass|butt)"],
					["you feel lips suck your nipples", "your nipples (and suck|is drawn)|your nipples.*suck"],
					["you feel lips suck your neck", "(lips press to|lands on) your neck"],
					["you feel arms around you", "arms wrap around|by arms that"],
					["you feel a hand over your mouth", "over your mouth|over your lips"],
					["you feel a hand on your throat", "your throat"],
					["you feel a hand pat your head", "pats your head|strokes your hair"],
					["you feel hands massage your shoulders", "knead your shoulders|into your shoulders"],
					["you feel teeth nibble your ear", "(nibble at|tease along) your ear"],
				]) {
					await missy("eval", "Player.ArousalSettings.Progress = 10; 1");
					const from = await helper("seq");
					check(`"${line}"`, !!(await feel(`${m.player}, ${line}`, `^\\d+:\\d+ ${m.number} \\[.*(${want})`)), await missy("chat", "2"));
					const room = await helper("waitfrom", String(from), "1", `^${m.number} \\{"Type":"(Action|Emote|Chat)"`);
					if (room) told.push(room);
				}
				check("the room is never told where", !told.some((r) => /nipple|throat|mouth|neck|\bear\b|shoulder|finger/i.test(r)), told);
				// BC rolls dice for how much a touch arouses, sometimes nothing: the best roll here.
				await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.9999; Player.ArousalSettings.Progress = 10; 1");
				await feel(`${m.player}, you feel fingers slide inside you`, "fingers (slide slowly inside|push into) your", 12);
				let arousal = 0; // it climbs over a few seconds, and fades by itself meanwhile
				for (let i = 0; i < 16 && arousal <= 10; i++, await pause(500)) arousal = await missy("eval", "Player.ArousalSettings.Progress");
				await missy("eval", "Math.random = window.__random; 1");
				check("her arousal rises", arousal > 10, arousal);
			});
		},
	},
	17: {
		title: "Keys end the cooldown (section K, v1.45.1)",
		async run({ m, h }) {
			const induce = `/echs induce ${h.target}`;
			const ask = async (want) => (await doThen(() => helper("say", induce), { missy: want }, 8)).missy ?? "";
			try {
				for (const way of ["gives", "accepts"]) {
					step(`${m.player} fights until ${h.player}'s tries are used up.`);
					await newSubject([], "delete s.keyholders;");
					await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.9999; 1");
					// Asked once; another try soon after runs on the same answer.
					for (let i = 0; i < 5; i++) {
						const from = await missy("seq");
						const line = await ask("is attempting to hypnotize you|They try again");
						if (!line) break;
						await pause(800);
						if (/attempting/.test(line)) await missy("say", "/echs fight");
						await missy("waitfrom", String(from), "25", "attempt \\d of \\d");
						await pause(1500);
					}
					await missy("eval", "Math.random = window.__random; 1");
					const no = await tell(induce, "try again later|right now", 8);
					check("Helper has to wait", !!no, await helper("chat", "4"));
					if (way === "gives") {
						step(`${m.player} gives ${h.player} minimal keys.`);
						const told = await typed(`/echs keyholder add ${h.number} minimal`, "clears the wait");
						check("she is told the wait is over", /They can try again now/.test(told), await missy("chat", "4"));
					} else {
						step(`${h.player} asks for the keys, and ${m.player} accepts.`);
						await helper("say", `/echs keyholder request ${m.number} minimal`);
						await pause(BEAT);
						const from = await missy("seq");
						await missy("eval", `[...document.querySelectorAll("button")].find((b) => b.textContent === "Give minimal keys")?.click(); 1`);
						check("the wait is over", !!(await missy("waitfrom", String(from), "8", "clears the wait")), await missy("chat", "4"));
					}
					check("Helper can try again at once", !!(await ask("is attempting to hypnotize you|They try again")));
					await wakeUp();
					await missy("say", `/echs keyholder remove ${h.number}`);
					await pause(1500);
				}
			} finally {
				await missy("eval", "if (window.__random) Math.random = window.__random; 1");
			}
		},
	},
	18: {
		title: "Anonymous: nobody has a name (sections A-C, v1.37.0-1.45.0)",
		async run({ m, h }) {
			const LABEL = "(Someone|A stranger|A figure|A voice|A shadow|A person|A visitor|A passerby)";
			await newSubject(["anonymousControl"]);
			const shown = await missy("eval", `CharacterNickname(ChatRoomCharacter.find((c) => c.MemberNumber === ${h.number}))`);
			const isNamed = (text) => text.includes(shown);
			const box = () => missy("eval", 'document.getElementById("InputChat").placeholder');
			const nameDrawn = async () => (await drawnWords()).some(isNamed);
			try {
				await missy("eval", `ChatRoomSetTarget(${h.number}); 1`);
				await pause(500);
				check(`before: the box and the screen say ${shown}`, isNamed(await box()) && (await nameDrawn()), await box());
				await putUnder(h, 70);
				step(`${h.player}: "${m.player}, you don't know who anyone is".`);
				await helper("say", `${m.player}, you don't know who anyone is`);
				await pause(6500);
				const label = new RegExp(LABEL).exec(await box())?.[0];
				check("the whisper box has a label", !!label && !isNamed(await box()), await box());
				const words = await drawnWords();
				check("no name under Helper", !words.some(isNamed), words.slice(0, 30));
				check("  the same label instead", words.includes(label), words.slice(0, 30));
				check("  and Missy's own name is still there", words.some((w) => w.includes(m.shown)), words.slice(0, 30));
				console.log(`    picture: ${await missy("shot", "test18-anonymous")}`);
				const hello = await feel("hello there", "^\\d+:\\d+ .*hello there");
				check("what Helper says comes from the label", hello.includes(`${label}: hello there`), hello);
				const wave = await feel("*waves slowly", "^\\d+:\\d+ .*waves slowly");
				check("an emote too", !isNamed(wave) && wave.includes(label), wave);
				const ooc = (await doThen(() => helper("eval", `ServerSend("ChatRoomChat", { Type: "Whisper", Content: "(are you ok?)", Target: ${m.number} }); "sent"`), { missy: "^\\d+:\\d+ .*are you ok" })).missy ?? "";
				check("out of character, the real name", isNamed(ooc), ooc);
				const from = await missy("seq");
				await missy("eval", `InformationSheetLoadCharacter(ChatRoomCharacter.find((c) => c.MemberNumber === ${h.number})); 1`);
				check("their profile doesn't open", !!(await missy("waitfrom", String(from), "5", "They are just someone")) && (await missy("status")).screen === "ChatRoom");
				await pause(BEAT);
				step(`${h.player}: "${m.player}, you know who everyone is again".`);
				await helper("say", `${m.player}, you know who everyone is again`);
				await pause(6500);
				check("the name is back, under Helper and in the box", (await nameDrawn()) && isNamed(await box()), await box());
				step("On again, and then Missy's safeword.");
				await helper("say", `${m.player}, you don't know who anyone is`);
				await pause(6500);
				check("on", !isNamed(await box()), await box());
			} finally {
				await missy("eval", "ChatRoomSetTarget(-1); 1");
				await wakeUp();
			}
			check("the safeword brings every name back", await nameDrawn());
		},
	},
	19: {
		title: '"Choke yourself", and being told to name a part (section V, v1.56.2)',
		async run({ m, h }) {
			await keepingLook(async () => {
				await newSubject(["compelActivity"]);
				await putUnder(h, 80);
				step(`${h.player}: "${m.player}, choke yourself".`);
				let from = await helper("seq");
				await helper("say", `${m.player}, choke yourself`);
				const did = await helper("waitfrom", String(from), "15", `^${m.number} \\{.*ItemNeck-Choke`);
				check("the room sees her do it, to her own neck", !!did, await helper("chat", "4"));
				for (const [line, part] of [["spank yourself", "spank your butt"], ["tickle yourself", "tickle your feet"]]) {
					step(`${h.player}: "${m.player}, ${line}".`);
					from = await helper("seq");
					const got = await tell(`${m.player}, ${line}`, "\\[command\\] ");
					check(`Helper is told to say "${part}"`, got.includes(`${m.shown}, ${part}`) || got.includes(`${m.player}, ${part}`), got);
					check("  and she does nothing", !(await helper("waitfrom", String(from), "2", `^${m.number} \\{"Type":"Activity"`)));
				}
				step(`${h.player}: "${m.player}, spank your butt".`);
				from = await helper("seq");
				await helper("say", `${m.player}, spank your butt`);
				check("the line it suggests works", !!(await helper("waitfrom", String(from), "15", `^${m.number} \\{.*ItemButt-Spank`)), await helper("chat", "4"));
			});
		},
	},
	20: {
		title: "Stay in the Room (v1.36.0)",
		async run({ m, h }) {
			const canLeave = () => missy("eval", "ChatRoomCanLeave()");
			await newSubject(["stayControl"]);
			await putUnder(h, 70);
			check("under, but still able to leave", await canLeave());
			step(`${h.player}: "${m.player}, you cannot leave this room".`);
			await helper("say", `${m.player}, you cannot leave this room`);
			let held = false;
			for (let i = 0; i < 24 && !held; i++, await pause(500)) held = !(await canLeave());
			check("BC's Leave is blocked", held);
			const from = await missy("seq");
			await missy("eval", "ChatRoomAttemptLeave(); 1");
			const told = await missy("waitfrom", String(from), "5", "there is no door");
			check("she tries the button: told there is no door", !!told);
			await pause(1500);
			check("  and she is still in the room", (await missy("status")).screen === "ChatRoom");
			await pause(BEAT);
			step(`${h.player}: "${m.player}, you can leave the room".`);
			await helper("say", `${m.player}, you can leave the room`);
			let free = false;
			for (let i = 0; i < 24 && !free; i++, await pause(500)) free = await canLeave();
			check("she can leave again", free);
			step("Held again, and then Missy's safeword.");
			await feel(`${m.player}, you cannot leave this room`, "door");
			check("held", !(await canLeave()));
			await wakeUp();
			check("after the safeword she can leave", await canLeave());
		},
	},
	21: {
		title: '"You cannot touch others" (v1.44.0)',
		async run({ m, h }) {
			// She strokes someone's arm, as if clicked. Helper's side says whether it happened.
			const strokes = async (number) => {
				const from = await helper("seq");
				const ran = await missy("eval", `(() => { const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${number});
					const a = ActivityAllowedForGroup(C, "ItemArms").find((a) => a.Activity.Name === "Caress"); if (!a) return "BC does not allow it";
					ActivityRun(Player, C, AssetGroupGet("Female3DCG", "ItemArms"), a); return "ran"; })()`);
				if (ran !== "ran") throw new Error(`stroking ${number}: ${ran}`);
				return !!(await helper("waitfrom", String(from), "4", `^${m.number} \\{.*ItemArms-Caress`));
			};
			await newSubject(["selfTouchControl"]);
			step("Before: Missy strokes Helper's arm.");
			check("it happens", await strokes(h.number));
			await putUnder(h, 70);
			await helper("say", `${m.player}, you can move`); // the trance's own stillness blocks touching too
			await pause(6000);
			step(`${h.player}: "${m.player}, you cannot touch others".`);
			await helper("say", `${m.player}, you cannot touch others`);
			await pause(6500);
			check("Helper's arm: refused", !(await strokes(h.number)));
			check("her own arm: still allowed", await strokes(m.number));
			await pause(BEAT);
			step("The safeword.");
			await wakeUp();
			check("she can touch Helper again", await strokes(h.number));
		},
	},
	22: {
		title: "Compulsions about clothes (v1.18.0)",
		async run({ m, h }) {
			const dress = (bot, asset) => bot("eval", `(() => { const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${m.number});
				${asset ? `InventoryWear(C, "${asset}", "Cloth", "#ff0000")` : 'InventoryRemove(C, "Cloth")'}; CharacterRefresh(C, false); ChatRoomCharacterUpdate(C); return "sent"; })()`);
			await keepingLook(async () => {
				await newSubject(["triggerControl", "forcedSpeech"]);
				await dress(missy, "TShirt1");
				await putUnder(h, 90);
				step("Planted: whenever anyone takes her top off, she says something.");
				await plant(m, "whenever anyone takes your top off, you will say 'my poor top'");
				await feel(`${m.player}, wake up`, "You come out of trance");
				await pause(BEAT);
				step("Her shoes come off.");
				let from = await helper("seq");
				await missy("eval", 'InventoryRemove(Player, "Shoes"); CharacterRefresh(Player, false); ChatRoomCharacterUpdate(Player); 1');
				check("nothing", !(await heardHer(m, from, "my poor top", 6)));
				step(`${h.player} takes her top off.`);
				from = await helper("seq");
				await dress(helper, "");
				check("she says it", !!(await heardHer(m, from, "my poor top", 15)), await helper("chat", "4"));
				await pause(BEAT);
				step("The top goes back on.");
				from = await helper("seq");
				await dress(helper, "TShirt1");
				check("nothing", !(await heardHer(m, from, "my poor top", 6)));
			});
		},
	},
	23: {
		title: "Ropes only she sees, and making them feel real (v1.21.0-1.22.0)",
		async run({ m, h }) {
			const bound = () => missy("eval", 'Player.HasEffect("Block")');
			await keepingLook(async () => {
				await missy("eval", 'InventoryRemove(Player, "ItemArms"); ChatRoomCharacterUpdate(Player); 1');
				await newSubject(["illusionControl", "movementRestriction", "postureControl", "speechRestriction"]);
				await putUnder(h, 90);
				step(`${h.player}: "${m.player}, your wrists are bound in rope".`);
				const hint = await tell(`${m.player}, your wrists are bound in rope`, "\\[suggestion\\] ");
				check("Helper is told it doesn't hold her yet", /doesn't hold them.*the ropes feel real/.test(hint), hint);
				check("  and it doesn't", !(await bound()));
				check("  and the room sees nothing on her arms", !(await helper("look")).find((c) => c.number === m.number).items.ItemArms);
				await pause(4000); // BC loads the rope's pictures
				console.log(`    picture: ${await missy("shot", "test23-ropes")}`);
				step(`${h.player}: "${m.player}, the ropes feel real".`);
				const real = await tell(`${m.player}, the ropes feel real`, "It feels real to them|can't hold");
				check("now her hands are useless", await bound(), real);
				check("  the room still sees no rope", !(await helper("look")).find((c) => c.number === m.number).items.ItemArms);
				await pause(BEAT);
				step(`${h.player}: "${m.player}, the ropes are gone".`);
				await helper("say", `${m.player}, the ropes are gone`);
				let off = false;
				for (let i = 0; i < 24 && !off; i++, await pause(500)) off = !(await bound());
				check("her hands are free", off);
				step("Rope and a gag, real: then only the gag goes (v1.66.0).");
				await tell(`${m.player}, you see yourself cuffed and gagged`, "\\[suggestion\\] ");
				await tell(`${m.player}, they feel real`, "It feels real to them|can't hold");
				const gagged = () => missy("eval", 'Player.HasEffect("BlockMouth")');
				check("gagged and cuffed", (await gagged()) && (await bound()));
				await helper("say", `${m.player}, the gag is gone`);
				let free = false;
				for (let i = 0; i < 24 && !free; i++, await pause(500)) free = !(await gagged());
				check("the gag alone is gone", free && (await bound()));
				await helper("say", `${m.player}, the handcuffs are gone`);
				for (let i = 0; i < 24 && (await bound()); i++) await pause(500);
				check("then the cuffs, by another word", !(await bound()));
				step("Again, and then the safeword.");
				await tell(`${m.player}, your wrists are bound in rope`, "\\[suggestion\\] ");
				await tell(`${m.player}, the ropes feel real`, "It feels real to them|can't hold");
				check("held", await bound());
				await wakeUp();
				check("the safeword frees her", !(await bound()));
			});
		},
	},
	24: {
		title: "A miss, another try, out of tries, and refused: what Helper is told (v1.57.0)",
		async run({ m, h }) {
			await newSubject();
			await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.9999; 1");
			try {
				step(`${h.player} tries. ${m.player} fights it off.`);
				const asked = await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "is attempting to hypnotize you" });
				check("Missy is asked", !!asked.missy);
				await pause(800);
				const first = await doThen(() => missy("say", "/echs fight"), { helper: "Attempt 1 of 2" }, 25);
				check("Helper is told it missed, and can try again", /You can try again/.test(first.helper ?? ""), await helper("chat", "4"));
				await openPopup(helper);
				await popTab(helper, "People");
				check("the People tab says so too", await popShows(helper, /missed: you can try again/));
				step(`${h.player}: /echs Retry, with a capital (v1.65.2). She fights that off as well.`);
				const second = await doThen(() => helper("say", "/echs Retry"), { missy: "They try again", helper: "attempt 2 of 2" }, 25);
				check("she isn't asked twice: the same answer stands", !!second.missy, await missy("chat", "4"));
				check("Helper is told she is out of reach for a while", /out of reach/.test(second.helper ?? ""), await helper("chat", "4"));
				await pause(1000);
				check("the People tab counts the minutes", await popShows(helper, /resting: (9|10) min/));
				const no = await tell(`/echs induce ${h.target}`, "right now", 8);
				check("a third try is refused, with the time left", /not yet.*about (9|10) more minutes/i.test(no), no || (await helper("chat", "4")));
			} finally {
				await missy("eval", "Math.random = window.__random; 1");
			}
			step("Missy's safeword ends the wait.");
			await wakeUp();
			check("Helper can try again", !!(await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "is attempting to hypnotize you" }, 8)).missy);
			await missy("say", "/echs Safeword");
			check("/echs Safeword, with a capital, frees her too", /session: Idle/.test(await typed("/echs session", "session: ")));
			await wakeUp();
		},
	},
	25: {
		title: "Every other way under: toy mode, her trust, a drop trigger; and a reload keeps her under (v1.57.0)",
		async run({ m, h }) {
			const under = async () => /session: Hypnotized/.test(await typed("/echs session", "session: "));
			step("Toy mode for everyone: no box, and it always takes.");
			await newSubject([], 's.toyMode = true; s.toyScope = "everyone"; s.deepestTier = "deep";');
			// Toy mode turns people away while she is away (no key or click for 10 minutes): she is at the keyboard.
			await missy("eval", "window.dispatchEvent(new KeyboardEvent('keydown')); 1");
			const toy = await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "You are theirs", helper: "slips|goes|under|eyes" }, 20);
			check("she goes under without being asked", /toy mode/.test(toy.missy ?? ""), await missy("chat", "5"));
			check("  and is under", await under());
			await wakeUp();
			step(`Missy gives ${h.player} her trust.`);
			await newSubject();
			check("she is told what it does", !!(await typed(`/echs trust ${h.number}`, "you will go along with it without being asked")), await missy("chat", "3"));
			await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.0001; 1");
			const trust = await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "You told them you trust them" });
			check("no box this time", !!trust.missy, await missy("chat", "4"));
			check("  and she goes under", !!(await missy("waitfrom", String(trust.from.missy), "20", "You slip under")));
			await missy("eval", "Math.random = window.__random; 1");
			await wakeUp();
			step(`${h.player} plants a trigger that drops her.`);
			await newSubject(["triggerControl", "postureControl"], 's.dropTriggers = "unlimited";');
			await putUnder(h, 90);
			await plant(m, "your trigger word is falling star", "you will drop into trance");
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(BEAT);
			const drop = await feel("falling star", "You drop straight under");
			check("the word alone puts her under", !!drop, await missy("chat", "5"));
			check("  with Helper, who can command her", (await helper("say", `${m.player}, kneel`)) === "sent" && (await poseIs(m.number, /Kneel/)).ok);
			step("Missy reloads the page, still under.");
			await pause(6000); // it is saved every 5 seconds
			await missy("reload");
			await pause(7000);
			check("she is still under", await under(), await missy("chat", "8"));
			check("Helper can still wake her", !!(await feel(`${m.player}, wake up`, "You come out of trance")), await missy("chat", "5"));
			await wakeUp();
		},
	},
	26: {
		title: "The Access tab, by clicking: keys, her settings, a two-click button, blocking (v1.57.0)",
		async run({ m, h }) {
			/** Clicks a button in the row that names `who`, inside the group `group`. */
			const rowClick = async (bot, group, who, words) => {
				const hit = await inPopup(bot, `const heads = [...pop.querySelectorAll(".echs-pop-group")];
					const head = heads.find((b) => b.textContent.includes(${JSON.stringify(group)}));
					const row = [...(head?.nextElementSibling?.querySelectorAll(".echs-pop-entry") ?? [])].find((r) => r.querySelector(".echs-pop-person")?.textContent.startsWith(${JSON.stringify(who)}));
					const b = [...(row?.querySelectorAll("button") ?? [])].find((b) => ${words}.test(b.textContent)); b?.click(); return b?.textContent ?? null`);
				await pause(500);
				return hit;
			};
			const typedLine = () => missy("eval", 'document.getElementById("InputChat").value');
			const status = (bot) => inPopup(bot, 'return pop.querySelector(".echs-pop-status").textContent');
			const helperSees = (re, seconds = 12) => popShows(helper, re, seconds);
			await newSubject(["postureControl"], "delete s.access; delete s.keyLock; delete s.keysLock;");
			step(`Missy clicks "full" beside ${h.shown}, under Your keyholders, and sends what it typed.`);
			await openPopup(missy);
			await popTab(missy, "Access");
			check("the button is there", !!(await rowClick(missy, "Your keyholders", h.shown, /^full$/)), await popText(missy));
			const give = await typedLine();
			check("it types the command, and does nothing yet", /^\/echs keyholder add .+ full$/.test(give) && !(await savedSettings()).keyholders?.length, give);
			check("sent, Helper is her keyholder", !!(await typed(give, "is your keyholder")), await missy("chat", "4"));
			step("Helper's Access tab shows her settings.");
			await helper("reload"); // groups an earlier test opened stay open until the page reloads
			await pause(4000);
			await openPopup(helper);
			await popTab(helper, "Access");
			check("they arrive", await helperSees(/[☑☐] /));
			check("  in groups, folded", await helperSees(/\+ Body: 1 of 6/), await popText(helper));
			await popClick(helper, /^\+ Body/);
			await popClick(helper, /^\+ Voice & senses/);
			const ticked = async () => Object.values((await savedSettings()).features).filter(Boolean).length;
			const tickedBefore = await ticked();
			const label = await popClick(helper, /^☐ .*(wardrobe|move|movement|speech|speak)/i);
			check("Helper clicks a box that is off", !!label, await popText(helper));
			const name = (label ?? "").slice(2);
			check("  and it comes on", await helperSees(new RegExp(`☑ ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)));
			check("  in Missy's own settings too, that one and no other", (await ticked()) === tickedBefore + 1, { before: tickedBefore, now: await ticked() });
			check("the status line says so", !/Asked/.test((await status(helper)) ?? "Asked"), await status(helper));
			step("Helper asks to lock her settings. She accepts.");
			await popClick(helper, /^lock their settings$/);
			await pause(1500);
			await missy("eval", `[...document.querySelectorAll("button")].find((b) => b.textContent === "Lock my settings")?.click(); 1`);
			check("Helper's button changes to unlock", await helperSees(/unlock their settings/), await helper("chat", "3"));
			step("Unlocking takes two clicks, close together.");
			await popClick(helper, /^unlock their settings$/);
			check("one click only arms it", await helperSees(/click again to unlock/, 3));
			await pause(5500);
			await popClick(helper, /unlock( their settings)?$/);
			check("too late: the next click only arms it again", await helperSees(/click again to unlock/, 3));
			await popClick(helper, /^click again to unlock$/);
			check("two in time: unlocked", await helperSees(/(^|\n)lock their settings/i), await helper("chat", "3"));
			step("Missy takes the keys back, then blocks Helper, by clicking.");
			await rowClick(missy, "Your keyholders", h.shown, /^Take keys back$/);
			const take = await typedLine();
			check("taken back", !!(await typed(take, "Removed\\. They can no longer")), { take, chat: await missy("chat", "3") });
			await rowClick(missy, "Who can hypnotize you", h.shown, /^Blocked$/);
			const block = await typedLine();
			check("blocked", !!(await typed(block, "is now Blocked")), { block, chat: await missy("chat", "3") });
			const no = await tell(`/echs induce ${h.target}`, "right now", 8);
			check("Helper is only told she isn't open to it", /aren't open to hypnosis/.test(no), no || (await helper("chat", "3")));
			await rowClick(missy, "Who can hypnotize you", h.shown, /^Normal$/);
			check("back to Normal", !!(await typed(await typedLine(), "is now Normal")), await missy("chat", "3"));
		},
	},
	27: {
		title: "Sinking deeper, fighting back up, and the odds she is shown (v1.57.0)",
		async run({ m, h }) {
			const depth = async () => Number(/depth=(\d+)/.exec(await typed("/echs session", "session: "))?.[1]);
			const dice = (n) => missy("eval", n === null ? "Math.random = window.__random; 1" : `window.__random ??= Math.random; Math.random = () => ${n}; 1`);
			await newSubject(["postureControl"], 's.deepestTier = "deep"; delete s.drugs;');
			await putUnder(h, 30);
			try {
				step("Missy asks for her odds.");
				// A stranger, no skill, no arousal: 40, less 30% of how deep she is.
				const line = await typed(`/echs chance ${h.number}`, "deepening now");
				check("her odds say 31%, 15 to 25 deeper", /31%, 15–25 deeper/.test(line), line);
				step(`${h.player}: "${m.player}, sink deeper", with her dice loaded so it takes.`);
				await dice(0.0001);
				const took = await tell(`${m.player}, sink deeper`, "\\[deepen\\] ");
				check("it takes", /It takes/.test(took), took);
				check("  the least the odds said: 30 to 45", (await depth()) === 45, await depth());
				await dice(null);
				const soon = await tell(`${m.player}, sink deeper`, "\\[deepen\\] ");
				check("not again at once", /still settling/.test(soon), soon);
				step("Missy fights, with her dice loaded so she wins.");
				await dice(0.0001);
				const up = await doThen(() => missy("say", "/echs fight"), { helper: "\\[deepen\\] .*(push|fight)" });
				check("Helper is told she pushed back up", /push back up/.test(up.helper ?? ""), await helper("chat", "4"));
				check("  10 up: 45 to 35", (await depth()) === 35, await depth());
				check("once a minute", !!(await typed("/echs fight", "still gathering yourself")), await missy("chat", "3"));
				step("A minute later, Helper asks again without having had her do anything.");
				await pause(62_000);
				const bare = await tell(`${m.player}, sink deeper`, "\\[deepen\\] ");
				check("a suggestion has to land first", /suggestion to follow first/.test(bare), bare);
			} finally {
				await dice(null);
			}
			await wakeUp();
		},
	},
	28: {
		title: "Being checked on: stay, then wake gently (v1.2.0, v1.38.0). Her long clocks run fast",
		async run({ m, h }) {
			await newSubject(["postureControl"]);
			// Half an hour becomes 6 seconds, and the steps of a gentle wake 5. Her answer still has its minute.
			await missy("eval", `window.__clock ??= window.setTimeout; window.setTimeout = (fn, ms, ...a) => window.__clock(fn, ms > 20 * 60000 && ms < 80 * 60000 ? 6000 : ms === 90000 ? 5000 : ms, ...a); 1`);
			try {
				let from = await seqs();
				await putUnder(h, 30);
				const asked = (bot, seq) => bot("waitfrom", String(seq), "20", bot === missy ? "Still OK\\?" : "Checking in on them");
				step("Her time is up.");
				check("she is asked whether she is still OK", !!(await asked(missy, from.missy)), await missy("chat", "4"));
				check("  and Helper is told", !!(await asked(helper, from.helper)), await helper("chat", "4"));
				console.log(`    picture: ${await missy("shot", "test28-asked")}`);
				from = await seqs();
				const stay = await doThen(() => missy("say", "/echs stay"), { missy: "sink back into the calm", helper: "chose to stay under" });
				check("she stays, and Helper is told", !!stay.missy && !!stay.helper, stay);
				step("Asked again. This time she wakes gently.");
				check("asked again", !!(await asked(missy, from.missy)));
				const gentle = await doThen(() => missy("say", "/echs gentle"), { helper: "chose to wake slowly" });
				check("Helper is told she is drifting up", !!gentle.helper, await helper("chat", "4"));
				check("still under on the way up: she kneels", (await helper("say", `${m.player}, kneel`)) === "sent" && (await poseIs(m.number, /Kneel/)).ok);
				check("then awake, and both know it", !!(await missy("waitfrom", String(gentle.from.missy), "20", "You come out of trance")) && !!(await helper("waitfrom", String(gentle.from.helper), "5", "drifted all the way up")), await missy("chat", "4"));
			} finally {
				await missy("eval", "if (window.__clock) window.setTimeout = window.__clock; 1");
			}
			await wakeUp();
		},
	},
	29: {
		title: "Trigger sets: record one, plant it, teach it (v1.26.0-1.28.0)",
		async run({ m, h }) {
			const SET = "Playbot test";
			const sets = async () => {
				await openPopup(helper);
				await popTab(helper, "Sets");
			};
			const setClick = async (words) => {
				const hit = await inPopup(helper, `const row = [...pop.querySelectorAll(".echs-pop-entry")].find((r) => r.textContent.includes(${JSON.stringify(SET)}));
					const b = [...(row?.querySelectorAll("button") ?? [])].find((b) => ${words}.test(b.textContent)); b?.click(); return b?.textContent ?? null`);
				await pause(700);
				return hit;
			};
			const forget = async () => {
				await sets();
				if (await setClick(/^forget$/)) await setClick(/click again/);
			};
			await newSubject(["triggerControl", "postureControl"], "delete s.triggerSets; delete s.triggerSetMode;");
			await putUnder(h, 90);
			await forget(); // one a broken run left behind
			try {
				step(`${h.player} records a set while planting in ${m.player}.`);
				await helper("eval", `(() => { const i = document.querySelector('#echs-popup input[placeholder="new set name"]'); i.value = ${JSON.stringify(SET)}; i.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
				check("recording starts", !!(await popClick(helper, /^record from/)) && (await popShows(helper, /Recording "/)));
				await plant(m, "your trigger word is glass harbor", "kneel");
				check("the trigger is kept", await popShows(helper, /1 kept so far/));
				await popClick(helper, /^stop and save$/);
				check("the set is saved", await popShows(helper, /Playbot test · 1 trigger/));
				await tell(`${m.player}, forget the trigger glass harbor`, "\\[trigger\\] ");
				step("Helper plants the set. Missy agrees.");
				const from = await helper("seq");
				await setClick(/^plant in/);
				await pause(1500);
				const boxes = () => missy("eval", `[...document.querySelectorAll("button")].filter((b) => b.offsetParent && !b.closest("#echs-popup") && !b.closest("#echs-popup-launcher")).map((b) => b.textContent.trim()).filter(Boolean)`);
				const press = (words) => missy("eval", `(() => { const b = [...document.querySelectorAll("button")].find((b) => b.offsetParent && !b.closest("#echs-popup") && ${words}.test(b.textContent.trim())); b?.click(); return b?.textContent ?? null; })()`);
				check("she is asked", !!(await press(/^(accept|allow|let|yes|plant)/i)), await boxes());
				const done = await helper("waitfrom", String(from), "45", "planted in .*took");
				check("it takes", /1 of 1 trigger took/.test(done ?? ""), done ?? (await helper("chat", "6")));
				step("Awake, the word works.");
				await feel(`${m.player}, wake up`, "You come out of trance");
				await pause(BEAT);
				await helper("say", "glass harbor");
				const down = await poseIs(m.number, /Kneel/);
				check("she kneels", down.ok, down.pose);
				step("Helper teaches her the set.");
				await sets();
				await setClick(/^teach…$/);
				const taught = await seqs();
				await setClick(/^teach (?!: pick)/);
				await pause(1500);
				check("she is offered it", !!(await press(/^Learn it$/)), await boxes());
				check("she learns it, and Helper is told", !!(await missy("waitfrom", String(taught.missy), "8", "You learned")) && !!(await helper("waitfrom", String(taught.helper), "8", "learned it")), await helper("chat", "4"));
			} finally {
				await forget();
			}
			check("Helper's set is gone again", !(await popText(helper)).includes(`${SET} ·`));
		},
	},
	30: {
		title: "Asking what is planted in her (trigger discovery, v1.30.0)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "postureControl"], "delete s.triggerProbe;");
			await putUnder(h, 90);
			await plant(m, "your trigger word is copper lantern", "kneel");
			const ask = `${m.player}, what has been planted in you?`;
			step(`Only ${h.player}'s own trigger is in her.`);
			const own = await tell(ask, "Nothing is planted|besides yours|settling");
			check("that isn't news to Helper", /Nothing is planted in .* besides what you planted/.test(own), own);
			step("One someone else planted, asked again in a new trance, with her dice loaded so everything surfaces.");
			await wakeUp();
			await setUp(`for (const t of s.triggers) { t.installedBy = 999999; t.installedByName = "Somebody"; }`);
			await putUnder(h, 95);
			await missy("eval", "window.__random ??= Math.random; Math.random = () => 0.0001; 1");
			try {
				const from = await helper("seq");
				const found = await tell(ask, "besides yours");
				check("Helper is told there is one", /1 trigger is planted in .* besides yours. What surfaces/.test(found), found || (await helper("chat", "4")));
				const what = await helper("waitfrom", String(from), "5", "•");
				check("  and what it is", /copper lantern/.test(what ?? "") && /kneel/i.test(what ?? ""), what);
			} finally {
				await missy("eval", "Math.random = window.__random; 1");
			}
			const again = await tell(ask, "still settling");
			check("not again for 10 minutes", /still settling from the last search/.test(again), again);
			await wakeUp();
		},
	},
	31: {
		title: "The settings screen: every tab opens, and Planted, Sets, Depth and Stats answer clicks (v1.58.0)",
		async run({ m, h }) {
			const TABS = ["Permissions", "Inductions", "Trance Defaults", "Awareness", "Triggers", "Planted", "Sets", "Depth", "Stats", "General"];
			const tab = async (name) => {
				await missy("click", "340", String(221 + 72 * TABS.indexOf(name)));
				await pause(700);
			};
			const there = (id) => missy("eval", `!!document.getElementById("HypnosisAddon${id}")`);
			const mine = () => missy("eval", '[...document.querySelectorAll("[id^=HypnosisAddon]")].map((e) => e.id)');
			const errors = () => missy("eval", "window.__settingsErrors ?? []");
			await newSubject(["triggerControl", "postureControl"], `s.trust = [{ memberId: ${h.number}, memberName: ${JSON.stringify(h.player)}, interactions: 60 }]; delete s.access; s.depthGates = {};
				s.triggerSets = [{ name: "Playbot set", triggers: [{ label: '"glass harbor"', lines: ["your trigger word is glass harbor", "kneel", "remember trigger"] }], madeAt: Date.now() }];`);
			await putUnder(h, 90);
			await plant(m, "your trigger word is copper lantern", "kneel");
			await wakeUp();
			await missy("eval", 'window.__settingsErrors = []; window.addEventListener("error", (e) => window.__settingsErrors.push(e.message)); 1');
			if (!(await missy("eval", '!!document.querySelector(".echs-pop-gear")?.offsetParent'))) await missy("press", "#echs-popup-launcher");
			await missy("press", ".echs-pop-gear");
			await pause(2500);
			step("Missy opens every tab in turn.");
			for (const name of TABS) {
				await tab(name);
				await missy("shot", `test31-${name.toLowerCase().replace(" ", "-")}`);
			}
			check("nothing went wrong drawing them", !(await errors()).length, await errors());
			console.log("    pictures: shots/missy-test31-*.png");
			step("Hard limits, beside Find on Permissions (v1.66.1).");
			await tab("Permissions");
			await missy("click", "1610", "384");
			await pause(700);
			console.log(`    picture: ${await missy("shot", "test31-hard-limits")}`);
			check("the button opens the window", await missy("eval", '!!document.getElementById("echs-hard-limits")'));
			await missy("eval", `[...document.querySelectorAll("#echs-hard-limits button")].find((b) => b.textContent === "Done")?.click(); 1`);
			await pause(500);
			check("  and Done closes it", !(await missy("eval", '!!document.getElementById("echs-hard-limits")')));
			step("Each tab's boxes go when it does.");
			await tab("Stats");
			check("Stats has its search and its dropdown", (await there("TrustSearch")) && (await there("DecayRate")), await mine());
			await tab("Awareness");
			check("  gone on a tab with none", !(await mine()).length, await mine());
			step("Stats: Toy for Helper, then Normal.");
			await tab("Stats");
			await missy("click", "1588", "376");
			await pause(500);
			check("Helper has toy access", /"toy"/.test(JSON.stringify((await savedSettings()).access ?? [])), (await savedSettings()).access);
			await missy("click", "1510", "376");
			await pause(500);
			check("  and then not", !/"toy"/.test(JSON.stringify((await savedSettings()).access ?? [])), (await savedSettings()).access);
			step("Depth: the first row's +5.");
			const gates = async () => (await savedSettings()).depthGates ?? {};
			await tab("Depth");
			await missy("click", "1268", "302");
			await pause(500);
			check("one depth changed", Object.keys(await gates()).length === 1, await gates());
			step("Sets: its lines, and a new name.");
			await tab("Sets");
			await missy("click", "1509", "319");
			await pause(700);
			check("the name box is there", await there("SetRename"), await mine());
			await missy("eval", 'document.getElementById("HypnosisAddonSetRename").value = "Renamed set"; 1');
			await missy("click", "1335", "800");
			await pause(500);
			check("renamed", (await savedSettings()).triggerSets?.[0]?.name === "Renamed set", (await savedSettings()).triggerSets);
			step("Planted: Details, Back, Forget.");
			await tab("Planted");
			await missy("click", "1509", "319");
			await pause(500);
			await missy("click", "615", "800");
			await pause(500);
			await missy("click", "1675", "319");
			await pause(500);
			check("the trigger is forgotten", !(await savedSettings()).triggers.length, (await savedSettings()).triggers);
			check("nothing went wrong", !(await errors()).length, await errors());
			await backToRoom();
		},
	},
	32: {
		title: "Permission groups: fold, count, tick all, undo, search; and from Helper's keys (v1.59.0)",
		async run({ h }) {
			// The list starts at y 430 with everything folded; a group every 78.
			const BODY = 462, VOICE = 540, TOUCH = 618, BOX = 572, NAME = 800;
			const click = async (x, y) => {
				await missy("click", String(x), String(y));
				await pause(500);
			};
			const on = async (...keys) => { const f = (await savedSettings()).features; return keys.filter((k) => f[k]); };
			const TOUCHES = ["selfTouchControl", "compelActivity", "compelTouchOthers", "arousalControl"];
			const shot = (name) => missy("shot", `test32-${name}`);
			await newSubject(["postureControl", "selfTouchControl"], `delete s.access; delete s.keyLock; delete s.keysLock;`);
			// By the command, not into the settings: it is what tells Helper they hold keys.
			await missy("say", `/echs keyholder add ${h.number} full`);
			await pause(1000);
			if (!(await missy("eval", '!!document.querySelector(".echs-pop-gear")?.offsetParent'))) await missy("press", "#echs-popup-launcher");
			await missy("press", ".echs-pop-gear");
			await pause(2500);
			await shot("folded");
			step("Missy opens a group, and folds it.");
			await click(NAME, BODY);
			await shot("open");
			await click(NAME, BODY);
			step("The partly ticked group: one click unticks it, Undo brings it back.");
			await click(BOX, TOUCH);
			check("unticked", !(await on(...TOUCHES)).length, await on(...TOUCHES));
			await shot("undo");
			await click(1650, TOUCH);
			check("Undo: just the one that was on", (await on(...TOUCHES)).join() === "selfTouchControl", await on(...TOUCHES));
			step("Ticking them all asks first.");
			await click(BOX, TOUCH);
			await click(BOX, TOUCH);
			await shot("ask");
			check("nothing ticked while it asks", !(await on(...TOUCHES)).length, await on(...TOUCHES));
			await click(690, 832);
			check("Allow all: all four", (await on(...TOUCHES)).length === 4, await on(...TOUCHES));
			check("  and nothing else", (await on("postureControl", "movementRestriction", "speechRestriction", "illusionControl")).join() === "postureControl");
			step("The search opens the group that matches.");
			await missy("eval", 'const e = document.getElementById("HypnosisAddonPermissionSearch"); e.value = "illusions"; e.dispatchEvent(new Event("input")); 1');
			await pause(500);
			await shot("search");
			await missy("eval", 'const e = document.getElementById("HypnosisAddonPermissionSearch"); e.value = "touch"; e.dispatchEvent(new Event("input")); 1');
			await pause(500);
			await click(1120, 384);
			await shot("next");
			await backToRoom();
			step("Helper, with full keys, switches the whole group off.");
			await helper("reload"); // groups an earlier test opened stay open until the page reloads
			await pause(4000);
			await openPopup(helper);
			await popTab(helper, "Access");
			check("the groups arrive with counts", await popShows(helper, /\+ Touch & arousal: 4 of 4/, 12), await popText(helper));
			await popClick(helper, /^\+ Touch & arousal/);
			await popClick(helper, /^all off$/);
			check("one click only asks", (await on(...TOUCHES)).length === 4);
			await popClick(helper, /^click again: all off$/);
			check("the second does it", await popShows(helper, /Touch & arousal: 0 of 4/, 12), await popText(helper));
			check("  in Missy's settings too", !(await on(...TOUCHES)).length, await on(...TOUCHES));
		},
	},
	33: {
		title: "Lasting effects are for: one depth, and who may plant, carry and give illusions (v1.60.0)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "illusionControl", "carryForward", "movementRestriction", "postureControl"], 'delete s.lastingFor; delete s.access; s.deepestTier = "blank";');
			step(`${h.player} is not her friend. Under, as deep as it goes.`);
			await putUnder(h, 90);
			const no = await tell(`${m.player}, your trigger word is silver bells`, "\\[trigger\\] ");
			check("no trigger, and it says why", /Refused.*Lasting effects are for/.test(no) && !/Take them deeper/.test(no), no);
			const blind = await tell(`${m.player}, you see yourself naked`, "\\[suggestion\\] Refused");
			check("no illusion either", /Lasting effects are for/.test(blind), blind);
			await openPopup(helper);
			await popTab(helper, "Suggestions");
			await missy("shot", "test33-refused");
			await helper("shot", "test33-popup");
			await wakeUp();
			step("Missy's setting is now everyone but her blacklist.");
			await newSubject(["triggerControl", "postureControl"], 's.lastingFor = "notblack"; s.deepestTier = "blank";');
			check("saved by name", (await savedSettings()).lastingFor === "notblack", (await savedSettings()).lastingFor);
			step("At 50, then deeper: the same depth now counts.");
			await putUnder(h, 50);
			const shallow = await tell(`${m.player}, your trigger word is silver bells`, "\\[trigger\\] ");
			check("at 50: take her deeper", /needs 60.*Take them deeper first/.test(shallow), shallow);
			await wakeUp();
			await putUnder(h, 65);
			await plant(m, "your trigger word is silver bells", "kneel");
			const t = (await savedSettings()).triggers[0];
			check("at 65: planted at that depth, with the usual fading", t?.plantedDepth === 65 && t?.plantedChemical === false, t);
			await wakeUp();
		},
	},
	34: {
		title: "Lines that are not orders, clothes by name, counted and stopped touches (section AD, v1.65.0)",
		async run({ m, h }) {
			await keepingLook(async () => {
				await newSubject(["compelActivity", "undressControl", "arousalControl", "selfTouchControl"]);
				await missy("eval", `Player.ArousalSettings.Active = "Hybrid"; for (const g of ["ClothOuter", "Cloth", "Bra", "Shoes", "ItemArms"]) InventoryRemove(Player, g); InventoryWear(Player, "TShirt1", "Cloth", "#ff0000"); InventoryWear(Player, "Panties1", "Panties"); InventoryWear(Player, "Shoes1", "Shoes"); CharacterRefresh(Player, false); ChatRoomCharacterUpdate(Player); 1`);
				await putUnder(h, 90);
				const acts = `^${m.number} \\{"Type":"Activity"`;
				for (const line of ["feel your arms getting heavy", "I kiss your neck", "do not strip", "you feel your heart pounding"]) {
					step(`${h.player}: "${m.player}, ${line}".`);
					const from = await helper("seq");
					await helper("say", `${m.player}, ${line}`);
					check("she does nothing", !(await helper("waitfrom", String(from), "7", acts)));
				}
				check("and is still dressed", !!(await wearing(m.number, "Cloth")) && !!(await wearing(m.number, "Shoes")));
				step("Her shoes, by name, then everything.");
				await helper("say", `${m.player}, take your shoes off`);
				for (let i = 0; i < 30 && (await wearing(m.number, "Shoes")); i++) await pause(500);
				check("only the shoes", !(await wearing(m.number, "Shoes")) && !!(await wearing(m.number, "Cloth")));
				await helper("say", `${m.player}, take your clothes off`);
				for (let i = 0; i < 30 && (await wearing(m.number, "Panties")); i++) await pause(500);
				check("everything", !(await wearing(m.number, "Cloth")) && !(await wearing(m.number, "Panties")));
				step("Three counted on Helper, then five on herself, stopped.");
				const count = async (line, ms, stop) => {
					const from = await helper("seq");
					await helper("say", `${m.player}, ${line}`);
					if (stop) {
						await helper("waitfrom", String(from), "15", acts);
						await helper("say", `${m.player}, ${stop}`);
					}
					await pause(ms);
					return (await helper("chat", "60")).split("\n").filter((l) => /\((?:.* )?(?:spanks|caresses) /.test(l)).length;
				};
				const before = await count("remain calm", 500);
				const spanked = await count("spank my butt three times", 14000);
				check("three on Helper", spanked - before === 3, [before, spanked]);
				const after = await count("touch your arms five times", 12000, "stop touching yourself");
				check("stopped before five", after - spanked >= 1 && after - spanked < 5, [spanked, after]);
			});
		},
	},
	35: {
		title: "What another player sends is only ever text (v1.66.2)",
		async run({ m, h }) {
			const TAG = '<b class="echs-probe">probe</b>'; // harmless, and easy to count if it ever becomes part of the page
			const raw = (message) => helper("eval", `ServerSend("ChatRoomChat", { Content: "HypnoMsg", Type: "Hidden", Target: ${m.number}, Dictionary: [{ message: ${JSON.stringify(message)} }] }); "sent"`);
			const probes = () => missy("eval", 'document.querySelectorAll(".echs-probe").length');
			await newSubject();
			await missy("eval", 'document.querySelectorAll(".echs-probe").forEach((e) => e.remove()); 1');
			step("A hidden message of a kind ECHS does not know.");
			const from = await missy("seq");
			await raw({ type: "no-such-kind", x: TAG.replaceAll('"', "") });
			check("it did arrive", !!(await missy("waitfrom", String(from), "10", "no-such-kind")));
			await pause(1000);
			check("  and is not part of the page", (await probes()) === 0, await probes());
			step("An attempt that claims another name.");
			const asked = await doThen(() => raw({ type: "session-attempt", skill: 0, hypnotistName: `Somebody Else ${TAG}` }), { missy: "is attempting to hypnotize you" });
			check("she is asked, by the name of who it really is", !!asked.missy && asked.missy.includes(h.shown) && !/Somebody Else/.test(asked.missy), asked.missy);
			check("  and nothing became part of the page", (await probes()) === 0, await probes());
			await missy("say", "/echs safeword");
			await pause(1500);
			step("The same, from someone she has blocked.");
			await missy("say", `/echs access ${h.number} blocked`);
			await pause(1000);
			const blocked = await doThen(() => raw({ type: "session-attempt", skill: 0, hypnotistName: `Somebody Else ${TAG}` }), { missy: "You have them blocked" });
			check("she is told who it really was", !!blocked.missy && blocked.missy.includes(h.shown) && !/Somebody Else/.test(blocked.missy), blocked.missy);
			check("  and nothing became part of the page", (await probes()) === 0, await probes());
			await missy("say", `/echs access ${h.number} normal`);
			await pause(1000);
		},
	},
};

// --- running them ------------------------------------------------------------------------------------
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
// `--jobs 3`: taken out, or its number would be read as a test.
const jobsAt = argv.indexOf("--jobs");
const jobsAsked = jobsAt < 0 ? 0 : Number(argv.splice(jobsAt, 2)[1]);
const offline = flag("offline");
const picked = argv.includes("all") ? Object.keys(TESTS) : argv.filter((a) => Object.hasOwn(TESTS, a));
const worker = flag("worker") && typeof process.send === "function";
if (!picked.length && !worker) {
	console.log("node live.mjs <number> [...]   or: all\n");
	for (const [n, t] of Object.entries(TESTS)) console.log(`  ${n}  ${t.title}`);
	process.exit(0);
}

/** Offline with no windows, several pairs of pretend players share the tests out between them: each pair
 * has its own game, its own room and its own pretend server, so they can't meet. Live there is one pair. */
async function shareOut(jobs) {
	const started = Date.now();
	const left = [...picked].sort((a, b) => (SLOW[b] ?? 60) - (SLOW[a] ?? 60)); // the long ones first
	const bad = [];
	const pair = () =>
		new Promise((gone) => {
			const child = fork(fileURLToPath(import.meta.url), ["--offline", "--headless", "--worker"], { silent: true });
			let now = null;
			let ran = 0;
			let stray = "";
			child.stderr.on("data", (d) => (stray += d));
			child.stdout.on("data", (d) => (stray += d));
			child.on("message", (msg) => {
				if (msg.n) {
					ran++;
					console.log(`${msg.text}\n    (${msg.seconds} s)`);
					if (msg.failed) bad.push(msg.n);
				}
				// A failed test can leave its game in any state: the next one gets a new pair.
				now = msg.failed ? null : (left.shift() ?? null);
				child.send({ n: now });
			});
			child.on("exit", (code) => {
				if (now) bad.push(now);
				if (now || (code && !ran)) console.log(`\n>>> a pair stopped${now ? ` during test ${now}` : " before it could start"}:\n${stray.slice(-1500)}`);
				gone(!!code && !now && !ran);
			});
		});
	const pairs = async () => {
		while (left.length) if (await pair()) return; // it can't even start: another won't either
	};
	await Promise.all(Array.from({ length: jobs }, pairs));
	bad.push(...left); // no pair left to run them
	console.log(`\n${bad.length ? `FAILED: ${[...new Set(bad)].sort((a, b) => a - b).join(", ")}` : `All ${picked.length} tests passed`} (${jobs} at a time, ${Math.round((Date.now() - started) / 1000)} s)`);
	process.exit(bad.length ? 1 : 0);
}
/** Seconds, for the ones well over a minute. Only decides the order. */
const SLOW = { 14: 170, 17: 140, 15: 120, 13: 165, 27: 75, 16: 65 };
if (!worker && offline && flag("headless") && picked.length > 1) {
	const jobs = Math.min(jobsAsked || 8, picked.length);
	if (jobs > 1) await shareOut(jobs);
}

/** The tests to run: the ones asked for, or, in a shared run, whatever the parent hands out next. */
async function* toRun() {
	if (!worker) return yield* picked;
	let result = {};
	while (true) {
		process.send(result);
		const { n } = await new Promise((r) => process.once("message", r));
		if (!n) return;
		const said = [];
		const log = console.log;
		console.log = (line = "") => said.push(line);
		const [before, t0] = [failed, Date.now()];
		yield n;
		console.log = log;
		result = { n, failed: failed > before, text: said.join("\n"), seconds: Math.round((Date.now() - t0) / 1000) };
	}
}

const pretend = [];
let saved = null;
try {
	if (offline) {
		const hub = new Hub();
		for (const [name, who] of [["missy", HER], ["helper", OTHER]]) {
			const bot = new Playbot({ name, who, hub, offline: true, act: true, quiet: true, headless: flag("headless") });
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
	const m = { ...(await missy("status")), shown: await missy("eval", "CharacterNickname(Player)") };
	const h = { ...(await helper("status")), shown: await helper("eval", "CharacterNickname(Player)"), target: m.number };
	for (const s of [m, h]) if (s.mode !== "act" || !s.room || s.screen !== "ChatRoom") throw new Error(`${s.bot} is not ready: ${JSON.stringify(s)}`);
	if (!(await her(h.number))) throw new Error("they are not in the same room");
	saved = await missy("eval", "Player.ExtensionSettings?.HypnosisAddon ?? null");
	if (saved && !offline) fs.writeFileSync(BACKUP, saved);
	for (const bot of [missy, helper]) await closePopup(bot).catch(() => {});
	for await (const n of toRun()) {
		console.log(`\n=== Test ${n}. ${TESTS[n].title}`);
		const before = failed;
		const from = await seqs();
		try {
			await TESTS[n].run({ m, h });
		} catch (err) {
			check("the test could finish", false, err.message);
			console.log((await missy("chat", "12")).replace(/^/gm, "      "));
			await backToRoom().catch(() => {});
			await missy("say", "/echs safeword").catch(() => {});
		}
		for (const bot of [missy, helper]) await closePopup(bot).catch(() => {});
		if (failed > before) {
			// Everything both of them saw, to find out why: a failure may not come back when asked to.
			const file = path.join(HERE, `session-failed-test${n}-${new Date().toISOString().slice(0, 19).replace(/\D/g, "")}.log`);
			const all = async (bot, since) => bot("all", String((await bot("seq")) - since));
			fs.writeFileSync(file, `MISSY\n${await all(missy, from.missy).catch(String)}\n\nHELPER\n${await all(helper, from.helper).catch(String)}\n`);
			console.log(`    what both of them saw: ${file}`);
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
