// Pattern-library regression suite for voice.ts.
//
// Bundles the real module (stubbing nothing — matchSuggestion and friends are pure) and
// runs every case file. This has caught six real bugs before they shipped: adverbs
// breaking "you are completely frozen", "get up" firing on everyday chat, bare "stand"
// and "rise" never matching at all, and awareness-release swallowing "you are awake
// again" (which would have made the wake keyword merely restore awareness while leaving
// the subject under).
//
//   npm test        — bundles voice.ts, then runs every suite
//
// RUN THIS AFTER ANY CHANGE TO voice.ts PATTERNS. Adding a suggestion whose wording
// overlaps an existing one is the easiest mistake to make here and the hardest to notice.
import { execFile, execFileSync } from "node:child_process";
import os from "node:os";
const suites = ["voicetest", "plain-text", "speech", "sup", "part", "wake", "triggers", "scope", "arousal", "carry", "notify", "presence", "relation", "rp", "undress", "ooc", "revoke", "recovery", "illusion", "depth", "odds", "attempts", "awareness", "skill", "walking", "lasting", "permissions", "help-layout", "starter", "welcome", "wizard", "activity", "undress-command", "miss", "alias", "addressee", "departure", "banner", "selftouch", "denial", "relog", "veil", "console", "toast", "expiry", "loader", "touch-others", "first-run-login", "import-lock", "poses", "stutter", "menu-layout", "command-namespace", "trigger-options", "trigger-inspector", "conceal", "drop", "say", "compulsion", "command-names", "effect-wipe", "held-still", "held-wce", "room-line", "hearing", "sight", "trust-gift", "deepen", "induction", "stance-reload", "repeat-touch", "bookmarklet", "trust-names", "extreme", "whisper", "drugs", "echs-name", "load-once", "follow", "stay", "anonymous", "forget", "pet-speech", "speech-rules", "must-say", "mantra", "fractionation", "extend", "trigger-release", "trigger-remove", "compulsion-refused", "command-pace", "planted", "echs-icon", "trance-spiral", "trance-eyes", "face", "feelings", "sensations", "profile-button", "trust-burst", "settings-sync", "popup", "version-label", "keyholder", "update-notice", "key-request", "full-keys", "keyholder-triggers", "keylock", "keyholder-extreme", "movements", "hypnotist-interrupted", "using-since", "act-compulsion", "she-does", "chance-count", "instant", "reactions", "last-interacted", "item-compulsion", "fuck-command", "worn-hold", "popup-finish", "induction-view", "trigger-rows", "notice-once", "prompt-box", "access", "clothing-compulsion", "phantom", "popup-touch", "no-remove", "one-compulsion", "pose-compulsion", "without-echs", "see-illusion", "feel-real", "item-picker", "words-veil", "feel-real-more", "trigger-sets", "trigger-sets-her", "safeword-off", "trigger-sets-trade", "routines", "boop", "release-word", "worn", "trigger-removal", "hide-bondage", "trigger-discovery", "trigger-takeover", "open-to-others", "hand-over", "trigger-digits", "kneel-acts", "test-bot-effects", "delay-chain", "trigger-choices", "trigger-share", "trigger-builds", "then-steps", "hands-off", "count-wake", "count-deeper", "clock", "hard-limits", "hypnotist-safeword", "group", "group-address", "notice-outfit", "action-table", "chat-log-wait", "session-split", "settings-load", "saved-copies", "reconnect-save", "option-table", "compulsion-kinds", "owner-leave", "often", "own-state", "test-trance-consent", "trigger-limits", "trigger-moment", "order-line", "end-cue", "touches", "illusion-edges", "held", "reconnect", "release-all", "set-editor", "gagged", "on-now", "on-you", "struggle", "failed-try", "their-doings"];

// A failure is caught two ways, because the suites are not uniform. Most guard their exit —
// they print diagnostics AND `process.exit(1)`, which makes execFileSync throw. A handful of
// the pure pattern suites (voicetest, speech, sup, part, wake) only print and exit 0, so their
// output is scanned for the "want X got Y" / "expected" / "MISMATCH" markers their check
// helpers emit ONLY on a failing case.
//
// The scan first drops the add-on's own "[HypnosisAddon]" log lines: trance flavor such as
// "...makes you want to listen." contains the word "want" and used to read as a failure marker,
// so every run exited non-zero regardless of the checks. Real failure lines are the suites' own
// console.logs and never carry that prefix.
const FAILURE_MARKER = /\bwant\b|\bexpected\b|MISMATCH/;
const stripAddonLogs = (out) => out.split("\n").filter((l) => !l.includes("[HypnosisAddon]")).join("\n");

// Each suite is its own process and shares nothing, so they run side by side (v1.57.0: 28 s to about
// 4). Printed in the order of the list all the same, and the failures named again at the end, where
// they can't scroll away.
// Built once here: three suites read dist/, and building it three times at once had one read a half-written
// file (v1.64.0). Run alone, each builds its own.
execFileSync(process.execPath, ["build.mjs"], { cwd: new URL("../", import.meta.url), stdio: "ignore" });
const run = (s) =>
	new Promise((done) => {
		const path = new URL(`${s}.mjs`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
		execFile(process.execPath, [path], { encoding: "utf8", maxBuffer: 64 << 20, env: { ...process.env, ECHS_BUILT: "1" } }, (err, stdout, stderr) => {
			// Non-zero exit is a failure, full stop — but keep running the rest so one broken suite
			// does not hide the others.
			const out = err ? `>>> suite "${s}" exited non-zero (status ${err.code ?? err.signal ?? "?"})\n${stdout}${stderr}` : stdout;
			done({ s, out, bad: !!err || FAILURE_MARKER.test(stripAddonLogs(stdout)) });
		});
	});

const results = new Array(suites.length);
let next = 0;
const worker = async () => {
	while (next < suites.length) {
		const i = next++;
		results[i] = await run(suites[i]);
	}
};
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism() - 2) }, worker));
for (const r of results) process.stdout.write(r.out);
const bad = results.filter((r) => r.bad).map((r) => r.s);
console.log(bad.length ? `\nFAILED: ${bad.join(", ")}` : `\nAll ${suites.length} suites passed`);
// Not process.exit: that can cut off output still on its way to a pipe.
process.exitCode = bad.length ? 1 : 0;
