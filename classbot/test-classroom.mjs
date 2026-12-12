// Offline tests for classroom.mjs: a fake teacher (as GreeterBot hands it in) and a fake subject.
//   node classbot/test-classroom.mjs      (part of npm run check:classes)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClassroom, cleanCommand, isClassCommand } from "./classroom.mjs";

let passed = 0, failed = 0;
const check = (name, ok, detail = "") => (ok ? passed++ : (failed++, console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`)));
const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));
/** Until nothing new has been sent for a second (sends are paced 0.7 s apart). */
async function drain() {
	let n = -1;
	while (n !== whispers.length + room.length) {
		n = whispers.length + room.length;
		await settle(1000);
	}
}

check("clean /bot form", cleanCommand(" (!class 2) ") === "class 2");
check("class words", isClassCommand("class 1") && isClassCommand("!help") && !isClassCommand("feedback hi"));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "classroom-"));
fs.mkdirSync(path.join(dir, "classes"));
fs.writeFileSync(path.join(dir, "classes", "01-a.txt"), "title Quick\nlevel Novice\nteacher say {subject}, hello.\nsubject pose Kneel\n");

const TEACHER = 10, SUBJECT = 20, ADMIN = 1, PLAYER = 2;
const here = new Set([TEACHER, ADMIN, PLAYER]);
const whispers = [];
const room = [];
const teacher = {
	me: () => TEACHER,
	name: () => "Missys Helper",
	inRoom: (n) => here.has(n),
	people: () => [...here].filter((n) => n !== TEACHER),
	nameOf: (n) => ({ 1: "Admin", 2: "Player" })[n] ?? String(n),
	say: (t) => room.push(["say", t]),
	emote: (t) => room.push(["emote", t]),
	whisper: (n, t) => whispers.push([n, t]),
};
let subjectMade = 0, subjectClosed = 0;
const DRESSED = [{ Group: "Cloth", Name: "Dress" }, { Group: "Shoes", Name: "Heels" }];
let fakeSubject = null;
const makeSubject = (o) => {
	subjectMade++;
	here.add(SUBJECT);
	const s = {
		me: SUBJECT, name: "Dolly Bot", joined: true, appearance: JSON.parse(JSON.stringify(DRESSED)),
		say: async () => {}, emote: async () => {}, pose: async (p) => room.push(["pose", p.join(",")]), item: async (g, a) => void s.appearance.push({ Group: g, Name: a }), removeItem: async () => {},
		setAppearance: async (b) => { s.appearance = JSON.parse(JSON.stringify(b)); room.push(["outfit", b.map((i) => i.Name).join(",")]); },
		rejoin: () => {}, close: () => { subjectClosed++; here.delete(SUBJECT); },
	};
	fakeSubject = s;
	setTimeout(() => o.onJoined?.(), 10);
	return s;
};
const log = () => {};
const make = (extra = {}) => createClassroom({ teacher, subjectLogin: { username: "dolly", password: "x" }, origin: "o", roomName: "r", admins: [ADMIN], classesDir: path.join(dir, "classes"), stateFile: path.join(dir, "state.json"), log, extraHelp: ["/bot feedback your message: a note for the host."], answerUnknown: false, defaultOpen: false, makeSubject, ...extra });
const botCmd = (from, text) => ({ Sender: from, Type: "Hidden", Content: `ChatRoomBot ${text}` });
const lastTo = (n) => whispers.filter((w) => w[0] === n).map((w) => w[1]);

const cr = make();
check("starts closed, no subject", !cr.open && subjectMade === 0);
check("feedback is the host's", cr.handle(botCmd(PLAYER, "feedback hello")) === false);
check("a plain whisper is the host's", cr.handle({ Sender: PLAYER, Type: "Whisper", Content: "thanks for the note" }) === false);
check("ordinary chat is ignored", cr.handle({ Sender: PLAYER, Type: "Chat", Content: "class is fun" }) === false);
check("help is the classroom's", cr.handle(botCmd(PLAYER, "help")) === true);
await drain();
const help = lastTo(PLAYER).join("\n");
check("help has the host's lines", /feedback your message/.test(help) && /\/bot class 1/.test(help) && !/classroom on/.test(help));
whispers.length = 0;
cr.handle(botCmd(PLAYER, "class 1"));
await drain();
check("closed refuses a class", /closed/.test(lastTo(PLAYER).join()), lastTo(PLAYER).join());
whispers.length = 0;
cr.handle(botCmd(PLAYER, "classroom on"));
await drain();
check("players cannot open it", /Only the bot's admins/.test(lastTo(PLAYER).join()) && !cr.open);
cr.handle({ Sender: ADMIN, Type: "Whisper", Content: "classroom on" });
await drain();
check("admin opens it, subject logs in", cr.open && subjectMade === 1, String(subjectMade));
check("first arrival saves her outfit", JSON.parse(fs.readFileSync(path.join(dir, "state_outfit.json"), "utf-8")).length === 2);
// A player ties her up and takes her dress off between classes.
fakeSubject.appearance = [{ Group: "Shoes", Name: "Heels" }, { Group: "ItemArms", Name: "Rope" }];
check("open is saved", JSON.parse(fs.readFileSync(path.join(dir, "state.json"), "utf-8")).open === true);
whispers.length = 0;
cr.handle({ Sender: PLAYER, Type: "Chat", Content: "(!class quick" });
await drain();
check("a class starts from ! chat", lastTo(PLAYER).some((t) => /Starting "Quick"/.test(t)), lastTo(PLAYER).join());
await settle(6000); // the opening note, then 4 s before the first line
check("the teacher speaks with the subject's full name", room.some((r) => r[0] === "say" && r[1] === "Dolly Bot, hello."), JSON.stringify(room));
cr.handle(botCmd(ADMIN, "classroom off"));
await drain();
check("closing mid-class keeps the subject", subjectClosed === 0);
await settle(12000);
check("class ended in her default outfit", room.some((r) => r[0] === "outfit" && r[1] === "Dress,Heels") && JSON.stringify(fakeSubject.appearance) === JSON.stringify(DRESSED), JSON.stringify(room.slice(-3)));
check("then the subject leaves", subjectClosed === 1);
cr.close();

console.log(`classroom: ${passed} passed, ${failed} failed`);
fs.rmSync(dir, { recursive: true, force: true });
if (failed) process.exit(1);
