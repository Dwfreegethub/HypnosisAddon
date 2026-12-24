// What someone else does as the cue (v1.102.0, DW job18 item 15), and no endless loops between two people
// (loop-guard.ts). DW: "If Missy reacts to Rei and Rei reacts to Missy that could cause an infinite loop."
//
// What a player would try, and what must happen (every Trance Default off):
//   - every way of saying it, and lines that are only talk or belong to another kind
//   - "whenever anyone kneels": refused with the reason, and the line does NOT make her kneel there and then
//   - two real ECHS clients that answer each other: kneel with kneel, kiss with kiss, word with word, on and on;
//     three in a ring; one letting go and that setting off the other. Each ends by itself, each reacting once
//   - the same with a partner whose ECHS is too old to send the list: it still stops
//   - straight after a loop was stopped, something done by hand still works
//   - someone sending rubbish or made-up lists: nothing breaks, nothing goes off
//   - the room is re-entered, someone comes in already kneeling, she is under, the one is blocked: nothing goes off
import { readFileSync } from "node:fs";
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
console.log = ((log) => (...a) => (String(a[0]).includes("[HypnosisAddon]") ? undefined : log(...a)))(console.log);

// --- a room of real clients: one copy of the bundle each, the globals swapped to whoever is acting ----------
const GM = 246108;
const POSE = { Kneel: "BodyLower", AllFours: "BodyFull", OverTheHead: "BodyUpper", Spread: "BodyLower" };
let now = Date.now(), order = 0;
Date.now = () => now;
const timers = [];
let who = null;
globalThis.setTimeout = (fn, ms = 0) => { const me = who; timers.push({ at: now + ms, n: order++, fn: () => as(me, fn), live: true }); return timers.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && timers[id - 1]) timers[id - 1].live = false; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomData = { Name: "Somewhere" };
let old = new Set(); // whose ECHS is too old to send the list
let guardLost = false;
const log = [];
const person = (MemberNumber, Name) => ({ MemberNumber, Name, AssetFamily: "Female3DCG", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 }, GetPronouns: () => "SheHer", HasEffect: () => false, CanInteract: () => true, CanWalk: () => true, IsGagged: () => false, IsMouthBlocked: () => false });
const gm = person(GM, "GameBot"), zed = person(50, "Zed");
const clients = new Map();
const everyone = () => [gm, zed, ...[...clients.values()].map((c) => c.P)];
function as(c, fn) {
	const was = who;
	who = c;
	globalThis.Player = c?.P;
	globalThis.ChatRoomCharacter = everyone();
	globalThis.localStorage = c?.store;
	try { return fn(); } finally { who = was; globalThis.Player = was?.P; globalThis.localStorage = was?.store; }
}
const toAll = (from, fn) => { for (const c of clients.values()) timers.push({ at: now + 50, n: order++, live: true, fn: () => as(c, () => fn(c, from)) }); };
globalThis.ServerSend = (_t, d) => {
	const m = d?.Dictionary?.[0]?.message;
	if (d?.Content !== "HypnoMsg") return;
	if (m?.text) log.push([who.P.Name, "told", m.text]);
	if (m?.type !== "reaction" || old.has(who.P.MemberNumber)) return;
	const from = who.P.MemberNumber;
	toAll(from, (c) => c.P.MemberNumber !== from && c.m.messaging.handleIncomingHidden({ ...d, Sender: from }));
};
globalThis.ChatRoomSendLocal = (t) => log.push([who.P.Name, "local", String(t)]);
globalThis.ChatRoomSendEmote = () => {};
globalThis.ChatRoomSendChatMessage = (t) => {
	const from = who.P.MemberNumber;
	log.push([who.P.Name, "says", t]);
	toAll(from, (c) => c.m.voice.handleSpokenLine(from, t));
	return true;
};
globalThis.CharacterSetActivePose = (C, pose) => {
	C.ActivePose = pose ? [...C.ActivePose.filter((p) => POSE[p] !== POSE[pose]), pose] : [];
	log.push([C.Name, "pose", pose ?? "up"]);
};
for (const f of ["CharacterRefresh", "ChatRoomCharacterUpdate", "ServerPlayerExtensionSettingsSync"]) globalThis[f] = () => {};
globalThis.PoseAvailable = () => true;
globalThis.InventoryGet = () => null;
globalThis.AssetGroupGet = (_f, n) => ({ Name: n });
const ACTS = ["Kiss", "Caress", "Spank"];
globalThis.ActivityAllowedForGroup = () => ACTS.map((Name) => ({ Activity: { Name } }));
const actMessage = (from, name, to, group) => toAll(from, (c) => {
	const data = { Type: "Activity", Content: `ChatOther-${group}-${name}` }, meta = { ActivityName: name, TargetMemberNumber: to, FocusGroup: { Name: group } };
	c.m.theirWatch.theirMessage(data, from, meta);
	if (to === c.P.MemberNumber && from !== to) c.m.voice.noteActivity(from, name, group);
});
globalThis.ActivityRun = (A, C, g, a) => { log.push([A.Name, a.Activity.Name, C.Name]); actMessage(A.MemberNumber, a.Activity.Name, C.MemberNumber, g.Name); };

