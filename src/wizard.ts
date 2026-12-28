// First-run setup: one-click templates (v0.99.0, job2.md), or the questions (rewritten v1.61.0).
//
// Replaces the tabbed settings screen while the subject has not yet been set up (starterState
// "new", i.e. a fresh install or a reset) and whenever they ask to run it again. Every page has a
// Cancel that leaves without changing anything. The templates and the questions fill settings the
// player can then edit on the ordinary tabs — except Extreme, which, once its warning is confirmed,
// starts the progressive lock (extreme.ts) and is the only thing here that locks anything.
//
// The apply core (applySetup / the templates / the answers) is pure with respect to storage, so the
// test suite drives it without a canvas. Only the drawing and click routing touch BC globals.

import { openHardLimits } from "./hard-limits-window";
import {
	SETTINGS,
	TOGGLES,
	type Toggle,
	type ToggleKey,
	type SettingKey,
	clearDepthOverrides,
	getChoice,
	getFeatures,
	getStarterState,
	setChoice,
	setDepthOverride,
	setFeature,
	setStarterState,
	settingOf,
} from "./storage";
import { DEPTH_GATES, requiredDepth, tierOf } from "./depth";
import { extremeWarning, startExtremeTrial } from "./extreme";
import { onToggle } from "./menu-toggle";
import { tellPlayer } from "./notify";
import { safewordIsOff } from "./safeword-off";
import { PANEL_TOP, PANEL_HEIGHT, drawLeftText, drawLeftTextFit, drawLeftTextWrap, drawSmallText, wrapToWidth } from "./panel";

// --- what a setup writes ------------------------------------------------------------------------
export interface SetupConfig {
	hypnoEnabled: boolean;
	/** Tick boxes to turn on. */
	features: ToggleKey[];
	/** Ones to turn off, whatever their standard. Any other a setup covers (permissions.ts `setup`) goes back
	 * to its standard. */
	off?: ToggleKey[];
	/** Leave whatever is not named here as it is, rather than putting it back to its standard. */
	keep?: true;
	/** Every depth gate set to this. Absent: the defaults (no overrides stored), or with `keep` her own. */
	allDepths?: number;
	/** Choices other than their standard, by their key in settings.ts. Every other one a setup covers goes back
	 * to its standard. */
	choices: Partial<Record<SettingKey, string>>;
}

/** Write a whole configuration to storage. The one place templates and the questions converge, so
 * they can never mean different things. Sets `starterState` done at the end — this IS the setup.
 * Anything a setup does not name goes back to its default (job2.md §5.3). */
export function applySetup(cfg: SetupConfig): void {
	const on = new Set(cfg.features);
	const off = new Set(cfg.off);
	// Turning one off here lets go of it at once, as unticking it does.
	const put = (key: ToggleKey, value: boolean) => {
		const was = getFeatures()[key];
		setFeature(key, value);
		if (was && !value) onToggle(key, false);
	};
	// v1.27.0: with her safeword off, a setup can't switch hypnosis off (it is held, safeword-off.ts).
	const held = !cfg.hypnoEnabled && safewordIsOff() && getFeatures().hypnoEnabled;
	put("hypnoEnabled", cfg.hypnoEnabled || held);
	if (held) tellPlayer("Hypnosis stays on: your safeword is off, so it can't be switched off. Only your BC owner or a full keyholder can.");
	for (const t of TOGGLES as (Toggle & { key: ToggleKey })[]) {
		if (on.has(t.key) || off.has(t.key)) put(t.key, on.has(t.key));
		else if (!cfg.keep && t.setup === "standard") put(t.key, !!t.on);
	}

	if (cfg.allDepths !== undefined) for (const gate of DEPTH_GATES) setDepthOverride(gate.key, cfg.allDepths);
	else if (!cfg.keep) clearDepthOverrides();

	for (const x of SETTINGS) {
		const picked = cfg.choices[x.key];
		if (picked !== undefined) setChoice(x.key, picked);
		else if (!cfg.keep && x.setup === "standard") setChoice(x.key, x.standard);
	}

	setStarterState("done");
}

