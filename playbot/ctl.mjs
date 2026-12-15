// Talk to a running playbot:  node ctl.mjs [--as helper] <command> [...]     (no command: the list)
import net from "node:net";
import { DEFAULT_NAME, goodName, pipeOf } from "./playbot.mjs";

// Git Bash turns a leading "/echs" into "D:/Program Files/Git/echs", which would then be SAID in the room.
const argv = process.argv.slice(2).map((a) => a.replace(/^[A-Z]:\/(?:[^/]+\/)*?Git\//, "/"));
const name = argv[0] === "--as" ? argv.splice(0, 2)[1] : DEFAULT_NAME;
if (!goodName(name)) throw new Error("--as a name in small letters, as in secrets.json");
const [cmd = "help", ...args] = argv;
let text = "";
const socket = net.connect(pipeOf(name), () => socket.write(JSON.stringify({ cmd, args }) + "\n"));
socket.on("data", (d) => (text += d));
socket.on("error", () => {
	console.error(`playbot "${name}" isn't running (node playbot.mjs --as ${name})`);
	process.exitCode = 1;
});
socket.on("end", () => {
	const { ok, result } = JSON.parse(text);
	console.log(typeof result === "string" ? result : JSON.stringify(result, null, 1));
	if (!ok) process.exitCode = 1;
});
