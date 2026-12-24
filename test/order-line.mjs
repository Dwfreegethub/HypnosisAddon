// Is a line an order to HER? (order-line.ts, v1.65.0.) Read by touches and undressing. Failure here is the
// fault the review found: something said ABOUT a touch, done by someone else, or forbidden, and her
// character does it in front of the room; or, the other way, a plain order that no longer lands.
const HYP = 246108;

let runCalls = [];
globalThis.ActivityAllowedForGroup = (_c, g) => ["Caress", "Kiss", "Spank", "Grope", "Suck"].map((name) => ({ Activity: { Name: name }, Group: g }));
globalThis.AssetGroupGet = (_f, g) => ({ Name: g });
globalThis.ActivityRun = (_a, _b, group, act) => runCalls.push(`${act.Activity.Name}@${group.Name}`);
globalThis.Player = {
	MemberNumber: 1, Name: "Missy", AssetFamily: "Female3DCG", ExtensionSettings: {},
	Appearance: [], Effect: [], ArousalSettings: { Active: "Hybrid", Progress: 0 },
	IsPlayer: () => true, HasEffect(e) { return this.Effect.includes(e); },
};
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Kai" }, { MemberNumber: 9, Name: "Rei" }];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ChatRoomSendLocal = () => {};
globalThis.ChatRoomSendEmote = () => {};
globalThis.CharacterSetActivePose = () => {};
let toHyp = [];
globalThis.ServerSend = (_t, data) => { const m = data?.Dictionary?.[0]?.message; if (m?.type === "trigger-status") toHyp.push(m.text); };
// Paced steps drain by hand; minutes-long release timers are left alone.
const pending = [];
globalThis.setTimeout = (fn, ms = 0) => { pending.push({ fn, ms, live: true }); return pending.length; };
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].live = false; };
globalThis.setInterval = () => 0;
const drain = () => {
	for (let g = 0; g < 1000; g++) {
		const i = pending.findIndex((t) => t.live && t.ms < 60_000);
		if (i < 0) return;
		pending[i].live = false;
		pending[i].fn();
	}
};

const { voice, storage, session, hardLimits } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};


for (const f of ["CharacterRefresh", "ChatRoomCharacterUpdate", "CharacterLoadEffect", "ActivitySetArousal", "ActivityExpression"]) globalThis[f] = () => {};
globalThis.InventoryRemove = (_c, g) => { Player.Appearance = Player.Appearance.filter((i) => i.Asset.Group.Name !== g); };
Player.CanInteract = () => true;
Player.CanChangeOwnClothes = () => true;
let felt = [];
globalThis.ActivityEffect = (_a, _b, act, zone) => felt.push(`${act}@${zone}`);
storage.setLastingFor("everyone");
for (const k of ["hypnoEnabled", "compelActivity", "compelTouchOthers", "arousalControl", "undressControl", "selfTouchControl"]) storage.setFeature(k, true);
const ALL = ["ClothOuter", "Cloth", "ClothLower", "Bra", "Panties", "Socks"];
/** What a line does: "ran …", "felt …", "off …", or "" for nothing. */
const does = (line) => {
	session.forceTrance(HYP, 90);
	Player.Appearance = ALL.map((g) => ({ Asset: { Name: g, Group: { Name: g } } }));
	runCalls = [];
	felt = [];
	toHyp = [];
	voice.handleSpokenLine(HYP, `Missy, ${line}`);
	drain();
	const worn = Player.Appearance.map((i) => i.Asset.Group.Name);
	const off = ALL.filter((g) => !worn.includes(g));
	return [runCalls.length ? `ran ${runCalls.join(",")}` : "", felt.length ? `felt ${felt.join(",")}` : "", off.length ? `off ${off.length === ALL.length ? "all" : off.join(",")}` : ""].filter(Boolean).join(" ");
};
const each = (label, list) => check(label, list.map(([line]) => [line, does(line)]), list);
const none = (label, lines) => each(label, lines.map((l) => [l, ""]));

