// Talk to a running playbot:  node ctl.mjs <command> [...]     (no command: the list)
import net from "node:net";
import { PIPE } from "./playbot.mjs";

// Git Bash turns a leading "/echs" into "D:/Program Files/Git/echs", which would then be SAID in the room.
const [cmd = "help", ...args] = process.argv.slice(2).map((a) => a.replace(/^[A-Z]:\/(?:[^/]+\/)*?Git\//, "/"));
let text = "";
const socket = net.connect(PIPE, () => socket.write(JSON.stringify({ cmd, args }) + "\n"));
socket.on("data", (d) => (text += d));
socket.on("error", () => {
	console.error("playbot isn't running (node playbot.mjs)");
	process.exitCode = 1;
});
socket.on("end", () => {
	const { ok, result } = JSON.parse(text);
	console.log(typeof result === "string" ? result : JSON.stringify(result, null, 1));
	if (!ok) process.exitCode = 1;
});
