// The dropdowns and boxes of the Inductions, Trance Defaults and Triggers tabs, and the same choices as
// a keyholder may set them (split from menu.ts, v1.58.0).
import { CHEMICAL_STRENGTHS, DEPTH_GATES, MAX_GATE_DEPTH, requiredDepth, tierLabel, tierOf } from "./depth";
import { getScreenFade } from "./effects";
import { applyTranceEyes, restoreTranceEyes } from "./eyes";
import { log } from "./log";
import {
	ATTEMPT_BUTTON_HEIGHT,
	ATTEMPT_CAPTION_GAP,
	ATTEMPT_CAPTION_HEIGHT,
	BOX_LEFT,
	CAPTION_SIZE,
	DROPDOWN_LABEL_SIZE,
	DROPDOWN_LABEL_WIDTH,
	type DropdownRow,
	drawDropdownRow,
	dropdownSlot,
	removeControls,
	settingsLocked,
	wholeInView,
} from "./menu-parts";
import { onToggle } from "./menu-toggle";
import { tellPlayer } from "./notify";
import { drawLeftTextFit, drawLeftTextWrap } from "./panel";
import { isHypnotized } from "./session";
import {
	ATTEMPT_LIMITS,
	AWAY_STANCES,
	CHAIN_STEP_LIMITS,
	CHAIN_WAIT_LIMITS,
	type ChemicalStrength,
	DECAY_RATES,
	DEEPEST_TIERS,
	DEFAULT_STANCES,
	DROP_MODES,
	type DecayRate,
	type DropMode,
	INDUCTION_TIMES,
	ON_OFF,
	OPEN_TO_OTHERS,
	type OnOff,
	type OpenToOthers,
	PULSE_COLORS,
	REPORT_WITHOUT,
	type ReportWithout,
	SCREEN_EFFECTS,
	SKILL_HONOUR_OFFERED,
	TOY_SCOPES,
	TRANCE_EYES,
	TRANCE_EYE_COLORS,
	TRIGGER_LIFESPANS,
	TRIGGER_PROBES,
	TRIGGER_REMOVALS,
	TRIGGER_SET_MODES,
	TRIGGER_VIEWS,
	type TriggerProbe,
	type TriggerRemoval,
	type TriggerScope,
	type TriggerSetMode,
	type TriggerView,
	clearDepthOverrides,
	getAwayStance,
	getChainStepLimit,
	getChainWaitLimit,
	getChemicalStrength,
	getDecayRate,
	getDeepestTier,
	getDefaultStance,
	getDepthOverride,
	getDropMode,
	getFeatures,
	getFractionation,
	getInductionSeconds,
	getMaxAttempts,
	getOpenToOthers,
	getPulseColor,
	getPulseCustom,
	getReportWithout,
	getScreenEffect,
	getSkillHonour,
	getSpiralStrength,
	getToyMode,
	getToyScope,
	getLastingFor,
	setLastingFor,
	LASTING_SCOPES,
	getTranceEyeColor,
	getTranceEyes,
	getTriggerClaim,
	getTriggerDecayRate,
	getTriggerDuration,
	getTriggerLifespan,
	getTriggerProbe,
	getTriggerRemoval,
	getTriggerScope,
	getTriggerSetMode,
	getTriggerView,
	setAwayStance,
	setChainStepLimit,
	setChainWaitLimit,
	setChemicalStrength,
	setDecayRate,
	setDeepestTier,
	setDefaultStance,
	setDepthOverride,
	setDropMode,
	setFractionation,
	setInductionSeconds,
	setMaxAttempts,
	setOpenToOthers,
	setPulseColor,
	setPulseCustom,
	setReportWithout,
	setScreenEffect,
	setSkillHonour,
	setToyMode,
	setToyScope,
	setTranceEyeColor,
	setTranceEyes,
	setTriggerClaim,
	setTriggerDecayRate,
	setTriggerDuration,
	setTriggerLifespan,
	setTriggerProbe,
	setTriggerRemoval,
	setTriggerScope,
	setTriggerSetMode,
	setTriggerView,
} from "./storage";
import { TRIGGER_SCOPES, decayLifetimeText } from "./triggers";

const SCREEN_EFFECT_ID = "HypnosisAddonScreenEffect";
const TRANCE_EYES_ID = "HypnosisAddonTranceEyes";
const TRANCE_EYE_COLOR_ID = "HypnosisAddonTranceEyeColor";

/** Her eyes changed while she is under: undo what is there and put the new choice on now. */
function reapplyTranceEyes(): void {
	if (!isHypnotized()) return;
	restoreTranceEyes();
	applyTranceEyes();
}