none("someone else does it", [
	"I kiss your neck", "I'm going to spank your butt", "I will slowly touch your breasts", "I want to lick your thighs", "let me stroke your hair", "my fingers stroke your hair",
	"you love it when I spank your ass", "Rei will spank your ass", "let Rei kiss your neck", "I hold your hand and stroke your hair", "we touch your breasts",
	"I strip you slowly", "I'm going to undress you", "let me undress you", "Rei will undress you", "watch me strip", "I take your bra off", "undress me", "strip Rei", "I take a sip", "I kiss Rei",
]);
// v1.102.1: asked, not told; and someone else's hands.
none("a question or a what-if is no order", [
	"would you like to strip?", "Would you like to strip", "do you want to strip?", "do you like to touch your breasts?", "did you strip today?", "should you strip?", "are you going to strip?",
	"what if you strip?", "if you strip, Rei will see", "don't you want to touch your breasts?", "wouldn\u2019t you like to strip?", "do you want me to spank your ass?", "would you like Rei to kiss your neck?", "have you ever touched your breasts, or stripped?",
]);
each("a polite order still is, and so is one next to a question", [
	["will you strip for me?", "off all"], ["could you touch your breasts?", "ran Caress@ItemBreast"], ["would you please touch your breasts?", "ran Caress@ItemBreast"],
	["would you like to strip? Then strip", "off all"], ["strip. Do you like it?", "off all"], ["if you love me, strip", "off all"], ["if you love me touch your breasts", "ran Caress@ItemBreast"], ["I'll have you strip for me", "off all"],
]);
check("kneeling the same", ["would you like to kneel?", "do you want to kneel", "what if you kneel?", "can you kneel for me?", "do you hear me? Kneel."].map((l) => voice.matchSuggestion(`Missy, ${l}`)), [null, null, null, "kneel", "kneel"]);
none("someone else's hands", ["Rei's hands stroke your hair", "Rei\u2019s soft fingers rub your thighs", "her hands stroke your hair", "someone's hands stroke your hair", "soft hands stroke your hair", "hands stroke your hair", "Rei's lips kiss your neck"]);
each("her own hands", [["your soft hands stroke your hair", "ran Caress@ItemHead"], ["with two fingers rub your thighs", "ran Caress@ItemLegs"], ["use both hands, rub your thighs", "ran Caress@ItemLegs"]]);
each("she is told to", [
	["I want you to touch your breasts", "ran Caress@ItemBreast"], ["you want to touch your breasts", "ran Caress@ItemBreast"], ["let your hands rub your thighs", "ran Caress@ItemLegs"],
	["your hands will touch your breasts", "ran Caress@ItemBreast"], ["kneel and touch your breasts", "ran Caress@ItemBreast"], ["feel free to touch your breasts", "ran Caress@ItemBreast"],
	["I want you to strip", "off all"], ["strip for me", "off all"], ["for me, touch your breasts", "ran Caress@ItemBreast"], ["my pet, touch your breasts", "ran Caress@ItemBreast"], ["good pet, touch your breasts", "ran Caress@ItemBreast"], ["with your hands, touch your breasts", "ran Caress@ItemBreast"],
]);
none("told not to", ["do not strip", "don't undress yet", "you will not undress", "never strip for Rei", "don't take your bra off", "do not kiss Rei", "you cannot touch your breasts"]);
each("told not to stop", [
	["touch your breasts and don't stop", "ran Caress@ItemBreast"], ["don't be shy, touch your breasts", "ran Caress@ItemBreast"], ["touch your breasts until I say stop", "ran Caress@ItemBreast"], ["kiss me and don't stop", "ran Kiss@ItemMouth"],
]);
none("only felt", ["feel your arms getting heavy", "feel your legs relax", "you feel my breath on your neck", "you feel nails digging into your hips", "you can feel your breasts", "feel my fingers stroke your hair"]);
each("but 'feel your breasts' is a touch", [["feel your breasts", "ran Caress@ItemBreast"], ["feel your breasts for me, slowly", "ran Caress@ItemBreast"]]);
each("which breast says nothing about where", [["touch your left breast", "ran Caress@ItemBreast"], ["rub your own inner thighs", "ran Caress@ItemLegs"], ["squeeze your pretty little tits", "ran Grope@ItemBreast"], ["suck your fingers", "ran Suck@ItemHands"], ["let your fingers stroke your thighs", "ran Caress@ItemLegs"], ["kiss Rei's bare neck", "ran Kiss@ItemNeck"]]);
each("a count on someone else", [["kiss me three times", "ran Kiss@ItemMouth,Kiss@ItemMouth,Kiss@ItemMouth"], ["spank Rei's ass twice", "ran Spank@ItemButt,Spank@ItemButt"]]);

// Imagined touches.
none("no touch at all", ["you feel your heart pounding", "you feel so fucking good", "you feel your pulse pounding hard", "you feel something warm spreading all over you", "you feel someone behind you", "you feel my fingers in your mind", "you feel a touch of warmth in your chest"]);
each("felt where it was said", [["you feel my hand on your left breast", "felt Caress@ItemBreast"], ["you feel something brush against your neck", "felt Caress@ItemNeck"], ["you feel me stroking your hair", "felt Caress@ItemHead"], ["you feel a cock pounding your ass", "felt PenetrateFast@ItemButt"], ["you feel someone fucking you", "felt PenetrateSlow@ItemVulva"], ["you feel my hand on the back of your neck", "felt Caress@ItemNeck"]]);

// Clothes by name.
each("a garment by name", [
	["take your bra off", "off Bra"], ["take off your panties", "off Panties"], ["remove your dress", "off Cloth"], ["slip out of your jacket", "off ClothOuter"], ["take your pretty red skirt off", ""], ["take your red skirt off", "off ClothLower"],
	["take your clothes off", "off all"], ["take off all your clothes", "off all"], ["get undressed", "off all"], ["undress", "off ClothOuter"], ["take something off", "off ClothOuter"], ["you will not notice when I take your bra off", ""],
]);
does("take your gloves off");
check("one she isn't wearing: said so", toHyp.some((t) => t.includes("undress-missing")), true);
check("listed in a trigger", voice.describeAction("undress:bra"), "take your bra off");
hardLimits.setHardLimit("bra", true);
check("a hard limit on it", [does("take your bra off"), toHyp.some((t) => /won't do that/.test(t))], ["", true]);
hardLimits.setHardLimit("bra", false);
hardLimits.setHardLimit("strip", true);
check("and on being stripped at all", does("take your socks off"), "");
hardLimits.setHardLimit("strip", false);

// Stopping.
const stopped = (stop) => {
	session.forceTrance(HYP, 90);
	runCalls = [];
	voice.handleSpokenLine(HYP, "Missy, touch your breasts five times");
	voice.handleSpokenLine(HYP, `Missy, ${stop}`);
	drain();
	return runCalls.length;
};
check("the touches still to come stop", [stopped("stop touching yourself"), stopped("you cannot touch your breasts"), stopped("keep your hands off your breasts")], [1, 1, 1]);
check("'don't stop' stops nothing", stopped("don't stop touching yourself"), 5);

console.log(`order-line: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
