// Trigger discovery (v1.30.0; DW 2026-11-30): "Missy, what has been planted in you?" from whoever has
// her under. Only they hear it. Each of someone else's triggers is rolled on its own by her depth:
// Yielding "something is there" 50%; Entranced count always + effect 60%; Deep effect 80% + hint 65%;
// Blank effect always + word 85% (else the hint). One probe every 10 minutes; after the first find
// the odds halve, and every probe after that also brings her up a level, until she wakes.
// Her setting "Hypnotists can find my triggers" (Yes by default; Extreme sets Yes) can refuse it.
//
// Failure looks like: the word reaching the hypnotist below Blank, or travelling in the id; the
// asker's own triggers counted; a probe working outside a trance, without her name, or with her
// setting at No; two probes inside 10 minutes; no halving after a find, or halving before one; no
// lift on the third probe, or a lift on the second; the room seeing more than a murmur; a hint that
// changes between asks; a found word lost to a later hint.
const ME = 1, HYP = 7, OTHER = 8;
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: OTHER, Name: "Ella" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let hidden = [];
globalThis.ServerSend = (type, data) => { if (type === "ChatRoomChat" && data?.Type === "Hidden") hidden.push({ to: data.Target, ...data?.Dictionary?.[0]?.message }); };
let local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
let emotes = [];
globalThis.ChatRoomSendEmote = (m) => emotes.push(String(m));
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const { discovery: D, planted, storage, session, voice, wizard, menu } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction", "showTriggerWords"]) storage.setFeature(k, true);

const plantBy = (who, word) => {
	session.forceTrance(who, 85);
	for (const l of [`Missy, your trigger word is ${word}`, "Missy, you cannot move", "Missy, remember trigger"]) voice.handleSpokenLine(who, l);
	session.safeword();
};
plantBy(OTHER, "sleepy time");
plantBy(OTHER, "velvet");
plantBy(HYP, "marigold");
const others = () => voice.sweptTriggers().filter((t) => t.installedBy !== HYP);
check("three planted, two by someone else", [voice.sweptTriggers().length, others().length], [3, 2]);

// --- pure parts ---
check("hints: first letter and size", ["go", "velvet", "deliciously", "sleepy time", "one two three"].map(D.hintFor), [
	"a short word starting with G",
	"a word starting with V",
	"a long word starting with D",
	"a phrase of two words, starting with S",
	"a phrase of three words, starting with O",
]);
check("the odds by depth", ["drifting", "yielding", "entranced", "deep", "blank"].map((t) => { const o = D.probeOdds(t); return [o.sense, o.count, o.effect, o.hint, o.word]; }), [
	[0, false, 0, 0, 0], [50, false, 0, 0, 0], [0, true, 60, 0, 0], [0, true, 80, 65, 0], [0, true, 100, 100, 85],
]);
check("halved after a find", D.probeOdds("blank", 0.5).word, 42.5);
const ids = others().map(D.foundId);
check("an id never carries the word", ids.some((id) => /sleepy|velvet/.test(id)), false);
check("the same trigger, the same id", others().map(D.foundId), ids);

const at = (tier, r, factor = 1) => D.rollProbe(others(), tier, factor, () => r);
check("Drifting: nothing, not even a count", at("drifting", 0), { count: -1, sensed: false, found: [] });
check("Yielding, lucky: something is there", [at("yielding", 0.4).sensed, at("yielding", 0.4).count, at("yielding", 0.4).found.length], [true, -1, 0]);
check("Yielding, unlucky: nothing", at("yielding", 0.6).sensed, false);
const ent = at("entranced", 0.5);
check("Entranced: the count, and what they do, no word or hint", [ent.count, ent.found.length, ent.found.every((f) => f.does.length > 0 && !f.word && !f.hint)], [2, 2, true]);
check("Entranced, unlucky: just the count", [at("entranced", 0.7).count, at("entranced", 0.7).found.length], [2, 0]);
const deep = at("deep", 0.5);
check("Deep: a hint, never the word", deep.found.map((f) => [f.word, f.hint]).sort(), [["", "a phrase of two words, starting with S"], ["", "a word starting with V"]]);
check("Blank, lucky: the word", at("blank", 0.5).found.map((f) => f.word).sort(), ["sleepy time", "velvet"]);
check("Blank, unlucky: the hint instead", at("blank", 0.9).found.map((f) => [f.word, f.hint !== ""]), [["", true], ["", true]]);
check("Blank halved, roll 0.6: everything is under 50, nothing", at("blank", 0.6, 0.5).found.length, 0);
check("nothing besides theirs: count 0 at Entranced", D.rollProbe([], "entranced", 1, () => 0).count, 0);

