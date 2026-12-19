// Random choices on a trigger (v1.83.0; DW 2026-12-18, job17 item 28 A). Each firing applies ONE of its
// choices, never the same one twice in a row, along with its every-time actions.
//
// Failure looks like: "or" read as an ordinary word (both choices every time), a list that never closes
// (every-time actions going into the last choice), the line before "or" not becoming choice 1, the same
// choice twice in a row, a choice never picked, the hypnotist not told the pick, a release or a reload
// working on actions the pick did not apply, the caps not holding, choices in a later step, or a
// malformed saved list kept.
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

const { voice, storage, session, choices, triggerWords } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- reading the words ----------------------------------------------------------------------------
// Failure: a list missed, "or" inside a choice split without "either", the closer kept as words.
const rw = (l) => choices.readChoiceWords(l);
check("either … or …", rw("either kneel and blush, or giggle"), { lead: "either", parts: ["kneel and blush", "giggle"], closes: false });
check("either with three", rw("either kneel or giggle or cry").parts, ["kneel", "giggle", "cry"]);
check("or on its own line", rw("or giggle"), { lead: "or", parts: ["giggle"], closes: false });
check("or, with a comma", rw("Or, you will giggle.").parts, ["you will giggle"]);
check("that is the list alone", rw("that is the list"), { lead: null, parts: [], closes: true });
check("that's the list at a line's end", rw("or cry, that's the list."), { lead: "or", parts: ["cry"], closes: true });
check("and that is the list", rw("or cry and that is the list").parts, ["cry"]);
check("curly apostrophe", rw("that\u2019s the list").closes, true);
check("an ordinary line has none", rw("kneel or giggle"), null);
check("'or' inside a word is not a lead", rw("orgasm for me"), null);
check("either inside a line is not a lead", rw("you can't move either"), null);
// Sets keep the closing line (it does nothing on its own, so it is an option line).
check("set: the closing line is kept", triggerWords.classifyPlantingLine("Missy, that is the list"), { kind: "option" });

// --- picking ----------------------------------------------------------------------------------------
// Failure: the same choice twice in a row, a choice never reached, a pick out of range.
{
	const t = { choices: [["a"], ["b"], ["c"]] };
	const seen = new Set();
	let repeats = 0;
	let last;
	for (let i = 0; i < 300; i++) {
		const p = choices.pickChoice(t);
		if (p === last) repeats++;
		if (p < 0 || p > 2) repeats += 1000;
		seen.add(p);
		t.lastPick = last = p;
	}
	check("never the same twice in a row", repeats, 0);
	check("every choice is picked", [...seen].sort(), [0, 1, 2]);
	const two = { choices: [["a"], ["b"]], lastPick: 0 };
	check("two choices alternate", [0, 1, 2, 3].map(() => (two.lastPick = choices.pickChoice(two))), [1, 0, 1, 0]);
	check("the top of the random range stays in range", choices.pickChoice({ choices: [["a"], ["b"], ["c"]], lastPick: 0 }, () => 0.9999999), 2);
}
check("live actions: every-time and the pick", choices.liveActions({ actions: ["x"], choices: [["a", "b"], ["c"]], lastPick: 0 }), ["x", "a", "b"]);
check("live actions: no pick yet", choices.liveActions({ actions: ["x"], choices: [["a"], ["c"]] }), ["x"]);
check("all actions", choices.allActions({ actions: ["x"], choices: [["a"], ["c"]] }), ["x", "a", "c"]);
{
	const bad = { choices: [["a"]], lastPick: 0 };
	choices.cleanChoices(bad);
	check("a list of one is dropped on load", bad, {});
	const out = { choices: [["a"], ["b"]], lastPick: 5 };
	choices.cleanChoices(out);
	check("a pick out of range is dropped on load", out, { choices: [["a"], ["b"]] });
	const junk = { choices: [["a"], [3]] };
	choices.cleanChoices(junk);
	check("a choice that is not words is dropped on load", junk, {});
}

