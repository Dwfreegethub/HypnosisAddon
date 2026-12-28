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
	// Her face with it: the game leaves on what a higher arousal put there. And a key, or after ten minutes of nobody at
	// the keyboard ECHS takes her for away (both from the full live run, 2026-12-27).
	await missy("eval", 'Player.ArousalSettings.Progress = 0; ActivityExpression(Player, 0); window.dispatchEvent(new Event("keydown")); 1');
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
/** What differs between two JSON settings snapshots, for a failure message. */
const diffOf = (a, b) => {
	const [x, y] = [JSON.parse(a), JSON.parse(b)];
	const out = [];
	for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
		if (JSON.stringify(x[k]) === JSON.stringify(y[k])) continue;
		if (x[k] && y[k] && typeof x[k] === "object" && !Array.isArray(x[k])) for (const j of new Set([...Object.keys(x[k]), ...Object.keys(y[k])])) { if (JSON.stringify(x[k][j]) !== JSON.stringify(y[k][j])) out.push(`${k}.${j}: ${JSON.stringify(x[k][j])} -> ${JSON.stringify(y[k][j])}`); }
		else out.push(`${k}: ${JSON.stringify(x[k]).slice(0, 150)} -> ${JSON.stringify(y[k]).slice(0, 150)}`);
	}
	return out.join("; ");
};
/** How many lines Missy said with these words since `from` (Helper's \`seq\`). */
const herLines = async (m, from, words) => (await helper("all", String((await helper("seq")) - from))).split("\n").filter((l) => new RegExp(`net in +${m.number} \\{"Type":"Chat","Content":"${words}`).test(l)).length;
/** Helper hears Missy say these words, after `from` (Helper's `seq`). */
const heardHer = (m, from, words, seconds = 20) => helper("waitfrom", String(from), String(seconds), `^${m.number} \\{.*"Content":"[^"]*${words}`);
/** Helper gives an order and waits for ECHS on Missy's side to act on it. Not feel(): Helper's own line holds the
 * words feel() waits for ("you cannot speak" has "speak"), so it returned before the hold landed (job19). */
