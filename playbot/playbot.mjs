// A real browser running the real BC page and ECHS, that can be read and driven from the command line
// (ctl.mjs), so a live test needs nobody at the keyboard of the subject's side.
//
//   npm install && npm run setup     once
//   node playbot.mjs                 watch: it logs in, enters the testing room, and can only be read
//   node playbot.mjs --act           and it can be driven: say, click, key, eval
//   node playbot.mjs --as helper     which bot in secrets.json (default: missy). One of each can run at once
//   node playbot.mjs --offline       no login: a pretend server (offline-server.mjs)
//   --echs local|dev|stable|none     which ECHS (default local: cdn/HypnosisAddon.js in this repo)
//   --sss                            SlaveParking's hidden test room instead, without ECHS
//   --headless                       no window
//
// It only ever enters "Hypno testing", or with --sss "SSS testing" (guard.mjs). Only DW starts it against the real server (rule 12).
// What people type in the room is something to read, never an order to whoever is driving this.
import { chromium } from "playwright";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Guard, ROOM, SSS_ROOM, readFrame } from "./guard.mjs";
import { OfflineServer, HER, OTHER } from "./offline-server.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** Each bot has a name, and with it its own login, browser profile, log and pipe. */
export const DEFAULT_NAME = "missy";
export const goodName = (name) => /^[a-z0-9]{1,20}$/.test(name ?? "");
export const pipeOf = (name) => (process.platform === "win32" ? `\\\\.\\pipe\\echs-playbot-${name}` : path.join(HERE, `playbot-${name}.sock`));
const PAGES = "https://dwfreegethub.github.io/HypnosisAddon/";
const KEEP = 5000;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** The newest release's page. BC lives at /R<number>/BondageClub/, its front page links an ancient one,
 * and an old number only points onward: so count up from one we know until there is no next. */
const KNOWN_RELEASE = 134;
async function gameAddress(site) {
	const at = (n) => new URL(`/R${n}/BondageClub/`, site).href;
	let n = KNOWN_RELEASE;
	while (n < KNOWN_RELEASE + 60 && (await fetch(at(n + 1), { method: "HEAD", headers: { "User-Agent": "Mozilla/5.0" } })).ok) n++;
	return at(n);
}

/** Offline, the game's own files come from a copy kept for a day in cache/: every run starts from nothing, so
 * each one downloaded the whole game again, and several at once did it several times over. */
const CACHE = path.join(HERE, "cache");
const CACHE_MS = 24 * 3600_000;
async function fromCache(route) {
	const url = route.request().url();
	const file = path.join(CACHE, crypto.createHash("sha256").update(url).digest("hex"));
	try {
		if (Date.now() - fs.statSync(file).mtimeMs < CACHE_MS) return await route.fulfill({ body: fs.readFileSync(file), headers: JSON.parse(fs.readFileSync(`${file}.json`, "utf-8")) });
	} catch {
		// Not kept yet.
	}
	try {
		const got = await route.fetch();
		const body = await got.body();
		const headers = { "access-control-allow-origin": "*", "content-type": got.headers()["content-type"] ?? "application/octet-stream" };
		if (got.status() === 200) {
			fs.mkdirSync(CACHE, { recursive: true });
			// Moved into place whole, the body last: another run may be reading.
			for (const [name, data] of [[`${file}.json`, JSON.stringify(headers)], [file, body]]) {
				fs.writeFileSync(`${name}.${process.pid}`, data);
				fs.renameSync(`${name}.${process.pid}`, name);
			}
		}
		await route.fulfill({ status: got.status(), body, headers });
	} catch {
		// The page went away, or the file is in use: let the browser fetch it itself.
		await route.continue().catch(() => {});
	}
}

export class Playbot {
	events = [];
	seq = 0;
	/** Where the last thing we did started, so `wait` can't miss a quick answer. */
	mark = 0;
	server = null;
	/** Offline: what the pretend server has saved, kept over a reload. */
	account = {};

	constructor({ name = DEFAULT_NAME, act = false, offline = false, headless = false, echs = "local", room = ROOM, secrets = {}, log = null, quiet = false, who = HER, hub = null, profile = path.join(HERE, "profile", name) } = {}) {
		Object.assign(this, { who, hub, name, act, offline, headless, echs, secrets, logFile: log, quiet, profile });
		this.guard = new Guard(room);
		this.site = secrets.site ?? "https://www.bondageprojects.elementfx.com/";
		this.allowed = new Set([...(secrets.allowed ?? []), ...(offline ? [HER.number, OTHER.number] : [])]);
	}