export const TRANCE_DROPDOWNS: DropdownRow[] = [
	{
		id: SCREEN_EFFECT_ID,
		label: "Screen effect:",
		options: SCREEN_EFFECTS,
		get: getScreenEffect,
		set: (key) => {
			const was = getScreenEffect();
			setScreenEffect(key);
			const now = getScreenEffect();
			log(`screen effect: ${was} -> ${now}`);
			// None takes the fade off at once, as unticking Screen Fade did.
			if (now === "none" && was !== "none") onToggle("tranceScreenFade", false);
			// From None mid-trance there is no fade to draw yet (rule 5: say so).
			else if (was === "none" && now !== "none" && getScreenFade() === 0 && isHypnotized())
				tellPlayer("Your screen effect starts with your next trance.");
		},
		caption: () => {
			const e = getScreenEffect();
			if (e === "none") return "Nothing over your screen while you are under.";
			if (e === "fade") return "A soft grey veil over the room while you are under. Only you see it.";
			return "A spiral in your pulse colour turns over the room while you are under. Only you see it.";
		},
	},
	{
		id: TRANCE_EYES_ID,
		label: "Eyes while under:",
		options: TRANCE_EYES,
		get: getTranceEyes,
		set: (key) => {
			setTranceEyes(key);
			log(`trance eyes: ${key || "unchanged"}`);
			reapplyTranceEyes();
		},
		caption: () =>
			getTranceEyes()
				? getTranceEyes() === "Dizzy"
					? "Spiral eyes while you are under, with your eye shadow hidden; both back when you wake. The room sees it."
					: "Your eyes change while you are under, and back when you wake. Everyone in the room sees it."
				: "Your eyes stay as they are while you are under.",
	},
	{
		id: TRANCE_EYE_COLOR_ID,
		label: "Eye colour while under:",
		options: TRANCE_EYE_COLORS,
		get: getTranceEyeColor,
		set: (key) => {
			setTranceEyeColor(key);
			log(`trance eye colour: ${key || "unchanged"}`);
			reapplyTranceEyes();
		},
		caption: () =>
			getTranceEyeColor()
				? "Your real eye colour is saved first and put back when you wake, even after a crash. The room sees it."
				: "Your eye colour stays as it is while you are under.",
	},
];

export function tranceDropdownsHeight(): number {
	return TRANCE_DROPDOWNS.length * dropdownSlot();
}

/** On the Trance Defaults tab, under the other dropdowns. */
export const PULSE_COLOR_ID = "HypnosisAddonPulseColor";
const PULSE_COLOR_DROPDOWN: DropdownRow = {
	id: PULSE_COLOR_ID,
	label: "Pulse colour:",
	options: PULSE_COLORS.map((c) => ({ key: c.key, label: c.label })),
	get: getPulseColor,
	set: (key) => {
		setPulseColor(key);
		pulseHexError = "";
	},
	caption: () =>
		!getFeatures().commandPulse && !getSpiralStrength()
			? "The pulse is off and there is no spiral, so this does nothing until you choose one."
			: getPulseColor() === "custom"
				? "Your own colour: type a hex code below, the kind BC's colour picker uses."
				: "The pulse (on the General tab) and the trance spiral, if on. Only you see them.",
};

/** A choice (not a tick box) a keyholder may set (v1.14.1, DW 2026-11-21): every control on the
 * Inductions tab, and on Trance Defaults the screen effect (the spiral), her eyes, her eye colour and
 * the pulse colour. `off` is the one choice a minimal keyholder may set, the one that switches the
 * thing off; a choice with no off (a number, a colour, who toy mode is for) needs more.
 * `moderate` (v1.16.0, job6.md §1): a moderate keyholder may pick any option, because it shapes the
 * trance rather than opening something new. Without it, only full may pick beyond `off`. */
export type RemoteChoice = {
	key: string;
	label: string;
	tab: string;
	options: { key: string; label: string }[];
	off?: string;
	moderate?: boolean;
	/** A number rather than a list (v1.16.2): any whole number from min to max, offered on the
	 * keyholder's side as step buttons. `options` is then empty. */
	range?: { min: number; max: number; steps: number[] };
	/** How a value reads, when it is not simply one of `options` (a number, or a state no one picks). */
	labelOf?: (value: string) => string;
	get: () => string;
	set: (value: string) => void;
};

/** How a choice's value reads: its own labelOf, else its option's label, else the value itself. */
export function remoteChoiceLabel(c: RemoteChoice, value: string): string {
	return c.labelOf?.(value) ?? c.options.find((o) => o.key === value)?.label ?? value;
}

/** Tabs whose tick boxes a moderate keyholder may switch ON too (v1.16.0, job6.md §1, DW): how the
 * trance is, not what may be done to her. Permissions and Triggers stay off-only below full. */
export const MODERATE_TABS = ["Trance Defaults", "Awareness"];

/** Tabs whose tick boxes only a full keyholder may switch at all, off included (v1.16.37, DW): the
 * General tab, which moved off Trance Defaults. A safety net, and what others see of her. */
