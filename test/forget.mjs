// "You will forget this" (v1.39.0, DW 2026-12-11). When she wakes, the marked stretch of her chat
// folds into one gap line; OOC and local notices stay; her hypnotist's "you remember everything now"
// or the safeword gives it back. See src/forget.ts. Each check says what failure looks like.
const HYP = 246108;
const OTHER = 300;

const emoticon = { Asset: { Name: "Emoticon", AllowEffect: ["Freeze", "DenialMode", "BlockWardrobe"] }, Property: { Effect: [] } };
globalThis.CurrentTime = 1_000_000;
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {},
	Appearance: [emoticon], Effect: [], ActivePose: [],
	ArousalSettings: { Active: "Hybrid", Progress: 0, OrgasmTimer: 0 },
	IsPlayer: () => true,
	HasEffect(e) { return this.Effect.includes(e); },
	GetPronouns: () => "SheHer",
};
globalThis.Asset = [emoticon.Asset];
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "GameBot" }, { MemberNumber: OTHER, Name: "Rei" }];
globalThis.ChatRoomData = { Name: "Hypno Testing", BlockCategory: [] };
globalThis.ChatRoomCharacterUpdate = () => {};
globalThis.CharacterLoadEffect = (C) => (C.Effect = [...emoticon.Property.Effect]);
globalThis.CharacterSetActivePose = () => {};
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
const local = [];
globalThis.ChatRoomSendLocal = (m) => local.push(String(m));
globalThis.ChatRoomSendEmote = () => {};
const wire = [];
globalThis.ServerSend = (_t, data) => {
	const m = data?.Dictionary?.[0]?.message;
	if (m) wire.push(m);
};
let now = Date.parse("2026-12-11T20:00:00Z");
Date.now = () => now;

// --- a tiny chat log ------------------------------------------------------------------------------
const log = [];
const doc = { createElement: () => node([]) };
function node(classes, text = "") {
	const n = {
		className: classes.join(" "), textContent: text, ownerDocument: doc, isConnected: true,
		classList: {
			contains: (c) => n.className.split(" ").includes(c),
			add: (c) => { if (!n.classList.contains(c)) n.className = (n.className + " " + c).trim(); },
			remove: (c) => { n.className = n.className.split(" ").filter((x) => x !== c).join(" "); },
		},
		before(other) { log.splice(log.indexOf(n), 0, other); },
		remove() { const i = log.indexOf(n); if (i >= 0) log.splice(i, 1); },
	};
	return n;
}

const { voice, storage, session, forget, recovery } = await import("./harness-bundle.mjs");
session.installSession();
const hooks = {};
forget.installForget({ hookFunction: (name, _p, fn) => (hooks[name] = fn) });

/** One line through both of BC's functions, as the live client draws it. */
const say = (type, sender, content) => {
	now += 1000;
	const classes = ["ChatMessage", `ChatMessage${type}`];
	hooks.ChatRoomMessageDisplay([{ Type: type, Sender: sender, Content: content }], () => {
		const div = node(classes, content);
		hooks.ChatRoomAppendChat([div], () => log.push(div));
	});
};
/** What she can read in her chat, top to bottom. */
const shown = () => log.filter((d) => !d.classList.contains(forget.FORGOTTEN_CLASS)).map((d) => d.textContent);

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const hear = (line) => { now += 1000; voice.handleSpokenLine(HYP, line); };
const toHyp = () => wire.filter((m) => m.type === "trigger-status").map((m) => m.text);
const fresh = () => { session.safeword(); forget.resetForget(); log.length = 0; local.length = 0; wire.length = 0; };

// --- wording. Failure: a clash with another suggestion, or the trigger "forget" commands. ---------
const m = (line) => voice.matchSuggestion(line);
check("'you will forget this'", m("Missy, you will forget this"), "forget-this");
check("'you'll forget what happens next'", m("Missy, you'll forget what happens next"), "forget-this");
check("'you won't remember this'", m("Missy, you won't remember this"), "forget-this");
check("'you will forget all of this'", m("Missy, you will forget all of this"), "forget-all");
check("'you will forget everything'", m("Missy, you will forget everything"), "forget-all");
check("'you will remember nothing'", m("Missy, you will remember nothing"), "forget-all");
check("'you won't remember any of this'", m("Missy, you won't remember any of this"), "forget-all");
check("'forget the trigger' is not this", m("Missy, forget the trigger"), null);
check("'forget your compulsions' is not this", m("Missy, forget your compulsions"), null);