// --- the four templates (job2.md §2, §5) ---------------------------------------------------------
export interface Preset {
	key: string;
	name: string;
	blurb: string;
	config: SetupConfig;
}
export const PRESETS: Preset[] = [
	{
		key: "hypnotist",
		name: "Hypnotist only",
		blurb: "You drive, you are not a subject. Nobody can hypnotize you; you can still hypnotize others.",
		config: { hypnoEnabled: false, features: [], choices: { defaultStance: "fight" } },
	},
	{
		key: "light",
		name: "Light / safe",
		blurb: "Poses and being held still, nothing more. A trance never silences you, and you are always asked first.",
		config: {
			hypnoEnabled: true,
			features: ["movementRestriction", "postureControl"],
			off: ["tranceCannotSpeak"],
			choices: { deepestTier: "yielding" },
		},
	},
	{
		key: "balanced",
		name: "Balanced",
		blurb: "Movement, poses, speech, touch, undressing, arousal and the wardrobe, plus triggers from people close to you. You are always asked first.",
		config: {
			hypnoEnabled: true,
			features: [
				"movementRestriction",
				"postureControl",
				"speechRestriction",
				"selfTouchControl",
				"arousalControl",
				"undressControl",
				"clothingRestriction",
				"triggerControl",
			],
			// Deep, as that is what planting a trigger needs (v1.61.0).
			choices: { triggerScope: "whitelist", deepestTier: "deep" },
		},
	},
	{
		key: "extreme",
		name: "Extreme",
		// Short, so it is drawn as large as the others (v1.102.6). The warning page has the 30 days.
		blurb: "Everything on, no questions asked. Anyone not on your blacklist can put you under. Locks your settings for a week, or longer if you choose.",
		config: {
			hypnoEnabled: true,
			features: [
				"movementRestriction",
				"postureControl",
				"speechRestriction",
				"selfTouchControl",
				"arousalControl",
				"undressControl",
				"clothingRestriction",
				"followControl",
				"stayControl",
				"compelActivity",
				"compelTouchOthers",
				"forcedSpeech",
				"hearingControl",
				"sightControl",
				"anonymousControl",
				"forgetControl",
				"illusionControl",
				"suppressClothing",
				"suppressBondage",
				"suppressActivities",
				"triggerControl",
				"carryForward",
				"lockedWhileHypnotized",
				"tranceClothingFreeze",
			],
			allDepths: 20,
			// The lock keeps every one of these where it is. Yes to finding and taking triggers (DW 2026-11-30)
			// and fractionation on (DW 2026-12-11) are the standard anyway; named, as Extreme means them.
			choices: {
				deepestTier: "blank",
				lastingFor: "notblack",
				arousalStrength: "medium",
				drugStrength: "medium",
				defaultStance: "agree",
				awayStance: "keep",
				toyMode: "on",
				toyScope: "notblack",
				triggerScope: "notblack",
				dropTriggers: "unlimited",
				triggerSetMode: "accept", // DW 2026-11-28
				routineMode: "accept", // as trigger sets
				triggerRemoval: "cant", // DW 2026-11-28
				triggerProbe: "yes",
				triggerClaim: "yes",
				openToOthers: "handover",
				fractionation: "on",
				// DW, 2026-09-29: kept on purpose. The default is "never", so Extreme's triggers DO fade,
				// slowly, unless reinforced (job2.md §5.5).
				triggerDecay: "veryslow",
			},
		},
	},
];

/** Apply a template's settings. Extreme's LOCK is not started here — only by confirming its
 * warning (confirmExtreme), so applying the settings and committing to the lock stay separate. */
export function applyPreset(key: string): boolean {
	const preset = PRESETS.find((p) => p.key === key);
	if (!preset) return false;
	applySetup(preset.config);
	return true;
}

/** The Extreme warning's Confirm: the settings, then the first-week lock. Returns what to tell her. */
export function confirmExtreme(now: number = Date.now()): string {
	applyPreset("extreme");
	return startExtremeTrial(now);
}

// --- the questions (v1.61.0, DW 2026-12-16) ------------------------------------------------------
// Each answer names the tick boxes and choices it stands for. From that come what Apply writes, the answers
// filled in when setup is run again, the depth "sink deeper" needs and the summary. So a new permission joins
// the setup by being named on an answer here, or by being left out on purpose.
export interface WizardOption {
	value: string;
	label: string;
	/** In the summary, after the page's own words. */
	short: string;
	/** Tick boxes it turns on. On a "tick any" page, not ticking it turns them off. */
	on?: ToggleKey[];
	choices?: Partial<Record<SettingKey, string>>;
	/** Greyed until this other answer on the page is ticked. */
	needs?: string;
}
export interface WizardQuestion {
	key: string;
	title: string;
	/** Small print under the answers. */
	note?: string;
	/** Tick any number, none included. Otherwise: pick one, and Next waits for it. */
	many?: true;
	/** Ticked to begin with on a first setup. */
	start?: string[];
	/** Starts its summary line. */
	summary?: string;
	options: WizardOption[];
}
export type Answers = Record<string, string[]>;