export const FULL_ONLY_TABS = ["General"];

/** The choices, through the same setters as her own dropdowns, so their side effects (the fade
 * coming off, her eyes redone mid-trance) happen as they would for her. Custom pulse colour is left
 * out: it needs a hex code typed on her screen. */
export function remoteChoices(): RemoteChoice[] {
	const fromDropdown = (key: string, label: string, id: string, off: string): RemoteChoice => {
		const d = TRANCE_DROPDOWNS.find((x) => x.id === id)!;
		return { key, label, tab: "Trance Defaults", options: d.options, off, moderate: true, get: d.get, set: d.set };
	};
	const inductions = (key: string, label: string, options: { key: string; label: string }[], get: () => string, set: (v: string) => void, off?: string, moderate = false): RemoteChoice =>
		({ key, label, tab: "Inductions", options, off, moderate, get, set });
	return [
		// The Inductions tab, in its screen order.
		inductions("maxAttempts", "Attempts before they must wait", ATTEMPT_LIMITS.map((n) => ({ key: String(n), label: String(n) })), () => String(getMaxAttempts()), (v) => setMaxAttempts(Number(v)), undefined, true),
		inductions("inductionSeconds", "Time to go under (after you answer)", INDUCTION_TIMES.map((n) => ({ key: String(n), label: `${n} seconds` })), () => String(getInductionSeconds()), (v) => setInductionSeconds(Number(v)), undefined, true),
		inductions("defaultStance", "When someone tries to hypnotize me", DEFAULT_STANCES, getDefaultStance, setDefaultStance, "prompt"),
		inductions("awayStance", "When I'm away", AWAY_STANCES, getAwayStance, setAwayStance, "refuse"),
		inductions("toyMode", "Toy mode", [{ key: "off", label: "Off" }, { key: "on", label: "On" }], () => (getToyMode() ? "on" : "off"), (v) => setToyMode(v === "on"), "off"),
		inductions("toyScope", "Toy mode is for", TOY_SCOPES, getToyScope, setToyScope),
		inductions("deepestTier", '"Sink deeper" stops at', DEEPEST_TIERS, getDeepestTier, setDeepestTier, "never", true),
		// Trance Defaults.
		fromDropdown("screenEffect", "Screen effect", SCREEN_EFFECT_ID, "none"),
		fromDropdown("tranceEyes", "Eyes while under", TRANCE_EYES_ID, ""),
		fromDropdown("tranceEyeColor", "Eye colour while under", TRANCE_EYE_COLOR_ID, ""),
		{
			key: "pulseColor",
			label: "Pulse colour",
			tab: "Trance Defaults",
			moderate: true,
			options: PULSE_COLORS.filter((c) => c.key !== "custom").map((c) => ({ key: c.key, label: c.label })),
			get: getPulseColor,
			set: (value) => {
				setPulseColor(value);
				pulseHexError = "";
			},
		},
		// Full keys only from here (v1.16.2, job6.md stage 3, DW): no `off`, no `moderate`. Appended,
		// so a v1.16.1 keyholder, which keeps the first 20, still sees everything it knows.
		...fullOnlyChoices(),
	];
}

