// The setup wizard (wizard.ts), v0.99.0 overhaul — job2.md.
//
// What MUST be right is what each template and each answer writes to storage, and that Cancel
// writes nothing. All of that is storage, so it is driven here with no real canvas; the click
// routing is driven through recorded DrawButton rectangles, so a button drawn but not wired fails.
//
// The safety properties first: Hypnotist only leaves the subject side off; Light never silences;
// only Extreme lets nearly anyone use lasting effects; Extreme's lock starts ONLY on confirming
// its warning; and nobody who chose the old Extreme before v0.99.0 is locked by upgrading.
globalThis.Player = { MemberNumber: 1, ExtensionSettings: {}, ArousalSettings: {} };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ChatRoomSendLocal = () => {};

const { wizard, storage, extreme, depth, stay, restoreShippedDefaults } = await import("./harness-bundle.mjs");
// This suite checks the templates, which reset Trance Defaults to what ECHS SHIPS with: so it runs with the shipped
// values, not the harness's all-off start (job19, rule 2 is about suites that would only be leaning on them).
restoreShippedDefaults();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const on = (k) => storage.getFeatures()[k] === true;
const onList = (keys) => keys.filter(on);
const reset = () => storage.resetSettings();
const ALL_GRANTS = [
	"movementRestriction", "clothingRestriction", "postureControl", "followControl", "speechRestriction",
	"selfTouchControl", "compelActivity", "compelTouchOthers", "forcedSpeech", "hearingControl", "sightControl",
	"arousalControl", "illusionControl", "undressControl", "triggerControl", "carryForward",
	"suppressClothing", "suppressBondage", "suppressActivities", "lockedWhileHypnotized",
];
const DAY = 86_400_000;

// --- the four templates ----------------------------------------------------------------------
check("four templates", wizard.PRESETS.map((p) => p.key), ["hypnotist", "light", "balanced", "extreme"]);
check("an unknown template is refused", wizard.applyPreset("nope"), false);

// Hypnotist only (job2.md §2A, §5): hypnosis OFF, every grant off, auto-answer Fight.
reset();
check("hypnotist: applies", wizard.applyPreset("hypnotist"), true);
check("  hypnosis is OFF", on("hypnoEnabled"), false);
check("  every grant off", onList(ALL_GRANTS), []);
check("  auto-answer Fight", storage.getDefaultStance(), "fight");
check("  setup marked done", storage.getStarterState(), "done");
check("  no lock", storage.getExtremeLock(), null);

// Light / safe: posture and movement only; a trance never silences.
reset();
wizard.applyPreset("light");
check("light: hypnosis on", on("hypnoEnabled"), true);
check("  exactly movement and posture", onList(ALL_GRANTS), ["movementRestriction", "postureControl"]);
check("  wardrobe lock dropped (DW)", on("clothingRestriction"), false);
check("  Cannot Speak trance default OFF", on("tranceCannotSpeak"), false);
check("  Screen Fade ON, Cannot Move ON", [on("tranceScreenFade"), on("tranceCannotMove")], [true, true]);
check("  asked first", storage.getDefaultStance(), "prompt");
check("  sink deeper stops at Yielding", storage.getDeepestTier(), "yielding");
check("  depths at their defaults", storage.getDepthOverride("movementRestriction"), undefined);
check("  toy mode off", storage.getToyMode(), false);

// Balanced.
reset();
wizard.applyPreset("balanced");
check(
	"balanced: the listed grants, triggers included",
	onList(ALL_GRANTS),
	["movementRestriction", "clothingRestriction", "postureControl", "speechRestriction", "selfTouchControl", "arousalControl", "undressControl", "triggerControl"],
);
check("  NOT touch others, made to speak, sight, hearing, carry-forward, illusion",
	onList(["compelTouchOthers", "forcedSpeech", "sightControl", "hearingControl", "carryForward", "illusionControl"]), []);
