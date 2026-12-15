// Talk to a running playbot:  node ctl.mjs [--as helper] <command> [...]     (no command: the list)
import { DEFAULT_NAME, ask, goodName } from "./playbot.mjs";

// Git Bash turns a leading "/echs" into "D:/Program Files/Git/echs", which would then be SAID in the room.
const argv = process.argv.slice(2).map((a) => a.replace(/^[A-Z]:\/(?:[^/]+\/)*?Git\//, "/"));
const name = argv[0] === "--as" ? argv.splice(0, 2)[1] : DEFAULT_NAME;
if (!goodName(name)) throw new Error("--as a name in small letters, as in secrets.json");
const [cmd = "help", ...args] = argv;
try {
	const result = await ask(name, cmd, args);
	console.log(typeof result === "string" ? result : JSON.stringify(result, null, 1));
} catch (err) {
	console.error(err.message);
	process.exitCode = 1;
}
