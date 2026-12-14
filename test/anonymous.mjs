// Anonymous (v1.37.0, DW 2026-12-11): "you don't know who anyone is". Everyone else in the room is
// "Someone" on her screen (v1.45.0: a label each, Someone, A stranger, ...); OOC keeps names. See src/anonymous.ts. BC's functions are stood in for
// by the `next` each hook is given; chat lines by a tiny fake DOM.
const HYP = 246108;
const OTHER = 300;

const emoticon = { Asset: { Name: "Emoticon", AllowEffect: ["Freeze", "DenialMode", "BlockWardrobe"] }, Property: { Effect: [] } };
globalThis.CurrentTime = 1_000_000;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {},
	Appearance: [emoticon], Effect: [], ActivePose: [],
	OnlineSharedSettings: { AllowPlayerLeashing: true },
	ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0 },
	IsPlayer: () => true,
	HasEffect(e) { return this.Effect.includes(e); },
};
const hyp = { MemberNumber: HYP, Name: "GameBot", IsPlayer: () => false };
const other = { MemberNumber: OTHER, Name: "Rei", IsPlayer: () => false };
globalThis.Asset = [emoticon.Asset];
globalThis.ChatRoomCharacter = [Player, hyp, other];
globalThis.ChatRoomData = { Name: "Hypno Testing", BlockCategory: [] };
globalThis.ChatRoomLeashPlayer = null;
globalThis.ChatRoomLeashList = [];
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = (C) => (C.Effect = [...emoticon.Property.Effect]);
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const local = [];
const room = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = (m) => room.push(String(m));
globalThis.ServerSend = () => {};
// v1.44.1: names on screen (R134 draws them inside DrawCharacter) and the whisper box.
globalThis.CharacterNickname = (C) => C.Name;
globalThis.ChatRoomTargetMemberNumber = -1;
const targetCalls = [];
globalThis.ChatRoomSetTarget = (n) => { targetCalls.push(n); globalThis.ChatRoomTargetMemberNumber = n; };

// --- a tiny DOM, enough for the line rewrite -----------------------------------------------------
const doc = { createElement: (tag) => el(tag, []) };
function el(tag, classes, text = "") {
	const node = {
		tag, parent: null, children: [], textContent: text, className: classes.join(" "),
		classList: {
			contains: (c) => node.className.split(" ").includes(c),
			add: (c) => { if (!node.classList.contains(c)) node.className = (node.className + " " + c).trim(); },
		},
		style: { props: { "--label-color": "#f0f" }, removeProperty(p) { delete this.props[p]; } },
		ownerDocument: doc,
		append(...kids) { for (const k of kids) { k.parent = node; node.children.push(k); } return node; },
		remove() { if (node.parent) node.parent.children = node.parent.children.filter((k) => k !== node); },
		replaceWith(n) { const p = node.parent; const i = p.children.indexOf(node); n.parent = p; p.children[i] = n; },
		querySelectorAll(sel) {
			const wanted = sel.split(",").map((s) => s.trim().replace(/^\./, ""));
			const out = [];
			const walk = (n) => { for (const k of n.children) { if (wanted.some((w) => k.classList.contains(w))) out.push(k); walk(k); } };
			walk(node);
			return out;
		},
	};
	return node;
}
function chatLine() {
	return el("div", ["ChatMessage"]).append(
		el("button", ["ReplyButton"], "↩"),
		el("button", ["ChatMessageName"], "GameBot"),
		el("span", ["chat-room-sender"], "246108"),
	);
}
const nameOf = (div) => div.querySelectorAll(".ChatMessageName").map((n) => `${n.tag}:${n.textContent}`);
const has = (div, cls) => div.querySelectorAll("." + cls).length > 0;

const { voice, storage, session, anonymous, recovery } = await import("./harness-bundle.mjs");
session.installSession();
const hooks = {};
anonymous.installAnonymous({ hookFunction: (name, _p, fn) => (hooks[name] = fn) });
// `next` passes on the arguments a hook hands it, as the SDK does (a hook may change them).
const call = (name, bc, ...args) => hooks[name](args, (a) => bc(...(a ?? args)));

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const hear = (line) => voice.handleSpokenLine(HYP, line);