check("  trance can silence (factory default)", on("tranceCannotSpeak"), true);
check("  sink deeper stops at Deep, as planting a trigger needs", storage.getDeepestTier(), "deep");
check("  triggers from owner, lovers and whitelist", storage.getTriggerScope(), "whitelist");
check("  no lifespan cap (DW, §5.1)", storage.getTriggerLifespan(), 0);
check("  drop triggers off", storage.getDropMode(), "off");
check("  trigger fade at its default", storage.getTriggerDecayRate(), "never");
check("  lasting effects for owner, lovers and friends", storage.getLastingFor(), "friends");

// Extreme's settings (applyPreset only — the lock is confirmExtreme's).
reset();
wizard.applyPreset("extreme");
check("extreme: every grant on", onList(ALL_GRANTS), ALL_GRANTS);
check("  every depth gate at 20 (DW)", depth.DEPTH_GATES.every((g) => storage.getDepthOverride(g.key) === 20), true);
check("  sink deeper stops at Blank", storage.getDeepestTier(), "blank");
check("  lasting effects for everyone but the blacklist", storage.getLastingFor(), "notblack");
check("  agrees without asking", storage.getDefaultStance(), "agree");
check("  toy mode on, for everyone except the blacklist (DW, 2026-11-05)", [storage.getToyMode(), storage.getToyScope()], [true, "notblack"]);
check("  drop triggers unlimited", storage.getDropMode(), "unlimited");
check("  away: keep my answer", storage.getAwayStance(), "keep");
check("  triggers from everyone but the blacklist", storage.getTriggerScope(), "notblack");
check("  triggers fade very slowly (DW, deliberate)", storage.getTriggerDecayRate(), "veryslow");
check("  Clothes Look Unchanged ON (DW, 2026-11-05, replacing job2.md's OFF)", on("tranceClothingFreeze"), true);
check("  Silence OOC stays OFF", on("blockOOC"), false);
check("  applying the settings alone starts NO lock", storage.getExtremeLock(), null);

// Confirming the warning: the settings AND the first-week lock.
reset();
const t0 = Date.UTC(2026, 9, 2, 12);
wizard.confirmExtreme(t0);
const lock = storage.getExtremeLock();
check("confirm: settings applied", on("compelTouchOthers"), true);
check("confirm: a 7-day trial lock", [lock?.stage, lock && (lock.until - t0) / DAY], ["trial", 7]);
check("confirm: the settings are locked", extreme.extremeLocked(), true);

// A template replaces what the last one set: Light after Extreme leaves nothing of Extreme behind.
storage.clearExtremeLock();
wizard.applyPreset("light");
check("light after extreme: depth overrides cleared", storage.getDepthOverride("triggerControl"), undefined);
check("  lasting effects back to owner, lovers and friends", storage.getLastingFor(), "friends");
check("  toy mode off, back to asking", [storage.getToyMode(), storage.getDefaultStance()], [false, "prompt"]);
check("  trigger scope and fade back to defaults", [storage.getTriggerScope(), storage.getTriggerDecayRate()], ["hypnotist", "never"]);
check("  settings lock off again", on("lockedWhileHypnotized"), false);

// The player's own preferences are not a template's business.
reset();
storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
for (const k of ["showTriggerWords", "releaseOnDisconnect", "selfTrigger", "strictTriggerMatch"]) storage.setFeature(k, true);
wizard.applyPreset("balanced");
check("preferences survive a template", ["showTriggerWords", "releaseOnDisconnect", "selfTrigger", "strictTriggerMatch"].every(on), true);

// --- DW: nobody who chose the OLD Extreme is put in the new lock ---------------------------
// v0.97/v0.98 Extreme stored only its settings (every gate Drifting, every permission on) and
// starterState "done" — never which preset it was. Loading such a profile must not lock anything.
// Failure looks like: getExtremeLock() returning anything, or settings reading as locked.
{
	const lz = (await import("lz-string")).default;
	const old = {
		version: "0.98.3", trust: [], experience: 0, starterState: "done", chemicalScope: "arousal",
		relationshipOverride: {}, chemicalReach: { illusionControl: true, triggerControl: true }, deepestTier: "blank",
		features: Object.fromEntries(["hypnoEnabled", ...ALL_GRANTS].map((k) => [k, true])),
		depthGates: Object.fromEntries(depth.DEPTH_GATES.map((g) => [g.key, "drifting"])),
	};
	storage.importSettings(lz.compressToBase64(JSON.stringify(old)));
	check("old Extreme profile: no lock", storage.getExtremeLock(), null);
	check("old Extreme profile: settings not locked", extreme.extremeLocked(), false);
	check("old Extreme profile: its settings kept", [on("compelTouchOthers"), storage.getDepthOverride("triggerControl")], [true, 0]);
}