// --- planting by speech ------------------------------------------------------------------------------
storage.setLastingFor("everyone");
for (const k of Object.keys(storage.getFeatures())) storage.setFeature(k, true);
storage.setTriggerScope("hypnotist");
storage.setTriggerDuration(10);
voice.setCommandPacing(false);
let clock = Date.now();
Date.now = () => clock;
const say = (line, who = HYP) => { voice.handleSpokenLine(who, line); drainPaced(); };
const find = (w) => storage.listTriggers().find((t) => t.phrase === w);
const plant = (lines) => {
	session.forceTrance(HYP, 80);
	for (const l of lines) say(l);
	say("Missy, remember trigger");
	session.wakeByHypnotist(HYP);
};

// One choice a line, "or" starting each; the closer; then a line that happens every time.
plant(["Missy, your trigger word is bunny hop", "Missy, you will say one", "Missy, or you will say two", "Missy, or you will say three, that is the list", "Missy, you will say always"]);
const bunny = find("bunny hop");
check("the line before 'or' is choice 1", bunny?.choices, [["say:1:one"], ["say:1:two"], ["say:1:three"]]);
check("after the list: every time", bunny?.actions, ["say:1:always"]);
check("saved line names the choices", heard(/Saved "bunny hop": say "always"; and each time one of: say "one" \/ say "two" \/ say "three"/i) || heard(/each time one of: .*one.*two.*three/i), true);

// Firing: the every-time line and exactly one choice, never the same twice in a row, the planter told.
{
	let last = -1, repeats = 0, wrong = 0;
	const seen = new Set();
	for (let i = 0; i < 24; i++) {
		spoken = [];
		toHyp = [];
		clock += 10 * 60_000; // past the rate limit on words she is made to say
		say("bunny hop");
		const t = find("bunny hop");
		const words = spoken.map(String).join(" | ");
		const got = ["one", "two", "three"].filter((w) => new RegExp(`\\b${w}\\b`).test(words));
		if (!/always/.test(words) || got.length !== 1 || got[0] !== ["one", "two", "three"][t.lastPick]) wrong++;
		if (t.lastPick === last) repeats++;
		last = t.lastPick;
		seen.add(t.lastPick);
		if (i === 0) check("the planter is told the pick", heard(/"bunny hop" picked choice \d of 3: you say "(one|two|three)"/), true);
	}
	check("each firing: always, plus the one it picked", wrong, 0);
	check("firing never repeats a choice", repeats, 0);
	check("firing reaches every choice", [...seen].sort(), [0, 1, 2]);
}

// "either … or …" on one line, a choice of two actions; the list left open at "remember trigger".
plant(["Missy, your trigger word is kitty cat", "Missy, either kneel and blush, or giggle"]);
const kitty = find("kitty cat");
check("either: two choices, the first of two actions", kitty?.choices?.map((c) => c.length), [2, 1]);
check("the list left open is kept at remember trigger", heard(/Saved "kitty cat": each time one of: .+ and .+ \/ /), true);
// Splitting a choice at "and": only when each piece is an action on its own.
check("split: kneel and blush", choices.splitChoiceActions("kneel and blush"), ["kneel", "blush"]);
check("split: then", choices.splitChoiceActions("kneel, then blush"), ["kneel", "blush"]);
check("split: not inside quotes", choices.splitChoiceActions('say "salt and pepper" and kneel'), ['say "salt and pepper"', "kneel"]);
check("split: 'and' inside a word stays", choices.splitChoiceActions("stand still"), ["stand still"]);
check("either: nothing every time", kitty?.actions, []);
check("its row says one of", voice.triggerRow(kitty, true).includes("one of:"), true);

// Release: only what the pick applied (its hold) lets go; a reload keeps the pick.
{
	toHyp = [];
	say("kitty cat");
	const t = find("kitty cat");
	const live = choices.liveActions(t);
	check("live actions are the picked choice", live, t.choices[t.lastPick]);
	const saved = JSON.parse(JSON.stringify(t));
	check("the pick is saved on the trigger", typeof saved.lastPick, "number");
}