// --- wording. Failure: a clash with another suggestion. ------------------------------------------
const m = (line) => voice.matchSuggestion(line);
check("'you do not know who anyone is'", m("Missy, you do not know who anyone is"), "anonymous-block");
check("'you don't know who anyone is'", m("Missy, you don't know who anyone is"), "anonymous-block");
check("'you can't tell who anyone is'", m("Missy, you can't tell who anyone is"), "anonymous-block");
check("'you don't recognize anyone'", m("Missy, you don't recognize anyone"), "anonymous-block");
check("'everyone is just someone to you'", m("Missy, everyone is just someone to you"), "anonymous-block");
check("'everyone here is a stranger'", m("Missy, everyone here is a stranger"), "anonymous-block");
check("'nobody has a name'", m("Missy, nobody has a name"), "anonymous-block");
check("'you don't remember anyone's name'", m("Missy, you don't remember anyone's name"), "anonymous-block");
check("'you know who everyone is again'", m("Missy, you know who everyone is again"), "anonymous-release");
check("'you recognize everyone again'", m("Missy, you recognize everyone again"), "anonymous-release");
check("'you remember everyone's names again'", m("Missy, you remember everyone's names again"), "anonymous-release");

// --- setup ----------------------------------------------------------------------------------------
storage.setFeature("hypnoEnabled", true);
check("setup: under with the hypnotist", session.forceTrance(HYP, 50, 50), null);
hear("Missy, you do not know who anyone is");
check("without Anonymous ticked, nothing changes", anonymous.isAnonymousActive(), false);
storage.setFeature("anonymousControl", true);

local.length = 0;
room.length = 0;
hear("Missy, you do not know who anyone is");
check("ticked: it lands", anonymous.isAnonymousActive(), true);
check("  she gets a line", local.length > 0, true);
check("  the room sees something", room.length > 0, true);

// --- v1.45.0: a label each (DW 2026-12-13). Failure: everyone the same, or a label changing. ---------
const LH = anonymous.labelFor(HYP);
const LO = anonymous.labelFor(OTHER);
const low = (l) => l[0].toLowerCase() + l.slice(1);
check("labels: each from the list", [LH, LO].every((l) => anonymous.ANON_LABELS.includes(l)), true);
check("labels: two people, two labels", LH !== LO, true);
check("labels: the same one every time", [anonymous.labelFor(HYP), anonymous.labelFor(OTHER)], [LH, LO]);

// --- BC's own name hiding -------------------------------------------------------------------------
check("HideIdentity: the hypnotist is Someone", call("ChatRoomHideIdentity", () => false, hyp), true);
check("HideIdentity: anyone else too", call("ChatRoomHideIdentity", () => false, other), true);
check("HideIdentity: never herself", call("ChatRoomHideIdentity", () => false, Player), false);
check("sensory-dep check: others impacted (emotes lose names)", call("ChatRoomIsCharacterImpactedBySensoryDeprivation", () => false, other), true);
check("join/leave line: their label", call("ChatRoomGetSourceCharacterSubstitutions", () => [["SourceCharacter", "Rei [Rei]"], ["Pronoun", "she"]], { Content: "ServerEnter" }, other), [["SourceCharacter", LO], ["Pronoun", "she"]]);
check("join/leave line: her own stays", call("ChatRoomGetSourceCharacterSubstitutions", () => [["SourceCharacter", "Missy"]], { Content: "ServerEnter" }, Player), [["SourceCharacter", "Missy"]]);
// R135's DrawCharacterName reads CharacterNickname for the name it draws.
const drawnName = (C) => call("DrawCharacterName", () => call("CharacterNickname", (c) => c.Name, C), C);
check("R135: their label drawn under someone else", drawnName(other), LO);
check("R135: her own name still drawn", drawnName(Player), "Missy");
let opened = 0;
local.length = 0;
call("InformationSheetLoadCharacter", () => { opened++; }, other);
check("someone's profile doesn't open", opened, 0);
check("  and she is told why (rule 5)", local.length, 1);
call("InformationSheetLoadCharacter", () => { opened++; }, Player);
check("her own profile still opens", opened, 1);

