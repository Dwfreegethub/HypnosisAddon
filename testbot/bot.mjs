// A hypnotist that follows a script (job10.md).
//
// Testing ECHS needs two clients and precise timing. This bot plays the hypnotist: it says the
// lines under test, speaks the hidden protocol the subject's client expects, watches what it can
// see by itself (her poses, items, effects, what she says, ECHS's replies) and asks the subject
// only for the rest. The subject's client stays the only authority on what landed, so a check the
// bot cannot make becomes a question.
//
// Tests are plain text files in scripts/ (the language is in scripts/README.md); runner.mjs runs
// them. Everything sent and received goes to session.log, and each run writes a report to
// reports/ (both gitignored).
//
//   npm install
//   node bot.mjs          (only when DW starts it; rule 12)
//
// The subject drives it, by whisper, by `/bot <word>` (BC's own command, works gagged and
// silenced), by `/echs bot <word>`, or in room chat with a leading `!`:
//
//   list              the tests
//   run <n|name>      start one
//   next              carry on after a pause or a failed check
//   retry             redo a failed check from the line that set it up
//   stop              end the test (also: abort)
//   status            where we are
//   <anything>        the answer, when the bot asked a question
//
// Tools outside a test: trance [depth] [earned], wake, say <text>, hidden <type>, skill <n>,
// age <days> [n], rooms, join, help.

import { io } from "socket.io-client";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseScript, Run, cleanInput } from "./runner.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BC_SERVER = "https://bondage-club-server.herokuapp.com/";
/** Our namespace on BC's shared Type:"Hidden" channel. MUST match messaging.ts — if these
 * ever disagree the bot talks to itself and everything silently does nothing. */
const HIDDEN_TAG = "HypnoMsg";
const LOG_FILE = path.join(HERE, "session.log");
const SCRIPTS_DIR = path.join(HERE, "scripts");
const REPORTS_DIR = path.join(HERE, "reports");
/** ECHS's testing room (src/log.ts TESTING_ROOM). Forced trances and the bot's private notes
 * only work there, which is what keeps them from ever reaching anyone for real. */
const TESTING_ROOM = "hypno testing";
/** The least time between two things the bot sends, so a long script can't trip BC's flood limit. */
const SEND_GAP_MS = 700;

// --- config ---------------------------------------------------------------------------
let secrets;
const SECRETS_FILE = path.join(HERE, "secrets.json");
{
	// Missing and malformed are DIFFERENT problems and used to print the same sentence, which
	// sent DW hunting for a file that was sitting right there. A trailing comma is not a missing
	// file; say which one it is.
	let raw;
	try {
		raw = fs.readFileSync(SECRETS_FILE, "utf-8");
	} catch {
		console.error(`No ${SECRETS_FILE}.`);
		console.error("Copy secrets.example.json to secrets.json and fill it in.");
		process.exit(1);
	}
	try {
		secrets = JSON.parse(raw);
	} catch (err) {
		console.error(`${SECRETS_FILE} is not valid JSON: ${err.message}`);
		console.error("Usually a missing or extra comma between entries.");
		process.exit(1);
	}
}
const {
	username,
	password,
	roomName = "Hypno testing",
	subjectName = "",
	// Who may drive the bot: member numbers. Absent, only the subject may (the one other person in
	// the test room, or subjectName). Nobody else's words ever reach the runner. They are also the
	// room's admins, which is how they get into the hidden room.
	drivers = [],
	// Which lobby the bot makes its room in when it is first there: "X" mixed (default), "" the
	// female club, "M" male, "Asylum".
	space = "X",
	// The room is hidden and admins-only unless this is true (DW 2026-12-11).
	publicRoom = false,
	// THE ONE THAT MATTERS. Read app.js on the BC server:
	//
	//   function AccountGetEnvironment(socket) {
	//     if (origin header matches ChatRoomProduction) return "PROD";
	//     else if (origin header exists)                return "DEV";
	//     else return (Math.round(Math.random() * 1e12)).toString();
	//   }
	//
	// and then ChatRoomJoin refuses any room where `Acc.Environment != Room.Environment`.
	//
	// A browser sets Origin automatically; a Node socket.io client does not, so without this
	// the bot lands in an Environment named after a random number and can never see a room
	// made in a browser.
	origin = "https://www.bondageprojects.elementfx.com",
} = secrets;

