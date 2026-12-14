// Every command the class bot answers, in one table (job11.md: "built like StripDiceBot's help").
// The in-game help and classbot/CLASSES.md are both made from it, and `npm run check:classes`
// fails if a command here has no `case` in classbot.mjs, if one there is missing here, or if
// CLASSES.md is out of date (`npm run classes:page` rewrites it). Pure: no I/O.

import { LEVELS, classPoints } from "./classes.mjs";

export const COMMANDS = [
	{ word: "help", usage: "help", text: "This list." },
	{ word: "classes", usage: "classes", text: "The classes, with their numbers and levels." },
	{ word: "class", usage: "class 1", text: "Start a class by its number (or name). If one is playing, you join the queue." },
	{ word: "queue", usage: "queue", text: "What is playing and who is waiting." },
	{ word: "cancel", usage: "cancel", text: "Take your class out of the queue." },
	{ word: "pause", usage: "pause", text: "Pause your class after the line being played." },
	{ word: "next", usage: "next", text: "Carry on after a pause, or skip the wait before the next line." },
	{ word: "stop", usage: "stop", text: "End your class." },
	{ word: "classroom", usage: "classroom on / classroom off", text: "Open or close classes.", admin: true },
	{ word: "clear", usage: "clear", text: "Empty the queue.", admin: true },
	{ word: "reload", usage: "reload", text: "Read the class files again.", admin: true },
	{ word: "status", usage: "status", text: "Classroom open or closed, the class playing, the queue.", admin: true },
	{ word: "outfit", usage: "outfit save / outfit reset", text: "Keep what the subject bot wears now as her default, or put her back in it. Every class ends with her back in it.", admin: true },
	{ word: "join", usage: "join", text: "The subject bot leaves and rejoins the room.", admin: true },
];

export const HOW_TO_ASK = "Type /bot and a command in the chat box (only I see it), or whisper me the command.";

/** The help, as lines to whisper. */
export function helpLines(isAdmin) {
	const lines = [HOW_TO_ASK];
	for (const c of COMMANDS) if (!c.admin) lines.push(`/bot ${c.usage}: ${c.text}`);
	if (isAdmin) {
		lines.push("Admin:");
		for (const c of COMMANDS) if (c.admin) lines.push(`/bot ${c.usage}: ${c.text}`);
	}
	return lines;
}

/** One class, as the list shows it. */
export function classLine(cls, n) {
	return `${n}. ${cls.title} (${cls.level}, ${classPoints(cls)} pt${classPoints(cls) === 1 ? "" : "s"})${cls.about ? `: ${cls.about}` : ""}`;
}

/** The class list, as lines to whisper. */
export function classListLines(classes) {
	const good = classes.filter((c) => !c.errors.length);
	if (!good.length) return ["No classes yet."];
	return ["Classes (say /bot class and a number):", ...good.map((c, i) => classLine(c, i + 1))];
}

/** The page made from the same table: classbot/CLASSES.md. */
export function renderPage(classes) {
	const good = classes.filter((c) => !c.errors.length);
	const out = [
		"# ECHS classes",
		"",
		"<!-- Made by `npm run classes:page` from classbot/help.mjs and classbot/classes/*.txt. Do not edit by hand. -->",
		"",
		"Two bots act out how ECHS works: a teacher and a subject. The subject bot has no ECHS; it acts",
		"from the class script, so a class shows what ECHS does rather than proving it.",
		"",
		HOW_TO_ASK,
		"",
		"## Commands",
		"",
		"| Command | What it does |",
		"|---|---|",
		...COMMANDS.filter((c) => !c.admin).map((c) => `| \`/bot ${c.usage}\` | ${c.text} |`),
		"",
		"## Classes",
		"",
		`Levels: ${LEVELS.join(", ")}.`,
		"",
		"| # | Class | Level | Points | About |",
		"|---|---|---|---|---|",
		...good.map((c, i) => `| ${i + 1} | ${c.title} | ${c.level} | ${classPoints(c)} | ${c.about} |`),
		"",
	];
	return out.join("\n");
}