const scopeAnswer = (scope: string, label: string, short: string): WizardOption =>
	({ value: scope, label, short, choices: { lastingFor: scope, triggerScope: scope } });

export const QUESTIONS: WizardQuestion[] = [
	{
		key: "role",
		title: "What role do you want in hypnosis scenes?",
		options: [
			{ value: "hypnotist", label: "Hypnotist only: nobody can hypnotize me", short: "" },
			{ value: "subject", label: "Subject, or both", short: "" },
		],
	},
	{
		key: "induction",
		title: "When someone tries to hypnotize you?",
		summary: "When someone tries",
		options: [
			{ value: "ask", label: "Always ask me first", short: "you are always asked first",
				choices: { defaultStance: "prompt", toyMode: "off", awayStance: "refuse" } },
			{ value: "trusted", label: "My owner and lovers put me straight under; ask me about anyone else",
				short: "your owner and lovers put you straight under (toy mode); you are asked about anyone else",
				choices: { defaultStance: "prompt", toyMode: "on", toyScope: "lovers", awayStance: "refuse" } },
			{ value: "submit", label: "I go along with anyone, even while I'm away; my owner and lovers put me straight under",
				short: "you go along with anyone, even while away; your owner and lovers put you straight under (toy mode)",
				choices: { defaultStance: "agree", toyMode: "on", toyScope: "lovers", awayStance: "keep" } },
		],
	},
	{
		key: "body",
		title: "What may they do with your body?",
		many: true,
		summary: "Your body",
		options: [
			{ value: "hold", label: "Hold me still and pose me", short: "held still and posed", on: ["movementRestriction", "postureControl"] },
			{ value: "undress", label: "Undress me, and lock me out of my wardrobe", short: "undressed and locked out of your wardrobe", on: ["undressControl", "clothingRestriction"] },
			{ value: "follow", label: "Make me follow them, even to other rooms", short: "made to follow", on: ["followControl"] },
			{ value: "stay", label: "Keep me from leaving the room", short: "kept in the room", on: ["stayControl"] },
		],
	},
	{
		key: "touch",
		title: "What about touch?",
		many: true,
		summary: "Touch",
		options: [
			{ value: "block", label: "Stop me touching myself or others", short: "stopped from touching yourself or others", on: ["selfTouchControl"] },
			{ value: "self", label: "Make me touch myself", short: "made to touch yourself", on: ["compelActivity"] },
			{ value: "others", label: "Make me touch other people too", short: "made to touch other people", on: ["compelTouchOthers"], needs: "self" },
			{ value: "arousal", label: "Control my arousal and orgasms", short: "arousal and orgasms controlled", on: ["arousalControl"] },
		],
	},
	{
		key: "senses",
		title: "What about your voice and senses?",
		many: true,
		summary: "Voice and senses",
		options: [
			{ value: "silence", label: "Silence me", short: "silenced", on: ["speechRestriction"] },
			{ value: "say", label: "Make me say things", short: "made to say things", on: ["forcedSpeech"] },
			{ value: "limit", label: "Limit what I see and hear", short: "sight and hearing limited", on: ["sightControl", "hearingControl"] },
			{ value: "who", label: "Make me forget who everyone is", short: "forgetting who everyone is", on: ["anonymousControl"] },
			{ value: "forget", label: "Make me forget the trance when I wake", short: "forgetting the trance", on: ["forgetControl"] },
			{ value: "notice", label: "Stop me noticing clothing changes, bondage or touches", short: "not noticing clothing changes, bondage or touches", on: ["suppressClothing", "suppressBondage", "suppressActivities"] },
		],
	},
	{
		key: "lasting",
		title: "May they do things that last, or that fool you?",
		many: true,
		summary: "Lasting, or fooling you",
		options: [
			{ value: "illusions", label: "Show me things that aren't real, like clothes I'm no longer wearing", short: "illusions", on: ["illusionControl"] },
			{ value: "triggers", label: "Plant triggers in me", short: "triggers", on: ["triggerControl"] },
			{ value: "drop", label: "Let those triggers drop me straight back into trance (requires triggers)", short: "triggers that drop you into trance", choices: { dropTriggers: "unlimited" }, needs: "triggers" },
			{ value: "carry", label: "Leave suggestions that stay after I wake", short: "suggestions that stay after you wake", on: ["carryForward"] },
		],
	},
	{
		// Skipped when nothing lasting was ticked: shownQuestions().
		key: "who",
		title: "Who may do those lasting things?",
		note: "The same people can set off your triggers. Your keyholders, and anyone with 65+ trust, can always do lasting things.",
		summary: "Lasting things are for",
		options: [
			scopeAnswer("owner", "Only my owner", "your owner"),
			scopeAnswer("lovers", "My owner and lovers", "your owner and lovers"),
			scopeAnswer("friends", "My owner, lovers and friends", "your owner, lovers and friends"),
			scopeAnswer("whitelist", "Those, and my whitelist", "your owner, lovers, friends and whitelist"),
			scopeAnswer("notblack", "Anyone not on my blacklist", "anyone not on your blacklist"),
		],
	},
	{
		key: "trance",
		title: "What is being in trance like?",
		many: true,
		start: ["still", "silent"],
		summary: "In trance",
		options: [
			{ value: "still", label: "I can't move", short: "you can't move", on: ["tranceCannotMove"] },
			{ value: "silent", label: "I can't speak", short: "you can't speak", on: ["tranceCannotSpeak"] },
			{ value: "nomove", label: "Nobody else can move me either", short: "nobody else can move you", on: ["tranceNoOneMoves"], needs: "still" },
			{ value: "lock", label: "My settings are locked until the session ends", short: "your settings are locked until the session ends", on: ["lockedWhileHypnotized"] },
		],
	},
	{
		key: "easier",
		title: "What makes you easier to hypnotize?",
		summary: "Easier to hypnotize with",
		options: [
			{ value: "none", label: "Neither arousal nor drugs", short: "neither arousal nor drugs", choices: { arousalStrength: "off", drugStrength: "off" } },
			{ value: "arousal", label: "Arousal (the standard)", short: "arousal", choices: { arousalStrength: "medium", drugStrength: "off" } },
			{ value: "both", label: "Arousal and drugs", short: "arousal and drugs", choices: { arousalStrength: "medium", drugStrength: "medium" } },
			{ value: "strong", label: "Arousal and drugs, strongly", short: "arousal and drugs, strongly", choices: { arousalStrength: "high", drugStrength: "high" } },
		],
	},
];

