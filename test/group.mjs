// Group hypnosis, part 1 (v1.52.0, job9.md, DW 2026-12-11): one call reaches everyone in the room.
// Each subject's own client runs it: her box or settings answer, the roll uses the group odds (Agree
// +20, Ignore -10, Fight -50), a miss uses up nothing and has no retry. The hypnotist gets one
// private summary: under, didn't go under, skipped and why, no answer, and how many don't run ECHS.
//
// Failure looks like: a refusal printed to the hypnotist per person instead of in the summary; a
// group miss leaving her in AttemptFailed or a cooldown, or counting against her one-on-one tries; a
// group call wiping a one-on-one induction already under way; single odds in a group roll; someone
// with hypnosis off or an old ECHS being sent the call; a second call while the first group is under.
const ME = 1, KAY = 200, MOE = 300, OLD = 400, OFF = 500, NONE = 600;
const kay = { MemberNumber: KAY, Name: "Kay" }, moe = { MemberNumber: MOE, Name: "Moe" }, old = { MemberNumber: OLD, Name: "Olde" },
	off = { MemberNumber: OFF, Name: "Offa" }, none = { MemberNumber: NONE, Name: "Nona" };
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, kay, moe, old, off, none];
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
let timers = [];
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1].fn = null; };
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.CommandCombine = () => {};
const runTimers = () => { const t = timers; timers = []; for (const x of t) x.fn?.(); };

const { storage, messaging, session, group, badge } = await import("./harness-bundle.mjs");
session.installSession();
group.installGroup();
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const deliver = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const answers = (to) => hidden.filter((h) => h.to === to && h.type === "group-answer").map((h) => (h.reason ? `${h.outcome}: ${h.reason}` : h.outcome));
const refusals = (to) => hidden.filter((h) => h.to === to && h.type === "session-update" && h.refusedReason);
const phase = () => session.describeSession().match(/session: (\w+)/)[1];
const call = (from = KAY) => { hidden = []; local = []; deliver(from, { type: "group-call", hypnotistName: "Kay", skill: 0 }); };
const reset = () => { session.safeword(); timers = []; hidden = []; local = []; };

// --- Her side --------------------------------------------------------------------------
call();
check("hypnosis off: skipped, told only in the summary", [answers(KAY), refusals(KAY).length], [["skipped: They aren't open to hypnosis."], 0]);
storage.setFeature("hypnoEnabled", true);

storage.setAccessLevel(KAY, "Kay", "blocked");
call();
check("blocked: the same words, privately", answers(KAY), ["skipped: They aren't open to hypnosis."]);
storage.setAccessLevel(KAY, "Kay", "normal");

call();
check("asked on the box", phase(), "AttemptMade");
check("  the box says it is everyone", session.getPendingPrompt().group, true);
check("  and so does her chat", local.some((l) => /hypnotize everyone in the room, you among them/.test(l)), true);
session.answerPrompt("agree");
const groupAgree = session.inductionChance(KAY, "agree");
reset();
deliver(KAY, { type: "session-attempt", hypnotistName: "Kay", skill: 0 });
session.answerPrompt("agree");
const singleAgree = session.inductionChance(KAY, "agree");
check("group odds: Agree is 5 lower than one-on-one", Math.round((singleAgree - groupAgree) * 10) / 10, 5);
reset();

// A miss: nothing used up, no retry, no cooldown.
call();
session.answerPrompt("ignore");
const realRandom = Math.random;
Math.random = () => 0.999;
runTimers();
check("a group miss ends at nothing", phase(), "Idle");
check("  the summary hears it", answers(KAY), ["resisted"]);
check("  and she is told it missed", local.length > 0, true);
hidden = [];
deliver(KAY, { type: "session-attempt", hypnotistName: "Kay", skill: 0 });
check("  a one-on-one attempt right after is taken (no tries used)", [phase(), refusals(KAY).length], ["AttemptMade", 0]);

// A group call doesn't wipe a one-on-one induction under way.
call();
check("one-on-one under way: skipped", answers(KAY), ["skipped: You are already working on them one-on-one."]);
check("  and the box is still the one-on-one one", session.getPendingPrompt()?.group, undefined);
reset();

// Under.
call();
session.answerPrompt("agree");
Math.random = () => 0;
runTimers();
check("a group landing puts her under", session.isHypnotized(), true);
check("  the summary hears it", answers(KAY), ["under"]);
check("  she is in Kay's group", session.inGroupOf(KAY), true);
call();
check("called again while under: skipped", answers(KAY), ["skipped: Already under you."]);
call(MOE);
check("someone else's call: skipped", answers(MOE), ["skipped: They're already in a trance."]);
reset();
check("waking ends the group with it", session.inGroupOf(KAY), false);
Math.random = realRandom;

// Toy mode: no box, no roll.
storage.setAccessLevel(KAY, "Kay", "toy");
call();
check("toy: no box", session.getPendingPrompt(), null);
runTimers();
check("  under when the window ends", [session.isHypnotized(), answers(KAY)], [true, ["under"]]);
reset();
storage.setAccessLevel(KAY, "Kay", "normal");

// --- The hypnotist's side ----------------------------------------------------------------
badge.notePeer(KAY, { version: "1.52.0", hypnoEnabled: true });
badge.notePeer(MOE, { version: "1.53.1", hypnoEnabled: true });
badge.notePeer(OLD, { version: "1.51.0", hypnoEnabled: true });
badge.notePeer(OFF, { version: "1.52.0", hypnoEnabled: false });
hidden = []; local = [];
const said = group.callGroup();
check("the call goes to the two who can take it", hidden.filter((h) => h.type === "group-call").map((h) => h.to), [KAY, MOE]);
check("  and says so", /2 people/.test(said), true);
check("  a second call while answering is refused", /already reaching/.test(group.callGroup()), true);
deliver(KAY, { type: "group-answer", outcome: "under" });
check("no summary until all have answered", local.length, 0);
deliver(MOE, { type: "group-answer", outcome: "resisted" });
const summary = local.join(" ");
check("one summary", local.length, 1);
check("  who went under", /Under: Kay\./.test(summary), true);
check("  who didn't", /Didn't go under: Moe\./.test(summary), true);
check("  who was skipped, and why", /Skipped: Olde \(their ECHS is too old\), Offa \(hypnosis is off\)\./.test(summary), true);
check("  how many don't run ECHS", /1 person here doesn't run ECHS/.test(summary), true);
check("Kay is in the group", group.groupMembers(), [KAY]);
deliver(KAY, { type: "session-update", phase: "Hypnotized", attempts: 1, maxAttempts: 3 });
check("one group at a time", /still under: Kay/.test(group.callGroup()), true);
deliver(KAY, { type: "session-update", phase: "Idle", attempts: 0, maxAttempts: 3 });
check("once Kay wakes, the group is over", [group.groupMembers(), group.groupActive()], [[], false]);

// No answer, and a refusal's reason.
hidden = []; local = []; timers = [];
group.callGroup();
deliver(KAY, { type: "group-answer", outcome: "skipped", reason: "They're already in a trance." });
runTimers();
check("the deadline closes it", /Skipped: .*Kay \(they're already in a trance\).*No answer: Moe\./.test(local.join(" ")), true);
check("  nobody went under", /Nobody went under\./.test(local.join(" ")), true);

ChatRoomCharacter = [Player, none];
check("nobody to reach", /Nobody here can be reached \(1 person here doesn't run ECHS\)/.test(group.callGroup()), true);

console.log(`group: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