	note(kind, text) {
		const e = { seq: ++this.seq, at: new Date().toISOString().slice(11, 23), kind, text };
		this.events.push(e);
		if (this.events.length > KEEP) this.events.shift();
		const line = `[${e.at}] ${kind.padEnd(8)} ${text}`;
		if (!this.quiet) console.log(line);
		if (this.logFile) fs.appendFileSync(this.logFile, line + "\n");
	}

	/** May we keep what this member wrote? Ours, and those DW listed. */
	mayRead(number) {
		return number === this.me || this.allowed.has(number);
	}

	async start() {
		this.context = await chromium.launchPersistentContext(this.offline ? "" : this.profile, {
			headless: this.headless,
			// In a window, the game follows the window's size. With none, there is nothing to follow.
			viewport: this.headless ? { width: 1600, height: 800 } : null,
			bypassCSP: true,
			// A hidden or covered window must keep its timers: ECHS's windows and triggers run on them.
			args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
		});
		await this.context.exposeBinding("__playbotLine", (_s, line) => this.screenLine(line));
		await this.context.addInitScript(inPage);
		// Nobody is watching, and without a window the processor does all the drawing: 10 pictures a second, not 60.
		if (this.offline && this.headless)
			await this.context.addInitScript(() => {
				const [draw, later] = [window.requestAnimationFrame.bind(window), window.setTimeout.bind(window)];
				window.requestAnimationFrame = (fn) => later(() => draw(fn), 85);
			});
		// Only websockets, so the guard sees everything: the HTTP fallback is refused outright.
		await this.context.route(/[?&]EIO=/, (route) => route.abort());
		await this.context.routeWebSocket(/[?&]EIO=/, (ws) => this.wire(ws));
		if (this.offline) await this.context.route(/\/R\d+\/BondageClub\/.+\.(js|css|png|jpe?g|svg|webp|mp3|ogg|csv|json|txt|woff2?|ttf)(\?|$)/, fromCache);
		this.page = this.context.pages()[0] ?? (await this.context.newPage());
		if (!this.headless) await this.sideBySide().catch((err) => this.note("error", `the window could not be placed: ${err.message}`));
		this.page.on("console", (m) => {
			// ECHS prints every message it hears, so the allowed list has to hold here too.
			const sender = /ChatRoomMessage \{.*?Sender: (\d+)/.exec(m.text())?.[1];
			if (sender && !this.mayRead(Number(sender))) return;
			this.note(m.type() === "error" ? "error" : "console", m.text().slice(0, 600));
		});
		this.page.on("pageerror", (e) => this.note("error", `uncaught: ${e.stack ?? e.message}`.slice(0, 1200)));
		// BC's "leave the page?" question would hang a reload.
		this.page.on("dialog", (d) => (d.type() === "beforeunload" ? d.accept() : (this.note("dialog", `${d.type()}: ${d.message()}`), d.dismiss())).catch(() => {}));
		await this.load();
	}

	/** Missy's window on the left half of the screen, any other bot's on the right. */
	async sideBySide() {
		const s = await this.page.evaluate(() => ({ left: screen.availLeft, top: screen.availTop, width: screen.availWidth, height: screen.availHeight }));
		const width = Math.floor(s.width / 2);
		const cdp = await this.context.newCDPSession(this.page);
		const { windowId } = await cdp.send("Browser.getWindowForTarget");
		// A maximized window can't be moved: make it an ordinary one first.
		await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
		await cdp.send("Browser.setWindowBounds", { windowId, bounds: { left: s.left + (this.name === DEFAULT_NAME ? 0 : width), top: s.top, width, height: s.height } });
		await cdp.detach();
	}

	wire(ws) {
		const guard = this.guard;
		const hear = (frame) => {
			guard.hear(frame);
			this.netLine("in", frame);
		};
		if (this.offline) {
			ws.onMessage((f) => this.outgoing(f) && this.server.receive(f));
			ws.onClose(() => this.hub?.leave(server));
			const server = new OfflineServer((f) => {
				hear(f);
				ws.send(f);
			}, this.account, this.who, this.hub);
			this.server = server;
			return;
		}
		const server = ws.connectToServer();
		ws.onMessage((f) => this.outgoing(f) && server.send(f));
		server.onMessage((f) => {
			hear(f);
			ws.send(f);
		});
		ws.onClose((code, reason) => {
			guard.closed();
			server.close({ code: code === 1005 ? 1000 : code, reason }).catch(() => {});
		});
		server.onClose((code, reason) => {
			guard.closed();
			this.note("net", `the server closed the connection (${code})`);
			ws.close({ code: code === 1005 ? 1000 : code, reason }).catch(() => {});
		});
	}

	outgoing(frame) {
		const why = this.guard.refuse(frame);
		if (why) this.note("BLOCKED", why);
		else this.netLine("out", frame);
		return !why;
	}

	/** Chat and refusals in full; anything else by name only (logins and accounts never in the log). */
	netLine(way, frame) {
		const msg = readFrame(frame);
		if (!msg) return;
		const [event, data] = msg;
		if (event === "LoginResponse") {
			if (typeof data === "string") this.note("net", `login refused: ${data}`);
			else this.me = data?.MemberNumber;
			return;
		}
		if (event === "ChatRoomChat" || event === "ChatRoomMessage") {
			const sender = way === "out" ? this.me : data?.Sender;
			const body = this.mayRead(sender) ? JSON.stringify({ Type: data?.Type, Content: data?.Content, Target: data?.Target, Dictionary: data?.Dictionary }) : "(not on the allowed list: not kept)";
			this.note(`net ${way}`, `${sender} ${body}`.slice(0, 1500));
		} else if (/Response$|^ForceDisconnect$|^LoginQueue$/.test(event)) this.note(`net ${way}`, `${event} ${JSON.stringify(data)}`.slice(0, 300));
		else if (event === "ChatRoomSync") {
			const others = (data?.Character ?? []).map((c) => c.MemberNumber).filter((n) => !this.mayRead(n));
			this.note("room", `in "${data?.Name}" with ${(data?.Character ?? []).length} here${others.length ? `; ${others.length} not on the allowed list` : ""}`);
		} else if (event === "ChatRoomSyncMemberJoin") this.note("room", `${data?.Character?.MemberNumber} came in${this.mayRead(data?.Character?.MemberNumber) ? "" : " (not on the allowed list)"}`);
		else if (event === "ChatRoomSyncMemberLeave") this.note("room", `${data?.SourceMemberNumber} left`);
	}

	/** A line in the chat window, as the player sees it: BC's, ECHS's private ones, everyone's. */
	screenLine({ sender, text }) {
		if (sender && !this.mayRead(sender)) return;
		if (text) this.note("screen", text.slice(0, 1500));
	}

	async load() {
		this.guard.closed();
		await this.page.goto(await gameAddress(this.site), { waitUntil: "load", timeout: 120_000 });
		await this.page.waitForFunction(() => typeof LoginDoLogin === "function" && typeof ServerIsConnected !== "undefined" && ServerIsConnected && CurrentScreen === "Login" && !ScreenIsLoading, null, { timeout: 120_000 });
		this.note("game", `BC ${await this.page.evaluate(() => GameVersion)} at ${this.page.url()}`);
		if (this.echs !== "none") {
			// ECHS tells stable from dev by the address it was loaded from, so the local copy is served as dev's.
			const url = `${PAGES}${this.echs === "stable" ? "" : "dev/"}HypnosisAddon.js?t=${Date.now()}`;
			if (this.echs === "local") await this.page.route(url, (route) => route.fulfill({ path: path.join(HERE, "..", "cdn", "HypnosisAddon.js"), contentType: "text/javascript" }));
			await this.page.addScriptTag({ url });
			this.note("game", `ECHS loaded (${this.echs})`);
		}
	}

	async login() {
		const { username, password } = this.offline ? { username: "OFFLINE", password: "password" } : this.secrets;
		if (!username || !password) throw new Error("no username or password in secrets.json");
		await this.page.evaluate(([u, p]) => LoginDoLogin(u, p), [username, password]);
		await this.page.waitForFunction(() => ServerIsLoggedIn() || LoginErrorMessage, null, { timeout: 120_000 });
		const refused = await this.page.evaluate(() => (ServerIsLoggedIn() ? null : LoginErrorMessage));
		if (refused) throw new Error(`BC refused the login: ${refused}`);
		// BC asks for its disclaimer to be accepted. That is a person's to accept, except offline.
		if (!this.offline && (await this.page.evaluate(() => CurrentScreen === "Login" || CurrentScreen === "Disclaimer"))) this.note("game", "if BC is showing its disclaimer, accept it in the window");
		await this.page.waitForFunction(() => CurrentScreen !== "Login" && CurrentScreen !== "Disclaimer", null, { timeout: this.offline ? 20_000 : 600_000 });
		// Into a room before the hall is up leaves BC half on each screen: wait for the login's parts to go.
		await this.page.waitForFunction(() => !ScreenIsLoading && !document.getElementById("InputPassword"), null, { timeout: 30_000 }).catch(() => this.note("error", "the login form is still there"));
		await pause(1000);
		this.note("game", `logged in as ${this.me}`);
	}

	async enter() {
		const room = {
			Name: ROOM, Description: "ECHS testing", Background: "Introduction", Space: "X", Game: "",
			Admin: [...new Set([this.me, ...this.allowed])], Ban: [], Whitelist: [], Limit: 10, BlockCategory: [], Language: "EN",
			Visibility: ["Admin"], Access: ["Admin"],
		};
		for (let i = 0; i < 12 && !this.guard.inside; i++) {
			const from = this.seq;
			// The main hall's maid may have started talking: her conversation would stay open over the room.
			await this.page.evaluate(() => CurrentCharacter && DialogLeave());
			await this.page.evaluate((Name) => ServerSend("ChatRoomJoin", { Name }), this.guard.home);
			const answer = await this.wait(/ChatRoomSearchResponse|^in "/, 15, from);
			// The SSS test room is that bot's to make: made here, the bot would have no say in it.
			if (this.guard.home === ROOM && /CannotFindRoom/.test(answer?.text ?? "")) await this.page.evaluate((r) => ServerSend("ChatRoomCreate", r), room);
			for (let t = 0; t < 30 && !this.guard.inside; t++) await pause(100);
			if (!this.guard.inside) await pause(2000);
		}
		if (!this.guard.inside) throw new Error(`could not get into "${this.guard.home}"${this.guard.home === SSS_ROOM ? ": is SlaveParking running there (npm run test-room)?" : ""}`);
		await this.page.waitForFunction(() => CurrentScreen === "ChatRoom" && !!document.getElementById("InputChat"), null, { timeout: 60_000 });
	}

	/** The first event after `from` that matches, or null once the time is up. */
	async wait(re, seconds = 30, from = this.mark) {
		for (const until = Date.now() + seconds * 1000; ; await pause(100)) {
			const hit = this.events.find((e) => e.seq > from && re.test(e.text));
			if (hit || Date.now() > until) return hit ?? null;
		}
	}

	show(list) {
		return list.map((e) => `[${e.at}] ${e.kind.padEnd(8)} ${e.text}`).join("\n") || "(nothing)";
	}

	async command(cmd, args = []) {
		const rest = args.join(" ");
		const last = (re, n) => this.show(this.events.filter((e) => re.test(e.kind)).slice(-n));
		const reads = {
			status: async () => ({ bot: this.name, number: this.me, mode: this.act ? "act" : "watch", offline: this.offline, echs: this.echs, room: this.guard.room, ...(await this.page.evaluate(() => ({ game: GameVersion, screen: CurrentScreen, player: typeof Player === "undefined" ? null : Player.Name }))) }),
			chat: () => last(/^screen$/, Number(args[0]) || 30),
			net: () => last(/^net|^room|^BLOCKED/, Number(args[0]) || 30),
			console: () => last(/^console|^error|^dialog/, Number(args[0]) || 30),
			errors: () => last(/^error/, Number(args[0]) || 30),
			all: () => last(/./, Number(args[0]) || 60),
			look: () => this.page.evaluate(() => ChatRoomCharacter.map((c) => ({
				name: c.Name, number: c.MemberNumber, pose: c.ActivePose, effects: [...new Set(c.Effect)], arousal: c.ArousalSettings?.Progress,
				items: Object.fromEntries(c.Appearance.map((i) => [i.Asset.Group.Name, i.Asset.Name])),
			}))),
			shot: async () => {
				fs.mkdirSync(path.join(HERE, "shots"), { recursive: true });
				const file = path.join(HERE, "shots", `${this.name}-${(args[0] ?? new Date().toISOString()).replace(/[^\w-]/g, "_")}.png`);
				// "#echs-popup": only that part of the page. "151,144,1294,583": only that box.
				const clip = /^\d+(,\d+){3}$/.test(args[1] ?? "") ? args[1].split(",").map(Number) : null;
				if (args[1] && !clip) await this.page.locator(args[1]).first().screenshot({ path: file });
				else await this.page.screenshot({ path: file, ...(clip ? { clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } } : {}) });
				return file;
			},
			// For watching one bot while another acts: take `seq` first, then wait from there.
			seq: () => this.seq,
			waitfrom: async () => (await this.wait(new RegExp(args.slice(2).join(" "), "i"), Number(args[1]), Number(args[0])))?.text ?? null,
			wait: async () => {
				const hit = await this.wait(new RegExp(args.slice(1).join(" "), "i"), Number(args[0]));
				return hit ? this.show([hit]) : `nothing in ${args[0]}s`;
			},
			stop: async () => {
				setTimeout(() => this.stop().then(() => process.exit(0)), 100);
				return "closing";
			},
		};
		const acts = {
			// The way a player does it, so commands, gags and ECHS's own hooks all apply.
			say: () => this.page.evaluate((text) => {
				const box = document.getElementById("InputChat");
				if (!box) return "no chat box here";
				box.value = text;
				ChatRoomSendChat();
				const left = box.value;
				box.value = "";
				return left ? "not sent: BC left it in the box" : "sent";
			}, rest),
			// BC draws on a 2000 x 1000 picture; these are positions on that.
			click: async () => {
				const [x, y] = args.map(Number);
				if (!(x >= 0 && x <= 2000 && y >= 0 && y <= 1000)) return "click <0-2000> <0-1000>";
				const box = await this.page.locator("#MainCanvas").boundingBox();
				await this.page.mouse.click(box.x + (x / 2000) * box.width, box.y + (y / 1000) * box.height);
				return `clicked ${x}, ${y}`;
			},
			press: async () => (await this.page.locator(rest).first().click({ timeout: 5000 }), `pressed ${rest}`),
			key: async () => (await this.page.keyboard.press(rest), `key ${rest}`),
			eval: () => this.page.evaluate(rest),
			// Offline, the other person: `other <line>`, `other /w <line>` to whisper it to her, `other /me <action>`
			// to emote it, or `other {"type":...}` for what her ECHS would send.
			other: () => {
				if (!this.offline) return "offline only: live, the other person is a person or the test bot";
				const hidden = rest.startsWith("{");
				const whisper = /^\/w /.exec(rest);
				const emote = /^\/me /.exec(rest);
				this.server.from(
					OTHER,
					hidden
						? { Type: "Hidden", Content: "HypnoMsg", Dictionary: [{ message: JSON.parse(rest) }] }
						: whisper
							? { Type: "Whisper", Content: rest.slice(3), Target: this.server.who.number }
							: emote
								? { Type: "Emote", Content: `*${rest.slice(4)}` }
								: { Type: "Chat", Content: rest },
				);
				return hidden ? "sent" : whisper ? "whispered" : emote ? "emoted" : "said";
			},
			// `choose <selector> = <option>`: a dropdown.
			choose: async () => {
				const [, selector, option] = /^(.*?) = (.*)$/.exec(rest) ?? [];
				if (!selector) return "choose <selector> = <option>";
				await this.page.locator(selector).first().selectOption({ label: option }, { timeout: 5000 });
				return `chose ${option}`;
			},
			// `reload stable` also changes which ECHS it runs from now on.
			reload: async () => {
				if (["local", "dev", "stable", "none"].includes(rest)) this.echs = rest;
				await this.load();
				await this.login();
				await this.enter();
				return `reloaded with ECHS ${this.echs}, and back in the room`;
			},
		};
		if (Object.hasOwn(reads, cmd)) return reads[cmd]();
		if (!Object.hasOwn(acts, cmd)) return `commands: ${Object.keys(reads).join(", ")}; with --act: ${Object.keys(acts).join(", ")}`;
		if (!this.act) return `"${cmd}" needs --act: this one is only watching`;
		this.mark = this.seq;
		return acts[cmd]();
	}

	async stop() {
		await this.context?.close().catch(() => {});
	}
}

/** Runs in the page before BC does: websockets only, and every new chat line reported. */
function inPage() {
	let io;
	Object.defineProperty(window, "io", {
		configurable: true,
		get: () => io,
		set: (real) => {
			io = Object.assign((url, options) => real(url, { ...options, transports: ["websocket"] }), real);
		},
	});
	const seen = new WeakSet();
	const report = () => {
		for (const line of document.querySelectorAll("#TextAreaChatLog > *")) {
			if (seen.has(line)) continue;
			seen.add(line);
			window.__playbotLine({ sender: Number(line.dataset.sender) || 0, text: line.innerText.replace(/\s+/g, " ").trim() });
		}
	};
	document.addEventListener("DOMContentLoaded", () => new MutationObserver(report).observe(document.body, { childList: true, subtree: true }));
}

/** One JSON line in, one out. A named pipe, so no web page can reach it as it could a local port. */
export function listen(bot, pipe = pipeOf(bot.name)) {
	const server = net.createServer((socket) => {
		let text = "";
		socket.on("error", () => {});
		socket.on("data", async (chunk) => {
			text += chunk;
			if (!text.includes("\n")) return;
			const line = text.slice(0, text.indexOf("\n"));
			text = "";
			let reply;
			try {
				const { cmd, args } = JSON.parse(line);
				reply = { ok: true, result: (await bot.command(cmd, args)) ?? null };
			} catch (err) {
				reply = { ok: false, result: String(err?.message ?? err) };
			}
			socket.end(JSON.stringify(reply));
		});
	});
	return new Promise((resolve, reject) => server.once("error", reject).listen(pipe, () => resolve(server)));
}

/** Ask a running bot something, from another program. */
export function ask(name, cmd, args = []) {
	return new Promise((resolve, reject) => {
		let text = "";
		const socket = net.connect(pipeOf(name), () => socket.write(JSON.stringify({ cmd, args }) + "\n"));
		socket.on("data", (d) => (text += d));
		socket.on("error", () => reject(new Error(`playbot "${name}" isn't running (node playbot.mjs --as ${name})`)));
		socket.on("end", () => {
			const { ok, result } = JSON.parse(text || '{"result":"it closed without an answer"}');
			if (ok) resolve(result);
			else reject(new Error(result));
		});
	});
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
	const argv = process.argv.slice(2);
	const flag = (name) => argv.includes(`--${name}`);
	const name = flag("as") ? argv[argv.indexOf("--as") + 1] : DEFAULT_NAME;
	if (!goodName(name)) throw new Error("--as a name in small letters, as in secrets.json");
	const sss = flag("sss");
	if (sss && flag("offline")) throw new Error("--sss is for the real server");
	const echs = flag("echs") ? argv[argv.indexOf("--echs") + 1] : sss ? "none" : "local";
	if (!["local", "dev", "stable", "none"].includes(echs)) throw new Error("--echs local, dev, stable or none");
	let secrets = {};
	if (!flag("offline")) {
		try {
			const { bots, ...shared } = JSON.parse(fs.readFileSync(path.join(HERE, "secrets.json"), "utf-8"));
			if (!Object.hasOwn(bots ?? {}, name)) {
				console.error(`No "${name}" under "bots" in secrets.json.`);
				process.exit(1);
			}
			secrets = { ...shared, ...bots[name] };
		} catch (err) {
			// Never err.message: a JSON error quotes the text around the mistake, which may be the password.
			console.error(err?.code === "ENOENT" ? "No secrets.json: copy secrets.example.json and fill it in." : "secrets.json can't be read: usually a missing or extra comma.");
			process.exit(1);
		}
	}
	const bot = new Playbot({ name, act: flag("act"), offline: flag("offline"), headless: flag("headless"), echs, room: sss ? SSS_ROOM : ROOM, secrets, log: path.join(HERE, `session-${name}.log`) });
	try {
		await listen(bot);
		await bot.start();
		await bot.login();
		await bot.enter();
		bot.note("game", `ready (${bot.act ? "act" : "watch"})`);
	} catch (err) {
		bot.note("error", err?.code === "EADDRINUSE" ? `${name} is already running` : String(err?.message ?? err));
		await bot.stop();
		process.exit(1);
	}
	bot.context.on("close", () => process.exit(0));
}