// --- R134 (v1.44.1): the name under each character is a DrawText inside DrawCharacter. Failure: the
// real name drawn while she is Anonymous (DW's two-player test, 2026-12-13). --------------------------
const texts = [];
const drawChar = (C) => call("DrawCharacter", () => {
	call("DrawText", (t) => texts.push(t), CharacterNickname(C), 0, 0, "White");
	call("DrawText", (t) => texts.push(t), "50", 0, 0, "White"); // anything else drawn with her
}, C, 0, 0, 1);
drawChar(other);
check("R134: their label drawn under someone else, not the name", texts, [LO, "50"]);
texts.length = 0;
drawChar(Player);
check("R134: her own name still drawn", texts, ["Missy", "50"]);
texts.length = 0;
call("DrawText", (t) => texts.push(t), "Rei", 0, 0, "White");
check("  the same word drawn elsewhere is left alone", texts, ["Rei"]);
const nick = (C) => call("CharacterNickname", (c) => c.Name, C);
check("CharacterNickname is not changed outside the scoped places", nick(other), "Rei");
const inside = (fn, C) => call(fn, () => nick(C), 0);
check("whisper target: 'Whisper to <label>'", inside("ChatRoomSetTarget", other), LO);
check("  her own name in it stays", inside("ChatRoomSetTarget", Player), "Missy");
check("map view: name tags read the label", inside("ChatRoomMapViewDrawGrid", other), LO);
check("dialog lines: the label", inside("CharacterDialogSubstitution", other), LO);
check("dialog status: the label", inside("DialogSetStatus", other), LO);
check("dialog replies: the label", inside("DialogFindAutoReplace", hyp), LH);

// Action text: BC's "Someone"/"someone" becomes the label of the person it stands for.
check("action source: BC's Someone becomes their label", call("ChatRoomGetSourceCharacterSubstitutions", () => [["SourceCharacter", "Someone"], ["Pronoun", "they"]], { Content: "ActionUse" }, hyp), [["SourceCharacter", LH], ["Pronoun", "they"]]);
check("action target: BC's someone becomes their label, lower case", call("ChatRoomGetTargetCharacterSubstitutions", () => [["DestinationCharacter", "someone"], ["TargetCharacterName", "someone"], ["PronounPossessive", "their"]], other, false), [["DestinationCharacter", low(LO)], ["TargetCharacterName", low(LO)], ["PronounPossessive", "their"]]);
check("  her own name untouched", call("ChatRoomGetTargetCharacterSubstitutions", () => [["TargetCharacter", "Missy"]], Player, false), [["TargetCharacter", "Missy"]]);
// Emotes: names inside, and the sender BC writes as "Someone".
check("emote: each name becomes that person's label", call("SpeechAnonymize", (m) => m, "Rei hugs GameBot", [Player, hyp, other]), `${LO} hugs ${low(LH)}`);
check("  her own name stays", call("SpeechAnonymize", (m) => m, "Missy waves at Rei", [Player, hyp, other]), `Missy waves at ${low(LO)}`);
check("  a name inside a longer word is left alone", call("SpeechAnonymize", (m) => m, "Reiko waves", [Player, hyp, other]), "Reiko waves");
let shown = "";
call("ChatRoomMessageDisplay", (_d, msg) => { shown = msg; return chatLine(); }, { Type: "Emote", Sender: HYP, Content: "smiles" }, "Someone smiles", hyp, {});
check("emote sender: the label, not Someone", shown, `${LH} smiles`);
call("ChatRoomMessageDisplay", (_d, msg) => { shown = msg; return chatLine(); }, { Type: "Emote", Sender: 1, Content: "smiles" }, "Missy smiles", Player, {});
check("  her own emote untouched", shown, "Missy smiles");
// More people than labels: still one each, all different.
const many = Array.from({ length: 10 }, (_, i) => anonymous.labelFor(1000 + i));
check("more people than labels: all different", new Set([LH, LO, ...many]).size, 12);
check("  and back to the real name after", nick(other), "Rei");

// A function missing from this BC version (DrawCharacterName before R135) must not stop the rest.
// Failure: the profile hook missing, as it was on R134 before v1.44.1.
const partial = {};
anonymous.installAnonymous({ hookFunction: (name, _p, fn) => {
	if (name === "DrawCharacterName") throw new Error(`ModSDK: Function ${name} to be patched not found`);
	partial[name] = fn;
} });
check("one missing BC function: the profile hook still goes in", typeof partial.InformationSheetLoadCharacter, "function");
check("  and the R134 name hooks", ["DrawCharacter", "DrawText", "CharacterNickname"].every((n) => typeof partial[n] === "function"), true);