const source = readFileSync(new URL("./harness-bundle.mjs", import.meta.url));
async function join(id, name) {
	const d = {};
	const c = { P: person(id, name), store: { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } } };
	// Its own copy: the query makes Node load the file again.
	globalThis.Player = c.P;
	globalThis.localStorage = c.store;
	who = c;
	c.m = await import(`./harness-bundle.mjs?who=${id}&size=${source.length}`);
	who = null;
	as(c, () => {
		c.m.storage.setLastingFor("everyone");
		for (const k of Object.keys(c.m.storage.getFeatures())) if (/^trance/.test(k)) c.m.storage.setFeature(k, false);
		for (const k of ["hypnoEnabled", "triggerControl", "postureControl", "compelActivity", "compelTouchOthers", "forcedSpeech"]) c.m.storage.setFeature(k, true);
		c.m.storage.setTriggerScope("everyone");
	});
	clients.set(id, c);
	return c;
}
/** Let time pass, a second at a time: timers, and each client's look round the room. */
function pass_(seconds) {
	for (let s = 0; s < seconds; s++) {
		now += 1000;
		for (let k = 0; k < 2000; k++) {
			const due = timers.filter((t) => t.live && t.at <= now).sort((a, b) => a.at - b.at || a.n - b.n)[0];
			if (!due) break;
			due.live = false;
			due.fn();
		}
		for (const c of clients.values()) as(c, () => c.m.theirWatch.lookRound());
	}
	for (let i = timers.length; i--;) if (timers[i].live) break;
}
const hear = (c, line) => as(c, () => c.m.voice.handleSpokenLine(GM, `${c.P.Name}, ${line}`));
/** Under, planted, awake again. */
function plant(c, ...plants) {
	as(c, () => c.m.session.forceTrance(GM, 90));
	log.length = 0;
	for (const lines of plants) {
		for (const l of [].concat(lines)) { hear(c, l); pass_(6); }
		hear(c, "remember trigger");
		pass_(6);
	}
	const kept = as(c, () => c.m.storage.listTriggers().slice());
	as(c, () => c.m.session.wakeByHypnotist(GM));
	return kept;
}
function fresh() {
	for (const c of clients.values()) as(c, () => { c.m.session.safeword(); c.m.storage.forgetAllTriggers(); c.P.ActivePose = []; });
	old = new Set();
	pass_(5);
	now += 3_600_000;
	log.length = 0;
}
const times = (name, what) => log.filter((l) => l[0] === name && l[1] === what).length;

const missy = await join(1, "Missy"), rei = await join(2, "Rei");
const poseBy = (C, pose) => { C.ActivePose = pose ? [pose] : []; };

