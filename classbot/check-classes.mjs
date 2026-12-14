// Offline check of the class bot (job11.md): no BC, no login.
//
//   npm run check:classes     every class parses; help.mjs and classbot.mjs agree; CLASSES.md is current
//   npm run classes:page      rewrites classbot/CLASSES.md
//
// Part 3 (writing the real classes) adds running each teacher line through ECHS's real parser, as
// testbot/check-scripts.mjs does for test scripts.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseClass } from "./classes.mjs";
import { COMMANDS, renderPage } from "./help.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLASSES_DIR = path.join(HERE, "classes");
const PAGE = path.join(HERE, "CLASSES.md");

const classes = fs
	.readdirSync(CLASSES_DIR)
	.filter((f) => f.endsWith(".txt"))
	.sort()
	.map((f) => parseClass(fs.readFileSync(path.join(CLASSES_DIR, f), "utf-8"), f));

if (process.argv[2] === "page") {
	fs.writeFileSync(PAGE, renderPage(classes));
	console.log(`wrote ${path.relative(process.cwd(), PAGE)} (${classes.filter((c) => !c.errors.length).length} classes)`);
	process.exit(0);
}

const errors = [];
for (const c of classes) errors.push(...c.errors);

// Lines a player reads: BC takes chat as HTML, so < and > swallow words.
for (const c of classes) {
	for (const s of c.steps) if (/[<>]/.test(s.arg)) errors.push(`${c.file}:${s.line}: no < or > in a class (BC reads chat as HTML)`);
}

// Every command in help.mjs has a case in classbot.mjs, and every case is in the help.
const bot = fs.readFileSync(path.join(HERE, "classroom.mjs"), "utf-8");
const block = bot.slice(bot.indexOf("async function command("), bot.indexOf("/** Every ChatRoomMessage the host gets."));
const cases = [...block.matchAll(/case "([a-z]+)":/g)].map((m) => m[1]);
for (const c of COMMANDS) if (!cases.includes(c.word)) errors.push(`help.mjs lists "${c.word}", but classroom.mjs has no case for it`);
for (const w of cases) if (!COMMANDS.some((c) => c.word === w)) errors.push(`classroom.mjs answers "${w}", but help.mjs does not list it`);

const expected = renderPage(classes);
const actual = fs.existsSync(PAGE) ? fs.readFileSync(PAGE, "utf-8").replace(/\r\n/g, "\n") : "";
if (actual !== expected) errors.push("classbot/CLASSES.md is out of date: run npm run classes:page");

if (errors.length) {
	for (const e of errors) console.log(`  ${e}`);
	console.log(`check:classes: ${errors.length} problem(s)`);
	process.exit(1);
}
console.log(`check:classes: ${classes.length} class(es), ${COMMANDS.length} commands, page current. OK`);