// --- the questions (v1.61.0) ---------------------------------------------------------------------
check("the questions, in order", wizard.QUESTIONS.map((q) => q.key), ["role", "induction", "body", "touch", "senses", "lasting", "who", "trance", "easier"]);
const cfgFor = (a, keep) => wizard.wizardConfig(a, keep);
const none = { ...wizard.freshAnswers(), role: ["subject"], induction: ["ask"], easier: ["arousal"] };
const ALL = Object.fromEntries(wizard.QUESTIONS.map((q) => [q.key, q.many ? q.options.map((o) => o.value) : [q.options.at(-1).value]]));

check("hypnotist = the Hypnotist only template", cfgFor({ role: ["hypnotist"] }), wizard.PRESETS[0].config);
check("  and asks nothing more", wizard.shownQuestions({ role: ["hypnotist"] }).length, 1);
check("who is skipped when nothing lasting is ticked", [none, { ...none, lasting: ["carry"] }].map((a) => wizard.shownQuestions(a).some((q) => q.key === "who")), [false, true]);

// Nothing ticked is nothing allowed. Failure: a question grants something she did not tick.
reset();
wizard.applySetup(cfgFor(none));
check("none ticked: hypnosis on, nothing allowed", [on("hypnoEnabled"), onList(ALL_GRANTS)], [true, []]);
check("  a trance as it comes: still and silent", [on("tranceCannotMove"), on("tranceCannotSpeak"), on("tranceNoOneMoves")], [true, true, false]);
check("  sink deeper: Yielding", storage.getDeepestTier(), "yielding");

// Each tick gives its own boxes and no others.
for (const q of wizard.QUESTIONS.filter((x) => x.many && x.key !== "trance")) {
	for (const o of q.options) {
		const cfg = cfgFor({ ...none, [q.key]: [...(o.needs ? [o.needs] : []), o.value], who: ["owner"] });
		const want = [...(q.options.find((x) => x.value === o.needs)?.on ?? []), ...(o.on ?? [])];
		check(`"${o.label}": only its own`, cfg.features.filter((k) => !k.startsWith("trance")).sort(), want.sort());
		// The old wizard allowed triggers, then stopped her short of the depth planting one needs.
		const deepest = { yielding: 39, entranced: 59, deep: 79, blank: 100 }[cfg.choices.deepestTier];
		check(`  and "sink deeper" reaches it`, depth.DEPTH_GATES.every((g) => !want.includes(g.key) || g.depth <= deepest), true);
	}
}
check("one that needs another does nothing alone", [cfgFor({ ...none, touch: ["others"] }).features.includes("compelTouchOthers"), cfgFor({ ...none, lasting: ["drop"] }).choices.dropTriggers], [false, "off"]);
// A permission nobody can reach from the questions. Failure: a new one is added and forgotten here.
check("every permission is on some answer", storage.TOGGLES.filter((x) => (x.heading || x.lasting) && !wizard.QUESTIONS.some((q) => q.options.some((o) => o.on?.includes(x.key)))).map((x) => x.key), []);

// Failure: "almost anyone" let almost anyone FIRE triggers, and only her friends plant them.
reset();
wizard.applySetup(cfgFor({ ...none, lasting: ["triggers"], who: ["notblack"] }));
check("who: the same people plant and fire", [storage.getLastingFor(), storage.getTriggerScope()], ["notblack", "notblack"]);
check("trusted: toy mode for owner and lovers, asks others", ((c) => [c.toyMode, c.toyScope, c.defaultStance, c.awayStance])(cfgFor({ ...none, induction: ["trusted"] }).choices), ["on", "lovers", "prompt", "refuse"]);
check("submit: agrees, also away", ((c) => [c.toyMode, c.defaultStance, c.awayStance])(cfgFor({ ...none, induction: ["submit"] }).choices), ["on", "agree", "keep"]);
check("questions never set every depth", cfgFor(ALL).allDepths, undefined);

