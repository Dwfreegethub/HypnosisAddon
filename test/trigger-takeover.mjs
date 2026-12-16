// Removing or taking over someone else's trigger (v1.31.0; DW 2026-11-30). Any trigger, by its word,
// from whoever has her under: remove at the planted level 60%, one deeper 80%, two+ 90%; take over one
// deeper 50%, two+ 70% (Blank-planted: 30% at Blank); -15 unless a search let that word slip to them
// this trance. A miss sets it off one in three. One try every 10 minutes. Her setting "Other
// hypnotists can remove or take my triggers" (Yes default; Extreme sets Yes). The planter is never told.
//
// Failure looks like: a removal too shallow working; a miss telling a real word apart from a made-up
// one; two tries inside 10 minutes; the planter told; a take-over leaving the old planter able to fire
// or remove it; "your mind belongs to me now" swallowed as a take-over; a take-over line firing the
// word it names; her setting or the Extreme lock not refusing.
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
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterRefresh = () => {};
globalThis.CharacterSetActivePose = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const { discovery: D, storage, session, voice, wizard, menu } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["hypnoEnabled", "triggerControl", "movementRestriction"]) storage.setFeature(k, true);
// Planting reaches down to Yielding here, so triggers can be planted at every level.
storage.setDepthOverride("triggerControl", 20);

const plantBy = (who, word, depth) => {
	session.forceTrance(who, depth, depth);
	for (const l of [`Missy, your trigger word is ${word}`, "Missy, you cannot move", "Missy, remember trigger"]) voice.handleSpokenLine(who, l);
	session.safeword();
};
plantBy(OTHER, "velvet", 65); // Deep
plantBy(OTHER, "sleepy time", 45); // Entranced
const find = (word) => storage.listTriggers().find((t) => t.phrase === word);
check("Ella planted two", [find("velvet")?.installedBy, find("sleepy time")?.installedBy], [OTHER, OTHER]);

// --- the odds ---
const C = D.claimChance;
check("remove: same level 60, +1 80, +2 90, shallower 0", [C("remove", "deep", "deep", true), C("remove", "blank", "deep", true), C("remove", "blank", "entranced", true), C("remove", "entranced", "deep", true)], [60, 80, 90, 0]);
check("take: same level 0, +1 50, +2 70", [C("take", "deep", "deep", true), C("take", "blank", "deep", true), C("take", "blank", "entranced", true)], [0, 50, 70]);
check("take a Blank-planted one: 30 at Blank only", [C("take", "blank", "blank", true), C("take", "deep", "blank", true)], [30, 0]);
check("a word not given out this trance: -15", [C("remove", "deep", "deep", false), C("take", "blank", "deep", false), C("remove", "entranced", "deep", false)], [45, 35, 0]);

// --- the lines ---
check("take-over wordings", ["Missy, the trigger velvet is mine now", "Missy, velvet is my trigger now", "Missy, I take over the trigger velvet", "Missy, trigger velvet belongs to me now"].map(D.parseTakeover).map((p) => !!p && p.includes("velvet")), [true, true, true, true]);
check("ordinary talk is not a take-over", ["Missy, your mind belongs to me now", "Missy, you are mine now", "Missy, kneel"].map(D.parseTakeover), [null, null, null]);

let now = 90_000_000;
const ops = { removed: [], fired: [] };
const OPS = { remove: (t) => (ops.removed.push(t.phrase), storage.forgetTrigger(t.key), false), fire: (t) => ops.fired.push(t.phrase) };
const others = () => voice.sweptTriggers().filter((t) => t.installedBy !== HYP && !t.fireOn && t.phrase);
const tryIt = (phrase, kind, rolls = [0]) => {
	hidden = [];
	local = [];
	let i = 0;
	return D.tryClaim(HYP, phrase, kind, others(), OPS, now, () => rolls[Math.min(i++, rolls.length - 1)]);
};
const toRei = () => hidden.filter((m) => m.to === HYP).map((m) => m.text).join(" | ");

check("not under: nothing here applies", tryIt("missy velvet", "remove"), false);

session.forceTrance(HYP, 45); // Entranced
tryIt("missy velvet", "remove");
check("too shallow for a Deep trigger: a miss, it stays", [toRei(), !!find("velvet"), ops.fired], ['[trigger] Nothing called "velvet" gives way.', true, []]);
now += 60_000;
tryIt("missy banana", "remove");
check("inside 10 minutes: wait", /still settling.*Try again in 9 minutes/.test(toRei()), true);
now += 10 * 60_000;
tryIt("missy banana", "remove");
check("a made-up word reads exactly like a miss", toRei(), '[trigger] Nothing called "banana" gives way.');