/** The Triggers tab's choices, trust fading (on Stats), and the Depth tab. */
function fullOnlyChoices(): RemoteChoice[] {
	const full = (tab: string, key: string, label: string, options: { key: string; label: string }[], get: () => string, set: (v: string) => void): RemoteChoice =>
		({ key, label, tab, options, get, set });
	const depthLabel = (v: string) => `${v} (${tierLabel(tierOf(Number(v)))})`;
	const out: RemoteChoice[] = [
		full("Triggers", "triggerScope", "Who else can fire triggers planted in you", TRIGGER_SCOPES, getTriggerScope, (v) => setTriggerScope(v as TriggerScope)),
		full("Triggers", "triggerLifespan", "Longest a new trigger lasts", TRIGGER_LIFESPANS.map((l) => ({ key: String(l.minutes), label: l.label })), () => String(getTriggerLifespan()), (v) => setTriggerLifespan(Number(v))),
		{
			key: "triggerDuration",
			label: "Minutes a fired trigger lasts (0 = until released)",
			tab: "Triggers",
			options: [],
			range: { min: 0, max: 1440, steps: [-60, -5, 5, 60] },
			labelOf: (v) => (v === "0" ? "until released" : `${v} min`),
			get: () => String(getTriggerDuration()),
			set: (v) => setTriggerDuration(Number(v)),
		},
		full("Triggers", "triggerDecay", "Triggers fade without reinforcement", DECAY_RATES, getTriggerDecayRate, (v) => setTriggerDecayRate(v as DecayRate)),
		full("Triggers", "dropTriggers", "Drop triggers", DROP_MODES, getDropMode, (v) => setDropMode(v as DropMode)),
		full("Triggers", "triggerView", "My triggers list", TRIGGER_VIEWS, getTriggerView, (v) => setTriggerView(v as TriggerView)),
		full("General", "reportWithout", "Played without ECHS, tell", REPORT_WITHOUT, getReportWithout, (v) => setReportWithout(v as ReportWithout)),
		full("Stats", "trustDecay", "Trust fades when you don't see someone", DECAY_RATES, getDecayRate, (v) => setDecayRate(v as DecayRate)),
	];
	for (const gate of DEPTH_GATES) {
		out.push({
			key: `depth:${gate.key}`,
			label: gate.label,
			tab: "Depth",
			options: [],
			range: { min: 0, max: MAX_GATE_DEPTH, steps: [-20, -5, 5, 20] },
			labelOf: depthLabel,
			get: () => String(requiredDepth(gate.key)),
			set: (v) => setDepthOverride(gate.key, Number(v)),
		});
	}
	out.push(
		// The offered rungs only: the last ("skill can beat my resistance") is not on her own button either.
		full("Depth", "skillHonour", "A hypnotist's skill", SKILL_HONOUR_OFFERED, getSkillHonour, setSkillHonour),
		{
			key: "depthDefaults",
			label: "Depth requirements",
			tab: "Depth",
			// Only "defaults" can be picked; "changed" is how it reads once anyone has moved one.
			options: [{ key: "defaults", label: "Reset to defaults" }],
			labelOf: (v) => (v === "defaults" ? "all at their defaults" : "some changed"),
			get: () => (DEPTH_GATES.some((g) => getDepthOverride(g.key) !== undefined) ? "changed" : "defaults"),
			set: () => clearDepthOverrides(),
		},
		// v1.26.0 (DW: keyholders can change it). Last, so an older keyholder's list is unchanged.
		full("Triggers", "triggerSetMode", "Trigger sets", TRIGGER_SET_MODES, getTriggerSetMode, (v) => setTriggerSetMode(v as TriggerSetMode)),
		// v1.29.0 (DW: keyholders can change it). Last, so an older keyholder's list is unchanged.
		full("Triggers", "triggerRemoval", "When I try to remove a trigger", TRIGGER_REMOVALS, getTriggerRemoval, (v) => setTriggerRemoval(v as TriggerRemoval)),
		// v1.30.0 (DW: keyholders can change it). Last, so an older keyholder's list is unchanged.
		full("Triggers", "triggerProbe", "Hypnotists can find my triggers", TRIGGER_PROBES, getTriggerProbe, (v) => setTriggerProbe(v as TriggerProbe)),
		// v1.31.0 (DW: keyholders can change it). Last, so an older keyholder's list is unchanged.
		full("Triggers", "triggerClaim", "Other hypnotists can remove or take my triggers", TRIGGER_PROBES, getTriggerClaim, (v) => setTriggerClaim(v as TriggerProbe)),
		// v1.32.0 (DW: keyholders can change it). Last, so an older keyholder's list is unchanged.
		full("Inductions", "openToOthers", "Others can command me when my hypnotist allows", OPEN_TO_OTHERS, getOpenToOthers, (v) => setOpenToOthers(v as OpenToOthers)),
		// v1.42.0 (DW: keyholders can change it). Last, so an older keyholder's list is unchanged.
		full("Inductions", "fractionation", "Fractionation", ON_OFF, getFractionation, (v) => setFractionation(v as OnOff)),
		// v1.47.0 (job7 decision 9: her owner and full keyholders can change them). Last, so an older keyholder's list is unchanged.
		full("Triggers", "chainSteps", "Later steps in a chain", CHAIN_STEP_LIMITS, getChainStepLimit, setChainStepLimit),
		full("Triggers", "chainWait", "Longest wait between steps", CHAIN_WAIT_LIMITS, getChainWaitLimit, setChainWaitLimit),
		// v1.56.0 (Part A): what "Chemicals count" on the Depth tab was. Last, as above.
		full("Inductions", "arousalStrength", "Arousal makes me easier to hypnotize", CHEMICAL_STRENGTHS, () => getChemicalStrength("arousal"), (v) => setChemicalStrength("arousal", v as ChemicalStrength)),
		full("Inductions", "drugStrength", "Drugs affect my trance", CHEMICAL_STRENGTHS, () => getChemicalStrength("drugs"), (v) => setChemicalStrength("drugs", v as ChemicalStrength)),
		// v1.60.0 (Part D). Last, as above.
		full("Triggers", "lastingFor", "Lasting effects are for", LASTING_SCOPES, getLastingFor, setLastingFor),
	);
	return out;
}

// The hex box under it, only while the colour is Custom (DW, 2026-11-05). Saves as the Depth boxes
// do, when it loses focus or on Enter, and refuses out loud rather than quietly keeping the old colour.
export const PULSE_HEX_ID = "HypnosisAddonPulseHex";
const PULSE_HEX_LABEL_WIDTH = 200;
const PULSE_HEX_WIDTH = 220;
const PULSE_SWATCH_SIZE = 50;
/** Why the last code typed was refused, or empty. */
let pulseHexError = "";