// --- running it again ---
// The answers start from what she has, and applying them untouched changes nothing.
for (const [name, a] of [["nothing", none], ["everything", ALL], ["some", { ...none, body: ["hold", "stay"], lasting: ["illusions"], who: ["lovers"], easier: ["both"] }]]) {
	reset();
	wizard.applySetup(cfgFor(a));
	const was = storage.exportSettings();
	wizard.applySetup(cfgFor(wizard.currentAnswers(), true));
	check(`again, untouched (${name}): nothing changes`, storage.exportSettings() === was, true);
}
// What the questions do not ask about stays. Failure: her own depths and limits go back to standard.
reset();
wizard.applySetup(cfgFor({ ...none, body: ["hold"] }));
storage.setDepthOverride("movementRestriction", 70);
storage.setChoice("triggerProbe", "no");
storage.setChoice("deepestTier", "never");
wizard.applySetup(cfgFor(wizard.currentAnswers(), true));
check("again: her own depth, choice and Never deeper stay", [storage.getDepthOverride("movementRestriction"), storage.getChoice("triggerProbe"), storage.getDeepestTier()], [70, "no", "never"]);
storage.setChoice("deepestTier", "yielding");
check("  sink deeper reaches the depth SHE set", cfgFor(wizard.currentAnswers(), true).choices.deepestTier, "deep");
// Half of an answer is not that answer. Failure: Apply allows more than she had.
storage.setFeature("sightControl", true);
storage.setChoice("toyScope", "everyone");
storage.setChoice("toyMode", "on");
check("again: half an answer is left out", [wizard.currentAnswers().senses, wizard.currentAnswers().induction], [[], undefined]);
// Taking something back here lets go of it at once, as unticking it does.
reset();
wizard.applySetup(cfgFor({ ...none, body: ["stay"] }));
globalThis.ChatRoomData = { Name: "Testing" };
globalThis.CurrentScreen = "ChatRoom";
stay.applyStay("Testing");
check("held in the room", stay.isStayActive(), true);
wizard.applySetup(cfgFor(none, true));
check("  unticked in the setup: let go", stay.isStayActive(), false);

// --- the template blurbs are readable in full (v0.82.3) ------------------------------------------
// The canvas is modelled with a per-character width — 0.46em is Arial-like, 0.6em is monospace —
// and every fillText is recorded. Failure looks like: a line ending in "…", a blurb whose words do
// not all reach the screen, or one spilling into the next row.
{
	let drawn = [];
	let em = 0.46;
	const sizeOf = (font) => Number(/(\d+)px/.exec(font)?.[1] ?? 10);
	globalThis.MainCanvasWidth = 2000;
	globalThis.MainCanvas = {
		font: "10px arial", textAlign: "left", textBaseline: "alphabetic", fillStyle: "",
		save() {}, restore() {},
		measureText(t) { return { width: t.length * sizeOf(this.font) * em }; },
		fillText(t, x, y) { drawn.push({ t, x, y, size: sizeOf(this.font) }); },
	};
	for (const fn of ["DrawText", "DrawRect", "DrawEmptyRect", "DrawButton"]) globalThis[fn] = () => {};

	for (const [label, width] of [["Arial-like", 0.46], ["monospace", 0.6]]) {
		em = width;
		drawn = [];
		wizard.startWizard();
		wizard.drawWizard();
		const text = drawn.map((d) => d.t).join(" ");
		check(`${label}: no blurb line is clipped`, drawn.filter((d) => d.t.endsWith("…")).map((d) => d.t), []);
		for (const p of wizard.PRESETS) {
			check(`${label}: every word of "${p.name}" is drawn`, p.blurb.split(/\s+/).filter((w) => !text.includes(w)), []);
		}
		const blurbLines = drawn.filter((d) => d.x > 400);
		const rows = wizard.PRESETS.map((_, i) => blurbLines.filter((d) => Math.floor((d.y - blurbLines[0].y + 45) / 90) === i));
		check(`${label}: no blurb spills into the next row`, rows.every((r) => r.length && Math.max(...r.map((d) => d.y)) - Math.min(...r.map((d) => d.y)) + r[0].size < 90), true);
		// v1.102.6: Extreme's was the longest, so the riskiest choice had the smallest text.
		const sizes = rows.map((r) => r[0].size);
		check(`${label}: Extreme's is within a step of the others' smallest`, sizes[3] >= Math.min(...sizes.slice(0, 3)) - 2, true);
		check(`${label}: still readable, not shrunk below the floor`, Math.min(...blurbLines.map((d) => d.size)) >= 18, true);
	}
	wizard.cancelWizard();
}

