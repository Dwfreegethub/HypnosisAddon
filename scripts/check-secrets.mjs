// The password rule (CLAUDE.md, "Before anything goes into git"): run before every commit.
//
//   npm run check:secrets          checks what is staged (git add) for this commit
//   npm run check:secrets -- --all checks every file git tracks
//
// Fails, and names the file and line (never the secret itself), when the text holds:
//  1. any password actually in use: the values in the local, gitignored secrets files of the bots
//     (testbot, classbot and playbot secrets.json, ../GreeterBot/src/secrets.ts,
//     ../StripDiceBot/src/secrets.ts), read here and never printed;
//  2. something shaped like a credential: a password/token/secret/api key field with a real-looking
//     value, a private key block, a GitHub or Anthropic token.
// Placeholders (BOT_PASSWORD, "", "x", <...>, your-password) pass.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const all = process.argv.includes("--all");

/** Password values from the bots' local secrets files. Never printed. */
function knownSecrets() {
	const files = ["testbot/secrets.json", "classbot/secrets.json", "playbot/secrets.json", "../GreeterBot/src/secrets.ts", "../StripDiceBot/src/secrets.ts"];
	const found = new Set();
	for (const f of files) {
		let text;
		try {
			text = fs.readFileSync(path.join(ROOT, f), "utf-8");
		} catch {
			continue;
		}
		for (const m of text.matchAll(/["']?(?:password|token|apiKey|secret)["']?\s*[:=]\s*["'`]([^"'`]{4,})["'`]/gi)) found.add(m[1]);
	}
	return [...found];
}

const PLACEHOLDER = /^(?:x+|\*+|\.\.\.|<.*>|\$\{.*\}|[A-Z_]*(?:PASSWORD|TOKEN|SECRET|KEY)[A-Z_]*|your[-_ ]?\w*|changeme|example|placeholder|password|secret|token)$/i;
const SHAPES = [
	{ why: "a password/token/secret field with a real-looking value", re: /(?<![A-Za-z0-9_])["']?(?:password|passwd|pwd|token|secret|api[_-]?key)["']?\s*[:=]\s*["'`]([^"'`\s]{4,})["'`]/i, value: 1 },
	{ why: "a private key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
	{ why: "a GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{30,}/ },
	{ why: "an Anthropic API key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
];

function filesToCheck() {
	const args = all ? ["ls-files"] : ["diff", "--cached", "--name-only", "--diff-filter=ACMR"];
	return execFileSync("git", args, { cwd: ROOT, encoding: "utf-8" }).split(/\r?\n/).filter(Boolean);
}
function textOf(file) {
	try {
		return all ? fs.readFileSync(path.join(ROOT, file), "utf-8") : execFileSync("git", ["show", `:${file}`], { cwd: ROOT, encoding: "utf-8", maxBuffer: 64 << 20 });
	} catch {
		return "";
	}
}

const secrets = knownSecrets();
const problems = [];
for (const file of filesToCheck()) {
	if (/\.(png|jpe?g|gif|ico|webp|woff2?|zip)$/i.test(file) || /(^|\/)package-lock\.json$/.test(file)) continue;
	const text = textOf(file);
	if (text.includes("\0")) continue;
	text.split(/\r?\n/).forEach((line, i) => {
		const at = `${file}:${i + 1}`;
		if (secrets.some((s) => line.includes(s))) problems.push(`${at}: a password from a bot's secrets file`);
		for (const s of SHAPES) {
			const m = line.match(s.re);
			if (m && !(s.value && PLACEHOLDER.test(m[s.value]))) problems.push(`${at}: ${s.why}`);
		}
	});
}

if (problems.length) {
	for (const p of problems) console.log(`  ${p}`);
	console.log(`check:secrets: ${problems.length} problem(s). Take them out before committing (and change any real password that was ever pushed).`);
	process.exit(1);
}
console.log(`check:secrets: ${all ? "all tracked files" : "staged files"} clean (${secrets.length} known password(s) checked).`);