// --- the permission ------------------------------------------------------------------------------
storage.setFeature("hypnoEnabled", true);
fresh();
check("setup: under", session.forceTrance(HYP, 50, 50), null);
hear("Missy, you will forget this");
// Failure: forgetting without her say-so.
check("unticked: nothing is marked", forget.isForgetPending(), false);
check("  the hypnotist is told it was refused", toHyp().some((t) => /Refused/.test(t)), true);
storage.setFeature("forgetControl", true);

// --- 1. "this": from the moment it is said, folded on waking -------------------------------------
fresh();
session.forceTrance(HYP, 50, 50);
say("Chat", HYP, "Before");
hear("Missy, you will forget this");
check("it lands, waiting for her to wake", forget.isForgetPending(), true);
check("  /echs effects lists it", /forget this trance/.test(recovery.describeCurrentState()), true);
check("  the hypnotist is told how to give it back", toHyp().some((t) => /\[forget\]/.test(t) && /remember everything/.test(t)), true);
say("Chat", HYP, "Kneel.");
say("Emote", OTHER, "smiles");
say("Chat", 1, "yes");
say("Whisper", HYP, "(are you ok?)");
say("Chat", HYP, "(brb)");
say("LocalMessage", 1, "an ECHS notice");
say("Action", HYP, "ties her up");
check("while under, she sees everything", shown(), ["Before", "Kneel.", "smiles", "yes", "(are you ok?)", "(brb)", "an ECHS notice", "ties her up"]);
wire.length = 0;
hear("Missy, wake up");
check("she is awake", session.isHypnotized(), false);
// Failure: lines before the words were lost too, or OOC / notices went with the rest.
check("on waking the stretch folds into one gap line",
	shown().filter((t) => !/^You |wake|trance/i.test(t) || t === forget.GAP_TEXT),
	["Before", forget.GAP_TEXT, "(are you ok?)", "(brb)", "an ECHS notice"]);
check("  her own line went too", shown().includes("yes"), false);
check("  she is told there is a gap", local.some((l) => /blank gap/.test(l)), true);
check("  the hypnotist is told, with the count", toHyp().some((t) => /gap/.test(t) && /\(4 lines\)/.test(t)), true);
check("  the gap sits where the first lost line was", log.indexOf(log.find((d) => d.textContent === forget.GAP_TEXT)) , 1);

// --- 2. remembering, out of trance, from the one who said it ------------------------------------
voice.handleSpokenLine(OTHER, "Missy, you remember everything now");
// Failure: anyone could undo someone else's forgetting.
check("someone else's 'remember' does nothing", shown().includes("Kneel."), false);
hear("you remember everything now");
check("without her name it does nothing", shown().includes("Kneel."), false);
local.length = 0; wire.length = 0;
hear("Missy, you remember everything now");
check("her hypnotist's 'remember', after she woke, brings it all back", shown().includes(forget.GAP_TEXT), false);
check("  every line readable again", ["Kneel.", "smiles", "yes", "ties her up"].every((t) => shown().includes(t)), true);
check("  she is told", local.some((l) => /comes back/.test(l)), true);
check("  the hypnotist is told", toHyp().some((t) => /remember it all/.test(t)), true);

// --- 3. "all of this": back to the start of the trance --------------------------------------------
fresh();
say("Chat", HYP, "Before the trance");
now += 1000;
session.forceTrance(HYP, 50, 50);
say("Chat", HYP, "Early in the trance");
hear("Missy, you will forget all of this");
say("Chat", HYP, "Later");
hear("Missy, wake up");
check("'all of this' reaches back to the start of the trance", shown().includes("Early in the trance"), false);
check("  and on to the wake", shown().includes("Later"), false);
check("  but not before the trance", shown().includes("Before the trance"), true);