// --- clicking through it -------------------------------------------------------------------------
// Every DrawButton is recorded with its rectangle and disabled flag; a click is MouseIn answering
// true for exactly that rectangle. Failure looks like: a page with no Cancel; Cancel writing
// anything; Next moving on with nothing chosen; Extreme applying or locking before Confirm.
{
	let buttons = [];
	let target = null;
	globalThis.DrawButton = (x, y, w, h, label, color, image, hover, disabled) =>
		buttons.push({ x, y, w, h, label: String(label).replace(/^✓\s+/, ""), color, disabled: !!disabled });
	globalThis.MouseIn = (x, y, w, h) => !!target && target.x === x && target.y === y && target.w === w && target.h === h;
	const draw = () => { buttons = []; wizard.drawWizard(); return buttons.map((b) => b.label); };
	const click = (label) => {
		draw();
		target = buttons.find((b) => b.label === label) ?? null;
		if (!target) throw new Error(`no button "${label}" on this page; saw ${JSON.stringify(buttons.map((b) => b.label))}`);
		wizard.clickWizard();
		target = null;
	};
	const opt = (q, value) => wizard.QUESTIONS[q].options.find((o) => o.value === value).label;
	const answerAll = (a) => {
		click("Answer a few questions instead");
		for (const q of wizard.shownQuestions(a)) {
			for (const v of a[q.key]) if (q.key !== "trance" || !q.start.includes(v)) click(q.options.find((o) => o.value === v).label);
			click("Next");
		}
	};

	// The welcome page has Cancel now (job2.md §1), and on a first run it writes nothing.
	reset();
	check("ui: a fresh install shows the wizard", wizard.shouldShowWizard(), true);
	check("ui: Cancel on the welcome page", draw().includes("Cancel"), true);
	click("Cancel");
	check("ui: Cancel from welcome closes it", wizard.shouldShowWizard(), false);
	check("ui: and applies nothing", [on("hypnoEnabled"), storage.getStarterState()], [false, "done"]);

	// One-click templates apply at once, no confirmation (DW, §5.5).
	reset();
	click("Light / safe");
	check("ui: Light applies on one click", [on("postureControl"), wizard.shouldShowWizard()], [true, false]);
	reset();
	click("Balanced");
	check("ui: Balanced applies on one click", [on("triggerControl"), wizard.shouldShowWizard()], [true, false]);

	// Extreme asks first. Cancel there applies NOTHING and locks nothing.
	reset();
	click("Extreme");
	check("ui: Extreme shows its warning", draw().includes("Confirm 1-week lock"), true);
	check("ui: nothing applied yet", [on("compelTouchOthers"), storage.getExtremeLock()], [false, null]);
	click("Cancel");
	check("ui: Cancel on the warning applies nothing", [on("hypnoEnabled"), storage.getExtremeLock()], [false, null]);
	check("ui: and leaves the wizard", wizard.shouldShowWizard(), false);
	// Confirm applies and locks.
	reset();
	click("Extreme");
	click("Confirm 1-week lock");
	check("ui: Confirm applies Extreme", on("compelTouchOthers"), true);
	check("ui: and starts the trial lock", storage.getExtremeLock()?.stage, "trial");
	check("ui: and leaves the wizard", wizard.shouldShowWizard(), false);
	storage.clearExtremeLock();

	// Next waits for an answer.
	reset();
	click("Answer a few questions instead");
	draw();
	check("ui: Next is greyed with nothing chosen", buttons.find((b) => b.label === "Next")?.disabled, true);
	click("Next");
	check("ui: and does not move on", draw().includes(opt(0, "subject")), true);
	// v0.100.1 (DW): Next must LOOK clickable once answered. Failure: the same pale colour either way.
	const nextColor = () => { draw(); return buttons.find((b) => b.label === "Next")?.color; };
	check("ui: Next is dark grey while waiting", nextColor(), "#b8b8b8");
	click(opt(0, "subject"));
	check("ui: Next turns white, like the other buttons, once answered", [nextColor(), buttons.find((b) => b.label === "Next")?.disabled], ["White", false]);

	// Cancel is on every question and the summary, and from the summary still writes nothing.
	const offered = [];
	click(opt(0, "subject"));
	for (const q of wizard.QUESTIONS) {
		offered.push(draw().includes("Cancel"));
		if (q.key !== "role" && q.key !== "trance") click(q.options[0].label);
		click("Next");
	}
	offered.push(draw().includes("Apply") && draw().includes("Cancel"));
	check("ui: Cancel on every question and the summary", offered, Array(10).fill(true));
	click("Cancel");
	check("ui: Cancel from the summary writes nothing", [on("compelTouchOthers"), on("hypnoEnabled")], [false, false]);

	// Hypnotist on Q1 goes straight to the summary; Apply writes the template.
	reset();
	click("Answer a few questions instead");
	click(opt(0, "hypnotist"));
	click("Next");
	check("ui: Hypnotist goes straight to the summary", draw().includes("Apply"), true);
	click("Back");
	check("ui: Back from that summary returns to Q1", draw().includes(opt(0, "hypnotist")), true);
	click("Next");
	click("Apply");
	check("ui: Hypnotist applied", [on("hypnoEnabled"), storage.getDefaultStance()], [false, "fight"]);

	// A full path applies exactly what the answers say, and never locks.
	reset();
	answerAll(ALL);
	click("Apply");
	check("ui: full path applied", [on("compelTouchOthers"), on("sightControl"), on("carryForward"), storage.getDefaultStance()], [true, true, true, "agree"]);
	check("ui: questions never lock", storage.getExtremeLock(), null);
	check("ui: settings editable after the questions", extreme.extremeLocked(), false);

	// Ticks: on, off, and what needs another is dead until that one is ticked, and goes with it.
	reset();
	click("Answer a few questions instead");
	click(opt(0, "subject"));
	click("Next");
	click(opt(1, "ask"));
	click("Next");
	click("Next"); // body: none is an answer
	const tick = (v) => opt(3, v);
	const color = (v) => { draw(); return buttons.find((b) => b.label === tick(v))?.color; };
	check("ui: a page with nothing ticked can be passed", draw().includes(tick("self")), true);
	click(tick("others"));
	check("ui: touch others is dead without touch", color("others"), "#b8b8b8");
	click(tick("self"));
	click(tick("others"));
	check("ui: and ticks with it", [color("self"), color("others")], ["#dfe9df", "#dfe9df"]);
	click(tick("self"));
	check("ui: unticking the first takes both", [color("self"), color("others")], ["White", "#b8b8b8"]);
	wizard.cancelWizard();

	// A re-run from the Setup button: Cancel leaves existing settings exactly as they were.
	reset();
	wizard.applyPreset("balanced");
	const before = JSON.stringify(storage.getFeatures());
	wizard.startWizard();
	click("Answer a few questions instead");
	click(opt(0, "subject"));
	click("Next");
	click("Cancel");
	check("re-run cancel: permissions unchanged", JSON.stringify(storage.getFeatures()), before);
	check("re-run cancel: the wizard closes", wizard.shouldShowWizard(), false);

	// Cancel must not sit on top of Back or the forward button.
	reset();
	click("Answer a few questions instead");
	click(opt(0, "subject"));
	click("Next");
	draw();
	const [cancel, back, next] = ["Cancel", "Back", "Next"].map((l) => buttons.find((b) => b.label === l));
	const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
	check("ui: Cancel clear of Back and Next", [overlaps(cancel, back), overlaps(cancel, next)], [false, false]);
	wizard.cancelWizard();
}