/** Her ticked answers on a page, without one whose `needs` is not ticked. */
function picked(q: WizardQuestion, a: Answers): WizardOption[] {
	const mine = a[q.key] ?? [];
	return q.options.filter((o) => mine.includes(o.value) && (!o.needs || mine.includes(o.needs)));
}

/** The pages these answers lead through. */
export function shownQuestions(a: Answers): WizardQuestion[] {
	if (a.role?.includes("hypnotist")) return QUESTIONS.slice(0, 1);
	return QUESTIONS.filter((q) => q.key !== "who" || !!a.lasting?.length);
}

/** Build a SetupConfig from the answers. "Hypnotist only" is the template itself. `keep`: she had been set
 * up before, so whatever the questions do not ask about stays as it is. */
export function wizardConfig(a: Answers, keep = false): SetupConfig {
	if (a.role?.includes("hypnotist")) return PRESETS[0].config;
	const on = new Set<ToggleKey>();
	const off = new Set<ToggleKey>();
	const cfg: SetupConfig = { hypnoEnabled: true, features: [], choices: {}, ...(keep ? { keep } : {}) };
	for (const q of shownQuestions(a)) {
		// Everything the page could have set goes to its standard, or off, unless an answer says otherwise.
		for (const o of q.options) {
			for (const k of o.on ?? []) off.add(k);
			for (const k of Object.keys(o.choices ?? {}) as SettingKey[]) cfg.choices[k] = settingOf(k).standard;
		}
		for (const o of picked(q, a)) {
			for (const k of o.on ?? []) on.add(k);
			Object.assign(cfg.choices, o.choices);
		}
	}
	cfg.features = [...on];
	cfg.off = [...off].filter((k) => !on.has(k));
	// "Sink deeper" goes as far as the deepest thing she allowed needs, and no further. Her own "never" stands.
	const needed = DEPTH_GATES.filter((g) => on.has(g.key)).map((g) => (keep ? requiredDepth(g.key) : g.depth));
	cfg.choices.deepestTier = keep && getChoice("deepestTier") === "never" ? "never" : tierOf(Math.max(20, ...needed));
	return cfg;
}

