// The table of touches (touches.ts, v1.65.1): each entry is read back through the readers that use it.
// Failure: an entry whose order nothing hears, a phantom a trigger would list but not read again, a chip
// that types something else, or a limit that does not exist and so stops nothing.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.Player = { MemberNumber: 1, Name: "Missy" };
globalThis.ChatRoomCharacter = [];
const { touches, voice, phantom, hardLimits, popupTouch } = await import("./harness-bundle.mjs");
const { TOUCHES } = touches;
let pass = 0, fail = 0;
const check = (label, got, want) => {
	if (JSON.stringify(got) === JSON.stringify(want)) pass++;
	else { fail++; console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`); }
};

/** An order for each, as it is said. A new entry needs one. */
const SAMPLES = {
	Wiggle: "wiggle your hips", HandGag: "cover your mouth", CollarGrab: "grab Rei by the collar", Cuddle: "hug me", Kick: "kick Rei", Step: "step on Rei's back", Sit: "sit on my lap",
	RestHead: "rest your head on my lap", PoliteKiss: "peck my hand", PenetrateSlow: "fuck me", PenetrateFast: "fuck me hard", SuckPenetrateItem: "suck my strap-on", Grope: "squeeze your breasts",
	Pinch: "pinch your nipples", Spank: "spank your butt", Slap: "slap your face", Tickle: "tickle your feet", Scratch: "scratch your arms", Pull: "pull your hair", Choke: "choke your neck",
	Suck: "suck your fingers", Nibble: "nibble your lips", MassageHands: "massage your shoulders", Kiss: "kiss your hands", Lick: "lick your thighs", Bite: "bite your arms", Pet: "pet your hair",
	MasturbateHand: "finger your pussy", Caress: "touch your breasts",
};
const names = TOUCHES.map((t) => t.activity);
check("each once, with a sample", [names.filter((x, i) => names.indexOf(x) !== i), names.filter((x) => !SAMPLES[x])], [[], []]);
check("the catch-all is last", names.at(-1), "Caress");
check("a word to a pet is no petting", voice.matchActivityCommand("Missy, pet, kiss your hand").activity, "Kiss");
for (const t of TOUCHES) {
	const line = `Missy, ${SAMPLES[t.activity]}`;
	check(`${t.activity}: ordered`, (voice.matchTargetedActivityCommand(line, ["Rei"]) ?? voice.matchActivityCommand(line))?.activity, t.activity);
	if (t.limit) check("  its hard limit exists", hardLimits.HARD_LIMITS.some((l) => l.key === t.limit && l.activities.includes(t.activity)), true);
	const im = t.imagined;
	if (im) {
		const said = phantom.describePhantom({ activity: t.activity, part: im.part });
		check("  a trigger's words for the phantom read back as it", phantom.matchPhantomTouch(`Missy, ${said}`)?.activity, t.activity);
		check("  it may land where it lands unnamed", !im.zones || im.zones.includes(phantom.phantomZoneFor({ activity: t.activity, part: "" })), true);
		check("  her line", im.lines(im.part).every((l) => l.length > 10), true);
		if (im.otherwise) check("  what it becomes elsewhere is a touch that can go anywhere", [!!touches.touchOf(im.otherwise)?.imagined, !!touches.touchOf(im.otherwise)?.imagined?.zones], [true, false]);
	}
}
check("the hard limits on touches each stop one", hardLimits.HARD_LIMITS.filter((l) => l.activities && !l.activities.length).map((l) => l.key), []);
const at = popupTouch.TOUCH_VERBS.map((v) => v.at);
check("the chips each have their own place", at.length === new Set(at).size && at.every((n, i) => i === 0 || n > at[i - 1]), true);
console.log(`touches: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