// --- the summary shows what you allow, in full (v1.16.34, UI lab review F7) ---------------------------
// Failure looked like: "Allowed: poses ...; the cl…" in the smallest text on the screen. Now every
// group is its own line, every line one size, nothing cut, all of it above the nav bar; and Apply
// says in chat that it worked.
{
	let drawn = [];
	let em = 0.46;
	const sizeOf = (font) => Number(/(\d+)px/.exec(font)?.[1] ?? 10);
	globalThis.MainCanvas = {
		font: "10px arial", textAlign: "left", textBaseline: "alphabetic", fillStyle: "",
		save() {}, restore() {},
		measureText(t) { return { width: t.length * sizeOf(this.font) * em }; },
		fillText(t, x, y) { drawn.push({ t, x, y, size: sizeOf(this.font) }); },
	};
	let buttons = [];
	let target = null;
	globalThis.DrawButton = (x, y, w, h, label) => buttons.push({ x, y, w, h, label: String(label).replace(/^✓\s+/, "") });
	globalThis.MouseIn = (x, y, w, h) => !!target && target.x === x && target.y === y && target.w === w && target.h === h;
	const draw = () => { buttons = []; drawn = []; wizard.drawWizard(); return buttons.map((b) => b.label); };
	const click = (label) => {
		draw();
		target = buttons.find((b) => b.label === label);
		if (!target) throw new Error(`no button "${label}"`);
		wizard.clickWizard();
		target = null;
	};
	const said = [];
	globalThis.ChatRoomSendLocal = (t) => said.push(t);

	for (const [label, width] of [["Arial-like", 0.46], ["monospace", 0.6]]) {
		em = width;
		reset();
		wizard.startWizard();
		click("Answer a few questions instead");
		// Everything ticked, the last choice of each: the longest summary there is. Every page must also fit.
		let lowest = -Infinity;
		for (const q of wizard.QUESTIONS) {
			for (const v of ALL[q.key]) {
				const label2 = q.options.find((o) => o.value === v).label;
				const had = wizard.currentAnswers()[q.key]?.includes(v) || q.start?.includes(v);
				if (!q.many || !had) click(label2);
			}
			draw();
			const nav = buttons.find((b) => b.label === "Next").y;
			lowest = Math.max(lowest, ...buttons.filter((b) => b.y < nav).map((b) => b.y + b.h - nav), ...drawn.map((d) => d.y + d.size / 2 - nav));
			click("Next");
		}
		check(`questions (${label}): every page ends above the buttons`, lowest < 0, true);
		draw();
		check(`summary (${label}): on the summary page`, buttons.some((b) => b.label === "Apply"), true);
		const navTop = buttons.find((b) => b.label === "Apply").y;
		const body = drawn; // the title goes through DrawText (stubbed), so this is the body only
		const text = body.map((d) => d.t).join(" ");
		check(`summary (${label}): nothing cut with "…"`, body.filter((d) => d.t.endsWith("…")).map((d) => d.t), []);
		const bullets = body.filter((d) => d.t.startsWith("• "));
		check(`summary (${label}): one line per question after the first, and the depth`, bullets.length, 9);
		for (const w of ["posed", "orgasms", "follow", "illusions", "hearing", "Lasting", "toy", "deeper", "blacklist", "drugs", "Access", "afterward"]) {
			check(`summary (${label}): "${w}" reaches the screen`, text.includes(w), true);
		}
		check(`summary (${label}): every line one size, and readable`, [new Set(body.map((d) => d.size)).size, Math.min(...body.map((d) => d.size)) >= 20], [1, true]);
		check(`summary (${label}): all of it above the buttons`, Math.max(...body.map((d) => d.y)) + body[0].size / 2 < navTop, true);
		const ys = body.map((d) => d.y);
		check(`summary (${label}): no two lines on top of each other`, ys.every((y, i) => i === 0 || y - ys[i - 1] >= body[0].size), true);
		said.length = 0;
		click("Apply");
		check(`summary (${label}): Apply says so in chat`, said.length === 1 && /setup answers were applied/.test(said[0]), true);
	}
	// A one-click template says which one was applied.
	reset();
	said.length = 0;
	click("Balanced");
	check("template: says which setup was applied", said, ["[The Balanced setup was applied. You can change any of it on the tabs.]"]);
	wizard.cancelWizard();
}

console.log(`wizard: ${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
