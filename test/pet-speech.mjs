// Pet speech (v1.40.0, DW 2026-12-11): "you can only meow", at three levels picked by wording.
// Translated: her words become sounds. Mixed: a line needs the sound in it. Only: nothing but the
// sounds. Room speech and whispers; emotes, OOC and commands untouched. See src/pet-speech.ts.
const HYP = 246108;

globalThis.Player = {
	MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 }, IsPlayer: () => true,
	AssetFamily: "Female3DCG", Appearance: [], ActivePose: [], PoseMapping: {}, GetPronouns: () => "SheHer",
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
let toHyp = [];
globalThis.ServerSend = (type, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (type === "ChatRoomChat" && data?.Type === "Hidden" && m?.text) toHyp.push(m.text);
};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendEmote = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterSetActivePose = () => {};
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
let clock = Date.parse("2026-12-11T21:00:00Z");
Date.now = () => clock;

const { voice, storage, session, pet, recovery } = await import("./harness-bundle.mjs");
session.installSession();
const hooks = {};
pet.installPetSpeech({ hookFunction: (name, _p, fn) => (hooks[name] = fn) });

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const say = (line) => { clock += 2000; voice.handleSpokenLine(HYP, line); drainPaced(); };
/** What reaches the room when she sends a line: the text sent, or null if held back. */
const sendChat = (msg) => {
	let out = null;
	const r = hooks.ChatRoomSendChatMessage([msg], (a) => { out = a[0]; return true; });
	return r === false ? null : out;
};
const sendWhisper = (msg) => {
	let out = null;
	const r = hooks.ChatRoomSendWhisper([HYP, msg], (a) => { out = a[1]; return true; });
	return r === false ? null : out;
};
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const m = (line) => pet.matchPet(norm(line));

// --- wording ----------------------------------------------------------------------------------
check("'you can only meow' = cat, only", m("Missy, you can only meow"), { animal: "cat", level: "only" });
check("'meowing is all you can do'", m("Missy, meowing is all you can do"), { animal: "cat", level: "only" });
check("'you can only make puppy noises'", m("Missy, you can only make puppy noises"), { animal: "dog", level: "only" });
check("'you can only make animal noises'", m("Missy, you can only make animal noises"), { animal: "animal", level: "only" });
check("'you meow when you speak' = mixed", m("Missy, you meow when you speak"), { animal: "cat", level: "mixed" });
check("'you can't speak without barking'", m("Missy, you can't speak without barking"), { animal: "dog", level: "mixed" });
check("'your words come out as moos' = translated", m("Missy, your words come out as moos"), { animal: "cow", level: "translated" });
check("'everything you say turns into oinks'", m("Missy, everything you say turns into oinks"), { animal: "pig", level: "translated" });
check("'your words come out as bunny noises'", m("Missy, your words come out as bunny noises"), { animal: "bunny", level: "translated" });
check("'you can only neigh'", m("Missy, you can only neigh"), { animal: "pony", level: "only" });
check("'you can only yip'", m("Missy, you can only yip"), { animal: "fox", level: "only" });
check("'you can only squeak' = mouse", m("Missy, you can only squeak"), { animal: "mouse", level: "only" });
// Failure: an ordinary sentence read as pet speech.
check("'you can only speak when spoken to' is not pet speech", m("Missy, you can only speak when spoken to"), null);
check("release: 'you can speak normally again'", pet.isPetRelease(norm("Missy, you can speak normally again")), true);

// --- what goes out, per level ----------------------------------------------------------------
const cat = (level) => ({ animal: "cat", level });
check("only: a meow goes out", pet.petOutcome("Meow!", cat("only")), { send: "Meow!" });
check("only: stretched sounds count", pet.petOutcome("meeeow mrrrp~ purrr", cat("only")), { send: "meeeow mrrrp~ purrr" });
check("only: words are held", "hold" in pet.petOutcome("let me go", cat("only")), true);
check("only: words with a meow are still held", "hold" in pet.petOutcome("meow let me go", cat("only")), true);
check("only: OOC alone passes", pet.petOutcome("(brb, phone)", cat("only")), { send: "(brb, phone)" });
check("only: meows plus OOC pass", pet.petOutcome("meow (I'm ok)", cat("only")), { send: "meow (I'm ok)" });
check("mixed: a line with a meow goes out", pet.petOutcome("please meow let me go", cat("mixed")), { send: "please meow let me go" });
check("mixed: one without is held", "hold" in pet.petOutcome("please let me go", cat("mixed")), true);
check("mixed: a meow only inside OOC doesn't count", "hold" in pet.petOutcome("please (meow)", cat("mixed")), true);
const t = pet.petOutcome("Please let me GO! (seriously)", cat("translated"));
check("translated: every word becomes a sound", /^[A-Z][a-z]+ [a-z]+ [a-z]+ [A-Z]+! \(seriously\)$/.test(t.send ?? ""), true);
check("  the sounds are the cat's", (t.send ?? "").replace(/\(.*\)/, "").split(/[^A-Za-z]+/).filter(Boolean).every((w) => /^(meow|mew|mrrp|purr|nya)$/i.test(w)), true);
check("  OOC kept word for word", (t.send ?? "").endsWith("(seriously)"), true);
check("nothing set: everything goes out", pet.petOutcome("hello", null), { send: "hello" });