// --- the words ---------------------------------------------------------------------------------------------
const read = (l) => as(missy, () => { const c = missy.m.voice.parseCondition(`Missy, ${l}`); return c && [c.fireOn, c.who ?? "", c.seen ?? "", c.other ?? "", c.part ?? "", c.rest]; });
for (const [line, want] of [
	["whenever Rei kneels, you will kneel", ["Rei", "pose:kneel"]],
	["when I drop to my knees, kneel", ["i", "pose:kneel"]],
	["whenever your owner stands up, kneel", ["your owner", "pose:stand"]],
	["whenever Rei gets on all fours, kneel", ["rei", "pose:allfours"]],
	["whenever Rei raises her arms, kneel", ["rei", "pose:arms-up"]],
	["whenever Rei puts her hands behind her back, kneel", ["rei", "pose:arms-back"]],
	["whenever Rei cums, kneel", ["rei", "orgasm"]],
	["whenever Rei has an orgasm, kneel", ["rei", "orgasm"]],
	["whenever Rei is gagged, kneel", ["rei", "worn:gagged"]],
	["whenever Rei gets tied up, kneel", ["rei", "worn:hands"]],
	["whenever anyone gags Rei, kneel", ["rei", "worn:gagged"]],
	["whenever anyone unties Rei, kneel", ["rei", "unworn:hands"]],
	["whenever Rei undresses, kneel", ["rei", "cloth:undress"]],
	["whenever Rei takes her bra off, kneel", ["rei", "cloth:off-bra"]],
	["whenever Rei kisses Zed, kneel", ["rei", "does:kiss", "zed"]],
	["whenever Rei kisses me, kneel", ["rei", "does:kiss", "me"]],
	["whenever Rei kisses anyone, kneel", ["rei", "does:kiss", "anyone"]],
	["whenever Rei touches herself, kneel", ["rei", "does:touch", "yourself"]],
	["whenever anyone spanks Rei, kneel", ["rei", "done:spank", "anyone"]],
	["whenever anyone kisses Rei's neck, kneel", ["rei", "done:kiss", "anyone", "neck"]],
	["whenever I kiss Zed's neck, kneel", ["i", "does:kiss", "zed", "neck"]],
]) {
	const got = read(line);
	check(line, got && [got[0], ...got.slice(1, 5)], ["theirs", ...[...want, "", "", ""].slice(0, 4).map((w) => w.toLowerCase())]);
	check("  what follows is what she does", /^(?:you will )?kneel$/.test(got?.[5] ?? ""), true);
}
for (const [line, kind] of [["when Rei comes in, kneel", "arrive"], ["when Rei speaks, kneel", "speak"], ["whenever Rei kisses you, kneel", "act"], ["whenever anyone gags you, kneel", "act"], ["whenever you kneel, kneel", "act"], ["whenever you kiss Rei, kneel", "does"], ["whenever I snap my fingers, kneel", "emote"], ["whenever I pat my thigh, kneel", "emote"], ["whenever you orgasm, kneel", "orgasm"], ["when Rei leaves, kneel", "leave"]])
	check(`still its own kind: ${line}`, read(line)?.[0], kind);
check("talk is not a cue", ["I love it when Rei kneels", "it is lovely when it stands out", "when that comes up again we can talk"].map((l) => read(l)?.[0] === "theirs"), [false, false, false]);

// --- planting ------------------------------------------------------------------------------------------------
fresh();
let kept = plant(missy, ["whenever anyone kneels, you will kneel"]);
check("anyone at all: refused, and why", [kept.length, log.some((l) => /someone in particular/.test(l[2]))], [0, true]);
check("  and she does not kneel there and then", times("Missy", "pose"), 0);
fresh();
kept = plant(missy, ["whenever Zed gags Rei, you will kneel"]);
check("who gagged them can't be told: refused, and why", [kept.length, log.some((l) => /only "anyone"/.test(l[2]))], [0, true]);
const words = (line, subject = "they") => { fresh(); const [t] = plant(missy, [line]); return t && as(missy, () => missy.m.triggers.describeConditionFor(t, GM, subject)); };
check("said back", ["whenever Rei kneels, you will kneel", "whenever I kneel, you will kneel", "whenever anyone spanks Rei, you will kneel", "whenever Rei kisses me, you will kneel", "whenever I kiss Zed's neck, you will kneel", "whenever Rei is gagged, you will kneel"].map((l) => words(l)),
	["when Rei kneels", "when you kneel", "when anyone spanks Rei", "when Rei kisses you", "when you kiss Zed's neck", "when Rei is gagged"]);