/** The answers her settings amount to now, for running setup again. An answer is filled in only where it is
 * wholly true: half of one is left out, so that Apply never allows more than she had. */
export function currentAnswers(): Answers {
	const f = getFeatures();
	const a: Answers = {};
	if (f.hypnoEnabled) a.role = ["subject"];
	for (const q of QUESTIONS.slice(1)) {
		const keys = new Set(q.options.flatMap((o) => Object.keys(o.choices ?? {}) as SettingKey[]));
		const fits = q.options.filter((o) =>
			(o.on ?? []).every((k) => f[k]) &&
			(q.many ? Object.keys(o.choices ?? {}) as SettingKey[] : [...keys]).every((k) => getChoice(k) === (o.choices?.[k] ?? settingOf(k).standard)),
		);
		if (q.many || fits.length) a[q.key] = fits.map((o) => o.value);
	}
	return a;
}

/** What a first setup begins with: nothing allowed, and a trance as it comes. */
export function freshAnswers(): Answers {
	return Object.fromEntries(QUESTIONS.filter((q) => q.many).map((q) => [q.key, q.start ?? []]));
}

// --- screen state --------------------------------------------------------------------------------
// stage: "welcome" | "extreme" (its warning) | a question's key | "summary". `forced` re-runs
// it from the settings screen even after setup is done.
type Stage = string;
let forced = false;
let stage: Stage = "welcome";
let answers: Answers = {};
/** She has been set up before: the questions start from her settings, and leave the rest alone. */
const again = () => getStarterState() !== "new";

export function shouldShowWizard(): boolean {
	return forced || getStarterState() === "new";
}
export function startWizard(): void {
	forced = true;
	stage = "welcome";
	answers = {};
}
function finish(): void {
	forced = false;
	stage = "welcome";
	answers = {};
}

/** Leave the wizard from any page without applying anything (job2.md §1).
 *
 * On a first run this marks setup done, as Skip does: otherwise shouldShowWizard() would still be
 * true and Cancel would land straight back on the welcome page, which is not an exit. The Setup
 * button on the settings screen runs it again. On a re-run the settings are exactly as they were. */
export function cancelWizard(): void {
	if (getStarterState() === "new") setStarterState("done");
	finish();
}

// --- geometry ------------------------------------------------------------------------------------
const WZ_LEFT = 260;
const WZ_WIDTH = 1480;
const WZ_TOP = PANEL_TOP;
const WZ_HEIGHT = PANEL_HEIGHT;
const CONTENT_X = WZ_LEFT + 40;
const CONTENT_MAX = WZ_WIDTH - 80;
const OPT_TOP = WZ_TOP + 150;
const OPT_HEIGHT = 60;
const OPT_GAP = 14;
const OPT_WIDTH = WZ_WIDTH - 80;
const NAV_TOP = WZ_TOP + WZ_HEIGHT - 76;
const NAV_HEIGHT = 56;
const NAV_FORWARD_WIDTH = 200;
/** The forward button while a question has no answer yet. */
const FORWARD_WAITING = "#b8b8b8";
const NAV_FORWARD_LEFT = WZ_LEFT + WZ_WIDTH - 40 - NAV_FORWARD_WIDTH;
/** Extreme's Confirm is wider: its label is a commitment and must be read whole. */
const CONFIRM_WIDTH = 340;
const CONFIRM_LEFT = WZ_LEFT + WZ_WIDTH - 40 - CONFIRM_WIDTH;
// Cancel sits beside the forward button rather than at the far left, where Back already is, so
// the one-way-out button is never where a player reaches for "previous question".
const NAV_CANCEL_WIDTH = 200;
const NAV_CANCEL_LEFT = NAV_FORWARD_LEFT - 20 - NAV_CANCEL_WIDTH;
const CONFIRM_CANCEL_LEFT = CONFIRM_LEFT - 20 - NAV_CANCEL_WIDTH;
const PRESET_ROW = 90;
const PRESET_TOP = WZ_TOP + 150;
const PRESET_BUTTON_WIDTH = 360;
const PRESET_BUTTON_HEIGHT = 64;
const QUESTIONS_BUTTON_WIDTH = 500;
const SKIP_BUTTON_WIDTH = 440;