// A holding choice: in effect after it fires, and the named release lets it go.
plant(["Missy, your trigger word is statue now", "Missy, either you cannot move, or you cannot speak"]);
{
	clock += 10 * 60_000;
	say("statue now");
	const t = find("statue now");
	check("a holding choice holds", voice.isTriggerInEffect(t), true);
	check("its hold is only the pick", choices.liveActions(t).length, 1);
	clock += 60_000;
	say("statue now"); // fired again while holding: the new pick replaces the old one
	check("fired again: still one pick held", [voice.isTriggerInEffect(t), choices.liveActions(t).length], [true, 1]);
	say("Missy, you are released from statue now");
	check("the named release lets it go", voice.isTriggerInEffect(t), false);
}

// Refusals and limits. Failure: a sixth choice, a ninth action, choices in a later step, "or" with nothing before.
toHyp = [];
plant(["Missy, your trigger word is pony tail", "Missy, or you will say nope"]);
check("'or' with nothing before it is refused", heard(/"Or" needs a choice before it/), true);
toHyp = [];
plant(["Missy, your trigger word is many many", "Missy, either you will say a1, or you will say a2, or you will say a3, or you will say a4, or you will say a5, or you will say a6"]);
check("a sixth choice is refused", heard(/at most 5 choices/), true);
check("five choices kept", find("many many")?.choices?.length, 5);
toHyp = [];
plant(["Missy, your trigger word is crowded", "Missy, you will say b1", "Missy, you will say b2", "Missy, you will say b3", "Missy, you will say b4", "Missy, you will say b5", "Missy, you will say b6", "Missy, either you will say c1, or you will say c2, or you will say c3"]);
const crowded = find("crowded");
check("the 8-action cap counts choices", choices.allActions(crowded ?? { actions: [] }).length <= 8, true);
check("the cap is told", heard(/8 action limit/), true);
toHyp = [];
plant(["Missy, your trigger word is later on, you will say d1, 1 minute later you will say d2", "Missy, or you will say d3"]);
check("choices refused after a step", heard(/Choices are for the first step only/), true);
check("no choices on a chain's later step", find("later on")?.choices, undefined);
toHyp = [];
plant(["Missy, your trigger word is lonely one", "Missy, you will say e1", "Missy, or", "Missy, that is the list"]);
check("a list of one happens every time", [find("lonely one")?.actions, find("lonely one")?.choices], [["say:1:e1"], undefined]);
check("closing with nothing open is told", (() => { toHyp = []; session.forceTrance(HYP, 80); say("Missy, your trigger word is nothing open"); say("Missy, that is the list"); say("Missy, forget the trigger"); session.wakeByHypnotist(HYP); return heard(/No list of choices is open/); })(), true);

// Several actions on an ordinary line (v1.83.1, DW 2026-12-18): all kept, not only the first.
// Failure: only one recorded, words in quotes cut, or a line with an option or condition broken up.
plant(["Missy, your trigger word is two things", "Missy, kneel and blush"]);
check("ordinary line: both kept", find("two things")?.actions?.length, 2);
plant(["Missy, your trigger word is three things, kneel, then blush and giggle"]);
// v1.86.0 (DW 2026-12-19): "then" now starts a step that waits for this one to end.
check("on the planting line: kneel, then the other two", [find("three things")?.actions?.length, find("three things")?.then?.[0]?.actions?.length], [1, 2]);
plant(["Missy, your trigger word is salty talk", "Missy, you will say \"salt and pepper\" and kneel"]);
check("quoted words stay whole", find("salty talk")?.actions?.some((a) => a === "say:1:salt and pepper"), true);
check("quoted words: and the kneel", find("salty talk")?.actions?.length, 2);
toHyp = [];
session.forceTrance(HYP, 80);
say("Missy, five minutes after you wake, kneel and blush");
say("Missy, remember trigger");
session.wakeByHypnotist(HYP);
check("a compulsion's line: both", storage.listTriggers().find((t) => t.fireOn === "wake")?.actions?.length, 2);
plant(["Missy, your trigger word is once only", "Missy, kneel and this trigger works once"]);
check("an action and an option: both kept", [find("once only")?.actions?.length, find("once only")?.oneShot], [1, true]);

// Not recording: an ordinary "or" line is read as it always was (no choice handling, no refusal).
toHyp = [];
session.forceTrance(HYP, 80);
say("Missy, or you will kneel");
check("not recording: no choice notices", heard(/choice|list/i), false);
session.wakeByHypnotist(HYP);

console.log(`trigger-choices: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
