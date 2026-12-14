// The class bot on its own (job11.md): the teacher and the subject as two accounts of their own,
// in a room of their own. For now the classes run inside GreeterBot (Missys Helper) instead, which
// is the same teacher account: run this only with GreeterBot stopped, or with another teacher
// account in secrets.json. Which accounts play the teacher and the subject is secrets.json alone.
//
//   npm install
//   node classbot.mjs          (only when DW starts it; rule 12)
//
// The classroom itself (commands, queue, playing) is classroom.mjs, shared with GreeterBot.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "./client.mjs";
import { createClassroom } from "./classroom.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LOG_FILE = path.join(HERE, "session.log");

function log(kind, text, data) {
	const stamp = new Date().toISOString().slice(11, 23);
	const line = `[${stamp}] ${kind.padEnd(14)} ${text}${data ? " " + JSON.stringify(data) : ""}`;
	console.log(line);
	try {
		fs.appendFileSync(LOG_FILE, line + "\n");
	} catch {
		/* never let logging break a class */
	}
}

const SECRETS_FILE = path.join(HERE, "secrets.json");
let secrets;
try {
	secrets = JSON.parse(fs.readFileSync(SECRETS_FILE, "utf-8"));
} catch (err) {
	console.error(fs.existsSync(SECRETS_FILE) ? `${SECRETS_FILE} is not valid JSON: ${err.message}` : `No ${SECRETS_FILE}. Copy secrets.example.json to secrets.json and fill it in.`);
	process.exit(1);
}
const {
	teacher: teacherLogin = {},
	subject: subjectLogin = {},
	roomName = "ECHS Classes",
	origin = "https://www.bondageprojects.elementfx.com",
	admins = [],
	space = "X",
	publicRoom = true,
} = secrets;
if (!teacherLogin.username || !teacherLogin.password) {
	console.error(`secrets.json: "teacher" needs a username and password.`);
	process.exit(1);
}

function roomConfig(me) {
	const roles = publicRoom ? ["All"] : ["Admin"];
	return {
		Name: roomName,
		Description: "ECHS classes: type /bot help",
		Background: "IntroductionDark",
		Space: space,
		Game: "",
		Admin: [...new Set([me, ...admins])].filter((n) => Number.isInteger(n) && n > 0),
		Ban: [],
		Limit: 20,
		BlockCategory: [],
		Language: "EN",
		Visibility: roles,
		Access: roles,
	};
}

let classroom = null;
const teacher = createClient({
	label: "teacher",
	...teacherLogin,
	origin,
	roomName,
	mayCreate: true,
	roomConfig,
	exitOnLoginFail: true,
	log,
	onMessage: (data) => classroom?.handle(data),
	onRoom: () => classroom?.roomChanged(),
});

classroom = createClassroom({
	teacher: {
		me: () => teacher.me,
		name: () => teacher.name,
		inRoom: (n) => teacher.room.has(n),
		people: () => [...teacher.room.keys()].filter((n) => n !== teacher.me),
		nameOf: (n) => teacher.room.get(n) ?? String(n),
		// The classroom paces these itself; the client's own pacing adds no harm.
		say: (t) => void teacher.say(t),
		emote: (t) => void teacher.emote(t),
		whisper: (n, t) => void teacher.whisper(n, t),
	},
	subjectLogin,
	origin,
	roomName,
	admins,
	classesDir: path.join(HERE, "classes"),
	stateFile: path.join(HERE, "state.json"),
	log,
	answerUnknown: true,
	defaultOpen: true,
});
log("boot", `standalone: room "${roomName}" (${publicRoom ? "public" : "admins only"}), log ${LOG_FILE}`);