export function removePulseHexInput(): void {
	removeControls([PULSE_HEX_ID]);
}

export function pulseControlsHeight(): number {
	return dropdownSlot() * (getPulseColor() === "custom" ? 2 : 1);
}

export function drawPulseControls(top: number, width: number): void {
	const locked = settingsLocked();
	drawDropdownRow(PULSE_COLOR_DROPDOWN, top, width, locked);
	if (getPulseColor() !== "custom") {
		removePulseHexInput();
		return;
	}
	const at = top + dropdownSlot();
	const inputLeft = BOX_LEFT + PULSE_HEX_LABEL_WIDTH + 20;
	drawLeftTextFit("Colour code:", BOX_LEFT, at + ATTEMPT_BUTTON_HEIGHT / 2, PULSE_HEX_LABEL_WIDTH, locked ? "Gray" : "Black");
	DrawRect(inputLeft + PULSE_HEX_WIDTH + 20, at + (ATTEMPT_BUTTON_HEIGHT - PULSE_SWATCH_SIZE) / 2, PULSE_SWATCH_SIZE, PULSE_SWATCH_SIZE, getPulseCustom());
	drawLeftTextWrap(
		pulseHexError || "For example #FF69B4. Saves when you click away or press Enter.",
		BOX_LEFT,
		at + ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
		width,
		ATTEMPT_CAPTION_HEIGHT,
		pulseHexError ? "#a00000" : locked ? "Gray" : "#555",
		CAPTION_SIZE,
		18,
	);
	// A DOM element, which the scroll area's clip cannot hide. As the toy mode dropdown.
	if (!wholeInView(at, ATTEMPT_BUTTON_HEIGHT)) {
		removePulseHexInput();
		return;
	}
	let element = document.getElementById(PULSE_HEX_ID) as HTMLInputElement | null;
	if (!element) {
		element = ElementCreateInput(PULSE_HEX_ID, "text", getPulseCustom(), 9);
		element.addEventListener("blur", function (this: HTMLInputElement) {
			// Again here, not only through `disabled`: a box focused before a lock began can blur after.
			if (settingsLocked()) return;
			const saved = setPulseCustom(this.value);
			pulseHexError = saved ? "" : `"${this.value.trim().slice(0, 12)}" is not a colour code, so your colour is unchanged. Try one like #FF69B4.`;
			if (saved) {
				this.value = saved;
				log(`pulse colour now ${saved}`);
			}
		});
		element.addEventListener("keydown", function (this: HTMLInputElement, event: KeyboardEvent) {
			if (event.key === "Enter") this.blur();
		});
	}
	// Not while she is typing in it, and not over a refused code she may want to correct.
	if (document.activeElement !== element && !pulseHexError) element.value = getPulseCustom();
	element.disabled = locked;
	ElementPosition(PULSE_HEX_ID, inputLeft + PULSE_HEX_WIDTH / 2, at + ATTEMPT_BUTTON_HEIGHT / 2, PULSE_HEX_WIDTH, ATTEMPT_BUTTON_HEIGHT);
}
const TOY_SCOPE_ID = "HypnosisAddonToyScope";