// Blank: remove velvet (Deep, one deeper, unrevealed: 65%).
session.safeword();
session.forceTrance(HYP, 85);
now += 10 * 60_000;
tryIt("missy velvet", "remove", [0.64]);
check("Blank vs Deep, roll 64 < 65: removed", [ops.removed, !!find("velvet")], [["velvet"], false]);
check("  Ella is never told", hidden.some((m) => m.to === OTHER), false);

// Take sleepy time (Entranced-planted, two deeper, unrevealed: 55%): a miss first that sets it off.
now += 10 * 60_000;
tryIt("missy sleepy time", "take", [0.6, 0.1]);
check("a miss can set it off", [ops.fired, /sets it off/.test(toRei()), find("sleepy time").installedBy], [["sleepy time"], true, OTHER]);
now += 10 * 60_000;
tryIt("missy sleepy time", "take", [0.5]);
const t = find("sleepy time");
check("taken over: Rei is its planter now", [t.installedBy, t.installedByName], [HYP, "Rei"]);
check("  Rei is told, with their list", [/answers to you now/.test(toRei()), hidden.find((m) => m.to === HYP)?.planted?.some((e) => e.word === "sleepy time")], [true, true]);
check("  Ella is never told", hidden.some((m) => m.to === OTHER), false);
check("  she feels it shift", local.some((l) => /different voice/.test(l)), true);

// A word a search gave away this trance is not penalised.
session.noteProbe(now, true, [D.foundId(t)]);
check("revealed this trance: listed", session.claimRecord().revealed.includes(D.foundId(t)), true);

// Her setting, and the Extreme lock.
now += 10 * 60_000;
storage.setTriggerClaim("no");
tryIt("missy velvet", "remove");
check("her setting at No refuses", /does not let anyone else remove or take/.test(toRei()), true);
storage.setTriggerClaim("yes");
storage.startExtremeLock("trial");
tryIt("missy velvet", "remove");
check("the Extreme lock refuses", /Extreme lock holds/.test(toRei()), true);
storage.clearExtremeLock();
session.safeword();

// --- spoken, through voice.ts ---
plantBy(OTHER, "ribbon", 25); // Yielding
session.forceTrance(HYP, 85);
const realRandom = Math.random;
Math.random = () => 0;
hidden = [];
voice.handleSpokenLine(HYP, "Missy, the trigger ribbon is mine now");
check("said aloud: Rei takes ribbon", find("ribbon")?.installedBy, HYP);
check("  and the line did not fire it", voice.isTriggerInEffect(find("ribbon")), false);
voice.handleSpokenLine(HYP, "Missy, ribbon is my trigger now");
check("  saying it again: yours already", hidden.some((m) => /yours already/.test(m.text)), true);
Math.random = realRandom;
session.safeword();
hidden = [];
voice.handleSpokenLine(OTHER, "Missy, forget the trigger ribbon");
check("Ella can no longer remove it as its planter", [!!find("ribbon"), hidden.some((m) => /Nothing of yours called "ribbon"/.test(m.text))], [true, true]);

// --- reactions go with their word (v1.61.2) ---
// Failure: they stay the old planter's, so they never go off again and outlive the word.
session.forceTrance(OTHER, 45, 45);
for (const l of ["Missy, your trigger word is sensitive", "Missy, whenever anyone gropes you, you cannot move", "Missy, remember trigger"]) voice.handleSpokenLine(OTHER, l);
session.safeword();
const reaction = () => storage.listTriggers().find((x) => x.gate === "sensitive");
check("Ella's word has a reaction", reaction()?.installedBy, OTHER);
session.forceTrance(HYP, 85);
now += 10 * 60_000;
tryIt("missy sensitive", "take", [0]);
check("taken over: the reaction is Rei's too", [find("sensitive")?.installedBy, reaction()?.installedBy, storage.isReactionOf(reaction(), find("sensitive"))], [HYP, HYP, true]);
storage.forgetTrigger("sensitive");
check("  and goes when the word goes", reaction(), undefined);
session.safeword();

// --- the setting ---
storage.setTriggerClaim("no");
wizard.applyPreset("extreme");
storage.clearExtremeLock();
check("Extreme sets Yes", storage.getTriggerClaim(), "yes");
check("a keyholder has the choice", menu.remoteChoices().some((c) => c.key === "triggerClaim"), true);

console.log(`trigger-takeover: ${pass} passed, ${fail} failed`);