// --- logging --------------------------------------------------------------------------
// Written as it happens rather than buffered: the interesting runs are the ones that hang or
// crash, and a buffer loses exactly those.
function logLine(kind, text, data) {
	const stamp = new Date().toISOString().slice(11, 23);
	const line = `[${stamp}] ${kind.padEnd(9)} ${text}${data ? " " + JSON.stringify(data) : ""}`;
	console.log(line);
	try {
		fs.appendFileSync(LOG_FILE, line + "\n");
	} catch {
		/* never let logging break a run */
	}
}

// --- connection -----------------------------------------------------------------------
const socket = io(BC_SERVER, {
	transports: ["websocket"],
	// Applied to the WebSocket handshake in Node. Must match the site you actually play on,
	// because the server compares the two accounts' Environments and not the string itself.
	extraHeaders: { Origin: origin },
});
let me = 0;
/** memberNumber -> name, from ChatRoomSync. */
const room = new Map();
let subject = null;

socket.on("connect", () => {
	logLine("net", "connected, logging in");
	socket.emit("AccountLogin", { AccountName: username, Password: password });
});

socket.on("LoginResponse", (data) => {
	if (typeof data === "string") {
		logLine("ERROR", `login failed: ${data}`);
		process.exit(1);
	}
	me = data.MemberNumber;
	botName = data.Name || botName;
	logLine("net", `logged in as ${data.Name} (${me})`);

	// The server needs a CHARACTER before it will put us in a room, and logging in does not
	// by itself produce one. Skipping this is why the first version sat there having "joined"
	// nothing: ChatRoomJoin went out and the server never answered at all, which reads
	// exactly like a lost packet. Same sequence the SlaveParking bot uses, which works.
	socket.emit("AccountUpdate", { Inventory: data.Inventory ?? [], OnlineSettings: data.OnlineSettings ?? {} });
	socket.emit("AccountUpdate", { Game: data.Game ?? {} });
	socket.emit("AccountUpdate", { AssetFamily: "Female3DCG" });

	// A beat for the server to apply those before asking it to seat us somewhere.
	setTimeout(tryJoin, 800);
});

// BC ROOMS ARE EPHEMERAL — they exist only while somebody is standing in one. An empty room
// is not an empty room, it is no room, so "CannotFindRoom" usually means the subject is not
// in it yet rather than that anything is wrong. The bot therefore keeps trying, and makes the
// room itself if it is first to arrive.
//
// The two responses are also easy to get wrong: a SUCCESSFUL join answers on
// ChatRoomJoinResponse, but a FAILED one comes back on ChatRoomSearchResponse. Listening only
// to the first is why the fallback below never ran on the first attempt.
let joined = false;
let joinTries = 0;

function tryJoin() {
	if (joined) return;
	joinTries += 1;
	logLine("net", `joining "${roomName}" (attempt ${joinTries})`);
	socket.emit("ChatRoomJoin", { Name: roomName });
}

/** The room as BC R134 takes it, the same shape GreeterBot and SlaveParking use. The old
 * Private/Locked fields are gone from BC (live R134 ChatRoom.js knows only Visibility and Access),
 * and Space "" is the female-only club: a room made that way was one the subject could not get
 * into (2026-12-11). "X" is the mixed lobby; `space` in secrets.json changes it.
 *
 * HIDDEN AND ADMIN-ONLY (DW 2026-12-11: "so everyone does not come in"): only admins see it in the
 * list and only admins may enter. The admins are the bot and everyone in `drivers` (secrets.json),
 * so the subject must be listed there. `publicRoom: true` in secrets.json opens it to all. */
const ROOM_ROLES = () => (publicRoom ? ["All"] : ["Admin"]);
function roomAdmins() {
	return [...new Set([me, ...(Array.isArray(drivers) ? drivers : [])])].filter((n) => Number.isInteger(n) && n > 0);
}
function roomConfig() {
	return {
		Name: roomName,
		Description: "ECHS test bot",
		Background: "IntroductionDark",
		Space: space,
		Game: "",
		Admin: roomAdmins(),
		Ban: [],
		Limit: 10,
		BlockCategory: [],
		Language: "EN",
		Visibility: ROOM_ROLES(),
		Access: ROOM_ROLES(),
	};
}