// Click-to-cycle buttons before, which only went forward (DW: dropdowns). Each says under it what the
// current choice MEANS, as the buttons did.
export const INDUCTION_DROPDOWNS: DropdownRow[] = [
	{
		id: "HypnosisAddonAttempts",
		label: "Attempts before they must wait:",
		options: ATTEMPT_LIMITS.map((n) => ({ key: String(n), label: String(n) })),
		get: () => String(getMaxAttempts()),
		set: (key) => setMaxAttempts(Number(key)),
		// What the setting COSTS: a count on its own does not say what happens when it runs out.
		caption: () => "When they run out, they cannot try you again for ten minutes.",
	},
	{
		// v1.6.0 (DW, 2026-11-08). Before the answers, since they answer or skip part of it.
		id: "HypnosisAddonInductionTime",
		// Renamed v1.16.42 (review F11, DW): it starts after you answer, or after the minute to answer.
		label: "Time to go under (after you answer):",
		options: INDUCTION_TIMES.map((n) => ({ key: String(n), label: `${n} seconds` })),
		get: () => String(getInductionSeconds()),
		set: (key) => setInductionSeconds(Number(key)),
		caption: () =>
			getInductionSeconds() >= 60
				? "Starts once you answer: how long they have before it lands or misses. Toy mode waits it too."
				: "Shorter than the usual minute: less time for their roleplay to count. Toy mode waits it too.",
	},
	{
		id: "HypnosisAddonDefaultStance",
		label: "When someone tries to hypnotize me:",
		options: DEFAULT_STANCES,
		get: getDefaultStance,
		set: (key) => setDefaultStance(key as Parameters<typeof setDefaultStance>[0]),
		caption: () =>
			getDefaultStance() === "prompt"
				? "You choose Agree, Ignore or Fight each time."
				: `No box: you ${getDefaultStance() === "agree" ? "go along with it" : getDefaultStance() === "fight" ? "fight it" : "neither help nor resist"}. They are not told which.`,
	},
	{
		id: "HypnosisAddonAwayStance",
		label: "When I'm away:",
		options: AWAY_STANCES,
		get: getAwayStance,
		set: (key) => setAwayStance(key as Parameters<typeof setAwayStance>[0]),
		caption: () =>
			getAwayStance() === "refuse"
				? "After 10 minutes with no input, the answer above and toy mode turn them away."
				: getAwayStance() === "ignore"
					? "After 10 minutes with no input, you are treated as Ignore, and toy mode is off."
					: "Being away changes nothing: the answer above and toy mode still apply.",
	},
	{
		id: "HypnosisAddonToyMode",
		label: "Toy mode:",
		options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }],
		get: () => (getToyMode() ? "on" : "off"),
		set: (key) => setToyMode(key === "on"),
		caption: () =>
			getToyMode()
				? "No roll: when your time to go under is up, you go under to your \"sink deeper\" limit, triggers too."
				: "Every induction rolls as usual.",
	},
	{
		// v0.97.3: the Triggers tab's choices (DW: "use the same format as the one used on the triggers tab").
		id: TOY_SCOPE_ID,
		label: "Toy mode is for:",
		options: TOY_SCOPES,
		get: getToyScope,
		set: (key) => setToyScope(key as Parameters<typeof setToyScope>[0]),
		caption: () =>
			getToyScope() === "everyone" || getToyScope() === "notblack"
				? "Anyone in the room, strangers too. Read from your BC relationships and lists."
				: "Read from your BC relationships and lists, the same as for triggers.",
	},
	{
		// Moved from the Depth tab (job3.md).
		id: "HypnosisAddonDeepest",
		label: '"Sink deeper" stops at:',
		options: DEEPEST_TIERS,
		get: getDeepestTier,
		set: (key) => setDeepestTier(key as Parameters<typeof setDeepestTier>[0]),
		caption: () =>
			getDeepestTier() === "never"
				? "A hypnotist cannot talk you deeper once you are under."
				: "How far a hypnotist can talk you down mid-trance. Toy mode puts you straight here.",
	},
	{
		// Open to others (v1.32.0, DW; others.ts). No by default; Extreme sets Yes.
		id: "HypnosisAddonOpenToOthers",
		label: "Others can command me when my hypnotist allows:",
		options: OPEN_TO_OTHERS,
		get: getOpenToOthers,
		set: (key) => setOpenToOthers(key as OpenToOthers),
		caption: () =>
			getOpenToOthers() === "handover"
				? "Others can give you suggestions, and you can be handed to someone who then has full control."
				: getOpenToOthers() === "yes"
					? "Your hypnotist can let others give you suggestions, never more. Never anyone you blocked."
					: "Only whoever has you under can command you.",
	},
	{
		// Fractionation (v1.42.0, DW; fractionation.ts, job13.md). On by default; Extreme holds it.
		id: "HypnosisAddonFractionation",
		label: "Fractionation (each quick re-drop takes hold harder):",
		options: ON_OFF,
		get: getFractionation,
		set: (key) => setFractionation(key as OnOff),
		caption: () =>
			getFractionation() === "off"
				? "Going back under soon after waking is like any other time."
				: "Woken and dropped again within 5 minutes, it takes you faster, deeper and harder to fight.",
	},
	{
		// Part A (v1.56.0, job14.md A4): "Chemicals count" was one choice for both, on the Depth tab.
		id: "HypnosisAddonArousalStrength",
		label: "Arousal makes me easier to hypnotize:",
		options: CHEMICAL_STRENGTHS,
		get: () => getChemicalStrength("arousal"),
		set: (key) => setChemicalStrength("arousal", key as ChemicalStrength),
		caption: () =>
			getChemicalStrength("arousal") === "off"
				? "How aroused you are makes no difference to going under."
				: "The more aroused you are, the easier you go under and the deeper you sink.",
	},
	{
		id: "HypnosisAddonDrugStrength",
		label: "Drugs affect my trance:",
		options: CHEMICAL_STRENGTHS,
		get: () => getChemicalStrength("drugs"),
		set: (key) => setChemicalStrength("drugs", key as ChemicalStrength),
		caption: () =>
			getChemicalStrength("drugs") === "off"
				? "Drinks and cigarettes tagged for ECHS do nothing to you."
				: "Drinks and cigarettes tagged for ECHS make you easier, or harder, to put under.",
	},
];