// --- it goes off -----------------------------------------------------------------------------------------------
fresh();
plant(missy, ["whenever Zed kneels, you will say 'down'"]);
pass_(3);
log.length = 0;
poseBy(zed, "Kneel"); pass_(5);
check("Zed kneels: she says it", times("Missy", "says"), 1);
poseBy(zed, null); pass_(3); poseBy(zed, "Kneel"); pass_(5);
check("  again at once: it rests a minute", times("Missy", "says"), 1);
poseBy(zed, null); pass_(61); poseBy(zed, "Kneel"); pass_(5);
check("  a minute on: again", times("Missy", "says"), 2);
pass_(61);
globalThis.ChatRoomData = { Name: "Elsewhere" }; pass_(3);
check("  another room, Zed already kneeling there: nothing", times("Missy", "says"), 2);
as(missy, () => missy.m.session.forceTrance(GM, 90));
poseBy(zed, null); pass_(2); poseBy(zed, "Kneel"); pass_(5);
check("  while she is under: nothing", times("Missy", "says"), 2);
fresh();
poseBy(zed, null);
plant(missy, ["whenever Zed kisses me, you will say 'jealous'"]);
log.length = 0;
actMessage(50, "Kiss", 2, "ItemMouth"); pass_(3);
check("Zed kisses Rei, not me: nothing", times("Missy", "says"), 0);
actMessage(50, "Kiss", GM, "ItemMouth"); pass_(3);
check("Zed kisses me: she says it", times("Missy", "says"), 1);
fresh();
plant(missy, ["whenever Zed orgasms, you will say 'wow'"]);
log.length = 0;
const orgasm = (Content) => as(missy, () => missy.m.theirWatch.theirMessage({ Type: "Activity", Content }, 50, {}));
orgasm("OrgasmResist3"); orgasm("OrgasmFailTimeout1"); pass_(2);
check("resisted or ruined: nothing", times("Missy", "says"), 0);
orgasm("Orgasm7"); pass_(2);
check("a real one: she says it", times("Missy", "says"), 1);

// --- the loops ------------------------------------------------------------------------------------------------
/** Set it going once by hand, then leave the room alone for half an hour. */
function run(setup, start) {
	fresh();
	setup();
	pass_(65);
	log.length = 0;
	start();
	pass_(1800);
	const late = log.length;
	pass_(300);
	return [log.length === late, times("Missy", "Caress") + times("Missy", "says"), times("Rei", "Caress") + times("Rei", "says")];
}
const touches = () => { plant(missy, ["whenever Rei touches herself, you will touch your breasts"]); plant(rei, ["whenever Missy touches herself, you will touch your breasts"]); };
const reiTouches = () => as(rei, () => ActivityRun(rei.P, rei.P, { Name: "ItemBreast" }, { Activity: { Name: "Caress" } }));
let r = run(touches, reiTouches);
check("touch for touch: each answers once, then it is over", r, [true, 1, 2]);
r = run(() => { plant(missy, ["whenever Rei speaks, you will say 'yes'"]); plant(rei, ["whenever Missy speaks, you will say 'no'"]); }, () => as(rei, () => ChatRoomSendChatMessage("hello all")));
check("the older \"when Rei speaks\" cue: the same", r, [true, 1, 2]);
r = run(() => { plant(missy, ["your trigger word is velvet", "you will say 'silver'"]); plant(rei, ["your trigger word is silver", "you will say 'velvet'"]); }, () => { for (const c of [missy, rei]) as(c, () => c.m.voice.handleSpokenLine(50, "velvet")); });
check("word for word: the same", r, [true, 1, 1]);
fresh();
plant(missy, ["whenever Rei kneels, you will kneel for 2 minutes"]);
plant(rei, ["whenever Missy kneels, you will kneel for 2 minutes"]);
pass_(65);
log.length = 0;
as(missy, () => CharacterSetActivePose(missy.P, "Kneel"));
pass_(1800);
const kneels = log.filter((l) => l[2] === "Kneel").length;
pass_(900);
check("kneeling, standing when it lets go, kneeling again: it ends", [kneels <= 3, log.filter((l) => l[2] === "Kneel").length === kneels], [true, true]);