// --- chat lines -----------------------------------------------------------------------------------
const show = (data) => call("ChatRoomMessageDisplay", () => chatLine(), data, "", hyp, {});
let div = show({ Type: "Chat", Sender: HYP, Content: "Kneel." });
check("chat: the name reads their label, not clickable", nameOf(div), [`span:${LH}`]);
check("  no reply button", has(div, "ReplyButton"), false);
check("  no member number", has(div, "chat-room-sender"), false);
check("  no label colour", div.style.props["--label-color"], undefined);
check("  marked for replies", div.classList.contains("echs-anonymous"), true);
div = show({ Type: "Whisper", Sender: HYP, Target: 1, Content: "good girl" });
check("whisper: their label", nameOf(div), [`span:${LH}`]);
check("  and no reply button", has(div, "ReplyButton"), false);
div = show({ Type: "Whisper", Sender: HYP, Target: 1, Content: "(are you ok?)" });
check("OOC whisper: real name, still clickable", nameOf(div), ["button:GameBot"]);
check("  reply button kept, so she can answer", has(div, "ReplyButton"), true);
div = show({ Type: "Chat", Sender: HYP, Content: "(brb)" });
check("OOC chat: real name", nameOf(div), ["button:GameBot"]);
div = show({ Type: "Whisper", Sender: 1, Target: HYP, Content: "yes" });
check("her own whisper: named for who she sent it to", nameOf(div), [`span:${LH}`]);
div = show({ Type: "Chat", Sender: 1, Content: "hello" });
check("her own chat line untouched", nameOf(div), ["button:GameBot"]);
div = show({ Type: "Action", Sender: OTHER, Content: "ServerEnter" });
check("an action by someone else loses its colour", div.style.props["--label-color"], undefined);

// --- replies quoting a hidden whisper -------------------------------------------------------------
const quoted = chatLine();
quoted.classList.add("echs-anonymous");
quoted.echsLabel = LO;
globalThis.ChatRoomMessageGetById = (id) => (id === "q1" ? quoted : chatLine());
check("reply to an anonymous line: the label it was shown with", call("ChatRoomMessageGetReplyName", () => "GameBot", "q1", true), LO);
check("reply to an OOC line: the name", call("ChatRoomMessageGetReplyName", () => "GameBot", "q2", true), "GameBot");

// --- save, release, safeword, waking --------------------------------------------------------------
check("a reload's save carries it", recovery.snapshotLocalState().anonymous, true);
check("  with the labels", recovery.snapshotLocalState().anonymousLabels?.[String(OTHER)], LO);
check("/echs effects lists it", /nobody has a name/.test(recovery.describeCurrentState()), true);
ChatRoomTargetMemberNumber = OTHER;
targetCalls.length = 0;
hear("Missy, you know who everyone is again");
check("release words end it", anonymous.isAnonymousActive(), false);
check("  the whisper box is redrawn with the real name", targetCalls, [-1, OTHER]);
texts.length = 0;
drawChar(other);
check("  names drawn again", texts, ["Rei", "50"]);
check("  the save no longer has it", recovery.snapshotLocalState().anonymous, undefined);
check("  HideIdentity back to BC's own answer", call("ChatRoomHideIdentity", () => false, hyp), false);
div = show({ Type: "Chat", Sender: HYP, Content: "Kneel." });
check("  chat names back", nameOf(div), ["button:GameBot"]);

hear("Missy, you do not know who anyone is");
session.safeword();
check("the safeword ends it", anonymous.isAnonymousActive(), false);

check("setup: under again", session.forceTrance(HYP, 50, 50), null);
hear("Missy, nobody has a name");
check("setup: on", anonymous.isAnonymousActive(), true);
hear("Missy, wake up");
check("waking ends it", anonymous.isAnonymousActive(), false);

check("setup: under again", session.forceTrance(HYP, 50, 50), null);
hear("Missy, nobody has a name");
const before = anonymous.labelFor(OTHER);
const kept = recovery.snapshotLocalState().anonymousLabels;
anonymous.releaseAnonymous();
anonymous.applyAnonymous(kept);
check("restored after a reload", anonymous.isAnonymousActive(), true);
check("  the same labels", anonymous.labelFor(OTHER), before);

console.log(`anonymous: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