// --- Triggers tab (v1.16.37, review F8): its choices, all dropdowns, scrolling with the tick boxes -----
// Drop triggers: Off / One time / Unlimited (v0.90.0, design.md "Trigger Overhaul", decision 10).
function dropCaption(): string {
	const mode = getDropMode();
	if (mode === "off") return "A trigger cannot drop you straight into trance.";
	if (mode === "once") return "A trigger may drop you into trance once, then it is gone.";
	return "A trigger may drop you into trance each time, until it fades — if its hypnotist asked.";
}

const SCOPE_ID = "HypnosisAddonTriggerScope";
const LIFESPAN_ID = "HypnosisAddonTriggerLifespan";
const TRIGGER_DECAY_ID = "HypnosisAddonTriggerDecay";
export const DURATION_ID = "HypnosisAddonTriggerDuration";
const DURATION_WIDTH = 160;

/** In screen order; the minutes box (drawDurationControl) goes after the third. */
export const TRIGGER_DROPDOWNS: DropdownRow[] = [
	{
		// Part D (v1.60.0, lasting.ts). First: the rest only matter once someone may plant at all.
		id: "HypnosisAddonLastingFor",
		label: "Lasting effects are for:",
		options: LASTING_SCOPES,
		get: getLastingFor,
		set: setLastingFor,
		caption: () => "Illusions, triggers, and suggestions that stay. Keyholders and trust of 65+ always count.",
	},
	{
		id: SCOPE_ID,
		label: "Who else can fire your triggers:",
		options: TRIGGER_SCOPES,
		get: getTriggerScope,
		set: (key) => setTriggerScope(key as TriggerScope),
		caption: () => "Whoever planted a trigger can always fire it. This is who else can.",
	},
	{
		// Applies at planting: a hypnotist asking for longer is clamped to it and told so.
		id: LIFESPAN_ID,
		label: "Longest a new trigger lasts:",
		options: TRIGGER_LIFESPANS.map((l) => ({ key: String(l.minutes), label: l.label })),
		get: () => String(getTriggerLifespan()),
		set: (key) => setTriggerLifespan(Number(key)),
		caption: () => "Someone asking for longer gets this. Lowering it doesn't shorten triggers already planted.",
	},
	{
		// Its own setting, apart from trust fading on Stats: trust is what someone built with you, a
		// trigger is a thing they left inside you.
		id: TRIGGER_DECAY_ID,
		label: "Triggers fade without reinforcement:",
		options: DECAY_RATES,
		get: getTriggerDecayRate,
		set: (key) => setTriggerDecayRate(key as DecayRate),
		// What the setting COSTS: before v0.62.0 "Very fast" meant three weeks.
		caption: () => decayLifetimeText(),
	},
	{
		id: "HypnosisAddonDropMode",
		label: "Drop triggers:",
		options: DROP_MODES,
		get: getDropMode,
		set: (key) => setDropMode(key as DropMode),
		caption: dropCaption,
	},
	{
		// How much of her own triggers she sees (v1.16.30, DW). Under the lock it is read-only like the rest.
		id: "HypnosisAddonTriggerView",
		label: "My triggers list:",
		options: TRIGGER_VIEWS,
		get: getTriggerView,
		set: (key) => setTriggerView(key as TriggerView),
		caption: () =>
			getTriggerView() === "full"
				? "Lists show who planted each trigger, what sets it off and what it does."
				: getTriggerView() === "who"
					? "Lists show only who planted each and how strong it is. Details shows the rest."
					: "Only how many. No Planted tab and no details. The safeword still clears everything.",
	},
	{
		// Her own delay chain limits (v1.47.0, job7 decision 9). They only tighten ECHS's, for everyone.
		id: "HypnosisAddonChainSteps",
		label: "Later steps in a chain:",
		options: CHAIN_STEP_LIMITS,
		get: getChainStepLimit,
		set: setChainStepLimit,
		caption: () =>
			getChainStepLimit() === "max"
				? "Up to 10 later steps from anyone; 25 from your owner or a full keyholder."
				: getChainStepLimit() === "0"
					? "Nobody can add later steps, your owner included. Chains in you keep going."
					: `At most ${getChainStepLimit()} later step${getChainStepLimit() === "1" ? "" : "s"} in a new chain, from anyone, your owner too.`,
	},
	{
		id: "HypnosisAddonChainWait",
		label: "Longest wait between steps:",
		options: CHAIN_WAIT_LIMITS,
		get: getChainWaitLimit,
		set: setChainWaitLimit,
		caption: () =>
			getChainWaitLimit() === "max"
				? "Up to 4 hours between steps; longer from your owner or a full keyholder."
				: `At most ${CHAIN_WAIT_LIMITS.find((m) => m.key === getChainWaitLimit())?.label} between steps of a new chain, from anyone.`,
	},
	{
		// Trigger sets (v1.26.0, DW): a hypnotist planting a saved set in one go. Extreme holds it at Accept.
		id: "HypnosisAddonTriggerSets",
		label: "Trigger sets:",
		options: TRIGGER_SET_MODES,
		get: getTriggerSetMode,
		set: (key) => setTriggerSetMode(key as TriggerSetMode),
		caption: () =>
			getTriggerSetMode() === "ask"
				? "A hypnotist planting a saved set of triggers asks you first. Each trigger still needs your settings."
				: getTriggerSetMode() === "accept"
					? "A saved set of triggers goes in without asking. Each trigger still needs your settings."
					: "Saved sets are refused. Triggers planted one at a time are not affected.",
	},
	{
		// Removing her own triggers (v1.29.0, DW; removal.ts). Extreme sets Can't.
		id: "HypnosisAddonTriggerRemoval",
		label: "When I try to remove a trigger:",
		options: TRIGGER_REMOVALS,
		get: getTriggerRemoval,
		set: (key) => setTriggerRemoval(key as TriggerRemoval),
		caption: () =>
			getTriggerRemoval() === "legacy"
				? "Forget removes it. Not while it holds you, or under Extreme."
				: getTriggerRemoval() === "struggle"
					? "A try may remove it, weaken it, set it off or make it stronger. One try every 30 minutes; strong ones fight back."
					: "You can't remove them. Whoever planted one can, by saying so, and so can a full keyholder.",
	},
	{
		// Trigger discovery (v1.30.0, DW; discovery.ts). Extreme sets Yes.
		id: "HypnosisAddonTriggerProbe",
		label: "Hypnotists can find my triggers:",
		options: TRIGGER_PROBES,
		get: getTriggerProbe,
		set: (key) => setTriggerProbe(key as TriggerProbe),
		caption: () =>
			getTriggerProbe() === "yes"
				? "Whoever has you under can ask what others planted. The deeper you are, the more slips out."
				: "Nobody can search you for what others planted.",
	},
	{
		// Removing or taking over someone else's trigger (v1.31.0, DW; discovery.ts). Extreme sets Yes.
		id: "HypnosisAddonTriggerClaim",
		label: "Other hypnotists can remove or take my triggers:",
		options: TRIGGER_PROBES,
		get: getTriggerClaim,
		set: (key) => setTriggerClaim(key as TriggerProbe),
		caption: () =>
			getTriggerClaim() === "yes"
				? "Whoever has you deep enough can try, by its word. A miss may set it off."
				: "Only whoever planted a trigger, or a full keyholder, can remove it.",
	},
];

