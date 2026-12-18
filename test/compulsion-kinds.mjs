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
for (const f of ["ChatRoomSendLocal", "ChatRoomSendEmote", "ChatRoomCharacterUpdate", "CharacterRefresh", "CharacterSetActivePose"]) globalThis[f] = () => {};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};
let now = new Date(2026, 11, 16, 12, 0).getTime();
Date.now = () => now;

const { compulsionKinds, storage, session, voice, triggers } = await import("./harness-bundle.mjs");
const { COMPULSION_KINDS } = compulsionKinds;
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

const MIN = 60_000;
/** A line, how to set it off, and a bad saved value of each field of its own. */
const SAMPLES = {
	wake: ["five minutes after you wake", () => { now += 6 * MIN; voice.checkDueCompulsions(now); }, { delayMs: -1, dueAt: "soon" }],
	clock: ["at 9pm", () => { now = new Date(2026, 11, 16, 21, 1).getTime(); voice.checkDueCompulsions(now); }, { clockMinute: 1440, clockFrom: -5 }],
	arrive: ["when Zed comes in", () => voice.noteArrival(ZED), { watchName: 3, watchMember: "Zed" }],
	speak: ["when Zed speaks", () => voice.handleSpokenLine(ZED, "hello"), { watchName: 3, watchMember: "Zed" }],
	act: ["when anyone kisses you", () => voice.noteActivity(ZED, "Kiss"), { watchName: 3, watchMember: "Zed", act: "nope", actPart: "elbowpit" }],
};

const names = COMPULSION_KINDS.map((k) => k.kind);
check("no two share a name, and each has a sample here", [names.filter((x, i) => names.indexOf(x) !== i), names.filter((x) => !SAMPLES[x])], [[], []]);

storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "triggerControl", "forcedSpeech"]) storage.setFeature(k, true);
const hear = (line) => voice.handleSpokenLine(HYP, `Missy, ${line}`);
const plant = (when) => {
	storage.forgetAllTriggers();
	now = new Date(2026, 11, 16, 12, 0).getTime();
	session.forceTrance(HYP, 85);
	told = [];
	said = 0;
	hear(`${when}, you will say 'yes'`);
	hear("remember trigger");
	return storage.listTriggers()[0];
};
const fieldsOf = (kind, t) => Object.keys(kind.fields).filter((f) => t?.[f] !== undefined);

for (const kind of COMPULSION_KINDS) {
	const [when, setOff, bad] = SAMPLES[kind.kind] ?? [];
	check(`${kind.kind}: its popup lines are read as it`, kind.popup.filter((l) => voice.parseCondition(`Missy, ${l.sample}`)?.fireOn !== kind.kind).map((l) => l.id), []);
	check("  and it has one", kind.popup.length > 0, true);
	check("  set off by a person or by time, not both", !!kind.person !== !!kind.state, true);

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
	check("  and drops what is no good", [fields.length > 0, Object.keys(kind.fields).filter((f) => !(f in bad)), fieldsOf(kind, broken)], [true, [], []]);

	setOff();
	check("  not while she is under", said, 0);
	plant(when);
	session.wakeByHypnotist(HYP);
	setOff();
	check("  awake, it goes off", said, 1);
	setOff();
	check("  and is used up", [said, storage.listTriggers().length], [1, 0]);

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

console.log(`compulsion-kinds: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