function createRoom() {
	logLine("net", `creating "${roomName}" (space "${space}", ${publicRoom ? "public" : `hidden, admins only: ${roomAdmins().join(", ")}`})`);
	socket.emit("ChatRoomCreate", roomConfig());
}

// THERE IS NO ChatRoomJoinResponse. The server emits every join outcome — success and
// failure alike — on ChatRoomSearchResponse; `grep -c ChatRoomJoinResponse app.js` is 0.
// Listening for a success event that does not exist is why the bot reported nothing after a
// join that may well have worked.
socket.on("ChatRoomSearchResponse", (data) => {
	if (data === "JoinedRoom" || data === "AlreadyInRoom") {
		joined = true;
		openedThisJoin = false;
		logLine("net", `in "${roomName}"`);
		return;
	}
	if (joined) return;
	if (data === "CannotFindRoom") {
		// Either nobody is in it — BC rooms exist only while occupied — or we cannot SEE it,
		// which is the Environment mismatch above. Make it once so there is somewhere to walk
		// into, then keep knocking.
		if (joinTries <= 1) createRoom();
		else setTimeout(tryJoin, 5000);
		return;
	}
	logLine("net", `join refused: ${JSON.stringify(data)}`);
	setTimeout(tryJoin, 5000);
});

socket.on("ChatRoomCreateResponse", (data) => {
	if (data === "ChatRoomCreated") {
		joined = true;
		openedThisJoin = false;
		logLine("net", `created and joined "${roomName}" — walk in whenever you are ready`);
		return;
	}
	// Somebody made it between our miss and our create, which is the normal race when both
	// sides start at once. Just join it.
	if (data === "RoomAlreadyExist") {
		logLine("net", "room appeared while we were creating it — joining");
		setTimeout(tryJoin, 500);
		return;
	}
	logLine("ERROR", `could not create the room: ${JSON.stringify(data)}`);
	setTimeout(tryJoin, 5000);
});

socket.on("ChatRoomSearchResult", (rooms) => {
	const names = (rooms ?? []).map((r) => `${r.Name} (${r.MemberCount ?? "?"})`);
	logLine("net", `${names.length} room(s) visible to us`, names.slice(0, 20));
	if (!names.length) {
		logLine("net", "NONE — if the subject is standing in one right now, our Environments differ; check `origin` in secrets.json");
	}
});

socket.on("ChatRoomLeaveResponse", () => {
	joined = false;
	logLine("net", "left the room — will try to get back in");
	setTimeout(tryJoin, 2000);
});

// --- what the bot can see of the subject -----------------------------------------------
/** The subject as the room shows her: phase (from her ECHS), pose, items by group, our effects. */
// effects: null until her ECHS answers an effects question (state-query { effects: true }, ECHS
// 1.42.1+). BC never shows ECHS's effects to other players, so the room cannot tell us.
const look = { phase: null, pose: [], items: {}, effects: null };
/** Her messages since the bot started: { kind: said|whisper|hidden, text, type?, message? }. */
const events = [];
let lastUpdate = null;
/** How many effect answers her ECHS has sent: the runner only trusts one newer than its check. */
let effectAnswers = 0;
let botName = "Test bot";

function readCharacter(c) {
	if (!c || c.MemberNumber !== subject?.id) return;
	const app = Array.isArray(c.Appearance) ? c.Appearance : [];
	look.items = {};
	for (const a of app) if (a?.Group && a?.Name) look.items[a.Group] = a.Name;
	look.pose = Array.isArray(c.ActivePose) ? c.ActivePose : [];
	noteLook();
}

/** Only log a look when something changed: BC re-syncs constantly. */
let lastLook = "";
let openedThisJoin = false;
function noteLook() {
	const key = JSON.stringify({ pose: look.pose, effects: look.effects, groups: Object.keys(look.items).sort() });
	if (key === lastLook) return;
	lastLook = key;
	logLine("look", subject?.name ?? "?", { pose: look.pose, effects: look.effects, items: Object.keys(look.items).length });
}

/** Who the subject is, from who is in the room. A driver first (secrets.json `drivers`), then
 * subjectName, then the only other person. NEVER just "whoever is first": while the room was
 * public a stranger walked in, became the subject, and every private reply went to her instead
 * of the driver (2026-12-11). With drivers set and none of them here, there is no subject. */