// --- live, in a trance -----------------------------------------------------------------------
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
storage.setFeature("hypnoEnabled", true);
check("setup: under", session.forceTrance(HYP, 60), null);
say("Missy, you can only meow");
check("without Speech Restriction ticked: refused", pet.currentPet(), null);
check("  the hypnotist is told", toHyp.some((t) => /Speech Restriction/.test(t)), true);
storage.setFeature("speechRestriction", true);
said = []; toHyp = [];
say("Missy, you can only meow");
check("ticked: it lands", pet.currentPet(), { animal: "cat", level: "only" });
check("  she is told", said.some((l) => /Only meows/.test(l)), true);
check("  the hypnotist is told", toHyp.some((t) => /you can only make meows/.test(t)), true);
check("  /echs effects lists it", /pet speech/.test(recovery.describeCurrentState()), true);
said = [];
check("room speech: words are held back", sendChat("let me go"), null);
check("  and she is told why", said.some((l) => /Only meows/.test(l)), true);
check("room speech: a meow goes out", sendChat("mew!"), "mew!");
said = [];
check("a whisper: held too", sendWhisper("help"), null);
check("  told once", said.length, 1);
check("a whisper of meows goes out", sendWhisper("meow"), "meow");
let reached = null;
hooks.ChatRoomSendWhisper([-1, "words"], (a) => { reached = a; return false; });
check("no whisper target: left to the chat send", reached?.[1], "words");

say("Missy, your words come out as barks");
check("a new level replaces the old one", pet.currentPet(), { animal: "dog", level: "translated" });
check("  translated room speech goes out as barks", /^(woof|arf|ruff|bark|whine) (woof|arf|ruff|bark|whine)$/i.test(sendChat("hello there") ?? ""), true);

said = []; toHyp = [];
say("Missy, you can speak normally again");
check("release words end it", pet.currentPet(), null);
check("  she is told", said.some((l) => /your own again/.test(l)), true);
check("  words go out unchanged", sendChat("hello"), "hello");

say("Missy, you meow when you speak");
check("setup: mixed", pet.currentPet()?.level, "mixed");
check("a reload's save carries it", recovery.snapshotLocalState().pet, "pet:cat:mixed");
session.wakeByHypnotist(HYP);
drainPaced();
check("waking ends it", pet.currentPet(), null);

// --- carried past the wake --------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
storage.setFeature("carryForward", true);
say("Missy, you can only moo");
say("Missy, that will stay with you");
session.wakeByHypnotist(HYP);
drainPaced();
check("carried: still on after waking", pet.currentPet(), { animal: "cow", level: "only" });
say("Missy, you can speak normally again");
check("  the one who carried it can end it after the wake", pet.currentPet(), null);

// --- a trigger --------------------------------------------------------------------------------
clock += 60_000;
session.forceTrance(HYP, 80);
storage.setFeature("triggerControl", true);
storage.setTriggerScope("hypnotist");
say("Missy, your trigger word is kitty");
say("Missy, you can only meow");
say("Missy, remember trigger");
check("recorded, not done, while planting", pet.currentPet(), null);
session.wakeByHypnotist(HYP);
drainPaced();
const trig = storage.listTriggers().find((x) => x.phrase === "kitty");
check("the trigger holds it", trig?.actions, ["pet:cat:only"]);
check("  listed in words", voice.triggerRow(trig, false).includes("you can only make meows"), true);
clock += 60_000;
voice.handleSpokenLine(HYP, "kitty");
drainPaced();
check("the word: she can only meow", pet.currentPet(), { animal: "cat", level: "only" });

session.safeword();
check("the safeword ends it", pet.currentPet(), null);

console.log(`pet-speech: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