function optionTop(i: number): number {
	return OPT_TOP + i * (OPT_HEIGHT + OPT_GAP);
}
function bottomRowTop(): number {
	return PRESET_TOP + PRESETS.length * PRESET_ROW + 14;
}

export function drawWizard(): void {
	DrawText("Erotic Chat Hypnosis Suite (ECHS) — setup", MainCanvasWidth / 2, WZ_TOP - 40, "Black");
	DrawRect(WZ_LEFT, WZ_TOP, WZ_WIDTH, WZ_HEIGHT, "White");
	DrawEmptyRect(WZ_LEFT, WZ_TOP, WZ_WIDTH, WZ_HEIGHT, "Black", 3);

	if (stage === "welcome") return drawWelcome();
	if (stage === "extreme") return drawExtremeWarning();
	if (stage === "summary") return drawSummary();

	const shown = shownQuestions(answers);
	const q = question();
	const mine = answers[q.key] ?? [];
	drawLeftText(q.title, CONTENT_X, WZ_TOP + 70, "Black");
	drawLeftText(q.many ? "Tick all that apply, or none." : "Choose one.", CONTENT_X, WZ_TOP + 110, "Gray");
	q.options.forEach((opt, i) => {
		const on = mine.includes(opt.value);
		const waiting = !!opt.needs && !mine.includes(opt.needs);
		DrawButton(CONTENT_X, optionTop(i), OPT_WIDTH, OPT_HEIGHT, `${on ? "✓  " : ""}${opt.label}`, waiting ? FORWARD_WAITING : on ? "#dfe9df" : "White", "", "", waiting);
	});
	if (q.note) drawLeftTextWrap(q.note, CONTENT_X, optionTop(q.options.length) + 30, CONTENT_MAX, 60, "Gray");
	// Next waits for an answer: a question with nothing chosen has no honest default. Ticking none is one.
	drawNav(q !== shown[0], "Next", !q.many && !mine.length);
	// Centred in the nav bar, clear of the Back button on the left and Next on the right.
	DrawText(`${shown.indexOf(q) + 1} of ${shown.length}`, WZ_LEFT + WZ_WIDTH / 2, NAV_TOP + NAV_HEIGHT / 2, "Gray");
}

function question(): WizardQuestion {
	return QUESTIONS.find((q) => q.key === stage)!;
}

function drawWelcome(): void {
	drawLeftText("Welcome. Nothing works until you set some of it up.", CONTENT_X, WZ_TOP + 66, "Black");
	drawLeftTextFit("Pick a starting point, or answer a few questions. You can change any of it afterward.",
		CONTENT_X, WZ_TOP + 104, CONTENT_MAX, "Gray");
	PRESETS.forEach((p, i) => {
		const top = PRESET_TOP + i * PRESET_ROW;
		DrawButton(CONTENT_X, top, PRESET_BUTTON_WIDTH, PRESET_BUTTON_HEIGHT, p.name, p.key === "extreme" ? "#ffe0e0" : "White", "", "");
		// Wrapped, not shrunk-then-clipped: see drawLeftTextWrap. 84 of the row's 90 so two
		// neighbouring blurbs never touch.
		drawLeftTextWrap(p.blurb, CONTENT_X + 384, top + 32, CONTENT_MAX - 400, 84, "#333");
	});
	const bottom = bottomRowTop();
	DrawButton(CONTENT_X, bottom, QUESTIONS_BUTTON_WIDTH, 60, "Answer a few questions instead", "#e8e8ff", "", "");
	DrawButton(CONTENT_X + QUESTIONS_BUTTON_WIDTH + 20, bottom, SKIP_BUTTON_WIDTH, 60, "Skip — I'll set it up myself", "White", "", "");
	drawNav(false, null);
}