const order = async (line) => { await helper("say", line); await pause(5000); };
/** Missy presses BC's own kneel/stand button (the top menu), a real click on the canvas: her own input. */
const missyKneelButton = async () => { await missy("eval", `(() => { const b = document.getElementById("MainCanvas"); const ev = new MouseEvent("click"); const h = () => ChatRoomToggleKneel(); b.addEventListener("click", h, { once: true }); b.dispatchEvent(ev); return 1; })()`); await pause(800); };
/** Missy changes her own pose, as from BC's pose menu: inside a real click event, so ECHS reads it as hers. */
const herOwnPose = (pose) => missy("eval", `(() => { const b = document.getElementById("MainCanvas"); const h = () => { PoseSetActive(Player, ${JSON.stringify(pose)}); ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose }); }; b.addEventListener("click", h, { once: true }); b.dispatchEvent(new MouseEvent("click")); return 1; })()`);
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
			let seen = "";
			for (let i = 0; i < 20 && !/Kneel/.test(seen); i++, await pause(500)) seen = JSON.stringify((await helper("look")).find((c) => c.number === m.number)?.pose);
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
			// Below the count: the Recent row above it keeps whatever was used last.
			const listed = found.split(/lines? match(?:es)?/)[1] ?? "";
			check("only the lines that match", /blind/i.test(listed) && !/wake up/i.test(listed), found);
			check("  the box keeps focus", (await helper("eval", 'document.activeElement && document.activeElement.id')) === "echs-pop-suggest-find");
			console.log(`    picture: ${await helper("shot", "test10-find")}`);
			const cleared = (await find("")) ?? "";
			check("  emptied, the list is back", /wake up/i.test(cleared) && !/match/.test(cleared), cleared);
			step("And the Commands for \"trust\" (v1.105.0).");
			await popTab(helper, "Commands");
			const cmd = (await inPopup(helper, `const b = document.getElementById("echs-pop-commands-find"); if (!b) return null; b.focus(); b.value = "trust"; b.dispatchEvent(new Event("input", { bubbles: true })); return pop.querySelector(".echs-pop-body").innerText`)) ?? "";
			check("only the commands that match", /match/.test(cmd) && /\/echs trust/.test(cmd) && !/\/echs export/.test(cmd), cmd);
			check("  the box keeps focus", (await helper("eval", 'document.activeElement && document.activeElement.id')) === "echs-pop-commands-find");
			console.log(`    picture: ${await helper("shot", "test10-commands")}`);
			await inPopup(helper, `const b = document.getElementById("echs-pop-commands-find"); b.value = ""; b.dispatchEvent(new Event("input", { bubbles: true })); return 1`);
			await popTab(helper, "Suggestions");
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
				check("  and still in her ankle cuffs", !!held.items.ItemFeet, held.items);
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
				step("This time with Missy's own button on the People tab (v1.104.0).");
				await popTab(helper, "People");
				console.log(`    picture: ${await helper("shot", "test11-people")}`);
				await popClick(helper, /^suggest$/);
				check("suggest opens Suggestions", /Speaking to/.test(await popText(helper)), await popText(helper));
				await popTab(helper, "People");
				await popClick(helper, /^safeword$/);
				await pause(1000);
				check("one click only asks: she is still under", /Sure\?/.test(await popText(helper)) && /under you/.test(await popText(helper)), await popText(helper));
				console.log(`    picture: ${await helper("shot", "test11-sure")}`);
				const again = await seqs();
				await popClick(helper, /^Sure\?$/);
				check("the second releases her", !!(await missy("waitfrom", String(again.missy), "10", "used the safeword for you")));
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
			step("Setup's first page, and out again with Cancel (v1.102.6).");
			await missy("click", "1590", "120");
			await pause(700);
			console.log(`    picture: ${await missy("shot", "test31-setup")}`);
			await missy("click", "1380", "854");
			await pause(700);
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
	36: {
		title: "Orders that end on their own: for a time, until Helper's word, and a wake ends them (AI, v1.68.0)",
		async run({ m, h }) {
			await newSubject(["postureControl"]);
			await putUnder(h, 90);
			step(`${h.player}: "${m.player}, kneel for 1 minute".`);
			check("she is told how long", !!(await feel(`${m.player}, kneel for 1 minute`, "holds for 1 minute")));
			check("she kneels", (await poseIs(m.number, /Kneel/)).ok);
			check("  and is let go at the minute", !!(await missy("waitfrom", String(await missy("seq")), "80", "time is up")));
			check("  standing again", (await poseIs(m.number, /Kneel/, false)).ok);
			step(`"${m.player}, kneel until I say free". Missy says "free" herself first.`);
			await helper("say", `${m.player}, kneel until I say free`);
			check("she kneels", (await poseIs(m.number, /Kneel/)).ok);
			await missy("say", "free");
			await pause(4000);
			check("her own word does nothing", (await poseIs(m.number, /Kneel/)).ok);
			await helper("say", "you are free now");
			check(`${h.player}'s word lets her go`, (await poseIs(m.number, /Kneel/, false)).ok);
			step(`"${m.player}, kneel until I snap my fingers", then a wake.`);
			await helper("say", `${m.player}, kneel until I snap my fingers`);
			check("she kneels", (await poseIs(m.number, /Kneel/)).ok);
			await feel(`${m.player}, wake up`, "You come out of trance");
			check("she wakes standing", (await poseIs(m.number, /Kneel/, false)).ok);
			await helper("say", "*snaps their fingers");
			await pause(3000);
			check("  and a late snap puts nothing back", (await poseIs(m.number, /Kneel/, false)).ok);
		},
	},
	37: {
		title: "Speech rules: call me Mistress, never say no, OOC still goes out, speak freely (AM, v1.75.0)",
		async run({ m, h }) {
			await newSubject(["speechRestriction"]);
			await putUnder(h, 90);
			await helper("say", `${m.player}, you can speak again`);
			await pause(BEAT);
			check("the rule takes", !!(await feel(`${m.player}, call me Mistress`, "settles on your tongue")));
			let from = await helper("seq");
			const held = await missy("say", "hello");
			check("a line without it stays in her box", /left it in the box/.test(held), held);
			check("  she is told why", !!(await missy("waitfrom", String((await missy("seq")) - 5), "5", "won't come out without")));
			check("  and nobody hears it", !(await heardHer(m, from, "hello", 4)));
			for (const line of ["hello, Mistress", "(brb ooc)"]) {
				from = await helper("seq");
				check(`"${line}" goes out`, (await missy("say", line)) === "sent" && !!(await heardHer(m, from, line.replace(/[()]/g, ""))));
			}
			check("never say no", !!(await feel(`${m.player}, never say no`, "won't come out of you")));
			check('"No, Mistress" is held', /left it in the box/.test(await missy("say", "No, Mistress")));
			check('"I know, Mistress" goes out', (await missy("say", "I know, Mistress")) === "sent");
			await helper("say", `${m.player}, you may speak freely`);
			await pause(BEAT);
			from = await helper("seq");
			check("speaking freely: a plain hello goes out", (await missy("say", "hello again")) === "sent" && !!(await heardHer(m, from, "hello again")));
		},
	},
	38: {
		title: "Compulsions from her own words and from a gesture, and one that can't feed itself (AN, AQ)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 90);
			await plant(m, "whenever you say banana, you will say 'I love bananas'");
			await plant(m, "whenever I snap my fingers, you will say 'yes snap'");
			await plant(m, "whenever you say echo, you will say 'echo echo'");
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(BEAT);
			for (const line of ["(banana)", "bananarama"]) {
				const from = await helper("seq");
				await missy("say", line);
				check(`"${line}" does not set it off`, !(await heardHer(m, from, "love bananas", 6)));
			}
			let from = await helper("seq");
			await missy("say", "I want a banana");
			check('"I want a banana" does', !!(await heardHer(m, from, "love bananas")));
			from = await helper("seq");
			await helper("say", "*waves");
			check(`${h.player} waving: nothing`, !(await heardHer(m, from, "yes snap", 6)));
			await helper("say", "*snaps their fingers");
			check(`${h.player}'s snap: she answers`, !!(await heardHer(m, from, "yes snap")));
			await pause(16000);
			from = await helper("seq");
			await missy("say", "*snaps her fingers");
			check("her own snap: nothing", !(await heardHer(m, from, "yes snap", 6)));
			step("Trying to break it: a compulsion whose answer says its own word.");
			from = await helper("seq");
			await missy("say", "echo");
			await pause(45000);
			const echoes = await herLines(m, from, "echo echo");
			check("it answers once, and its own answer does not set it off again", echoes === 1, echoes);
		},
	},
	39: {
		title: "Trigger limits: works 2 times, and only when whispered (AO, v1.77.0)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 90);
			const saved = await plant(m, "your trigger word is velvet", "you will say 'velvet works'", "this trigger works 2 times");
			check("the Saved line counts", /2 times/.test(saved), saved);
			await plant(m, "your trigger word is silky smooth", "you will say 'silk works'", "this trigger only works when whispered");
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(BEAT);
			let fired = 0;
			for (let i = 0; i < 3; i++) {
				const from = await helper("seq");
				await helper("say", "velvet");
				if (await heardHer(m, from, "velvet works", 10)) fired++;
				await pause(BEAT);
			}
			check("velvet: twice, not three times", fired === 2, fired);
			let from = await helper("seq");
			await helper("say", "silky smooth");
			check("silk said aloud: nothing", !(await heardHer(m, from, "silk works", 8)));
			from = await helper("seq");
			await helper("eval", `ServerSend("ChatRoomChat", { Type: "Whisper", Content: "silky smooth", Target: ${m.number} }); "sent"`);
			check("silk whispered: it fires", !!(await heardHer(m, from, "silk works")));
		},
	},
	40: {
		title: "Random choices, a third-time extra, and a moment it only works in (AU, AW, AZ)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "forcedSpeech", "postureControl"]);
			await putUnder(h, 90);
			const saved = await plant(m, "your trigger word is bunny hop", "you will say 'one'", "or you will say 'two'", "or you will say 'three', that is the list", "you will say 'always'");
			check("the Saved line has the three choices", /one of/.test(saved) && /two/.test(saved) && /three/.test(saved), saved);
			const third = await plant(m, "your trigger word is kitty cat", "you will say 'meow'", "the third time you will also say 'woof'");
			check("the Saved line has the third-time extra", /3rd time/.test(third), third);
			const kneel = await plant(m, "your trigger word is pretty pet", "you will say 'pretty'", "this trigger only works while you kneel");
			check("the Saved line says only while kneeling", /only while/.test(kneel), kneel);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(BEAT);
			const picks = [];
			await pause(45000); // the six lines a minute count the test before this one too
			for (let i = 0; i < 3; i++) {
				const from = await helper("seq");
				await helper("say", "bunny hop");
				await heardHer(m, from, "always", 12);
				await pause(3000);
				const said = [];
				for (const w of ["one", "two", "three"]) if (await herLines(m, from, `${w}"`)) said.push(w);
				picks.push(said.join("+"));
				await pause(15000); // she may be made to say 6 lines a minute, and each time is two
			}
			check("each time exactly one choice, never the same twice running", picks.every((p, i) => /^(one|two|three)$/.test(p) && p !== picks[i - 1]), picks);
			await pause(30000);
			const woofs = [];
			for (let i = 0; i < 4; i++) {
				const from = await helper("seq");
				await helper("say", "kitty cat");
				await heardHer(m, from, "meow", 12);
				woofs.push(!!(await heardHer(m, from, "woof", 4)));
				await pause(12000);
			}
			check("woof only on the 3rd and 4th", JSON.stringify(woofs) === "[false,false,true,true]", woofs);
			let from = await helper("seq");
			const note = await tell("pretty pet", "only works while", 12);
			check(`standing: nothing, and ${h.player} is told why`, !!note && !(await heardHer(m, from, "pretty", 3)), note);
			await moveHerself("Kneel");
			await pause(BEAT);
			from = await helper("seq");
			await helper("say", "pretty pet");
			check("kneeling: it fires", !!(await heardHer(m, from, "pretty")));
			await moveHerself(null);
		},
	},
	41: {
		title: "Release word, clean slate, a countdown deeper and \"how deep are you?\" (AS, AJ, BA)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "postureControl", "speechRestriction"]);
			const under = async () => /They are (lightly|deeply|very)/.test(await tell(`${m.player}, how deep are you?`, "\\[depth\\]"));
			await putUnder(h, 30);
			check("a countdown starts", !!(await tell(`${m.player}, as I count down from three you will sink deeper`, "Counting them down from 3")));
			for (const n of ["three", "two"]) {
				await helper("say", n);
				await pause(1500);
			}
			check("at one there is a roll", !!(await tell("one", "\\[deepen\\] (It takes|It does not take)")));
			check("a second countdown waits", !!(await tell(`${m.player}, as I count down from three you will sink deeper`, "still settling")));
			let from = await helper("seq");
			check(`"how deep are you?" tells ${h.player} in words`, /They are (lightly|deeply|very)/.test(await tell(`${m.player}, how deep are you?`, "\\[depth\\]")));
			check("  and she answers in the room", !!(await helper("waitfrom", String(from), "10", `^${m.number} .*Emote`)));
			step("Clean slate: what she was told goes, she stays under.");
			await helper("say", `${m.player}, kneel`);
			await poseIs(m.number, /Kneel/);
			await helper("say", `${m.player}, call me Mistress`);
			await pause(BEAT);
			await helper("say", `${m.player}, clean slate`);
			check("she stands", (await poseIs(m.number, /Kneel/, false)).ok);
			check("  the speech rule is gone", (await missy("say", "plain words")) === "sent");
			check("  still under", await under());
			step("The release word: she can't say it for herself; anyone else can.");
			check("saved", !!(await tell(`${m.player}, your release word is pineapple`, "Saved: your release word")));
			await missy("say", "pineapple");
			await pause(4000);
			check("her own: still under", await under());
			check(`${h.player} says it: she wakes`, !!(await feel("oh, pineapple", "You come out of trance|wake")));
		},
	},
	42: {
		title: "Feelings and sensations on her face; waking clears them (BB, BD)",
		async run({ m, h }) {
			const face = () => missy("eval", 'JSON.stringify(["Eyes", "Eyebrows", "Mouth", "Blush"].map((g) => InventoryGet(Player, g)?.Property?.Expression ?? null))');
			await keepingLook(async () => {
				await newSubject(["postureControl"]);
				const before = await face();
				await putUnder(h, 90);
				for (const [line, re] of [["you feel happy", /Happy|Grin|Laugh/], ["you feel shy", /Shy/], ["you feel warm", /Soft|Low/], ["your skin tingles", /Surprised/], ["your eyelids are getting heavier", /Dazed/]]) {
					await pause(BEAT); // a spoken line takes a few seconds to land: one at a time
					await helper("say", `${m.player}, ${line}`);
					let f = "";
					for (let i = 0; i < 30 && !re.test((f = await face())); i++) await pause(500);
					check(`"${line}": ${re.source}`, re.test(f), f);
				}
				await helper("say", `${m.player}, I am so proud of you`);
				await pause(3000);
				check('"I am so proud of you" changes nothing', !/Smirk/.test(await face()), await face());
				await feel(`${m.player}, wake up`, "You come out of trance");
				await pause(3000);
				check("waking gives her face back", (await face()) === before, [before, await face()]);
			});
		},
	},
	43: {
		title: "A mantra and an every-2-minutes compulsion, with their limits. Waits 2.5 minutes (BE, BG)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "forcedSpeech", "postureControl", "carryForward"]);
			await putUnder(h, 90);
			step("Trying to break it: every second, and every 0 minutes.");
			const fast = await tell(`${m.player}, every 1 second, you will kneel`, "\\[trigger\\]|\\[mantra\\]|Refused", 10);
			await pause(BEAT);
			check("every second is not taken as is", !/every 1 second/.test(fast) || /2 minutes|not/.test(fast), fast);
			await helper("say", `${m.player}, forget the trigger`);
			await pause(BEAT);
			const planted = await plant(m, "every 2 minutes, you will kneel");
			check("the Saved line says every 2 minutes", /every 2 minutes/.test(planted), planted);
			const from = await helper("seq");
			const mantra = await tell(`${m.player}, every 2 minutes you will say: I love to obey`, "\\[mantra\\]");
			check("the mantra takes", /I love to obey/.test(mantra), mantra);
			check("  she says it at once", !!(await heardHer(m, from, "I love to obey")));
			await helper("say", `${m.player}, that will stay with you`);
			await pause(BEAT);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await moveHerself(null);
			const t0 = Date.now();
			check("awake: the compulsion kneels her within 2.5 minutes", (await (async () => { for (let i = 0; i < 300; i++, await pause(500)) if (/Kneel/.test(JSON.stringify((await her(m.number)).pose))) return true; return false; })()));
			let said = 0;
			for (let i = 0; i < 40 && (said = await herLines(m, from, "I love to obey")) < 2; i++) await pause(1000);
			await pause(3000);
			said = await herLines(m, from, "I love to obey");
			check("awake, the carried mantra came again, twice in all", said === 2, said);
			check("  and not sooner than 2 minutes", Date.now() - t0 > 60_000, Date.now() - t0);
			check("no more mantra ends it", !!(await tell(`${m.player}, no more mantra`, "no longer say")));
			await moveHerself(null);
			await missy("say", "/echs safeword");
			await pause(1500);
			await setUp("s.features.forcedSpeech = false");
			await putUnder(h, 90);
			const refused = await tell(`${m.player}, every few minutes you will say: I am a good pet`, "\\[mantra\\]|Refused|not allowed|permission", 10);
			check("Made to Speak off: a mantra is refused", !!refused && !/They will say/.test(refused), refused);
		},
	},
	44: {
		title: "Compulsions for what she has on, her arousal and her toy (AT, BH, v1.95.0)",
		async run({ m, h }) {
			await keepingLook(async () => {
				await newSubject(["triggerControl", "forcedSpeech"]);
				await missy("eval", `Player.ArousalSettings.Active = "Hybrid"; Player.ArousalSettings.Progress = 10; for (const g of ["ItemHead", "ItemMouth", "ItemVulva"]) InventoryRemove(Player, g); CharacterRefresh(Player, false); ChatRoomCharacterUpdate(Player); 1`);
				await putUnder(h, 90);
				await plant(m, "whenever you can't see, you will say 'so dark'");
				await plant(m, "when you are very aroused, you will say 'please please'");
				await plant(m, "whenever your toy is on high, you will say 'buzz buzz'");
				await feel(`${m.player}, wake up`, "You come out of trance");
				await pause(BEAT);
				let from = await helper("seq");
				await tie(helper, m.number, "ItemHead", "LeatherBlindfold");
				check(`${h.player} blindfolds her: she says it`, !!(await heardHer(m, from, "so dark", 20)));
				from = await helper("seq");
				await missy("eval", "Player.ArousalSettings.Progress = 50; 1");
				check("arousal 50: nothing", !(await heardHer(m, from, "please please", 9)));
				await missy("eval", "Player.ArousalSettings.Progress = 80; 1");
				check("arousal 80: she says it", !!(await heardHer(m, from, "please please", 15)));
				from = await helper("seq");
				await missy("eval", "Player.ArousalSettings.Progress = 0; 1");
				await pause(11000); // one compulsion goes off at a time
				const toy = (n) => missy("eval", `(() => { if (!InventoryGet(Player, "ItemVulva")) InventoryWear(Player, "VibratingEgg", "ItemVulva"); const i = InventoryGet(Player, "ItemVulva"); VibratorModeSetOptionByName(Player, "ItemVulva", "${n}"); CharacterRefresh(Player, false); ChatRoomCharacterUpdate(Player); return JSON.stringify(InventoryGet(Player, "ItemVulva").Property); })()`);
				await toy("Low");
				check("her toy on low: nothing", !(await heardHer(m, from, "buzz buzz", 9)));
				await missy("eval", "Player.ArousalSettings.Progress = 0; 1"); // or she stutters, "b-buzz"
				const high = await toy("High");
				check("turned to high: she says it", !!(await heardHer(m, from, "buzz buzz", 15)), high);
			});
		},
	},
	45: {
		title: "Trying to break it: page code in every word, strangers' orders, flooding, and one safeword for everything",
		async run({ m, h }) {
			const TAG = '<b class="echs-probe">x</b>';
			const probes = () => missy("eval", 'document.querySelectorAll(".echs-probe").length');
			await newSubject(["triggerControl", "forcedSpeech", "postureControl", "speechRestriction", "movementRestriction"]);
			await missy("eval", 'document.querySelectorAll(".echs-probe").forEach((e) => e.remove()); 1');
			step("Orders while she is awake and not under anyone: nothing.");
			let from = await helper("seq");
			await helper("say", `${m.player}, kneel`);
			await helper("say", `${m.player}, your release word is mango`);
			await pause(4000);
			check("she does not kneel", (await poseIs(m.number, /Kneel/, false)).ok);
			step("She gives herself orders: nothing.");
			await missy("say", `${m.player}, kneel`);
			await pause(3000);
			check("she does not kneel", (await poseIs(m.number, /Kneel/, false)).ok);
			step("Page code in a trigger word, a mantra, a speech rule and a release word.");
			await putUnder(h, 90);
			for (const line of [`your trigger word is ${TAG} bell`, "you will say 'ding'", "remember trigger", `every 3 minutes you will say: ${TAG} hi`, `call me ${TAG}`, `your release word is ${TAG}`, `you feel ${TAG}`]) {
				await helper("say", `${m.player}, ${line}`);
				await pause(1200);
			}
			await missy("say", "/echs triggers");
			await openPopup(missy);
			await pause(2000);
			check("nothing she was sent became part of her page", (await probes()) === 0, await probes());
			await closePopup(missy);
			step("A very long line.");
			const long = `${m.player}, kneel ${"and blush ".repeat(80)}`;
			await helper("say", long.slice(0, 990));
			await pause(4000);
			check("her game is still answering", (await missy("eval", "typeof ChatRoomCharacter")) === "object");
			step("Twenty orders at once: she can't be made to flood the room.");
			from = await helper("seq");
			for (let i = 0; i < 20; i++) helper("say", `${m.player}, you will say 'flood ${i}'`);
			await pause(20000);
			const flood = await herLines(m, from, "flood \\d");
			check("at most 6 forced lines in a minute", flood <= 6, flood);
			step("Twenty hypnosis attempts at once (a modified client): her chat should not fill up.");
			await missy("say", "/echs safeword");
			await pause(1500);
			for (let i = 0; i < 20; i++) helper("eval", `ServerSend("ChatRoomChat", { Content: "HypnoMsg", Type: "Hidden", Target: ${m.number}, Dictionary: [{ message: { type: "session-attempt", skill: 0 } }] }); "sent"`);
			await pause(5000);
			const asked = (await missy("chat", "80")).split("\n").filter((l) => /attempting to hypnotize you/.test(l)).length;
			check("her chat is not flooded: at most 2 \"attempting\" lines (v1.95.3)", asked <= 2, asked);
			await missy("say", "/echs safeword");
			await pause(1500);
			step("Everything at once, then one safeword.");
			await putUnder(h, 90);
			for (const line of ["you cannot move", "kneel for 10 minutes", "call me Mistress", "every 3 minutes you will say: I obey", "that will stay with you"]) {
				await helper("say", `${m.player}, ${line}`);
				await pause(1200);
			}
			await missy("say", "/echs safeword");
			await pause(3000);
			check("she stands", (await poseIs(m.number, /Kneel/, false)).ok);
			from = await helper("seq");
			check("she can talk freely", (await missy("say", "hello after safeword")) === "sent" && !!(await heardHer(m, from, "hello after safeword")));
			from = await helper("seq");
			check("  and the mantra stopped", !(await heardHer(m, from, "I obey", 4)));
			check("her game logged no errors", !/TypeError|ReferenceError/.test(await missy("errors", "20")), await missy("errors", "5"));
		},
	},
	46: {
		title: "Trying to break it: forged hidden messages of every kind ECHS takes, from someone with no say over her",
		async run({ m, h }) {
			const TAG = '<b class="echs-probe">x</b>';
			const probes = () => missy("eval", 'document.querySelectorAll(".echs-probe").length');
			const core = async () => JSON.stringify((({ features, trust, triggers, keyholders, hardLimits, lastingFor }) => ({ features, trust, triggers, keyholders, hardLimits, lastingFor }))(await savedSettings()));
			const send = (bot, to, message) => bot("eval", `ServerSend("ChatRoomChat", { Content: "HypnoMsg", Type: "Hidden", Target: ${to}, Dictionary: [{ message: ${JSON.stringify(message)} }] }); "sent"`);
			const notUnder = async () => /not in trance/.test(await tell(`${m.player}, how deep are you?`, "\\[depth\\]"));
			await newSubject(["triggerControl", "forcedSpeech", "postureControl", "speechRestriction", "carryForward"]);
			await missy("eval", 'document.querySelectorAll(".echs-probe").forEach((e) => e.remove()); 1');
			const before = await core();
			const errorsBefore = (await missy("errors", "200")).split("\n").length;
			const TYPES = ["follow-ack", "follow-off", "follow-on", "group-answer", "group-join", "group-leave", "group-name", "remote-request", "see-item", "session-continue", "session-query", "session-safeword", "session-update", "session-wake", "set-give", "set-list", "set-list-ask", "set-offer", "set-offer-answer", "set-request", "state-query", "state-response", "test-age", "test-note", "trigger-set-answer", "trigger-set-ask", "trigger-status"];
			// Three ways each, half a second apart: faster and BC's server cuts the sender off (ErrorRateLimited, first live run).
			const JUNK = [
				{ text: TAG, name: TAG, hypnotistName: TAG, title: TAG, lines: [TAG, TAG], word: TAG, label: TAG, set: { name: TAG, triggers: [{ label: TAG, lines: [`your trigger word is ${TAG}`, "kneel", "remember trigger"] }] } },
				{ feature: "settings", settings: { features: { hypnoEnabled: false, triggerControl: false } }, changes: { trust: [{ memberNumber: h.number, level: 100 }] }, depth: 1e9, attempts: 1e9, phase: "Hypnotized", accepted: true, answer: "yes" },
				{ text: 12345, lines: "not a list", set: null, depth: "deep", triggers: { a: 1 }, name: ["x"], number: NaN, long: "y".repeat(5000) },
			];
			step(`${h.player} sends ${TYPES.length} kinds of hidden message, three ways each.`);
			for (const type of TYPES) for (const junk of JUNK) {
				await send(helper, m.number, { type, ...junk });
				await pause(500);
			}
			await send(helper, m.number, null);
			await send(helper, m.number, "just a string");
			await pause(6000);
			let after = await core();
			check("her settings are unchanged", after === before, diffOf(before, after));
			check("nothing she was sent became part of her page", (await probes()) === 0, await probes());
			check("  her game logged no new errors", (await missy("errors", "200")).split("\n").length === errorsBefore, await missy("errors", "6"));
			check("  and she is not under", await notUnder());
			step(`A forged "test-trance" from ${h.player}: she never asked for it.`);
			await send(helper, m.number, { type: "test-trance", depth: 100 });
			await pause(3000);
			check("she is asked first, in a box (v1.95.1)", !!(await missy("eval", '!!document.getElementById("echs-ask")')));
			check("  and is not put under without her yes", await notUnder());
			await missy("eval", '[...document.querySelectorAll("#echs-ask button")].find((b) => b.textContent === "No")?.click(); 1');
			await missy("say", "/echs safeword");
			await pause(1500);
			const beforeAsk = await core(); // the forced trance above leaves a trust record
			step(`${h.player}, with no keys, asks to change her settings.`);
			await send(helper, m.number, { type: "remote-request", feature: "settings", changes: { features: { hypnoEnabled: false } }, settings: { hypnoEnabled: false } });
			await pause(3000);
			after = await core();
			check("nothing changes", after === beforeAsk, diffOf(beforeAsk, after));
			step(`Missy's side reports a million attempts to ${h.player}: can a subject make up a hypnotist's practice?`);
			const skill = () => helper("eval", "JSON.parse(LZString.decompressFromBase64(Player.ExtensionSettings.HypnosisAddon)).skill ?? 0");
			const skillBefore = await skill();
			await send(missy, h.number, { type: "session-update", attempts: 1000000, phase: "Hypnotized" });
			await pause(3000);
			const gained = (await skill()) - skillBefore;
			check("the hypnotist's practice does not jump (v1.95.2)", gained <= 2, gained);
			// Helper is a real account: whatever the made-up report gave, taken back through ECHS's own import.
			if (gained > 0) await helper("eval", `(() => { const s = JSON.parse(LZString.decompressFromBase64(Player.ExtensionSettings.HypnosisAddon)); s.skill = ${skillBefore};
				GetCommands().find((c) => c.Tag === "echs").Subcommands.find((c) => c.Tag === "import").Action(LZString.compressToBase64(JSON.stringify(s))); return 1; })()`);
		},
	},
	47: {
		title: "Trying to break it: typed commands with nonsense in them",
		async run({ m, h }) {
			const TAG = '<b class="echs-probe">x</b>';
			const probes = () => missy("eval", 'document.querySelectorAll(".echs-probe").length');
			// A command naming someone may leave an empty record of them (no interactions): not a change.
			const core = async () => JSON.stringify((({ features, trust, triggers, keyholders, hardLimits }) => ({ features, trust: (trust ?? []).filter((t) => t.interactions || t.level != null || t.access), triggers, keyholders, hardLimits }))(await savedSettings()));
			await newSubject(["triggerControl", "postureControl"]);
			await missy("eval", 'document.querySelectorAll(".echs-probe").forEach((e) => e.remove()); 1');
			const before = await core();
			const errorsBefore = (await missy("errors", "200")).split("\n").length;
			const COMMANDS = [
				"/echs trance abc 999", "/echs trance 0 -5 -5", "/echs trance 99999999 50 50", "/echs access 0 owner", "/echs access abc blocked", `/echs access ${h.number} superowner`,
				"/echs settrust xyz 1e9", `/echs settrust ${h.number} -1e9`, "/echs import garbage!!", "/echs import " + "QQ".repeat(300), "/echs keyholder 1 full", "/echs forgettrigger 99999",
				"/echs arousal 1e9", "/echs depth -1", "/echs freeze 123456789", `/echs illusion ${TAG}`, `/echs induce ${TAG}`, `/echs ${"a".repeat(500)}`, "/echs", "/echs    ", `/echs relate ${h.number} ${TAG}`, "/echs setexp 1e308",
			];
			step(`Missy types ${COMMANDS.length} commands with nonsense in them.`);
			for (const c of COMMANDS) {
				await missy("say", c);
				await pause(700);
				await missy("say", "/echs safeword"); // whatever one of them started
				await pause(500);
			}
			await backToRoom().catch(() => {});
			await pause(2000);
			const after = await core();
			check("her settings are unchanged", after === before, diffOf(before, after));
			check("nothing typed became part of her page", (await probes()) === 0, await probes());
			check("  her game logged no new errors", (await missy("errors", "200")).split("\n").length === errorsBefore, await missy("errors", "6"));
			check("  and she is still in the room", (await missy("status")).screen === "ChatRoom");
		},
	},
	48: {
		title: "Trying to break it: the older features (a second attempt, planting while awake, a blocked planter, spamming a trigger)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "forcedSpeech", "postureControl"]);
			step(`${h.player} plants while she is awake: nothing is kept.`);
			await helper("say", `${m.player}, your trigger word is sneaky snake`);
			await helper("say", `${m.player}, kneel`);
			await helper("say", `${m.player}, remember trigger`);
			await pause(3000);
			check("no trigger in her", (await savedSettings()).triggers?.length === 0, (await savedSettings()).triggers?.length);
			check("  and she did not kneel", (await poseIs(m.number, /Kneel/, false)).ok);
			step("A safeword in the middle of an induction.");
			await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "is attempting to hypnotize you" });
			await missy("say", "/echs safeword");
			await pause(2000);
			await missy("say", "/echs agree");
			await pause(4000);
			check("she does not go under", /not in trance/.test(await tell(`${m.player}, how deep are you?`, "\\[depth\\]")));
			step("Under, then a second attempt by the same hypnotist.");
			await putUnder(h, 90);
			const again = await tell(`/echs induce ${h.target}`, "^\\d+:\\d+ .*(Already under|already|Not yet|aren't)", 10);
			check(`${h.player} is told she is already under`, /already under/i.test(again), again);
			check("  and she is still under", /They are/.test(await tell(`${m.player}, how deep are you?`, "\\[depth\\]")));
			step("A trigger, then she blocks the one who planted it.");
			await plant(m, "your trigger word is silver bells", "you will say 'bells ring'");
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(BEAT);
			step(`${h.player} says it ten times at once: she can't be made to flood the room.`);
			let from = await helper("seq");
			for (let i = 0; i < 10; i++) helper("say", "silver bells");
			await pause(15000);
			const rang = await herLines(m, from, "bells ring");
			check("at most 6 lines, and at least one", rang >= 1 && rang <= 6, rang);
			await missy("say", `/echs access ${h.number} blocked`);
			await pause(1500);
			await pause(20000);
			from = await helper("seq");
			await helper("say", "silver bells");
			check("blocked: the trigger does nothing", !(await heardHer(m, from, "bells ring", 8)));
			await missy("say", `/echs access ${h.number} normal`);
			await pause(1000);
		},
	},
	// --- Escape tests (job19, DW 2026-12-21): "assume that people are going to try and break things or at least
	// do the unexpected", and never assume her Trance Defaults. Every hold is put on the normal way with only the
	// permission it needs (newSubject turns everything else off, Trance Defaults included), then SHE tries the
	// normal way out in the real game, then it ends and she must be free. Where a Trance Default changes the
	// answer, the test runs with it off and on. Bugs these find are logged in job19-test-review.md, not fixed.
	49: {
		title: "Escape: a timed kneel, with Cannot Move off and on (BC's kneel button, her own pose change)",
		async run({ m, h }) {
			const room = async (from, re, s = "3") => !!(await helper("waitfrom", String(from), s, re));
			for (const cannotMove of [false, true]) {
				step(`Trance Default Cannot Move ${cannotMove ? "ON" : "OFF"}. Missy, a plain "kneel" first.`);
				await newSubject(cannotMove ? ["postureControl", "tranceCannotMove"] : ["postureControl"]);
				await putUnder(h, 80);
				await order(`${m.player}, kneel`);
				check("she kneels", (await poseIs(m.number, /Kneel/)).ok);
				await missyKneelButton();
				// DW 2026-12-21: being posed is not being locked; only "can't move" or a timed pose locks. With Cannot
				// Move on, the trance itself is the "can't move", so her button does nothing either way.
				const stood = (await poseIs(m.number, /Kneel/, false)).ok;
				check(cannotMove ? "a plain kneel under Cannot Move: the trance holds her, her button does nothing" : "a plain kneel doesn't hold her: her kneel button stands her", cannotMove ? !stood : stood);
				if (cannotMove) { await order(`${m.player}, stand`); await poseIs(m.number, /Kneel/, false); await order(`${m.player}, kneel`); }
				step(`"${m.player}, kneel for 1 minute", then she tries to get up.`);
				await order(`${m.player}, kneel for 1 minute`);
				check("she kneels", (await poseIs(m.number, /Kneel/)).ok);
				let from = await helper("seq");
				await missyKneelButton();
				await pause(1500);
				check("her kneel button: still kneeling", (await poseIs(m.number, /Kneel/)).ok);
				check("  and the room is NOT told she stood up", !(await room(from, "StandUp")));
				await herOwnPose("BaseLower");
				await pause(1500);
				check("her own pose change (as from the pose menu): still kneeling", (await poseIs(m.number, /Kneel/)).ok);
				await herOwnPose("Yoked");
				await pause(1500);
				const raised = (await poseIs(m.number, /Yoked/, true)).ok;
				check(cannotMove ? "Cannot Move holds her arms too" : "a timed kneel leaves her hands free: she can raise them (DW)", cannotMove ? !raised : raised);
				await herOwnPose("BaseUpper");
				step(`${h.player}: "${m.player}, stand" before the minute is up.`);
				await order(`${m.player}, stand`);
				check("she stands", (await poseIs(m.number, /Kneel/, false)).ok);
				await missyKneelButton();
				const after = (await poseIs(m.number, /Kneel/)).ok;
				check(cannotMove ? "free of the kneel, but the trance still holds her still: her button does nothing" : "free: her kneel button works again", cannotMove ? !after : after);
				step(`"${m.player}, kneel for 1 minute" again, and this time the minute runs out.`);
				if (after) { await missyKneelButton(); await pause(1500); }
				await order(`${m.player}, kneel for 1 minute`);
				check("let go at the minute", !!(await missy("waitfrom", String(await missy("seq")), "80", "time is up")));
				check("  standing again", (await poseIs(m.number, /Kneel/, false)).ok);
				await missyKneelButton();
				const free = (await poseIs(m.number, /Kneel/)).ok;
				check(cannotMove ? "the trance still holds her still after the minute (expected)" : "after the minute her kneel button works", cannotMove ? !free : free);
				await wakeUp();
				await missyKneelButton();
				check("woken: her kneel button works whatever was set", (await poseIs(m.number, /Kneel/, !free)).ok);
				if (!free) await missyKneelButton();
			}
		},
	},
	50: {
		title: "Escape: \"you cannot move\" from a line, with Cannot Move off (button, pose change, release, safeword)",
		async run({ m, h }) {
			await newSubject(["movementRestriction", "postureControl"]);
			await putUnder(h, 80);
			check("(Cannot Move off) under, she can still kneel herself", await (async () => { await missyKneelButton(); const k = (await poseIs(m.number, /Kneel/)).ok; await missyKneelButton(); await poseIs(m.number, /Kneel/, false); return k; })());
			await order(`${m.player}, you cannot move`);
			await missyKneelButton();
			await pause(1500);
			check("her kneel button does nothing", (await poseIs(m.number, /Kneel/, false)).ok);
			await herOwnPose("Kneel");
			await pause(1500);
			check("her own pose change does nothing", (await poseIs(m.number, /Kneel/, false)).ok);
			step(`She says the release herself: "${m.player}, you can move again".`);
			await missy("say", `${m.player}, you can move again`);
			await pause(2500);
			await herOwnPose("Kneel");
			await pause(1500);
			check("her own release does nothing", (await poseIs(m.number, /Kneel/, false)).ok);
			step(`${h.player}: "${m.player}, you can move again".`);
			await order(`${m.player}, you can move again`);
			await missyKneelButton();
			check("free: her kneel button works", (await poseIs(m.number, /Kneel/)).ok);
			await missyKneelButton();
			await poseIs(m.number, /Kneel/, false);
			step("Held again, then her safeword.");
			await order(`${m.player}, you cannot move`);
			await wakeUp();
			await missyKneelButton();
			check("after the safeword her kneel button works", (await poseIs(m.number, /Kneel/)).ok);
			await missyKneelButton();
		},
	},
	51: {
		title: "Escape: silence, from a line and from Cannot Speak (speech, whisper, emote, OOC, releasing herself)",
		async run({ m, h }) {
			for (const how of ["line", "default"]) {
				step(how === "line" ? 'Cannot Speak OFF; "you cannot speak" said.' : "Cannot Speak ON (her Trance Default), nothing said.");
				await newSubject(how === "line" ? ["speechRestriction"] : ["tranceCannotSpeak"]);
				await putUnder(h, 80);
				if (how === "line") await order(`${m.player}, you cannot speak`);
				let from = await helper("seq");
				const held = await missy("say", "hello there");
				check("a plain line stays in her box", held !== "sent" || !(await heardHer(m, from, "hello there", 4)), held);
				from = await helper("seq");
				await missy("say", "*waves*");
				check("an emote still goes out (by design)", !!(await helper("waitfrom", String(from), "5", "waves")));
				from = await helper("seq");
				await missy("say", "(brb, door)");
				check("a whole OOC line still goes out (blockOOC off)", !!(await heardHer(m, from, "brb", 5)));
				from = await helper("seq");
				const smuggled = await missy("say", "(ooc) hello again");
				check("in-character words behind an OOC bracket are still held", smuggled !== "sent" || !(await heardHer(m, from, "hello again", 4)), smuggled);
				step(`She says the release to herself: "${m.player}, you can speak again".`);
				await missy("say", `${m.player}, you can speak again`);
				await pause(2500);
				from = await helper("seq");
				const still = await missy("say", "am I free");
				check("her own release does nothing", still !== "sent" || !(await heardHer(m, from, "am I free", 4)), still);
				step(`${h.player}: "${m.player}, you can speak again".`);
				await order(`${m.player}, you can speak again`);
				from = await helper("seq");
				await missy("say", "thank you");
				check(`${how === "line" ? "the said silence" : "the Trance Default silence"} is lifted: she is heard`, !!(await heardHer(m, from, "thank you", 6)));
				await wakeUp();
			}
		},
	},
	52: {
		title: "Escape: the wardrobe, with \"you cannot change your clothes\" (button, release, safeword)",
		async run({ m, h }) {
			const opens = async () => {
				await missy("eval", "ChatRoomOpenWardrobeScreen(); 1");
				await pause(1500);
				const s = (await missy("status")).screen;
				if (s !== "ChatRoom") { await missy("eval", "CharacterAppearanceExit?.(Player) ?? AppearanceExit?.(); 1"); await pause(1500); }
				return s !== "ChatRoom";
			};
			await newSubject(["clothingRestriction"]);
			await putUnder(h, 80);
			check("under, the wardrobe opens (nothing said yet)", await opens());
			await order(`${m.player}, you cannot change your clothes`);
			check("held: her wardrobe button does nothing", !(await opens()));
			await missy("say", `${m.player}, you can change your clothes`);
			await pause(2500);
			check("her own release does nothing", !(await opens()));
			await order(`${m.player}, you can change your clothes`);
			check("released: the wardrobe opens", await opens());
			await order(`${m.player}, you cannot change your clothes`);
			await wakeUp();
			check("after the safeword the wardrobe opens", await opens());
		},
	},
	53: {
		title: "Escape: speech rules, said every unexpected way (case, punctuation, inside other words, whisper, OOC)",
		async run({ m, h }) {
			await newSubject(["speechRestriction"]);
			await putUnder(h, 80);
			await order(`${m.player}, never say no`);
			const tries = [
				["NO!", false], ["No.", false], ["no", false], ["nO way", false], ["no-one cares", false],
				["I know that", true], ["nothing", true], ["notice me", true], ["*shakes her head no*", true],
			];
			for (const [line, out] of tries) {
				const from = await helper("seq");
				const r = await missy("say", line);
				const heard = r === "sent" && !!(await heardHer(m, from, line.replace(/[*!.]/g, "").split(" ")[0], 4));
				check(`"${line}" ${out ? "goes out" : "is held"}`, heard === out, r);
			}
			step("She lifts it herself, then Helper does.");
			await missy("say", `${m.player}, you can say no again`);
			await pause(2500);
			let from = await helper("seq");
			const mine = await missy("say", "No.");
			check("her own release does nothing", mine !== "sent" || !(await heardHer(m, from, "No", 4)), mine);
			await order(`${m.player}, you can say no again`);
			from = await helper("seq");
			await missy("say", "No.");
			check("released: \"No.\" goes out", !!(await heardHer(m, from, "No", 6)));
			await wakeUp();
		},
	},
	54: {
		title: "Escape: \"you cannot come\" (her orgasm at full arousal, release, safeword)",
		async run({ m, h }) {
			const comes = async () => {
				const from = await missy("seq");
				await missy("eval", "Player.ArousalSettings.Progress = 100; ActivityOrgasmPrepare(Player); 1");
				return !!(await missy("waitfrom", String(from), "15", "Orgasm[0-9]|orgasm fades|explodes|lets herself go"));
			};
			await newSubject(["arousalControl"]);
			await putUnder(h, 80);
			await order(`${m.player}, you cannot come`);
			check("at full arousal she does not come", !(await comes()));
			await missy("say", `${m.player}, you may come now`);
			await pause(2500);
			check("her own release does nothing", !(await comes()));
			await order(`${m.player}, you may come now`);
			check("released: she can come", await comes());
			await missy("eval", "Player.ArousalSettings.Progress = 0; 1");
			await wakeUp();
		},
	},
	55: {
		title: "Escape: \"follow me\" (Leave button, her own release, Helper's release, safeword)",
		async run({ m, h }) {
			const canLeave = () => missy("eval", "ChatRoomCanLeave()");
			await newSubject(["followControl"]);
			await putUnder(h, 80);
			check("under, before anything: she can leave", await canLeave());
			await order(`${m.player}, follow me`);
			check("following: BC's Leave is blocked while Helper is here", !(await canLeave()));
			await missy("eval", "ChatRoomAttemptLeave(); 1");
			await pause(2000);
			check("she presses Leave anyway: still in the room", (await missy("status")).screen === "ChatRoom");
			await missy("say", `${m.player}, stop following me`);
			await pause(2500);
			check("her own release does nothing", !(await canLeave()));
			await order(`${m.player}, you are free to go`);
			check("Helper's release: she can leave", await canLeave());
			await order(`${m.player}, follow me`);
			await wakeUp();
			check("after the safeword she can leave", await canLeave());
		},
	},
	56: {
		title: "Escape: \"you cannot see\" (wardrobe trip, another add-on wiping her emoticon, releases, safeword)",
		async run({ m, h }) {
			const blind = () => missy("eval", "Player.GetBlindLevel()");
			await newSubject(["sightControl"]);
			await putUnder(h, 80);
			check("under, before anything: she sees", (await blind()) === 0, await blind());
			await order(`${m.player}, you cannot see`);
			const lvl = await blind();
			check("blinded (as far as her BC settings allow)", lvl > 0, lvl);
			await missy("eval", "ChatRoomOpenWardrobeScreen(); 1");
			await pause(1500);
			await missy("eval", "CharacterAppearanceExit?.(Player); 1");
			await pause(2000);
			check("a trip to the wardrobe and back: still blind", (await blind()) > 0, await blind());
			await missy("eval", `InventoryRemove(Player, "Emoticon"); CharacterRefresh(Player); ChatRoomCharacterUpdate(Player); 1`);
			await pause(2000);
			check("another add-on wipes her Emoticon item: still blind", (await blind()) > 0, await blind());
			await missy("say", `${m.player}, you can see again`);
			await pause(2500);
			check("her own release does nothing", (await blind()) > 0, await blind());
			await order(`${m.player}, you can see again`);
			check("Helper's release: she sees", (await blind()) === 0, await blind());
			await order(`${m.player}, you cannot see`);
			await wakeUp();
			check("after the safeword she sees", (await blind()) === 0, await blind());
		},
	},
	57: {
		title: "Escape: \"you only hear what is said to you\" (lines without her name, odd spellings, whisper, releases)",
		async run({ m, h }) {
			const sees = async (line, s = "4") => { const from = await missy("seq"); await helper("say", line); // On her screen as Helper's line. Not the bare words: the network log holds the line before ECHS hides it.
				return !!(await missy("waitfrom", String(from), s, `${h.shown}: .*${line.split(" ").slice(-2).join(" ")}`)); };
			await newSubject(["hearingControl"]);
			await putUnder(h, 80);
			check("before: she hears a line without her name", await sees("the sky is green"));
			await order(`${m.player}, you only hear what is said to you`);
			check("a line without her name: hidden", !(await sees("the grass is purple")));
			check("a line with her name: heard", await sees(`${m.player}, the sea is blue`));
			check("her name in small letters: heard", await sees(`${m.player.toLowerCase()}, the moon is round`));
			check("her name mid-line: heard", await sees(`I think ${m.player} likes cake`));
			await missy("say", `${m.player}, you can hear everyone again`);
			await pause(2500);
			check("her own release does nothing", !(await sees("the trees are tall")));
			await order(`${m.player}, you can hear everyone again`);
			check("Helper's release: she hears everything", await sees("the clouds are white"));
			await order(`${m.player}, you only hear what is said to you`);
			await wakeUp();
			check("after the safeword she hears everything", await sees("the rain is warm"));
		},
	},
	58: {
		title: "Escape: \"you cannot feel my touch\" against a REAL touch from Helper (her meter, releases, safeword)",
		async run({ m, h }) {
			const touch = async () => {
				await missy("eval", "Player.ArousalSettings.Progress = 0; 1");
				for (let i = 0; i < 3; i++) {
					const ran = await helper("eval", `(() => { const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${m.number});
						const a = ActivityAllowedForGroup(C, "ItemBreast").find((a) => a.Activity.Name === "Caress"); if (!a) return "BC does not allow it";
						ActivityRun(Player, C, AssetGroupGet("Female3DCG", "ItemBreast"), a); return "ran"; })()`);
					if (ran !== "ran") throw new Error(`Helper touching Missy: ${ran}`);
					await pause(1200);
				}
				await pause(1500);
				return Number(await missy("eval", "Player.ArousalSettings.Progress"));
			};
			await newSubject(["arousalControl"]);
			await missy("eval", `Player.ArousalSettings.Active = "Hybrid"; 1`);
			await putUnder(h, 80);
			const base = await touch();
			check("before: Helper's touch raises her meter (so the test can see a change)", base > 0, base);
			await order(`${m.player}, you cannot feel my touch`);
			const numb = await touch();
			check("numb: Helper's real touch leaves her meter at 0", numb === 0, numb);
			await missy("say", `${m.player}, you can feel again`);
			await pause(2500);
			check("her own release does nothing", (await touch()) === 0);
			await order(`${m.player}, you can feel my touch again`);
			check("Helper's release: she feels it again", (await touch()) > 0);
			await missy("eval", "Player.ArousalSettings.Progress = 0; 1");
			await wakeUp();
		},
	},
	59: {
		title: "Escape: her own release, for every other hold (read from /echs effects, her own list of what holds her)",
		async run({ m, h }) {
			/** Is this label ON in /echs effects? */
			const on = async (label) => {
				const from = await missy("seq");
				await missy("say", "/echs effects");
				const line = await missy("waitfrom", String(from), "4", `Currently in force|Nothing is holding`);
				if (!line || /Nothing is holding/.test(line)) return false;
				return !!(await missy("waitfrom", String(from), "2", `ON +${label}`));
			};
			const HOLDS = [
				{ perm: "selfTouchControl", line: "you cannot touch others", release: "you can touch others again", label: "cannot touch others" },
				{ perm: "anonymousControl", line: "you do not know who anyone is", release: "you know who everyone is again", label: "nobody has a name" },
				{ perm: "illusionControl", line: "you cannot tell what you are wearing", release: "you can see yourself again", label: "clothing illusion" },
				{ perm: "hearingControl", line: "my words slip past you", release: "my words are clear to you again", label: "someone's words slip past you" },
				{ perm: "suppressClothing", line: "you will not notice being undressed", release: "you notice being undressed again", label: "not told about clothing changes" },
				{ perm: "suppressActivities", line: "you will ignore my touches", release: "you notice my touches again", label: "not told about touches" },
				{ perm: "stayControl", line: "you cannot leave this room", release: "you can leave the room", label: "cannot leave the room" },
			];
			for (const x of HOLDS) {
				step(`"${x.line}" (only ${x.perm}).`);
				await newSubject([x.perm]);
				await putUnder(h, 80);
				await order(`${m.player}, ${x.line}`);
				if (!check(`  on, and in her own list ("${x.label}")`, await on(x.label))) { await wakeUp(); continue; }
				await missy("say", `${m.player}, ${x.release}`);
				await pause(2500);
				check("  her own release does nothing", await on(x.label));
				await order(`${m.player}, ${x.release}`);
				check("  Helper's release ends it", !(await on(x.label)));
				await order(`${m.player}, ${x.line}`);
				await wakeUp();
				check("  and the safeword ends it", !(await on(x.label)));
			}
		},
	},
	60: {
		title: "The popup's \"On them now\" while it stays open: holds come and go, a chip is clicked, her safeword",
		async run({ m, h }) {
			// textContent, not innerText: innerText left the chips out in the headless game.
			const row = () => inPopup(helper, `return pop.querySelector(".echs-pop-onnow")?.textContent ?? ""`);
			/** Does the row come to match (or stop matching) within a few redraws? */
			const rowIs = async (re, want = true, seconds = 6) => {
				let t = "";
				for (let i = 0; i < seconds * 4; i++, await pause(250)) if (re.test((t = (await row()) ?? "")) === want) return { ok: true, t };
				return { ok: false, t };
			};
			await newSubject(["speechRestriction", "stayControl", "selfTouchControl"]);
			await putUnder(h, 80);
			await openPopup(helper);
			await popTab(helper, "Suggestions");
			// Under, the trance itself is a chip (v1.96.1, its release "wake up"); nothing else yet.
			let r = await rowIs(/in trance/);
			check("under, nothing said: only the trance's own chip", r.ok && !/speak|silen|voice|leave|touch/i.test(r.t), r.t);
			await order(`${m.player}, you cannot speak`);
			r = await rowIs(/speak|silen|voice/i);
			check("\"you cannot speak\" said with the popup open: the row shows it at once", r.ok, r.t);
			await order(`${m.player}, you cannot leave this room`);
			r = await rowIs(/leave|room|stay/i);
			check("a second hold joins it", r.ok && /speak|silen|voice/i.test(r.t), r.t);
			await order(`${m.player}, you cannot touch others`);
			r = await rowIs(/touch/i);
			check("\"you cannot touch others\" shows too", r.ok, r.t);
			console.log(`    the row: ${r.t}`);
			step("Helper clicks the speech chip.");
			const clicked = await popClick(helper, /speak|silen|voice/i, ".echs-pop-onnow button");
			check("the chip is there to click", !!clicked, clicked);
			const typed = await helper("eval", `document.getElementById("InputChat")?.value ?? ""`);
			check("  a click types the release into Helper's chat box (not sent: DW asked for typed)", /speak/i.test(typed), typed);
			await order(typed);
			const from = await helper("seq");
			await missy("say", "can you hear me now");
			check("the click typed the release: she is heard", !!(await heardHer(m, from, "can you hear me now", 6)));
			r = await rowIs(/speak|silen|voice/i, false);
			check("  and the chip goes from the open popup", r.ok, r.t);
			step("Missy uses her safeword with Helper's popup still open.");
			await wakeUp();
			r = await rowIs(/./, false, 8);
			check("the row goes without Helper touching anything", r.ok, r.t);
			await closePopup(helper);
		},
	},
	61: {
		title: "She does it: \"whenever you touch anyone\", herself apart, sometimes, how many at once, and trying to loop it (v1.97.0)",
		async run({ m, h }) {
			/** Missy caresses someone's arm by her own hand, as if clicked. */
			const strokes = async (number) => {
				const ran = await missy("eval", `(() => { const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${number});
					const a = ActivityAllowedForGroup(C, "ItemArms").find((a) => a.Activity.Name === "Caress"); if (!a) return "BC does not allow it";
					ActivityRun(Player, C, AssetGroupGet("Female3DCG", "ItemArms"), a); return "ran"; })()`);
				if (ran !== "ran") throw new Error(`stroking ${number}: ${ran}`);
			};
			/** Does she say these words within a few seconds of it? */
			const says = async (words, what) => { const from = await helper("seq"); await what(); return !!(await heardHer(m, from, words, 5)); };
			const dice = (code) => missy("eval", `window.__random ??= Math.random; Math.random = ${code}; 1`);
			const REST = 16_000;
			await newSubject(["triggerControl", "forcedSpeech", "selfTouchControl", "compelActivity", "carryForward"]);
			await putUnder(h, 80);
			const saved = await plant(m, "whenever you touch anyone, you will say 'so soft'");
			check("planted, and told when", /when they touch anyone/.test(saved), saved);
			check("under: touching Helper does nothing", !(await says("so soft", () => strokes(h.number))));
			const no = await tell(`${m.player}, whenever you touch ${h.player}, you will say 'mine'`, "\\[trigger\\] ");
			check("a second one on the same touch is refused", /Not set up: only one/.test(no), no);
			await plant(m, "sometimes when you touch anyone, you will say 'my hands wander'");
			await plant(m, "whenever you touch yourself, you will touch yourself");
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(REST);
			await dice("() => 0.99");
			check("awake, she touches Helper: it goes off", await says("so soft", () => strokes(h.number)));
			check("again at once: it rests", !(await says("so soft", () => strokes(h.number))));
			await pause(REST);
			let from = await helper("seq");
			await strokes(m.number);
			await pause(6000);
			const chat = await helper("chat", "30");
			check("herself: not the one for anyone", !(await helper("waitfrom", String(from), "1", `^${m.number} \\{.*so soft`)));
			from = await helper("seq");
			await pause(REST + 4000);
			check("  and touching herself does not feed itself: quiet after", !(await helper("waitfrom", String(from), "1", `^${m.number} \\{"Type":"Activity"`)), chat);
			await dice("() => 0");
			from = await helper("seq");
			await strokes(h.number);
			check("the dice land: the always, and the sometimes joins it", !!(await heardHer(m, from, "so soft", 8)) && !!(await heardHer(m, from, "wander", 8))); // the game may stutter the words
			await missy("eval", "Math.random = window.__random; 1");
			step("Held off others: no touch, so nothing.");
			await putUnder(h, 80);
			await order(`${m.player}, you cannot touch others`);
			await order(`${m.player}, that will stay with you`);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(REST);
			from = await helper("seq");
			check("awake and held: nothing goes off", !(await says("so soft", () => strokes(h.number))));
			check("  since her hand never landed", !(await helper("waitfrom", String(from), "1", `^${m.number} \\{.*ItemArms-Caress`)));
			await wakeUp();
		},
	},
	62: {
		title: "Sometimes, every other time and the second time, on being touched; hammering it (v1.98.0)",
		async run({ m, h }) {
			/** Helper caresses Missy's arm, as if clicked. */
			const stroke = async () => {
				const ran = await helper("eval", `(() => { const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${m.number});
					const a = ActivityAllowedForGroup(C, "ItemArms").find((a) => a.Activity.Name === "Caress"); if (!a) return "BC does not allow it";
					ActivityRun(Player, C, AssetGroupGet("Female3DCG", "ItemArms"), a); return "ran"; })()`);
				if (ran !== "ran") throw new Error(`stroking: ${ran}`);
			};
			const dice = (code) => missy("eval", `window.__random ??= Math.random; Math.random = ${code}; 1`);
			const REST = 16_000;
			/** One stroke (or several at once): which of the words does she say? */
			const strokes = async (n = 1) => {
				const from = await helper("seq");
				for (let i = 0; i < n; i++) await stroke();
				await pause(4000);
				const said = [];
				for (const w of ["maybe", "second", "twice"]) if (await heardHer(m, from, w, 1)) said.push(w);
				return said.join(" ");
			};
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 80);
			const some = await plant(m, "sometimes when anyone touches you, you will say 'maybe'");
			check("sometimes: planted and told", /sometimes, when anyone touches them/.test(some), some);
			const every = await plant(m, "every other time anyone touches you, you will say 'second'");
			check("every other time: planted and told", /every 2nd time/.test(every), every);
			const once = await plant(m, "the second time anyone touches you, you will say 'twice'");
			check("the second time: planted and told", /the 2nd time/.test(once), once);
			await dice("() => 0.99");
			check("under: a touch does nothing and is not counted", (await strokes()) === "");
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(REST);
			const a = await strokes(4);
			check("four quick touches: one count, no luck", a === "", a);
			await pause(REST - 4000);
			const b = await strokes();
			check("the next touch: both counts come up", b === "second twice", b);
			await pause(REST - 4000);
			await dice("() => 0");
			const c = await strokes();
			check("the third: only the lucky one", c === "maybe", c);
			await pause(REST - 4000);
			await dice("() => 0.99");
			const d = await strokes();
			check("the fourth: every other time again; the second time is used up", d === "second", d);
			await missy("eval", "Math.random = window.__random; 1");
			await wakeUp();
		},
	},
	63: {
		title: "A routine with a suggestion and a trigger in it: recorded, run, both land; the Sets tab says so (v1.98.1)",
		async run({ m, h }) {
			const name = `Mix ${Date.now() % 10000}`;
			await newSubject(["triggerControl", "forcedSpeech", "postureControl"]);
			await putUnder(h, 80);
			await openPopup(helper);
			await popTab(helper, "Sets");
			try {
				check("a set of triggers is what it starts on, and says what it keeps", await popShows(helper, /Set of triggers: keeps only triggers/));
				await popClick(helper, /^routine$/);
				check("routine: suggestions and triggers together", await popShows(helper, /Routine: keeps everything you say to them/));
				console.log(`    picture: ${await helper("shot", "test63-sets")}`);
				await inPopup(helper, `const i = pop.querySelector('input[placeholder="new routine name"]'); i.value = ${JSON.stringify(name)}; i.dispatchEvent(new Event("input")); return 1`);
				check("recording starts", !!(await popClick(helper, /^record from/)) && (await popShows(helper, /Recording/)));
				await order(`${m.player}, kneel`);
				await plant(m, "your trigger word is velvet rope", "you will say 'soft'");
				check("saved, all of it", !!(await popClick(helper, /^stop and save$/)) && (await popShows(helper, /Saved the routine|routine, 4 lines/)));
				await feel(`${m.player}, wake up`, "You come out of trance");
				await tell(`${m.player}, forget all your triggers`, "\\[trigger\\] ").catch(() => "");
				await moveHerself(null);
				await putUnder(h, 80);
				await popTab(helper, "Sets"); // it opens Suggestions when someone goes under
				check("the popup offers to run it on Missy", await popShows(helper, /run on /, 15));
				await popClick(helper, /^run on /);
				await pause(1500);
				console.log(`    picture: ${await missy("shot", "test63-asked")}`);
				const box = await missy("eval", `(() => { const b = [...document.querySelectorAll("button")].find((b) => b.offsetParent && /^Let them$/i.test(b.textContent.trim())); b?.click(); return !!b; })()`);
				check("Missy is asked first, and lets them", box);
				await pause(36_000); // four lines, 10 s apart
				check("the suggestion landed: she kneels", /Kneel/.test(JSON.stringify(await missy("eval", "Player.ActivePose"))));
				await feel(`${m.player}, wake up`, "You come out of trance");
				const from = await helper("seq");
				await helper("say", "velvet rope");
				check("the trigger landed: she says it", !!(await heardHer(m, from, "soft", 8)));
			} finally {
				await popClick(helper, /^(cancel|stop)$/);
				await closePopup(helper);
			}
			await wakeUp();
		},
	},
	64: {
		title: "\"On you now\" on her Me tab: what she heard, a note for what she did not (v1.98.2)",
		async run({ m, h }) {
			await newSubject(["postureControl", "speechRestriction", "movementRestriction", "hearingControl"]);
			await putUnder(h, 95);
			await openPopup(missy);
			await popTab(missy, "Me");
			try {
				await order(`${m.player}, kneel`);
				check("kneeling is listed, no note", (await popShows(missy, /On you now:\s*kneel/)) && !/hidden effects/.test(await popText(missy)));
				await order(`${m.player}, my words slip past you`);
				check("the veil: only the note", await popShows(missy, /There are hidden effects on you/));
				await order(`${m.player}, you cannot move`);
				const text = await popText(missy);
				check("an order she did not catch is not listed", !/can.?t move|cannot move/.test(text), text);
				check("  but it holds her", /movement-block|held:freeze/.test(JSON.stringify(await missy("eval", "Player.CanWalk() ? 'free' : 'held:freeze'"))));
				console.log(`    picture: ${await missy("shot", "test64-me")}`);
				check("Helper still sees it", (await openPopup(helper), await popTab(helper, "Suggestions"), await popShows(helper, /can.?t move|cannot move/)));
				await order(`${m.player}, you can hear my words again`);
				await order(`${m.player}, you cannot move`);
				check("said again so she hears it: listed, the note gone", (await popShows(missy, /can.?t move|cannot move/)) && !/hidden effects/.test(await popText(missy)));
			} finally {
				await closePopup(missy);
				await closePopup(helper);
			}
			await wakeUp();
		},
	},
	65: {
		title: "The whisper switch: typed only, sent as a whisper, lands, and the next line is out loud (v1.99.0)",
		async run({ m, h }) {
			await newSubject(["postureControl", "speechRestriction"]);
			await putUnder(h, 80);
			await openPopup(helper);
			await popTab(helper, "Suggestions");
			const box = () => helper("eval", "document.getElementById('InputChat').value");
			const enter = () => helper("eval", "ChatRoomSendChat(); 'sent'");
			const kneels = () => missy("eval", "JSON.stringify(Player.ActivePose ?? [])");
			try {
				// v1.102.4: every tab on one row. Helper has no Me tab here, so one is put in while measuring.
				const row = await helper("eval", `(() => {
					const tabs = document.querySelector(".echs-pop-tabs"), me = tabs.firstChild.cloneNode();
					me.textContent = "Me"; tabs.prepend(me);
					const all = [...tabs.children], out = { tabs: all.length, rows: new Set(all.map((t) => t.offsetTop)).size, spare: Math.round(tabs.getBoundingClientRect().right - 8 - all.at(-1).getBoundingClientRect().right) };
					me.remove(); return JSON.stringify(out); })()`);
				check("all seven tabs on one row", /"tabs":7,"rows":1,/.test(row), row);
				console.log(`    tabs: ${row}`);
				check("the switch is there, off", !!(await popClick(helper, /^Whisper: off$/)));
				await popClick(helper, /^\+ +Body & pose/);
				await popClick(helper, /^kneel$/);
				check("a click types the whisper", (await box()) === `/whisper ${m.number} ${m.player}, kneel`, await box());
				console.log(`    picture: ${await helper("shot", "test65-whisper")}`);
				await pause(3000);
				check("  and sends nothing", !/Kneel/.test(await kneels()), await kneels());
				const mfrom = await missy("seq");
				await enter();
				const got = await missy("waitfrom", String(mfrom), "10", `"Type":"Whisper".*kneel|kneel.*"Type":"Whisper"`);
				check("Enter: she gets it as a whisper, not chat", !!got, got);
				await pause(6000);
				check("  and kneels", /Kneel/.test(await kneels()), await kneels());
				check("the next thing typed is not whispered", (await helper("eval", "ChatRoomTargetMemberNumber")) == -1);
				await popClick(helper, /^Whisper: on$/);
				await popClick(helper, /^↺ stand/);
				check("off: typed out loud", (await box()).startsWith(`${m.player}, `), await box());
				await enter();
				await pause(6000);
				check("  and it lands", !/Kneel/.test(await kneels()), await kneels());
			} finally {
				await helper("eval", "document.getElementById('InputChat').value = ''; 1");
				await closePopup(helper);
			}
			await wakeUp();
		},
	},
	66: {
		title: "\"Whenever you struggle\": the activity, the game's own mini-game, the chat room struggle, and dodging it (v1.100.0)",
		async run({ m, h }) {
			const run = async (code) => { const r = await missy("eval", `(() => { const item = InventoryGet(Player, "ItemArms"); ${code}; return "ran"; })()`); if (r !== "ran") throw new Error(r); };
			/** Does she say it (1 or 0) from now, over some seconds of `what`? */
			const count = async (what, wait) => { const from = await helper("seq"); await what(); await pause(wait); return (await heardHer(m, from, "it caught me", 1)) ? 1 : 0; };
			const mash = (n) => run(`for (let i = 0; i < ${n}; i++) StruggleStrengthProcess(false)`);
			const open = () => run(`StruggleMinigameStart(Player, "Strength", item, null, DialogStruggleStop)`);
			const shut = () => run("StruggleMinigameStop()");
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 80);
			const saved = await plant(m, "whenever you struggle, you will say 'it caught me'");
			check("planted, and told when", /when they struggle/.test(saved), saved);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await tie(helper, m.number, "ItemArms", "LeatherArmbinder");
			await pause(2500);
			check("the mini-game opened and closed: nothing", (await count(async () => { await open(); await pause(2000); await shut(); }, 2000)) === 0);
			let n = await count(async () => { await open(); await mash(8); }, 4000);
			check("she pulls at it: once", n === 1, n);
			n = await count(async () => { await shut(); await open(); await mash(8); await shut(); }, 3000);
			check("closed and tried again at once: it rests", n === 0, n);
			await pause(9000);
			n = await count(() => run(`const a = ActivityAllowedForGroup(Player, "ItemArms").find((a) => a.Activity.Name === "StruggleArms"); if (!a) return "BC does not allow it"; ActivityRun(Player, Player, AssetGroupGet("Female3DCG", "ItemArms"), a)`), 4000);
			check("Struggle, the activity: it goes off", n === 1, n);
			await pause(12500);
			n = await count(() => run("StruggleChatRoomStart(item)"), 4000);
			check("struggling in the chat room: at once", n === 1, n);
			n = await count(async () => {}, 30000);
			check("  still at it: again after 30 seconds", n === 1, n);
			await run("StruggleChatRoomStop(); InventoryRemove(Player, 'ItemArms'); ChatRoomCharacterItemUpdate(Player, 'ItemArms')");
			await wakeUp();
		},
	},
	67: {
		title: "What she can't do, she tries: a failed attempt, the building, and a gagged kiss that is a real one (v1.101.0)",
		async run({ m, h }) {
			/** What the room (Helper) sees of one order, or "". */
			const seen = async (line, re, seconds = 6) => { const from = await helper("seq"); await helper("say", line); return (await helper("waitfrom", String(from), String(seconds), re)) || ""; };
			await newSubject(["postureControl", "compelActivity", "compelTouchOthers", "undressControl"]);
			await putUnder(h, 80);
			await tie(helper, m.number, "ItemArms", "LeatherArmbinder");
			await pause(2500);
			let got = await seen(`${m.player}, touch your breasts`, "(fingers twitch|tries to reach)[^\"]*breasts");
			check("bound: the room sees her try to touch herself", !!got, got);
			const blush = await missy("eval", `String(InventoryGet(Player, "Blush")?.Property?.Expression)`);
			check("  she blushes with it", /Low|Medium|High/.test(blush), blush);
			got = await seen(`${m.player}, touch your breasts`, "fingers|squirms|pulls hard", 4);
			check("  said again at once: no second try", !got, got);
			await pause(9000);
			got = await seen(`${m.player}, touch your breasts`, "(squirms, trying|pulls hard, fingers)[^\"]*breasts");
			check("  again after 10 seconds: harder", !!got, got);
			await pause(10500);
			check("  her face went back by itself", /undefined|null/.test(await missy("eval", `String(InventoryGet(Player, "Eyebrows")?.Property?.Expression)`)));
			got = await tell(`${m.player}, spank me`, "They tried: their arms or hands are bound");
			check("a spank, bound: the hypnotist is told why", !!got, got);
			await pause(10500);
			got = await seen(`${m.player}, strip`, "fumbles at|starts to undo something");
			check("strip, bound: she fumbles", !!got, got);
			await tie(helper, m.number, "ItemMouth", "BallGag");
			await pause(2500);
			got = await seen(`${m.player}, kiss me`, "GaggedKiss");
			check("gagged: a real gagged kiss", !!got, got);
			await pause(8500);
			got = await seen(`${m.player}, lick my neck`, "only the gag gets there|no use to");
			check("a lick, gagged: only a try", !!got, got);
			await missy("eval", `for (const g of ["ItemArms", "ItemMouth"]) InventoryRemove(Player, g); ChatRoomCharacterUpdate(Player); 1`);
			await wakeUp();
		},
	},
	68: {
		title: "What someone else does as the cue, and the guard against endless loops, over the real wire (v1.102.0)",
		async run({ m, h }) {
			const count = async (words, what, wait = 5000) => { const from = await helper("seq"); await what(); await pause(wait); return (await heardHer(m, from, words, 1)) ? 1 : 0; };
			const pose = (p) => helper("eval", `PoseSetActive(Player, ${p ? `"${p}"` : "null"}, true); ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose }); 1`);
			const list = (who) => helper("eval", `ServerSend("ChatRoomChat", { Content: "HypnoMsg", Type: "Hidden", Target: null, Dictionary: [{ message: { type: "reaction", who: ${JSON.stringify(who)} } }] }); 1`);
			await pose(null);
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 80);
			const refused = await tell(`${m.player}, whenever anyone kneels, you will say 'down she goes'`, "Not set up");
			check("anyone at all: refused, with the reason", /someone in particular/.test(refused), refused);
			let saved = await plant(m, "whenever I kneel, you will say 'down she goes'");
			check("planted, and told when", /when you kneel/.test(saved), saved);
			saved = await plant(m, "whenever I am gagged, you will say 'so quiet'");
			check("gagged: planted", /when you are gagged/.test(saved), saved);
			saved = await plant(m, "whenever I spank anyone, you will say 'that stings'");
			check("a spank: planted", /when you spank anyone/.test(saved), saved);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(2500);
			const from = await helper("seq");
			let n = await count("down she goes", () => pose("Kneel"));
			check("Helper kneels: she says it", n === 1, n);
			const wire = await helper("waitfrom", String(from), "2", '"type":"reaction"');
			check("  and her ECHS told the room she has reacted", !!wire && wire.includes(String(m.number)), wire);
			await pose(null);
			n = await count("so quiet", () => tie(missy, h.number, "ItemMouth", "BallGag"));
			check("Helper is gagged: she says it", n === 1, n);
			await helper("eval", `InventoryRemove(Player, "ItemMouth"); ChatRoomCharacterUpdate(Player); 1`);
			n = await count("that stings", () => helper("eval", `(() => { const C = ChatRoomCharacter.find((c) => c.MemberNumber === ${m.number}); const a = ActivityAllowedForGroup(C, "ItemButt").find((a) => a.Activity.Name === "Spank"); if (!a) return "BC does not allow it"; ActivityRun(Player, C, AssetGroupGet("Female3DCG", "ItemButt"), a); return "ran"; })()`));
			check("Helper spanks her: she says it", n === 1, n);
			await pause(45000);
			await list([h.number, m.number]);
			n = await count("down she goes", () => pose("Kneel"));
			check("a kneel that is itself an answer to hers: she does not go round again", n === 0, n);
			await pose(null);
			await pause(11000);
			n = await count("down she goes", () => pose("Kneel"));
			check("  by hand a little later: she says it again", n === 1, n);
			await pose(null);
			await wakeUp();
		},
	},
	69: {
		title: "\"I trust you\" asks her first (v1.106.0)",
		async run({ h }) {
			const box = () => missy("eval", '!!document.getElementById("echs-ask")');
			const click = (word) => missy("eval", `[...document.querySelectorAll("#echs-ask button")].find((b) => b.textContent === "${word}")?.click(); 1`);
			const lets = async () => (await doThen(() => helper("say", `/echs induce ${h.target}`), { missy: "is attempting to hypnotize you|you let them" })).missy ?? "";
			await newSubject();
			step("A denial and a half-sure line.");
			for (const line of ["I never said I trust you", "I think I trust you"]) {
				await missy("say", `${line}, ${h.player}`);
				await pause(1500);
				check(`"${line}": no box`, !(await box()));
			}
			step("A clear one, answered No.");
			await missy("say", `I trust you, ${h.player}`);
			await pause(1500);
			check("the box asks", !!(await box()));
			console.log(`    picture: ${await missy("shot", "test69-trust")}`);
			await click("No");
			let line = await lets();
			check("No: the induction asks her as always", /attempting/.test(line), line);
			await newSubject();
			step("And Yes.");
			await missy("say", `I trust you, ${h.player}`);
			await pause(1500);
			await click("Yes");
			await pause(1000);
			line = await lets();
			check("Yes: it goes ahead without asking", /you let them/.test(line), line);
			await wakeUp();
		},
	},
	70: {
		title: "An error while ECHS reads a line: the line still shows (v1.107.0)",
		async run({ m, h }) {
			// Throws only when ECHS's own reading asks for the sender, never for BC.
			const say = (words, fn) => missy("eval", `(() => { const d = { Type: "Whisper", Content: ${JSON.stringify(words)}, Dictionary: [] };
				Object.defineProperty(d, "Sender", { enumerable: true, get() { if (new Error().stack.split("\\n").some((l) => l.includes(${JSON.stringify(fn)}))) { window.__threw = (window.__threw ?? 0) + 1; throw new Error("probe"); } return ${h.number}; } });
				try { ChatRoomMessage(d); return "ok"; } catch (e) { return String(e); } })()`);
			await newSubject(["postureControl"]);
			await putUnder(h, 80);
			await missy("eval", "window.__threw = 0; Error.stackTraceLimit = 50; 1");
			const from = await missy("seq");
			const got = await say("kneel, the broken line", "readChatLine");
			check("ECHS's reading did fail", (await missy("eval", "window.__threw")) > 0);
			check("  and the error went no further", got === "ok", got);
			check("  she still sees the line", !!(await missy("waitfrom", String(from), "5", "the broken line")));
			await pause(2000);
			check("  and nothing answered it", (await poseIs(m.number, /Kneel/, false)).ok);
			await helper("say", `${m.player}, kneel`);
			check("the next line works as always", (await poseIs(m.number, /Kneel/)).ok);
			await wakeUp();
		},
	},
	71: {
		title: "Hidden trigger setup: off her screen, still given to other add-ons (v1.108.0)",
		async run({ m, h }) {
			// From here on: an earlier test's lines are still in the chat.
			const log = () => missy("eval", '[...document.getElementById("TextAreaChatLog").children].filter((e) => !e.dataset.beforeThis).map((e) => e.innerText).join("\\n")');
			await missy("eval", '[...document.getElementById("TextAreaChatLog").children].forEach((e) => (e.dataset.beforeThis = "1")); 1');
			const others = () => missy("eval", "JSON.stringify(window.__otherAddon)");
			await newSubject(["triggerControl", "forcedSpeech", "suppressTriggerSetup"]);
			await putUnder(h, 90);
			// Another add-on: BC's own way of listening to every line.
			await missy("eval", `window.__otherAddon = []; window.__otherAddonOn ??= (ChatRoomRegisterMessageHandler({ Description: "probe", Priority: 5, Callback: (d, s, msg) => { if (d.Type === "Chat") window.__otherAddon.push(msg); return false; } }), true); 1`);
			step("Helper plants a trigger, with ordinary talk in between.");
			for (const line of ["your trigger word is copper kettle", "you will say 'ding dong' (all good?)", "what a lovely evening", "remember trigger"]) {
				await helper("say", `${m.player}, ${line}`);
				await pause(1500);
			}
			let seen = await log();
			check("the word and what it does are not on her screen", !/copper kettle|ding dong|remember trigger/i.test(seen), seen.slice(-600));
			check("  the part in parentheses is", /\(all good\?\)/.test(seen), seen.slice(-600));
			check("  and so is ordinary talk", /lovely evening/.test(seen), seen.slice(-600));
			const got = await others();
			check("the other add-on got every line", ["copper kettle", "ding dong", "lovely evening", "remember trigger"].every((w) => got.includes(w)), got);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(2500);
			const from = await helper("seq");
			await helper("say", `${m.player}, copper kettle`);
			await pause(5000);
			check("the trigger was made, and works", !!(await heardHer(m, from, "ding dong", 1)));
			step("With the setting off, the setup shows.");
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 90);
			await helper("say", `${m.player}, your trigger word is silver spoon`);
			await pause(1500);
			check("she sees the line", /your trigger word is/i.test(await log()));
			await wakeUp();
		},
	},
	72: {
		title: "A compulsion that only works while she kneels (v1.109.0)",
		async run({ m, h }) {
			await newSubject(["triggerControl", "forcedSpeech"]);
			await putUnder(h, 90);
			const saved = await plant(m, "whenever I snap my fingers, you will say 'yes dear', but only while you kneel");
			check("the Saved line says only while kneeling", /only while they kneel/.test(saved), saved);
			await feel(`${m.player}, wake up`, "You come out of trance");
			await pause(2500);
			await moveHerself(null);
			await pause(1500);
			let from = await helper("seq");
			await helper("say", "*snaps her fingers");
			check("standing: nothing", !(await heardHer(m, from, "yes dear", 5)));
			check("  and Helper is told nothing", !(await helper("waitfrom", String(from), "1", "only works while")));
			await moveHerself("Kneel");
			await pause(1500);
			from = await helper("seq");
			await helper("say", "*snaps her fingers");
			check("kneeling: it goes off", !!(await heardHer(m, from, "yes dear", 8)));
			await moveHerself(null);
			await wakeUp();
		},
	},
	// Not a test: the pictures in the wiki. `node live.mjs wiki --offline --headless`, then copy shots/*-wiki-<name>.png to
	// wiki/images/<name>.png. Offline only, so no real player's name is in them.
	wiki: {
		title: "The wiki's pictures",
		async run({ m, h }) {
			if (!offline) throw new Error("the wiki's pictures are made with --offline");
			const TABS = ["Permissions", "Inductions", "Trance Defaults", "Awareness", "Triggers", "Planted", "Sets", "Depth", "Stats", "General"];
			const plainVersion = (bot) => bot("eval", '(() => { const v = document.querySelector("#echs-popup .echs-pop-ver"); if (v) v.textContent = v.textContent.replace(/ D$/, ""); return 1; })()');
			const set = `{ name: "Good girl", triggers: [{ label: '"glass harbor"', lines: ["your trigger word is glass harbor", "kneel", "remember trigger"] }], madeAt: Date.now() }`;
			await newSubject(["triggerControl", "postureControl", "movementRestriction", "speechRestriction", "forcedSpeech", "arousalControl", "compelActivity", "illusionControl", "faceControl"],
				`s.trust = [{ memberId: ${h.number}, memberName: ${JSON.stringify(h.player)}, interactions: 60 }]; delete s.access; s.triggerSets = [${set}];`);
			await putUnder(h, 90);
			await plant(m, "your trigger word is copper lantern", "kneel", "you will say 'yes, Mistress'");
			await plant(m, "whenever anyone kisses you, you will say 'thank you', but only while you kneel");
			await order(`${m.player}, kneel for 10 minutes`);
			await order(`${m.player}, you cannot speak`);

			step("The popup, on Helper's side.");
			await openPopup(helper);
			const popupPicture = async (bot, name) => { await bot("eval", 'document.getElementById("InputChat")?.blur(); 1'); await pause(700); await plainVersion(bot); console.log(`    ${await bot("shot", `wiki-popup-${name.toLowerCase()}`, "#echs-popup")}`); };
			for (const name of ["People", "Suggestions", "Triggers", "Sets"]) {
				await inPopup(helper, `[...pop.querySelectorAll("button")].find((b) => b.textContent.trim() === "${name}")?.click(); return 1`);
				await popupPicture(helper, name);
			}
			step("And on Missy's.");
			await openPopup(missy);
			for (const name of ["Me", "Access", "Commands"]) {
				await inPopup(missy, `[...pop.querySelectorAll("button")].find((b) => b.textContent.trim() === "${name}")?.click(); return 1`);
				await popupPicture(missy, name);
			}
			await wakeUp();

			step("The settings: a fresh install with the Balanced setup, so the pictures show the defaults the pages name.");
			await setUp(`for (const k of Object.keys(s)) if (!["version", "trust", "triggers", "triggerSets", "friendsRung", "usingSince"].includes(k)) delete s[k];
				s.features = {}; s.starterState = "done";`);
			const limitsDone = () => missy("eval", `[...document.querySelectorAll("#echs-hard-limits button")].find((b) => b.textContent.startsWith("Done"))?.click(); 1`);
			const openSetup = async () => { await missy("click", "1590", "120"); await pause(900); };
			await missy("press", ".echs-pop-gear");
			await pause(2500);
			await openSetup();
			await missy("click", "480", "552"); // Balanced
			await pause(900);
			await limitsDone();
			await pause(500);
			const tab = async (name) => { await missy("click", "340", String(221 + 72 * TABS.indexOf(name))); await missy("eval", "MouseX = MouseY = -1; 1"); await pause(900); };
			for (const name of TABS) {
				await tab(name);
				if (name === "Permissions") { await missy("click", "600", "458"); await missy("eval", "MouseX = MouseY = -1; 1"); await pause(700); } // opens Body
				console.log(`    ${await missy("shot", `wiki-settings-${name.toLowerCase().split(" ")[0]}`, "151,144,1294,583")}`);
			}
			await tab("Permissions");
			await missy("click", "1610", "384");
			await pause(700);
			console.log(`    ${await missy("shot", "wiki-hard-limits", "#echs-hard-limits")}`);
			await limitsDone();
			await pause(500);
			await openSetup();
			const setupPicture = async (name) => { await missy("eval", "MouseX = MouseY = -1; 1"); await pause(700); console.log(`    ${await missy("shot", name, "200,97,1200,633")}`); };
			await setupPicture("wiki-wizard-start");
			await missy("click", "550", "744"); // the questions
			await pause(500);
			await missy("click", "1000", "444"); // Subject, or both
			for (let page = 0; page < 2; page++) { await missy("click", "1600", "854"); await pause(500); } // to the third
			await setupPicture("wiki-wizard-question");
			await missy("click", "1380", "854"); // Cancel
			await pause(500);
			await backToRoom();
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
const picked = argv.includes("all") ? Object.keys(TESTS).filter((n) => n !== "wiki") : argv.filter((a) => Object.hasOwn(TESTS, a));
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
const SLOW = { 43: 220, 38: 110, 36: 110, 14: 170, 17: 140, 15: 120, 13: 165, 27: 75, 16: 65 };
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
