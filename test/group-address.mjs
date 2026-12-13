// Group hypnosis, part 2 (v1.53.0, job9.md): speaking to the group, naming it, adding and removing
// people, dismissing it, the spoken start, and the group's replies gathered into one line.
//
// Failure looks like: "everyone" reaching someone not in the group, or still reaching the group once it
// has a name; a group line planting a trigger or a delay chain; "you are my dolls" landing as a
// command; dismissing waking anyone; an ordinary "listen to my voice, everyone" starting a call;
// each member's refusal printed on its own line.
const ME = 1, KAY = 200, MOE = 300, REI = 400;
const kay = { MemberNumber: KAY, Name: "Kay" }, moe = { MemberNumber: MOE, Name: "Moe" }, rei = { MemberNumber: REI, Name: "Rei" };
globalThis.Player = { MemberNumber: ME, Name: "Missy", ExtensionSettings: {}, IsPlayer: () => true, ArousalSettings: { Active: "Hybrid", Progress: 0 },
	Appearance: [{ Asset: { Name: "Emoticon", Group: { Name: "Emoticon" } }, Property: { Effect: [] } }] };
globalThis.Asset = [{ Name: "Emoticon", AllowEffect: [] }];
globalThis.ChatRoomCharacter = [Player, kay, moe, rei];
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

