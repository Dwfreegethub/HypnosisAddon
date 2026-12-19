// A trigger that builds each time (v1.85.0; DW 2026-12-18, job17 item 28 B). "It grows each time": each firing in a
// run holds half as long again (up to 3x) and lands 10 deeper (never past her "deepest I go"). "The third time you
// will also …": an action that joins in from that firing on. The count starts over after a quiet hour, or when
// she wakes ("… until you wake"), or never ("… forever").
//
// Failure looks like: the hold not growing, or past 3x; depth past her ceiling; a count action early, late or
// gone after it joined; a count that never starts over, or starts over when told "forever"; "until you wake"
// ignored; a count line recorded as an ordinary action; a first-time or later-step count accepted.
const HYP = 246108;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.type === "trigger-status") toHyp.push(m.text);
};
const heard = (re) => toHyp.some((t) => re.test(t));
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.CharacterSetActivePose = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendLocal = () => {};
let spoken = [];
globalThis.ChatRoomSendChatMessage = (msg) => { spoken.push(msg); return true; };
const pendingTimers = [];
globalThis.setTimeout = (fn, ms = 0) => { pendingTimers.push({ fn, ms, live: true }); return pendingTimers.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pendingTimers[id - 1]) pendingTimers[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const drainPaced = () => {
	for (let guard = 0; guard < 1000; guard++) {
		const i = pendingTimers.findIndex((t) => t.live && t.ms < 60_000);
		if (i < 0) return;
		pendingTimers[i].live = false;
		pendingTimers[i].fn();
	}
};

const { voice, storage, session, timers, builds: B } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

// --- the pure parts ---
check("read: the third time", B.readCountLine("the third time you will also go quiet"), { n: 3, rest: "go quiet" });
check("read: from the 5th time on", B.readCountLine("from the 5th time on you will kneel"), { n: 5, rest: "kneel" });
check("read: the second time it fires, blush too", B.readCountLine("the second time it fires you will blush too"), { n: 2, rest: "blush" });
check("read: not a count", B.readCountLine("you will kneel this time"), null);
check("grow: 1, 1.5, 2, 2.5, 3, 3", [1, 2, 3, 4, 5, 9].map((n) => B.growFactor({ grows: true, buildCount: n })), [1, 1.5, 2, 2.5, 3, 3]);
check("grow: not growing", B.growFactor({ buildCount: 4 }), 1);
check("deeper by 10 a firing", [1, 2, 3].map((n) => B.grownStrength({ grows: true, buildCount: n }, 45, 79)), [45, 55, 65]);
check("  never past her ceiling", B.grownStrength({ grows: true, buildCount: 9 }, 45, 79), 79);
check("  'never deeper': as planted", B.grownStrength({ grows: true, buildCount: 4 }, 45, null), 45);
check("  never shallower than planted", B.grownStrength({ grows: true, buildCount: 3 }, 85, 79), 85);
const t0 = { grows: true };
check("count: 1, 2, 3", [B.advanceCount(t0, 1000), B.advanceCount(t0, 2000), B.advanceCount(t0, 3000)], [1, 2, 3]);
check("count: a quiet hour starts it over", B.advanceCount(t0, 3000 + B.QUIET_RESET_MS + 1), 1);
const tf = { grows: true, buildReset: "forever" };
B.advanceCount(tf, 1000);
check("count: forever ignores the hour", B.advanceCount(tf, 1000 + 5 * B.QUIET_RESET_MS), 2);
const tw = { grows: true, buildReset: "wake" };
B.advanceCount(tw, 1000); B.advanceCount(tw, 2000);
check("count: waking marks it", B.markWoke([tw]), true);
check("  and it starts over at the next firing", B.advanceCount(tw, 3000), 1);
check("count: no count kept, always 1", B.advanceCount({}, 1), 1);
const junk = { grows: "yes", buildReset: "soon", atCount: [{ n: 1, actions: ["x"] }, { n: 3, actions: [] }, { n: 4, actions: ["kneel"] }], buildCount: -2 };
B.cleanBuilds(junk);
check("clean: bad values go, good steps stay", junk, { atCount: [{ n: 4, actions: ["kneel"] }] });

// --- planting by speech ---
storage.setLastingFor("everyone");
for (const k of Object.keys(storage.getFeatures())) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(10);
voice.setCommandPacing(false);
let clock = Date.now();
Date.now = () => clock;
const say = (line, who = HYP) => { clock += 5 * 60_000; voice.handleSpokenLine(who, line); drainPaced(); };
const find = (w) => storage.listTriggers().find((t) => t.phrase === w);
const plant = (lines) => { session.forceTrance(HYP, 80); for (const l of lines) say(l); say("Missy, remember trigger"); session.wakeByHypnotist(HYP); };
const holdMs = (w) => timers.timerDeadline(`trigger:${HYP}:${w}`) - clock;

plant(["Missy, your trigger word is statue pose", "Missy, you cannot move", "Missy, it grows each time"]);
check("grows: kept", find("statue pose")?.grows, true);
check("  the Saved line says it", heard(/Saved "statue pose".*grows each time \(starts over after a quiet hour\)/), true);
const holds = [];
for (let i = 0; i < 6; i++) { say("statue pose"); holds.push(holdMs("statue pose")); }
check("the hold grows to 3x, then stays", holds.map((ms) => Math.round(ms / 60_000)), [10, 15, 20, 25, 30, 30]);
check("  the planter hears it", heard(/"statue pose", the 3rd time: it holds 2 times as long and lands deeper/), true);
clock += B.QUIET_RESET_MS + 60_000;
say("statue pose");
check("after a quiet hour, back to the start", Math.round(holdMs("statue pose") / 60_000), 10);

// A count step.
plant(["Missy, your trigger word is kitty cat", "Missy, you will say 'meow'", "Missy, the third time you will also say 'woof'"]);
check("count step kept apart", [find("kitty cat")?.actions, find("kitty cat")?.atCount], [["say:1:meow"], [{ n: 3, actions: ["say:1:woof"] }]]);
check("  recorded as from the 3rd time", heard(/Recorded for "kitty cat" \(from the 3rd time on\)/), true);
check("  the Saved line says it", heard(/Saved "kitty cat".*from the 3rd time also: you say "woof"/), true);
const woofs = [];
for (let i = 0; i < 4; i++) { spoken = []; say("kitty cat"); woofs.push(spoken.some((m) => /woof/.test(m))); }
check("woof joins on the 3rd time and stays", woofs, [false, false, true, true]);
check("  the planter hears it join", heard(/"kitty cat", the 3rd time: joining in now: you say "woof"/), true);
clock += B.QUIET_RESET_MS + 60_000;
spoken = []; say("kitty cat");
check("  after a quiet hour it is gone again", spoken.some((m) => /woof/.test(m)), false);

// "The count never resets".
plant(["Missy, your trigger word is puppy dog", "Missy, you will say 'arf'", "Missy, the second time you will also say 'yip'", "Missy, the count never resets"]);
check("forever: kept", find("puppy dog")?.buildReset, "forever");
say("puppy dog");
clock += 3 * B.QUIET_RESET_MS;
spoken = []; say("puppy dog");
check("  a long gap still counts", spoken.some((m) => /yip/.test(m)), true);

// "Until you wake".
plant(["Missy, your trigger word is sinking feeling", "Missy, you cannot move", "Missy, it grows each time until you wake"]);
check("until you wake: kept", [find("sinking feeling")?.grows, find("sinking feeling")?.buildReset], [true, "wake"]);
say("sinking feeling"); say("sinking feeling");
check("  second firing: 1.5x", Math.round(holdMs("sinking feeling") / 60_000), 15);
session.forceTrance(HYP, 80); session.wakeByHypnotist(HYP);
say("sinking feeling");
check("  after she wakes, back to the start", Math.round(holdMs("sinking feeling") / 60_000), 10);

// A compulsion counts too (item 24's counting).
plant(["Missy, whenever anyone kisses you, you will say 'mm'", "Missy, the second time you will also say 'more'"]);
check("a compulsion keeps a count step", storage.listTriggers().find((t) => t.fireOn)?.atCount, [{ n: 2, actions: ["say:1:more"] }]);

// Refusals and limits.
toHyp = [];
session.forceTrance(HYP, 80);
say("Missy, your trigger word is too early");
say("Missy, the first time you will also say 'no'");
check("the first time is refused", heard(/Count from the second time/), true);
say("Missy, you will say 'hi', 1 minute later you will say 'bye'");
say("Missy, the third time you will also say 'late'");
check("not in a later step", heard(/for the first step only/), true);
say("Missy, forget the trigger");
session.wakeByHypnotist(HYP);
toHyp = [];
plant(["Missy, your trigger word is lone counter", "Missy, you will say 'x'", "Missy, the count resets when you wake"]);
check("a reset with nothing counting is told", heard(/Nothing on it counts its firings/), true);

console.log(`trigger-builds: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