function pickSubject() {
	const others = [...room.entries()].filter(([n]) => n !== me);
	const listed = Array.isArray(drivers) && drivers.length;
	const picked = listed
		? others.find(([n]) => drivers.includes(n))
		: subjectName
			? others.find(([, name]) => name === subjectName)
			: others.length === 1
				? others[0]
				: undefined;
	if (picked && subject?.id !== picked[0]) {
		subject = { id: picked[0], name: picked[1] };
		logLine("room", `subject is ${subject.name} (${subject.id})`);
	}
	if (!picked && subject) {
		logLine("room", `no subject here now (${others.length} other(s) in the room)`);
		subject = null;
	}
}

socket.on("ChatRoomSync", (data) => {
	room.clear();
	for (const c of data?.Character ?? []) room.set(c.MemberNumber, c.Name);
	pickSubject();
	readCharacter((data?.Character ?? []).find((c) => c.MemberNumber === subject?.id));
	// A room we run whose settings are not what we want (visibility, access, or a driver missing
	// from the admins) is put right, as GreeterBot does. Once per join, so a server that stores it
	// differently cannot make us loop. MemberNumber 0, not our own: the server drops a
	// self-targeted Update without a word.
	const admins = Array.isArray(data?.Admin) ? data.Admin : [];
	const same = (a, b) => Array.isArray(a) && a.length === b.length && b.every((x) => a.includes(x));
	const wrong = !same(data?.Visibility, ROOM_ROLES()) || !same(data?.Access, ROOM_ROLES()) || roomAdmins().some((n) => !admins.includes(n));
	if (admins.includes(me) && !openedThisJoin && wrong) {
		openedThisJoin = true;
		logLine("net", `room settings differ (Visibility ${JSON.stringify(data?.Visibility)}, Access ${JSON.stringify(data?.Access)}, ${admins.length} admin(s)) — updating`);
		socket.emit("ChatRoomAdmin", { MemberNumber: 0, Action: "Update", Room: { ...roomConfig(), Space: data?.Space ?? space, Admin: [...new Set([...admins, ...roomAdmins()])] } });
	}
	if (lc(data?.Name) !== TESTING_ROOM) logLine("WARN", `room "${data?.Name}" is not ECHS's testing room ("Hypno testing"): forced trances and private notes will not work`);
});
// Live R134 ChatRoomSyncMemberJoin(data): data.Character, data.SourceMemberNumber. Someone walking
// in after the bot gets no full sync, so the subject has to be picked here too.
socket.on("ChatRoomSyncMemberJoin", (data) => {
	const c = data?.Character;
	if (!c?.MemberNumber) return;
	room.set(c.MemberNumber, c.Name);
	logLine("room", `${c.Name} (${c.MemberNumber}) came in`);
	pickSubject();
	readCharacter(c);
});
// Live R134 ChatRoomSyncMemberLeave(data): data.SourceMemberNumber.
socket.on("ChatRoomSyncMemberLeave", (data) => {
	const n = data?.SourceMemberNumber;
	if (!n) return;
	logLine("room", `${room.get(n) ?? n} left`);
	room.delete(n);
	pickSubject();
});
socket.on("ChatRoomSyncSingle", (data) => readCharacter(data?.Character));
socket.on("ChatRoomSyncCharacter", (data) => readCharacter(data?.Character));
// Live R134 ChatRoom.js ChatRoomSyncPose(data): data.MemberNumber, data.Pose.
socket.on("ChatRoomSyncPose", (data) => {
	if (data?.MemberNumber !== subject?.id) return;
	look.pose = Array.isArray(data.Pose) ? data.Pose : [];
	noteLook();
});
// Live R134 ChatRoomSyncItem(data): data.Source, data.Item { Target, Group, Name?, Property? }.
socket.on("ChatRoomSyncItem", (data) => {
	const item = data?.Item;
	if (!item || item.Target !== subject?.id || typeof item.Group !== "string") return;
	if (item.Name) look.items[item.Group] = item.Name;
	else delete look.items[item.Group];
	noteLook();
});