const { storage, messaging, session, group, badge, voice, groupWords: W, triggers } = await import("./harness-bundle.mjs");
session.installSession();
group.installGroup();
triggers.installTriggers();
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const deliver = (from, message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const sent = (type) => hidden.filter((h) => h.type === type).map((h) => ({ to: h.to, ...(h.name !== undefined ? { name: h.name } : {}), ...(h.dismissed ? { dismissed: true } : {}) }));

// --- The words ---------------------------------------------------------------------------
check("everyone, at the start", W.groupAddress("Everyone, kneel.", ""), "kneel.");
check("all of you, at the end", W.groupAddress("Kneel, all of you!", ""), "Kneel!");
check("not said to the group", W.groupAddress("Kneel, Kay.", ""), null);
check("a named group: the name", W.groupAddress("Dolls, kneel", "dolls"), "kneel");
check("  the singular too", W.groupAddress("doll, kneel", "dolls"), "kneel");
check("  and 'my dolls' at the end", W.groupAddress("kneel, my dolls", "dolls"), "kneel");
check("  'everyone' no longer", W.groupAddress("everyone, kneel", "dolls"), null);
check("naming: you are my dolls", W.parseGroupNaming("you are my dolls now"), "dolls");
check("naming: answer to", W.parseGroupNaming("You will answer to Pets."), "pets");
check("  'one of my dolls' is joining, not naming", W.parseGroupNaming("you are one of my dolls"), null);
check("joining", [W.isGroupJoin("you are one of my dolls now", "dolls"), W.isGroupJoin("you are part of the group", "")], [true, true]);
check("leaving", [W.isGroupLeave("you are no longer one of my dolls", "dolls"), W.isGroupLeave("you're no longer in the group.", "")], [true, true]);
check("dismissing", [W.isGroupDismiss("The group is dismissed."), W.isGroupDismiss("you are dismissed")], [true, false]);
check("the spoken start", [W.isGroupInductionLine("Everyone, listen to my voice."), W.isGroupInductionLine("all of you, look into my eyes"), W.isGroupInductionLine("Okay everyone, watch the spiral")], [true, true, true]);
check("  not with the word at the end, nor without an induction line", [W.isGroupInductionLine("Listen to my voice, everyone"), W.isGroupInductionLine("Everyone, lunch is ready")], [false, false]);

// --- Her side ----------------------------------------------------------------------------
storage.setFeature("hypnoEnabled", true);
check("not in a group: nothing", voice.groupAddressedLine(KAY, "everyone, kneel"), null);
session.forceTrance(KAY, 60, 60);
check("under, but not in the group: still nothing", voice.groupAddressedLine(KAY, "everyone, kneel"), null);
deliver(MOE, { type: "group-join", name: "" });
check("only her own hypnotist can add her", session.inGroupOf(MOE) || session.inGroupOf(KAY), false);
local = [];
deliver(KAY, { type: "group-join", name: "" });
check("added to Kay's group", session.inGroupOf(KAY), true);
check("  and told", local.some((l) => /one of their group/.test(l)), true);
check("everyone, kneel → as if named", voice.groupAddressedLine(KAY, "everyone, kneel"), "Missy, kneel");
check("from someone else: nothing", voice.groupAddressedLine(MOE, "everyone, kneel"), null);
check("already named: left as it is", voice.groupAddressedLine(KAY, "Missy, kneel"), null);
check("planting stays one at a time", voice.groupAddressedLine(KAY, "everyone, your trigger word is bells"), null);
check("  so does a delay chain", voice.groupAddressedLine(KAY, "everyone, kneel, 5 minutes later you will stand"), null);
check("  and a compulsion", voice.groupAddressedLine(KAY, "everyone, whenever anyone kisses you, kneel"), null);
check("the group's own lines are not commands", voice.groupAddressedLine(KAY, "everyone, you are my dolls"), null);
deliver(KAY, { type: "group-name", name: "dolls" });
check("named: 'everyone' no longer reaches her", voice.groupAddressedLine(KAY, "everyone, kneel"), null);
check("  the name does", voice.groupAddressedLine(KAY, "dolls, kneel"), "Missy, kneel");
local = [];
deliver(KAY, { type: "group-leave", dismissed: true });
check("dismissed: out of the group, still under", [session.inGroupOf(KAY), session.isHypnotized()], [false, true]);
check("  and told", local.some((l) => /dismissed/.test(l)), true);
session.safeword();

// --- The hypnotist's side ----------------------------------------------------------------
for (const id of [KAY, MOE, REI]) badge.notePeer(id, { version: "1.53.0", hypnoEnabled: true });
const under = (id) => deliver(id, { type: "session-update", phase: "Hypnotized", attempts: 1, maxAttempts: 3 });
group.resetGroupForTests();
hidden = []; local = [];
group.noteOwnGroupLine("Listen to my voice, everyone.");
check("an ordinary line starts nothing", sent("group-call"), []);
group.noteOwnGroupLine("Everyone, listen to my voice.");
check("the spoken start calls everyone", sent("group-call").map((h) => h.to), [KAY, MOE, REI]);
deliver(KAY, { type: "group-answer", outcome: "under" });
deliver(MOE, { type: "group-answer", outcome: "under" });
deliver(REI, { type: "group-answer", outcome: "resisted" });
under(KAY);
under(MOE);
check("the group", group.groupMembers(), [KAY, MOE]);
hidden = []; local = [];
group.noteOwnGroupLine("Everyone, you are my dolls now.");
check("naming it tells the group", sent("group-name"), [{ to: KAY, name: "dolls" }, { to: MOE, name: "dolls" }]);
check("  and the hypnotist", [group.currentGroupName(), local.some((l) => /answers to "dolls"/.test(l))], ["dolls", true]);

// Rei is put under one-on-one, then added.
under(REI);
hidden = []; local = [];
group.noteOwnGroupLine("Rei, you are one of my dolls now.");
check("Rei is added", [sent("group-join"), group.groupMembers()], [[{ to: REI, name: "dolls" }], [KAY, MOE, REI]]);
hidden = [];
group.noteOwnGroupLine("Rei, you are no longer one of my dolls.");
check("and removed, still under", [sent("group-leave"), group.groupMembers()], [[{ to: REI }], [KAY, MOE]]);

// Replies gathered into one line.
local = []; timers = [];
group.noteOwnGroupLine("Dolls, cum for me.");
deliver(KAY, { type: "trigger-status", text: "[command] Not deep enough for that." });
deliver(MOE, { type: "trigger-status", text: "[command] They won't do that." });
deliver(REI, { type: "trigger-status", text: "[command] Rei's own reply." });
check("a non-member's reply shows on its own", local.length, 1);
group.flushNotes();
check("the group's replies: one more line", local.length, 2);
check("  naming each", /Your group: Kay: Not deep enough for that\. · Moe: They won't do that\./.test(local.at(-1)), true);

// Dismissed: nobody wakes.
hidden = []; local = [];
group.noteOwnGroupLine("The group is dismissed.");
check("dismissing tells each", sent("group-leave"), [{ to: KAY, dismissed: true }, { to: MOE, dismissed: true }]);
check("  and ends the group", [group.groupMembers(), group.currentGroupName()], [[], ""]);
check("  saying they stay under", local.some((l) => /still under you, one-on-one/.test(l)), true);

// /echs-style calls.
check("nothing to dismiss now", group.disbandGroup(), "You have no group to dismiss.");
check("can't add someone who isn't under", /isn't under you/.test(group.addToGroup(9999)), true);

console.log(`group-address: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