// --- 4. the safeword gives everything back ------------------------------------------------------
local.length = 0;
session.safeword();
check("the safeword, after waking, brings it back", shown().includes("Early in the trance"), true);
check("  and says so", local.some((l) => /comes back/.test(l)), true);
fresh();
session.forceTrance(HYP, 50, 50);
hear("Missy, you will forget this");
say("Chat", HYP, "secret");
session.safeword();
// Failure: a safeword that still lets the forgetting happen later (rule 2).
check("the safeword mid-trance: nothing is marked", forget.isForgetPending(), false);
check("  nothing folded", shown().includes("secret"), true);

// --- 5. remember before she wakes cancels it -----------------------------------------------------
fresh();
session.forceTrance(HYP, 50, 50);
hear("Missy, you will forget this");
say("Chat", HYP, "kept after all");
hear("Missy, you remember everything now");
check("'remember' while still under: no longer marked", forget.isForgetPending(), false);
hear("Missy, wake up");
check("  and nothing folds on waking", shown().includes("kept after all"), true);

// --- 6. unticking the permission gives it back ----------------------------------------------------
fresh();
session.forceTrance(HYP, 50, 50);
hear("Missy, you will forget this");
say("Chat", HYP, "gone");
hear("Missy, wake up");
check("setup: folded", shown().includes("gone"), false);
forget.rememberAll();
check("turning the permission off (rememberAll) brings it back", shown().includes("gone"), true);

// --- 7. the room separator cannot unhide a forgotten line -----------------------------------------
fresh();
session.forceTrance(HYP, 50, 50);
hear("Missy, you will forget this");
say("Chat", HYP, "hidden");
hear("Missy, wake up");
const hiddenDiv = log.find((d) => d.textContent === "hidden");
// BC's separator toggles `hidden`; ours is a class, so its toggling never touches it.
check("forgotten by class, not the hidden attribute", hiddenDiv.classList.contains(forget.FORGOTTEN_CLASS), true);

// --- 8. nothing to lose -----------------------------------------------------------------------------
fresh();
session.forceTrance(HYP, 50, 50);
hear("Missy, you will forget this");
hear("Missy, wake up");
check("nothing said after: no gap line", shown().includes(forget.GAP_TEXT), false);
check("  she is told there was nothing to lose", local.some((l) => /nothing there to lose/.test(l)), true);

// --- the live case (v1.42.2): commands wait their beat, "this" means when it was SAID -------------
// Live: "you will forget this" then "kneel", 0.7 s apart. The forget landed 2-5 s later and marked
// its start then, so "kneel" stayed on her screen above the gap. Here pacing is on, as live, and both
// lines are drawn before ECHS reads them, as BC does.
fresh();
session.forceTrance(HYP, 50, 50);
const realTimeout = globalThis.setTimeout;
const held = [];
globalThis.setTimeout = (fn, ms = 0) => { held.push({ fn, due: now + ms, live: true }); return held.length; };
const runDue = (ms) => {
	const end = now + ms;
	for (;;) {
		const next = held.filter((t) => t.live && t.due <= end).sort((x, y) => x.due - y.due)[0];
		if (!next) break;
		next.live = false;
		now = Math.max(now, next.due);
		next.fn();
	}
	now = end;
};
voice.setCommandPacing(true);
const spoken = (line) => { say("Chat", HYP, line); voice.handleSpokenLine(HYP, line); };
spoken("Missy, you will forget this");
check("live: the forget waits its beat", forget.isForgetPending(), false);
spoken("Missy, kneel.");
runDue(20000);
check("  then lands", forget.isForgetPending(), true);
hear("Missy, wake up");
// Failure: "kneel", said before the forget landed, is still readable (the live bug).
check("  the line said straight after it is forgotten", shown().includes("Missy, kneel."), false);
check("  the forget line itself stays, just above the gap",
	shown().slice(shown().indexOf("Missy, you will forget this"), shown().indexOf("Missy, you will forget this") + 2),
	["Missy, you will forget this", forget.GAP_TEXT]);
voice.setCommandPacing(false);
globalThis.setTimeout = realTimeout;

fresh();
console.log(`forget: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