function drawExtremeWarning(): void {
	drawLeftText("Extreme — please read before you confirm", CONTENT_X, WZ_TOP + 70, "#a00000");
	let y = WZ_TOP + 140;
	for (const paragraph of extremeWarning()) {
		drawLeftTextWrap(paragraph, CONTENT_X, y, CONTENT_MAX, 100, "#222");
		y += 120;
	}
	DrawButton(CONFIRM_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT, "Cancel", "White", "", "");
	DrawButton(CONFIRM_LEFT, NAV_TOP, CONFIRM_WIDTH, NAV_HEIGHT, "Confirm 1-week lock", "#ffb3b3", "", "");
}

// v1.16.34 (UI lab review F7): every summary line at one size, wrapped, never cut with "…". The
// "Allowed:" list was one line shrunk to the floor and clipped, though it is the part being
// consented to; now each group is its own indented line. Tries 28px, then smaller, until it all
// fits above the nav bar.
const SUMMARY_TOP = WZ_TOP + 120;
const SUMMARY_BOTTOM = NAV_TOP - 16;
const SUMMARY_INDENT = 36;
const SUMMARY_GAP = 10;

function summaryLayout(lines: string[], size: number): { x: number; y: number; text: string; color: string }[] {
	MainCanvas.save();
	MainCanvas.font = typeof CommonGetFont === "function" ? CommonGetFont(size) : `${size}px arial`;
	const pitch = Math.round(size * 1.2);
	const out: { x: number; y: number; text: string; color: string }[] = [];
	let y = SUMMARY_TOP;
	lines.forEach((line, i) => {
		const bullet = line.startsWith("• ");
		const x = CONTENT_X + (bullet ? SUMMARY_INDENT : 0);
		// A non-bullet line after a bullet starts a new block: a little air before it.
		if (i > 0 && !bullet) y += SUMMARY_GAP;
		wrapToWidth(line, CONTENT_MAX - (x - CONTENT_X)).forEach((row, j) => {
			// Wrapped bullet text lines up under the text, not under the dot.
			out.push({ x: x + (bullet && j > 0 ? 22 : 0), y, text: row, color: bullet ? "#222" : "#333" });
			y += pitch;
		});
	});
	MainCanvas.restore();
	return out;
}

function drawSummary(): void {
	drawLeftText("Ready to apply", CONTENT_X, WZ_TOP + 70, "Black");
	const lines = describeAnswers(answers, again());
	let size = 28;
	let rows = summaryLayout(lines, size);
	while (size > 20 && rows[rows.length - 1].y > SUMMARY_BOTTOM - size) rows = summaryLayout(lines, (size -= 2));
	for (const r of rows) drawSmallText(r.text, r.x, r.y, size, r.color);
	drawNav(true, "Apply");
}

/** The summary page's lines: what the answers will set, in words. Exported for the suite. */
export function describeAnswers(a: Answers, keep = false): string[] {
	const cfg = wizardConfig(a, keep);
	if (!cfg.hypnoEnabled) {
		return [
			"Hypnosis off: nobody can hypnotize you. You can still hypnotize others.",
			"You can change every one of these on the tabs afterward.",
		];
	}
	const deepest = settingOf("deepestTier").options.find((o) => o.key === cfg.choices.deepestTier)?.label;
	return [
		...shownQuestions(a)
			.filter((q) => q.summary)
			.map((q) => `• ${q.summary}: ${picked(q, a).map((o) => o.short).join(", ") || (q.key === "trance" ? "nothing special" : "nothing")}.`),
		`• "Sink deeper" stops at: ${deepest}${cfg.choices.deepestTier === "never" ? "" : ", as deep as what you allowed needs"}.`,
		`${keep ? "Anything the questions didn't ask about stays as it is. " : ""}You can change every one of these on the tabs afterward. Keyholders are set up on the Access tab of your ECHS popup.`,
	];
}

/** Back (optional), Cancel (always) and the forward button (when there is one). */
function drawNav(showBack: boolean, forward: string | null, forwardDisabled = false): void {
	if (showBack) DrawButton(CONTENT_X, NAV_TOP, 160, NAV_HEIGHT, "Back", "White", "", "");
	DrawButton(NAV_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT, "Cancel", "White", "", "Leave setup without changing anything");
	if (forward) {
		// White when it can be clicked, like every other live button (and BC turns it cyan on hover);
		// a clearly darker grey while it waits for an answer. The old pale green read as disabled
		// even when it was not (DW, v0.100.1). BC's Disabled flag only stops the hover highlight.
		DrawButton(NAV_FORWARD_LEFT, NAV_TOP, NAV_FORWARD_WIDTH, NAV_HEIGHT, forward, forwardDisabled ? FORWARD_WAITING : "White", "", "", forwardDisabled);
	}
}