// --- talking, paced ---------------------------------------------------------------------
const outbox = [];
let sending = false;
function send(payload, kind, text, data) {
	outbox.push({ payload, kind, text, data });
	if (!sending) pump();
}
async function pump() {
	sending = true;
	while (outbox.length) {
		const m = outbox.shift();
		logLine(m.kind, m.text, m.data);
		socket.emit("ChatRoomChat", m.payload);
		await wait(SEND_GAP_MS);
	}
	sending = false;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lc = (s) => String(s ?? "").toLowerCase();

function say(text) {
	send({ Content: text, Type: "Chat" }, "SAY", text);
}
function emote(text) {
	send({ Content: text, Type: "Emote" }, "EMOTE", text);
}
function whisper(text, target = subject?.id) {
	if (!target) return;
	send({ Content: text, Type: "Whisper", Target: target }, "WHISPER", text);
}
function hidden(message, target = subject?.id ?? null) {
	send({ Content: HIDDEN_TAG, Type: "Hidden", Target: target, Dictionary: [{ message }] }, "SEND", message.type, message);
}

/** Everything the bot tells the subject. Deliberately NOT say() or whisper().
 *
 * A spoken or whispered line from her hypnotist goes through ECHS's speech parser, and the notes
 * are full of hypnosis wording, because they describe hypnosis. A stored trigger once fired from
 * the bot's own instructions (run 7). ECHS's test-note shows the text privately and never touches
 * the parser; it only works in the testing room. */
function note(text) {
	// ECHS shows it as "[text]" already, so no prefix of our own (it read "[...]"). BC reads
	// the line as HTML, so an angle bracket would swallow words ("run <number>" lost "<number>"):
	// any that slip in (a script's own text, say) are shown as look-alikes instead.
	text = String(text).replace(/</g, "‹").replace(/>/g, "›");
	logLine("NOTE", text);
	if (subject?.id) hidden({ type: "test-note", text }, subject.id);
}

// --- her ECHS version --------------------------------------------------------------------
let versionWaiters = [];
let lastVersion = null;
function askVersion() {
	return new Promise((resolve) => {
		if (!subject?.id) return resolve(null);
		versionWaiters.push(resolve);
		hidden({ type: "state-query" }, subject.id);
		setTimeout(() => {
			versionWaiters = versionWaiters.filter((r) => r !== resolve);
			resolve(lastVersion);
		}, 5000);
	});
}

// --- listening ---------------------------------------------------------------------------
function mayDrive(sender) {
	if (sender === me) return false;
	return Array.isArray(drivers) && drivers.length ? drivers.includes(sender) : sender === subject?.id;
}

socket.on("ChatRoomMessage", (data) => {
	if (!data || data.Sender === me) return;
	const from = data.Sender;
	const fromSubject = from === subject?.id;
	// BC's own `/bot <text>` (CommandsDefault.js) arrives as a hidden "ChatRoomBot <text>".
	if (data.Type === "Hidden" && typeof data.Content === "string" && data.Content.startsWith("ChatRoomBot ")) {
		const text = data.Content.slice("ChatRoomBot ".length).trim();
		logLine("RECV", `/bot from ${room.get(from) ?? from}: ${text}`);
		if (mayDrive(from)) command(text.replace(/^[!/]+/, ""));
		return;
	}
	if (data.Type === "Hidden" && data.Content === HIDDEN_TAG) {
		const message = data.Dictionary?.[0]?.message;
		if (!message) return;
		logLine("RECV", `${message.type} from ${room.get(from) ?? from}`, message);
		if (message.type === "test-command" && typeof message.text === "string") {
			if (mayDrive(from)) command(message.text.replace(/^[!/]+/, ""));
			return;
		}
		if (!fromSubject) return;
		events.push({ kind: "hidden", type: message.type, text: message.text ?? "", message });
		if (message.type === "state-response" && Array.isArray(message.effects)) {
			look.effects = message.effects.filter((e) => typeof e === "string");
			effectAnswers++;
			noteLook();
		}
		if (message.type === "state-response" && typeof message.version === "string") {
			lastVersion = message.version;
			for (const r of versionWaiters.splice(0)) r(lastVersion);
		}
		if (message.type === "session-update") {
			lastUpdate = message;
			if (message.phase) {
				look.phase = message.phase;
				active?.run.phaseChanged(message.phase);
			}
			if (message.refusedReason) logLine("REFUSED", message.refusedReason);
		}
		if (message.type === "trigger-status" && /Refused/i.test(message.text ?? "")) logLine("REFUSED", message.text);
		return;
	}
	const text = typeof data.Content === "string" ? data.Content.trim() : "";
	if (data.Type === "Whisper") {
		logLine("whisper", `${room.get(from) ?? from}: ${text}`);
		if (fromSubject) events.push({ kind: "whisper", text });
		// Every whisper from a driver is for the bot: a command or an answer.
		if (mayDrive(from)) command(text.replace(/^[!/]+/, ""));
		return;
	}
	if (data.Type === "Chat") {
		logLine("said", `${room.get(from) ?? from}: ${text}`);
		if (fromSubject) events.push({ kind: "said", text });
		// Room chat only with a leading "!": what she says aloud is usually the test itself.
		if (text.startsWith("!") && mayDrive(from)) command(text.slice(1));
		return;
	}
	// Emotes and actions are results: most of what ECHS does narrates itself to the room.
	if ((data.Type === "Emote" || data.Type === "Action" || data.Type === "Activity") && text) {
		logLine("room", `${data.Type}: ${text}`);
		if (fromSubject) events.push({ kind: "said", text });
	}
});

// --- the tests -----------------------------------------------------------------------------
function listScripts() {
	try {
		return fs
			.readdirSync(SCRIPTS_DIR)
			.filter((f) => f.endsWith(".txt"))
			.sort()
			.map((f) => parseScript(fs.readFileSync(path.join(SCRIPTS_DIR, f), "utf-8"), f));
	} catch (err) {
		logLine("ERROR", `cannot read ${SCRIPTS_DIR}: ${err.message}`);
		return [];
	}
}

/** The run in progress: { run, file, startedAt }. */
let active = null;
let botSkill = 0;

const runIo = {
	say,
	whisper: (t) => whisper(t),
	emote,
	hidden: (m) => hidden(m),
	note,
	state: () => look,
	// Ask her ECHS what effects it holds. Skipped while one question is still queued, so a slow
	// outbox never piles them up.
	effectsSeq: () => effectAnswers,
	refreshEffects: () => {
		if (outbox.some((o) => o.payload?.Dictionary?.[0]?.message?.effects)) return;
		hidden({ type: "state-query", effects: true });
	},
	events: () => events,
	subjectName: () => (subject?.name ?? "").split(/\s+/)[0],
	botName: () => botName,
	version: askVersion,
	sleep: wait,
	now: () => Date.now(),
	log: logLine,
};

async function startRun(script) {
	if (!subject) return note("I can't see you in the room yet.");
	const run = new Run(script, runIo);
	const startedAt = new Date().toISOString();
	active = { run, file: script.file, startedAt };
	try {
		await run.start();
	} catch (err) {
		logLine("ERROR", `run threw: ${err?.stack ?? err}`);
		note(`The bot broke: ${err?.message ?? err}. See session.log.`);
	}
	writeReport(run, script.file, startedAt);
	if (active?.run === run) active = null;
}

function writeReport(run, file, startedAt) {
	try {
		fs.mkdirSync(REPORTS_DIR, { recursive: true });
		const name = `${startedAt.replace(/[:.]/g, "-").slice(0, 19)}-${file.replace(/\.txt$/, "")}.txt`;
		fs.writeFileSync(path.join(REPORTS_DIR, name), run.report(startedAt));
		logLine("REPORT", path.join("reports", name));
	} catch (err) {
		logLine("ERROR", `report not written: ${err.message}`);
	}
}

/** A driver's words, with any leading ! or /bot already gone. */
function command(text) {
	const t = cleanInput(text);
	if (!t) return;
	logLine("CMD", t);
	// A run waiting on her takes it first: an answer, next, retry or stop.
	if (active && active.run.input(t)) return;
	const [word, ...rest] = t.split(/\s+/);
	const arg = rest.join(" ");
	switch (word.toLowerCase()) {
		case "help":
			return note("Whisper: list, run 1 (or a test's name), next, retry, stop, status. Tools: trance 60, wake, say and words, hidden and a type, skill 50, age 1, rooms, join.");
		case "list": {
			const scripts = listScripts();
			if (!scripts.length) return note("No tests in testbot/scripts.");
			note("Tests you can run:");
			scripts.forEach((s, i) => note(`${i + 1}. ${s.file.replace(/\.txt$/, "").replace(/^\d+-/, "")}: ${s.about || s.title}${s.errors.length ? " (HAS ERRORS)" : ""}`));
			return note("Whisper run and a number or a name to start one, e.g. run 1.");
		}
		case "run": {
			if (active) return note(`"${active.run.script.title}" is still running. stop it first.`);
			const scripts = listScripts();
			// By its number in `list` (1 = the first; 0 also means the first, the smoke test), or by
			// name: "smoke", "00-smoke", or its title.
			const n = /^\d+$/.test(arg) ? Number(arg) : NaN;
			const bare = (f) => f.replace(/\.txt$/, "");
			const script = Number.isInteger(n)
				? scripts[Math.max(0, n - 1)]
				: scripts.find((s) => bare(s.file) === lc(arg) || bare(s.file).replace(/^\d+-/, "") === lc(arg) || lc(s.title) === lc(arg));
			if (!script) return note(`No test "${arg}". Whisper list.`);
			return void startRun(script);
		}
		case "status":
			if (!active) return note(`No test running. Your last ECHS phase: ${look.phase ?? "unknown"}.`);
			return note(`"${active.run.script.title}" line ${active.run.script.steps[active.run.at]?.line ?? "end"}, ${active.run.waitingFor ? `waiting for your ${active.run.waitingFor}` : "running"}.`);
		case "next":
		case "retry":
			return note("Nothing is waiting for that right now.");
		case "trance": {
			const nums = arg.split(/\s+/).filter(Boolean).map(Number);
			const depth = Number.isFinite(nums[0]) ? nums[0] : 80;
			const earned = Number.isFinite(nums[1]) ? nums[1] : depth;
			hidden({ type: "test-trance", depth, earned });
			return note(`Forcing a trance at ${depth}/${earned}.`);
		}
		case "wake":
			return hidden({ type: "session-wake" });
		case "say":
			return arg ? say(arg) : undefined;
		case "hidden":
			return arg ? hidden({ type: arg }) : note("Whisper hidden and a message type, e.g. hidden session-wake.");
		case "skill": {
			const n = Number(arg);
			if (Number.isFinite(n)) botSkill = Math.max(0, Math.min(100, n));
			return note(`I claim skill ${botSkill} on the next induction.`);
		}
		case "induce":
			return hidden({ type: "session-attempt", hypnotistName: botName, skill: botSkill });
		case "age": {
			const nums = arg.split(/\s+/).filter(Boolean).map(Number);
			const days = Number.isFinite(nums[0]) ? nums[0] : 1;
			const index = Number.isFinite(nums[1]) ? nums[1] : null;
			return hidden(index == null ? { type: "test-age", days } : { type: "test-age", days, index });
		}
		case "rooms":
			logLine("net", "searching for visible rooms");
			socket.emit("ChatRoomSearch", { Query: "", Space: "", Game: "", FullRooms: true, Ignore: [] });
			return;
		case "join":
			joined = false;
			joinTries = 0;
			tryJoin();
			return;
		default:
			return note(`Unknown: ${word}. Whisper help.`);
	}
}

// Anything the server says that we do not explicitly handle still goes in the log: the first
// run failed with a join nobody answered, and a harness for silent failures should not have one.
const NOISY = new Set([
	"ChatRoomSync",
	"ChatRoomSyncMemberJoin",
	"ChatRoomSyncMemberLeave",
	"ServerInfo",
	"ChatRoomMessage",
	"ChatRoomSyncSingle",
	"ChatRoomSyncCharacter",
	"ChatRoomSyncPose",
	"ChatRoomSyncArousal",
	"ChatRoomSyncItem",
	"ChatRoomSyncExpression",
]);
socket.onAny((event, ...args) => {
	if (NOISY.has(event)) return;
	logLine("event", event, args.length === 1 ? args[0] : args);
});

socket.on("connect_error", (err) => logLine("ERROR", `connect_error: ${err?.message ?? err}`));
socket.on("disconnect", (why) => logLine("net", `disconnected: ${why}`));

{
	const scripts = listScripts();
	const broken = scripts.filter((s) => s.errors.length);
	logLine("boot", `starting — room "${roomName}", origin ${origin}, ${scripts.length} test(s) in scripts/`);
	for (const s of broken) for (const e of s.errors) logLine("WARN", e);
	if (lc(roomName) !== TESTING_ROOM) logLine("WARN", `roomName is not "Hypno testing": forced trances and private notes only work there`);
	logLine("boot", `log: ${LOG_FILE}`);
}