/** How long a fired trigger holds before letting go by itself. A number box rather than a dropdown,
 * so any value can be typed; BC's own blur handler clamps it to min/max. Laid out as a dropdown row. */
export function drawDurationControl(top: number, width: number): void {
	const locked = settingsLocked();
	drawLeftTextFit("Minutes a fired trigger lasts:", BOX_LEFT, top + ATTEMPT_BUTTON_HEIGHT / 2, DROPDOWN_LABEL_WIDTH, locked ? "Gray" : "Black", DROPDOWN_LABEL_SIZE);
	drawLeftTextWrap(
		"0 keeps it until it is released, or until the safeword. Up to 1440 (a day).",
		BOX_LEFT,
		top + ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
		width,
		ATTEMPT_CAPTION_HEIGHT,
		locked ? "Gray" : "#555",
		CAPTION_SIZE,
		18,
	);
	// A DOM element, which the scroll area's clip cannot hide: only while wholly in view.
	if (!wholeInView(top, ATTEMPT_BUTTON_HEIGHT)) return removeControls([DURATION_ID]);
	let element = document.getElementById(DURATION_ID) as HTMLInputElement | null;
	if (!element) {
		element = ElementCreateInput(DURATION_ID, "number", String(getTriggerDuration()), 4);
		element.min = "0";
		element.max = "1440";
		element.inputMode = "numeric";
		// Commit on blur, not on every keystroke — otherwise typing "15" saves 1 on the way
		// to 15. ElementNumberInputBlur clamps to min/max first.
		element.addEventListener("blur", function (this: HTMLInputElement, event: Event) {
			ElementNumberInputBlur.call(this, event);
			if (settingsLocked()) return;
			const saved = setTriggerDuration(Number(this.value));
			this.value = String(saved);
			log(`trigger duration set to ${saved} min`);
		});
		// No wheel listener of our own: ElementCreateInput (R132) already adds BC's, and a second
		// one stepped two at a time.
	}
	if (document.activeElement !== element) element.value = element.defaultValue = String(getTriggerDuration());
	element.disabled = locked;
	const left = BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20;
	ElementPosition(DURATION_ID, left + DURATION_WIDTH / 2, top + ATTEMPT_BUTTON_HEIGHT / 2, DURATION_WIDTH, ATTEMPT_BUTTON_HEIGHT);
}