// --- clicks --------------------------------------------------------------------------------------
/** Returns true when the click was ours (it always is while the wizard is up — it owns the
 * whole screen). */
export function clickWizard(): boolean {
	if (stage === "extreme") return clickExtremeWarning();
	if (MouseIn(NAV_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT)) {
		cancelWizard();
		return true;
	}
	if (stage === "welcome") return clickWelcome();
	if (stage === "summary") {
		if (navForwardHit()) {
			applySetup(wizardConfig(answers, again()));
			// v1.16.34 (review F7): Apply used to land on the tabs with no word that it worked.
			tellPlayer("Your setup answers were applied. You can change any of it on the tabs.");
			const subject = !answers.role?.includes("hypnotist");
			finish();
			if (subject) openHardLimits({ fromSetup: true });
		} else if (navBackHit()) {
			stage = shownQuestions(answers).slice(-1)[0].key;
		}
		return true;
	}
	const q = question();
	const mine = answers[q.key] ?? [];
	for (let i = 0; i < q.options.length; i++) {
		if (!MouseIn(CONTENT_X, optionTop(i), OPT_WIDTH, OPT_HEIGHT)) continue;
		const { value, needs } = q.options[i];
		if (!q.many) answers[q.key] = [value];
		else if (mine.includes(value)) {
			// What needs it goes with it.
			answers[q.key] = mine.filter((v) => v !== value && q.options.find((o) => o.value === v)?.needs !== value);
		} else if (!needs || mine.includes(needs)) answers[q.key] = [...mine, value];
		return true;
	}
	const shown = shownQuestions(answers);
	const at = shown.indexOf(q);
	if (navForwardHit() && (q.many || mine.length)) stage = shown[at + 1]?.key ?? "summary";
	else if (navBackHit() && at > 0) stage = shown[at - 1].key;
	return true;
}

function clickWelcome(): boolean {
	for (let i = 0; i < PRESETS.length; i++) {
		if (!MouseIn(CONTENT_X, PRESET_TOP + i * PRESET_ROW, PRESET_BUTTON_WIDTH, PRESET_BUTTON_HEIGHT)) continue;
		const key = PRESETS[i].key;
		// Extreme asks first; the other three apply on one click (DW, job2.md §5.5).
		if (key === "extreme") {
			stage = "extreme";
			return true;
		}
		applyPreset(key);
		tellPlayer(`The ${PRESETS[i].name} setup was applied. You can change any of it on the tabs.`);
		finish();
		// v1.50.0 (DW): her hard limits, offered at the end of the setup. Not for hypnotist only.
		if (key !== "hypnotist") openHardLimits({ fromSetup: true });
		return true;
	}
	const bottom = bottomRowTop();
	if (MouseIn(CONTENT_X, bottom, QUESTIONS_BUTTON_WIDTH, 60)) {
		answers = again() ? currentAnswers() : freshAnswers();
		stage = QUESTIONS[0].key;
	} else if (MouseIn(CONTENT_X + QUESTIONS_BUTTON_WIDTH + 20, bottom, SKIP_BUTTON_WIDTH, 60)) {
		// Skip — set nothing, but stop the wizard from reappearing.
		setStarterState("done");
		finish();
	}
	return true;
}

function clickExtremeWarning(): boolean {
	if (MouseIn(CONFIRM_LEFT, NAV_TOP, CONFIRM_WIDTH, NAV_HEIGHT)) {
		tellPlayer(confirmExtreme());
		finish();
		openHardLimits({ fromSetup: true });
	} else if (MouseIn(CONFIRM_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT)) {
		cancelWizard();
	}
	return true;
}

function navForwardHit(): boolean {
	return MouseIn(NAV_FORWARD_LEFT, NAV_TOP, NAV_FORWARD_WIDTH, NAV_HEIGHT);
}
function navBackHit(): boolean {
	return MouseIn(CONTENT_X, NAV_TOP, 160, NAV_HEIGHT);
}