// --- the spoken line ---
check(
	"probe wordings",
	["Missy, what has been planted in you?", "Missy, what was planted in you", "Missy, what triggers do you have?", "Missy, tell me your triggers", "Missy, what's been planted in your mind?"].map(D.isProbeLine),
	[true, true, true, true, true],
);
check("not a probe", ["Missy, your trigger word is planted", "Missy, kneel", "what a lovely plant"].map(D.isProbeLine), [false, false, false]);

let now = 50_000_000;
const ask = (line = "Missy, what has been planted in you?", r = 0.5) => {
	hidden = [];
	local = [];
	emotes = [];
	return D.handleProbe(HYP, line, others, now, () => r);
};
const toRei = () => hidden.filter((m) => m.to === HYP && m.type === "trigger-status");

check("not under: it is a probe, but nothing is said", [ask(), toRei().length], [true, 0]);
session.forceTrance(HYP, 85);
check("no name: nothing", [ask("what has been planted in you?"), toRei().length], [true, 0]);
storage.setTriggerProbe("no");
ask();
check("her setting at No: refused, nothing found", [toRei().length, /does not let anyone search/.test(toRei()[0]?.text), toRei()[0]?.found], [1, true, undefined]);
storage.setTriggerProbe("yes");

// First probe, Blank, roll 0.5: both words.
ask();
const first = toRei();
check("Blank: both words reach Rei, and only Rei", [first[0].found.found.map((f) => f.word).sort(), hidden.every((m) => m.to === HYP)], [["sleepy time", "velvet"], true]);
check("her own trigger is not in it", JSON.stringify(first).includes("marigold"), false);
check("the room sees a murmur only", [emotes.length, /murmurs something only Rei can hear/.test(emotes[0]), /sleepy|velvet/.test(emotes.join(" "))], [1, true, false]);
check("she is told something slipped", local.some((l) => /let slip 2 things/.test(l)), true);
planted.receiveFound(ME, "Missy", first[0].found, now);
check("Rei's notes have both words", planted.foundNote(ME).found.map((f) => f.word).sort(), ["sleepy time", "velvet"]);

// Within 10 minutes: refused, and it costs nothing.
now += 5 * 60_000;
ask();
check("a second ask inside 10 minutes waits", [toRei().length, /Try again in 5 minutes/.test(toRei()[0]?.text)], [1, true]);
check("  and did not count as a probe", session.probeRecord().sinceFind, 0);

// Second probe: halved (0.6 misses everything halved at Blank), no lift.
now += 6 * 60_000;
ask(undefined, 0.6);
check("after a find: halved, so 0.6 finds nothing", toRei()[0].found.found.length, 0);
check("  and does not bring her up yet", session.currentTier(), "blank");
// A later hint must not overwrite a word already known.
planted.receiveFound(ME, "Missy", { count: 2, sensed: false, found: [{ id: ids[0], word: "", hint: "a hint", does: [] }] }, now);
check("a word already known beats a later hint", planted.foundNote(ME).found.find((f) => f.id === ids[0]).word !== "", true);

// Third probe: halved, and brings her up a level.
now += 10 * 60_000;
ask(undefined, 0.9);
check("the third probe brings her up a level", [session.currentTier(), toRei().some((m) => /brings Missy up a little/.test(m.text))], ["deep", true]);
for (const tier of ["entranced", "yielding", "drifting"]) {
	now += 10 * 60_000;
	ask(undefined, 0.9);
	check(`  and again: ${tier}`, session.currentTier(), tier);
}
now += 10 * 60_000;
ask(undefined, 0.9);
check("from Drifting she wakes", [session.isHypnotized(), toRei().some((m) => /up and out/.test(m.text))], [false, true]);

// A new trance starts fresh: full odds again.
session.forceTrance(HYP, 85);
now += 1000;
ask(undefined, 0.5);
check("a new trance starts fresh: full odds", toRei()[0].found.found.length, 2);
session.safeword();

// Through the spoken path too.
hidden = [];
session.forceTrance(HYP, 45);
voice.handleSpokenLine(HYP, "Missy, what triggers do you have?");
check("said aloud: answered at Entranced with the count", toRei().some((m) => /2 triggers are planted in Missy besides yours/.test(m.text)), true);
session.safeword();

// --- the setting ---
check("Yes by default", (storage.setTriggerProbe("yes"), storage.getTriggerProbe()), "yes");
storage.setTriggerProbe("no");
wizard.applyPreset("extreme");
storage.clearExtremeLock();
check("Extreme sets Yes", storage.getTriggerProbe(), "yes");
check("a keyholder has the choice", menu.remoteChoices().some((c) => c.key === "triggerProbe"), true);

console.log(`trigger-discovery: ${pass} passed, ${fail} failed`);
