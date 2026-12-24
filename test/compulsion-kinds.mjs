// What can set off a compulsion, each kind described once (compulsion-kinds.ts, v1.64.0). For every entry:
//   1. Its popup lines are read as that kind. Failure: a line in the popup that plants nothing.
//   2. Planted, the Saved line says what it waits for, and a reload keeps it. Failure: a field left off `fields`
//      or Trigger, or one that a bad save leaves in place.
//   3. It goes off when its thing happens, once, and not while she is under. Failure: a kind nothing sets off.
//   4. Only the kinds a person sets off can be a reaction of a word, in a trance and in a trigger set alike.
//      Failure: what "at 9pm" did in a set until v1.64.0, kept as a reaction her client then refused.
// A new entry with no sample here fails: say how to set it off.
const HYP = 7, ZED = 9;
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, Appearance: [], ActivePose: [], ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Rei" }, { MemberNumber: ZED, Name: "Zed" }];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
let told = [];
globalThis.ServerSend = (_t, d) => { const m = d?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") told.push(m.text); };
let said = 0;
globalThis.ChatRoomSendChatMessage = () => { said++; return true; };
let emoted = 0;
globalThis.ChatRoomSendEmote = () => { emoted++; };
for (const f of ["ChatRoomSendLocal", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let now = new Date(2026, 11, 16, 12, 0).getTime();
Date.now = () => now;

const { compulsionKinds, storage, session, voice, triggers, away } = await import("./harness-bundle.mjs");
const { COMPULSION_KINDS } = compulsionKinds;
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

const MIN = 60_000;
const BLINDFOLD = { Asset: { Name: "Blindfold", Description: "Blindfold", Group: { Name: "ItemHead" }, Effect: ["BlindNormal"] } };
/** A line, how to set it off, and a bad saved value of each field of its own. */
const SAMPLES = {
	wake: ["five minutes after you wake", () => { now += 6 * MIN; voice.checkDueCompulsions(now); }, { delayMs: -1, dueAt: "soon" }],
	clock: ["at 9pm", () => { now = new Date(2026, 11, 16, 21, 1).getTime(); voice.checkDueCompulsions(now); }, { clockMinute: 1440, clockFrom: -5 }],
	arrive: ["when Zed comes in", () => voice.noteArrival(ZED), { watchName: 3, watchMember: "Zed" }],
	leave: ["when Zed leaves", () => { now += 61_000; voice.noteLeave(ZED); }, { watchName: 3, watchMember: "Zed" }],
	speak: ["when Zed speaks", () => voice.handleSpokenLine(ZED, "hello"), { watchName: 3, watchMember: "Zed" }],
	act: ["when anyone kisses you", () => voice.noteActivity(ZED, "Kiss"), { watchName: 3, watchMember: "Zed", act: "nope", actPart: "elbowpit" }],
	does: ["when you kiss Zed's neck", () => { now += 16_000; voice.noteOwnAct({ MemberNumber: ZED, Name: "Zed" }, "Kiss", ["ItemNeck"]); }, { watchName: 3, watchMember: "Zed", act: "nope", actPart: "elbowpit", sometimes: 1 }],
	enter: ["when you enter the dungeon", () => voice.noteOwnEntry("The Dungeon"), { roomName: 5 }],
	orgasm: ["when you orgasm", () => { now += 61_000; voice.noteOwnOrgasm(); }, {}],
	struggle: ["when you struggle", () => { now += 31_000; voice.noteOwnStruggle("start"); }, {}],
	back: ["when you come back to the keyboard", () => { const was = now; now -= 60 * MIN; away.noteActivity(); now = was + 11 * MIN; away.noteActivity(); }, { backHow: "soon" }],
	say: ["when you say sorry", () => { now += 16_000; voice.noteOwnWords("I'm so sorry (brb)", "I'm so sorry"); }, { sayWord: "" }],
	worn: ["when you cannot see", () => { Player.Appearance = []; voice.checkDueCompulsions(now); Player.Appearance = [BLINDFOLD]; now += 61_000; voice.checkDueCompulsions(now); }, { worn: "nope", wornOff: 1 }],
	// "Every 20 minutes, you will say …" is a mantra (v1.92.0), so this one smiles instead: counted by its room line.
	often: ["every 20 minutes", () => { now += 21 * MIN; voice.checkDueCompulsions(now); }, { oftenMs: 1000, oftenFew: "rarely", oftenNext: -1 }, "you will smile"],
	theirs: ["when Zed kisses anyone's neck", () => { now += 5 * MIN; voice.noteTheirDoing(ZED, "does:Kiss", "ItemNeck", HYP); }, { watchName: 3, watchMember: "Zed", seen: "pose:nope", otherName: "", otherMember: "x", actPart: "elbowpit" }],
	emote: ["when Zed snaps his fingers", () => { now += 61_000; voice.noteEmote(ZED, "Emote", "*snaps his fingers loudly*"); }, { watchName: 3, watchMember: "Zed", emote: "" }],
};

const names = COMPULSION_KINDS.map((k) => k.kind);
check("no two share a name, and each has a sample here", [names.filter((x, i) => names.indexOf(x) !== i), names.filter((x) => !SAMPLES[x])], [[], []]);

storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech", "postureControl"]) storage.setFeature(k, true);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
let action = "you will say 'yes'";
const plant = (when) => {
	storage.forgetAllTriggers();
	now = new Date(2026, 11, 16, 12, 0).getTime();
	session.forceTrance(HYP, 85);
	told = [];
	said = 0;
	emoted = 0;
	hear(`${when}, ${action}`);
	hear("remember trigger");
	return storage.listTriggers()[0];
};
const fieldsOf = (kind, t) => Object.keys(kind.fields).filter((f) => t?.[f] !== undefined);

for (const kind of COMPULSION_KINDS) {
	const [when, setOff, bad, own] = SAMPLES[kind.kind] ?? [];
	action = own ?? "you will say 'yes'";
	const fired = () => (own ? emoted : said);
	const repeats = kind.kind === "often";
	check(`${kind.kind}: its popup lines are read as it`, kind.popup.filter((l) => voice.parseCondition(`Missy, ${l.sample}`)?.fireOn !== kind.kind).map((l) => l.id), []);
	check("  and it has one", kind.popup.length > 0, true);
	check("  set off by a person, by time or by her, one only", [kind.person, kind.state, kind.own].filter(Boolean).length, 1);

	const t = plant(when);
	check(`${kind.kind}: planted`, t?.fireOn, kind.kind);
	const words = triggers.describeConditionFor(t, HYP, "they");
	check("  the Saved line says what it waits for", !!words && told.some((m) => m.startsWith("[trigger] Saved") && m.includes(`It fires ${words}`)), true);
	const fields = fieldsOf(kind, t);
	const back = structuredClone(t);
	compulsionKinds.cleanCompulsion(back);
	check("  a reload keeps it whole", back, structuredClone(t));
	const broken = { ...structuredClone(t), ...bad };
	compulsionKinds.cleanCompulsion(broken);
	check("  and drops what is no good", [fields.length > 0 || !Object.keys(kind.fields).length, Object.keys(kind.fields).filter((f) => !(f in bad)), fieldsOf(kind, broken)], [true, [], []]);

	setOff();
	check("  not while she is under", fired(), 0);
	plant(when);
	session.wakeByHypnotist(HYP);
	emoted = 0;
	setOff();
	check(`${kind.kind}: awake, it goes off`, fired(), 1);
	setOff();
	check(repeats ? "  and goes off again (it repeats)" : "  and is used up", [fired(), storage.listTriggers().length], repeats ? [2, 1] : [1, 0]);

	plant(when);
	session.safeword();
	check("  the safeword takes it only if it waited for her to wake", storage.listTriggers().length, kind.endsWithSafeword ? 0 : 1);

	// 4. Inside a word trigger.
	storage.forgetAllTriggers();
	session.forceTrance(HYP, 85);
	hear("your trigger word is velvet");
	hear(`${when}, you will say 'yes'`);
	hear("you will say 'and this'");
	hear("remember trigger");
	const reactions = storage.listTriggers().filter((x) => x.gate).map((x) => x.fireOn);
	check(`${kind.kind}: a reaction of a word only if a person sets it off`, reactions, kind.person ? [kind.kind] : []);
	check("  and a trigger set reads it the same", voice.classifyPlantingLine(`${when}, kneel`)?.person, !!kind.person);
}

// Her own doing (v1.76.0): the wording, and what sets each off.
const P = (l) => { const c = voice.parseCondition(`Missy, ${l}`); return c && [c.fireOn, c.room ?? c.word ?? "", c.rest]; };
check("enter: any room", P("whenever you enter a room, you will kneel"), ["enter", "", "you will kneel"]);
check("enter: the room, any too", P("when you come into the room you will kneel")?.[1], "");
check("enter: a named room", P("whenever you walk into The Velvet Lounge, you will kneel"), ["enter", "velvet lounge", "you will kneel"]);
check("enter: a room called", P("once you join a room called Dungeon 2, you will kneel")?.[1], "dungeon 2");
check("enter: \"join us\" names no room", P("when you join us, you will kneel"), null);
check("orgasm: cum, climax, have an orgasm", ["whenever you cum, kneel", "when you climax, kneel", "each time you have an orgasm, kneel", "when you come, you will kneel"].map((l) => P(l)?.[0]), ["orgasm", "orgasm", "orgasm", "orgasm"]);
check("orgasm: not come in, back or here", ["when you come back, kneel", "when you come here, kneel"].map((l) => P(l)?.[0] === "orgasm"), [false, false]);
check("say: a word", P("whenever you say no, you will kneel"), ["say", "no", "you will kneel"]);
check("say: two words, 'you' inside", P("whenever you say thank you, you will curtsy")?.[1], "thank you");
check("say: the word, to me", P("when you say the word please to me, you will kneel")?.[1], "please");
check("say: anything names no word", P("whenever you say anything, you will kneel"), null);
check("say: more than three words is none", P("whenever you say one two three four, you will kneel"), null);
check("speak (no word) is not this", P("whenever you speak, you will kneel")?.[0] === "say", false);
const sayKind = COMPULSION_KINDS.find((k) => k.kind === "say");
const sayT = (w) => ({ sayWord: w });
check("say: whole words only", ["no", "No!", "I know", "nope", "noes", "well, no way"].map((l) => sayKind.matches(sayT("no"), l)), [true, true, false, false, true, true]);
check("say: a possessive counts", sayKind.matches(sayT("mistress"), "yes, Mistress's"), true);
const enterKind = COMPULSION_KINDS.find((k) => k.kind === "enter");
check("enter: named room matched without case or 'the'", ["The Dungeon", "dungeon", "Dungeon 2"].map((r) => enterKind.matches({ roomName: "dungeon" }, r)), [true, true, false]);
check("enter: any room", enterKind.matches({}, "Anywhere"), true);

// Lines said for her, OOC, and being under.
storage.forgetAllTriggers();
now += 3_600_000; // a new key, clear of the rests above
session.forceTrance(HYP, 85);
hear("whenever you say no, you will say 'no means no'");
hear("remember trigger");
check("say: what she says back is the second say", storage.listTriggers()[0]?.actions, ["say:1:no means no"]);
session.wakeByHypnotist(HYP);
said = 0;
voice.noteOwnWords("(no)", "");
check("say: OOC only sets nothing off", said, 0);
now += 16_000;
voice.noteOwnWords("no", "no");
check("say: her own line sets it off", said, 1);
now += 16_000;
voice.noteOwnWords("No means no", "No means no");
check("say: the line it made her say is not hers", said, 1);
voice.noteOwnWords("no", "no");
check("say: every time with whenever", said, 2);
voice.noteOwnWords("no", "no");
check("say: rests 15 seconds", said, 2);
session.forceTrance(HYP, 85);
now += 16_000;
voice.noteOwnWords("no", "no");
check("say: not while she is under", said, 2);

// A kind from a newer ECHS is dropped, not obeyed.
const odd = { key: "x", phrase: "", actions: [], fireOn: "fullmoon" };
compulsionKinds.cleanCompulsion(odd);
check("an unknown kind is dropped on load", odd.fireOn, undefined);

// Two due at once, and the first drops her into trance: the other waits for her to be awake (v1.64.0).
storage.setDropMode("unlimited");
storage.forgetAllTriggers();
now = new Date(2026, 11, 16, 12, 0).getTime();
session.forceTrance(HYP, 85);
for (const l of ["after you wake, you will drop into trance", "remember trigger", "after you wake, you will say 'yes'", "remember trigger"]) { hear(l); now += 1; }
check("two wake compulsions planted", storage.listTriggers().map((t) => t.fireOn), ["wake", "wake"]);
session.wakeByHypnotist(HYP);
said = 0;
now += 1000;
voice.checkDueCompulsions(now);
check("the first drops her, so the second waits", [session.isHypnotized(), said], [true, 0]);

// Emotes (v1.79.0, job17 item 10): the gesture as kept, and what an emote must have.
const E = (l) => { const c = voice.parseCondition(`Missy, ${l}`); return c && [c.fireOn, c.who, c.gesture, c.rest]; };
check("emote: snap my fingers", E("whenever I snap my fingers, you will kneel"), ["emote", "i", "snap ~ fingers", "you will kneel"]);
check("emote: anyone rings the bell", E("when anyone rings the bell, kneel"), ["emote", "anyone", "ring the bell", "kneel"]);
check("emote: a single gesture", E("whenever Rei whistles, you will sit"), ["emote", "rei", "whistle", "you will sit"]);
check("emote: arriving is still arriving", E("when Rei comes in, kneel")?.[0], "arrive");
check("emote: a touch is still a touch", E("when anyone kisses your neck, kneel")?.[0], "act");
check("emote: speaking is still speaking", E("when I speak, kneel")?.[0], "speak");
check("emote: \"say the word\" is not a gesture", E("when I say the word, you will kneel"), null);
check("emote: you are not the one", E("when you clap your hands, kneel")?.[0] ?? null, null);
const em = compulsionKinds.emoteMatches;
check("matches: the same words, any pronoun, more around them", [em("snap ~ finger", "snaps her fingers"), em("snap ~ finger", "slowly snaps their fingers twice"), em("snap", "snaps his fingers"), em("ring the bell", "rings a little bell")], [true, true, true, true]);
check("  not other words, nor the wrong order", [em("snap ~ finger", "snaps a photo"), em("snap ~ finger", "fingers the snap"), em("clap ~ hand", "claps")], [false, false, false]);
check("emoted: an emote whole, stars in a line, nothing else", [compulsionKinds.emotedText("Emote", "*snaps"), compulsionKinds.emotedText("Chat", "hello *snaps fingers* there"), compulsionKinds.emotedText("Chat", "hello")], ["snaps", "snaps fingers", ""]);
{
	const t = plant("whenever I snap my fingers");
	session.wakeByHypnotist(HYP);
	check("the hypnotist is told it in their words", told.some((m) => m.includes("It fires when you snap your fingers")), true);
	now += 30 * MIN; // past the rest left by the samples above (same key: the clock was set back)
	voice.noteEmote(ZED, "Emote", "snaps his fingers");
	check("  someone else's snap does nothing", said, 0);
	voice.noteEmote(HYP, "Chat", "*snaps fingers* down you go");
	check("  theirs, as stars in a line, sets it off", said, 1);
	check("  her own words say it as theirs", triggers.describeConditionFor(t, HYP, "you"), "when the one who set it snaps their fingers");
}

console.log(`compulsion-kinds: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