// By hand still works straight after, and with a partner too old for the list it stops too.
r = run(touches, () => { reiTouches(); pass_(70); reiTouches(); });
check("a second kiss by hand a minute later: answered again", r, [true, 2, 4]);
r = run(() => { touches(); old = new Set([1, 2]); }, reiTouches);
check("neither sends the list: it still stops", [r[0], r[1] <= 5], [true, true]);
// Speech has no rest of its own, so this one really runs away without the list: the count ends it.
const chatter = () => { plant(missy, ["whenever Rei speaks, you will say 'yes'"]); plant(rei, ["whenever Missy speaks, you will say 'no'"]); };
r = run(() => { chatter(); old = new Set([1, 2]); }, () => as(rei, () => ChatRoomSendChatMessage("hello all")));
check("speech, neither sends the list: it runs, and is stopped", [r[0], r[1] > 3, r[1] <= 20], [true, true, true]);
fresh();
old = new Set([1, 2]);
plant(missy, ["whenever Rei kneels, you will kneel for 2 minutes"]);
plant(rei, ["whenever Missy stands up, you will kneel for 1 minute"]);
pass_(65);
log.length = 0;
as(rei, () => CharacterSetActivePose(rei.P, "Kneel")); pass_(5); as(rei, () => CharacterSetActivePose(rei.P, null));
pass_(7200);
const slow = log.filter((l) => l[2] === "Kneel").length;
pass_(3600);
check("a slow one, minutes a round, no list: it stops too", [slow > 8, slow < 40, log.filter((l) => l[2] === "Kneel").length === slow], [true, true, true]);
check("  and she is told why, once", log.filter((l) => l[1] === "local" && /went off too often/.test(l[2])).length, 1);

// Three in a ring.
const ann = await join(3, "Ann");
r = run(() => { plant(missy, ["whenever Rei touches herself, you will touch your breasts"]); plant(ann, ["whenever Missy touches herself, you will touch your breasts"]); plant(rei, ["whenever Ann touches herself, you will touch your breasts"]); }, reiTouches);
check("three in a ring: once round, then it is over", [...r, times("Ann", "Caress")], [true, 1, 2, 1]);
clients.delete(3);

// --- rubbish on the hidden channel ----------------------------------------------------------------------------
fresh();
plant(missy, ["whenever Zed kneels, you will say 'down'"]);
pass_(3);
log.length = 0;
const G = missy.m.loopGuard;
const sendTo = (message) => as(missy, () => missy.m.messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: 50, Dictionary: [{ message }] }));
for (const m of [{ who: "all" }, { who: [] }, { who: ["1"] }, { who: null }, { who: Array(500).fill(1) }, {}]) sendTo({ type: "reaction", ...m });
check("rubbish is not kept", as(missy, () => G.chainOf(50)), []);
poseBy(zed, "Kneel"); pass_(3);
check("  and she still reacts", times("Missy", "says"), 1);
poseBy(zed, null); pass_(70);
sendTo({ type: "reaction", who: [50, 1] });
poseBy(zed, "Kneel"); pass_(3);
check("Zed in a chain she is in: no", times("Missy", "says"), 1);
poseBy(zed, null); pass_(12); poseBy(zed, "Kneel"); pass_(3);
check("  ten seconds on, by hand: yes", times("Missy", "says"), 2);

console.log(`their-doings: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
