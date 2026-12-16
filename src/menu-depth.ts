// The settings screen's Depth tab (split from menu.ts, v1.58.0).
import { DEPTH_GATES, MAX_GATE_DEPTH, currentDepth, depthLabel, isChemicalToggleable, requiredDepth, tierLabel, tierOf } from "./depth";
import { log } from "./log";
import {
	BOX_LEFT,
	DROPDOWN_LABEL_SIZE,
	type DropdownRow,
	drawDropdowns,
	dropdownSlot,
	notifyLocal,
	removeControls,
	rowScroll,
	settingsLocked,
	showSelect,
	wholeInView,
} from "./menu-parts";
import { drawLeftTextFit, mouseInScroll, tipButton } from "./panel";
import { isHypnotized } from "./session";
import {
	FeatureToggles,
	SKILL_HONOUR_OFFERED,
	clearDepthOverrides,
	getChemicalReach,
	getFeatures,
	getSkillHonour,
	setChemicalReach,
	setDepthOverride,
	setSkillHonour,
} from "./storage";

// --- Depth tab ------------------------------------------------------------------------
// Each gate is a number 0-99 since v0.98.0 (job.md): a typed box between -5 and +5 steps, with the
// tier it falls in beside it. v1.16.37 (review F8): one scrolling page, not Prev/Next pages; the
// rows, then where you are now with Reset, then one dropdown (a
// hypnotist's skill). The boxes and dropdowns are DOM, so each exists only while its row is wholly
// in view, and goes off the tab with the rest (tabDomIds).
const DEPTH_ROW_HEIGHT = 56;
/** Where a row's controls start: -5, the number box, +5, then the tier name. */
const DEPTH_CTRL_LEFT = BOX_LEFT + 520;
/** Room for the gate name before it reaches the -5 button. Fitted, so a long name shrinks. */
const DEPTH_LABEL_MAX = 520 - 30;
const DEPTH_STEP_WIDTH = 64;
const DEPTH_STEP = 5;
const DEPTH_INPUT_LEFT = DEPTH_CTRL_LEFT + DEPTH_STEP_WIDTH + 8;
const DEPTH_INPUT_WIDTH = 96;
const DEPTH_PLUS_LEFT = DEPTH_INPUT_LEFT + DEPTH_INPUT_WIDTH + 8;
const DEPTH_TIER_TEXT_LEFT = DEPTH_PLUS_LEFT + DEPTH_STEP_WIDTH + 14;
const DEPTH_TIER_TEXT_MAX = 150;
const DEPTH_BUTTON_HEIGHT = 44;
/** The per-row "may arousal reach this" dropdown, on the earned-only rows only. */
const CHEM_LEFT = BOX_LEFT + 940;
const CHEM_WIDTH = 230;
const CHEM_PREFIX = "HypnosisAddonChem-";
const DEPTH_INPUT_PREFIX = "HypnosisAddonDepth-";
const DEPTH_INPUT_IDS = DEPTH_GATES.map((g) => DEPTH_INPUT_PREFIX + g.key);
/** The band under the rows: where you are now, and Reset to defaults. */
const DEPTH_SUMMARY_GAP = 16;
const DEPTH_SUMMARY_HEIGHT = 70;
const DEFAULTS_BUTTON_WIDTH = 240;

/** How much a hypnotist's own practice counts. */
const DEPTH_DROPDOWNS: DropdownRow[] = [
	{
		id: "HypnosisAddonSkillHonour",
		label: "A hypnotist's skill:",
		options: SKILL_HONOUR_OFFERED,
		get: getSkillHonour,
		set: (key) => setSkillHonour(key as Parameters<typeof setSkillHonour>[0]),
		caption: () => "How much their own practice helps them put you under. Never past the earned-only rows.",
	},
];

/** The earned-only rows' "may arousal reach it" choice, as dropdowns. Carry-forward is shown, but
 * cannot be opened: it has no decay clock yet to price the shortcut with. */
function chemDropdowns(): DropdownRow[] {
	return DEPTH_GATES.filter((g) => g.earnedOnly).map((g) => ({
		id: CHEM_PREFIX + g.key,
		label: "",
		options: [{ key: "earned", label: "Earned only" }, { key: "arousal", label: "Arousal ok" }],
		get: () => (isChemicalToggleable(g.key) && getChemicalReach(g.key) ? "arousal" : "earned"),
		set: (key) => {
			if (!isChemicalToggleable(g.key)) return;
			const now = key === "arousal";
			if (now === getChemicalReach(g.key)) return;
			setChemicalReach(g.key, now);
			notifyLocal(now ? `${g.label}: arousal may reach this now — anything seeded this way fades fast.` : `${g.label}: back to trust only.`);
		},
		caption: () => "",
	}));
}

function depthRowsHeight(): number {
	return DEPTH_GATES.length * DEPTH_ROW_HEIGHT;
}

export function depthHeight(): number {
	return depthRowsHeight() + DEPTH_SUMMARY_GAP + DEPTH_SUMMARY_HEIGHT + DEPTH_DROPDOWNS.length * dropdownSlot();
}

export function drawDepthGates(top0: number, width: number): void {
	const locked = settingsLocked();
	const features = getFeatures();
	const tip = (text: string) => (mouseInScroll(rowScroll) ? text : "");
	const chems = new Map(chemDropdowns().map((d) => [d.id, d]));
	DEPTH_GATES.forEach((gate, i) => {
		const top = top0 + i * DEPTH_ROW_HEIGHT;
		// A feature whose permission is off can never happen whatever the tier says, and
		// showing that plainly stops the tier reading as the only thing standing in the way.
		const granted = !!features[gate.key];
		drawLeftTextFit(gate.label, BOX_LEFT, top + DEPTH_BUTTON_HEIGHT / 2, DEPTH_LABEL_MAX, granted ? "Black" : "Gray", DROPDOWN_LABEL_SIZE);
		const need = requiredDepth(gate.key);
		const stepColor = locked ? "#ddd" : granted ? "White" : "#eee";
		tipButton(DEPTH_CTRL_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT, `-${DEPTH_STEP}`, stepColor, "", "", locked || need <= 0);
		if (wholeInView(top, DEPTH_BUTTON_HEIGHT)) drawDepthInput(gate.key, top, need, locked);
		else removeControls([DEPTH_INPUT_PREFIX + gate.key]);
		tipButton(DEPTH_PLUS_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT, `+${DEPTH_STEP}`, stepColor, "", "", locked || need >= MAX_GATE_DEPTH);
		drawLeftTextFit(`[${tierLabel(tierOf(need))}]`, DEPTH_TIER_TEXT_LEFT, top + DEPTH_BUTTON_HEIGHT / 2, DEPTH_TIER_TEXT_MAX, granted ? "Black" : "Gray", DROPDOWN_LABEL_SIZE);
		const chem = chems.get(CHEM_PREFIX + gate.key);
		if (chem) drawChemDropdown(chem, top, locked || !isChemicalToggleable(gate.key));
	});

	// Where they are RIGHT NOW, so the numbers above mean something, beside Reset.
	const summary = top0 + depthRowsHeight() + DEPTH_SUMMARY_GAP;
	tipButton(BOX_LEFT, summary, DEFAULTS_BUTTON_WIDTH, DEPTH_BUTTON_HEIGHT, "Reset to defaults", locked ? "#ddd" : "White", "", tip("Forget every depth you have changed"), locked);
	const here = isHypnotized() ? `You are ${depthLabel(Math.floor(currentDepth()))} right now.` : "You are not under.";
	drawLeftTextFit(here, BOX_LEFT + DEFAULTS_BUTTON_WIDTH + 40, summary + DEPTH_BUTTON_HEIGHT / 2, width - DEFAULTS_BUTTON_WIDTH - 40, "Gray", DROPDOWN_LABEL_SIZE);
	drawDropdowns(DEPTH_DROPDOWNS, summary + DEPTH_SUMMARY_HEIGHT, width);
}

/** One earned-only row's dropdown, right of its tier, only while wholly in view. */
function drawChemDropdown(row: DropdownRow, top: number, locked: boolean): void {
	if (!wholeInView(top, DEPTH_BUTTON_HEIGHT)) return removeControls([row.id]);
	const pick = (key: string) => {
		if (!settingsLocked()) row.set(key);
	};
	showSelect(row.id, row.options, row.get(), pick, locked, CHEM_LEFT, top, CHEM_WIDTH, DEPTH_BUTTON_HEIGHT);
}

/** One row's number box. Commits on blur or Enter, not per keystroke, so typing "45" never saves
 * 4 on the way — the trigger-duration box's rule. Re-synced from storage whenever it is not being
 * typed in, because a step button, an import or a reset changes the number underneath it. */
function drawDepthInput(key: keyof FeatureToggles, top: number, need: number, locked: boolean): void {
	const id = DEPTH_INPUT_PREFIX + key;
	let element = document.getElementById(id) as HTMLInputElement | null;
	if (!element) {
		element = ElementCreateInput(id, "number", String(need), 2);
		element.min = "0";
		element.max = String(MAX_GATE_DEPTH);
		element.inputMode = "numeric";
		element.addEventListener("blur", function (this: HTMLInputElement, event: Event) {
			// The lock is checked again here, not only through `disabled`: a box focused before the
			// session started can still blur after it has.
			if (settingsLocked()) return;
			ElementNumberInputBlur.call(this, event);
			const saved = setDepthOverride(key, Number(this.value));
			this.value = String(saved);
			log(`${key} now needs ${saved}`);
		});
		element.addEventListener("keydown", function (this: HTMLInputElement, event: KeyboardEvent) {
			if (event.key === "Enter") this.blur();
		});
		// No wheel listener of our own: ElementCreateInput (R132) already adds BC's to every number
		// box, and a second one stepped two at a time.
	}
	// defaultValue too: BC's blur handler puts defaultValue back when the box is left empty, and
	// without this it would restore the number the box was CREATED with, not the one saved since.
	if (document.activeElement !== element) element.value = element.defaultValue = String(need);
	element.disabled = locked;
	ElementPosition(id, DEPTH_INPUT_LEFT + DEPTH_INPUT_WIDTH / 2, top + DEPTH_BUTTON_HEIGHT / 2, DEPTH_INPUT_WIDTH, DEPTH_BUTTON_HEIGHT);
}

/** Every DOM control the tab can own. */
export function depthControlIds(): string[] {
	return [...DEPTH_INPUT_IDS, ...[...chemDropdowns(), ...DEPTH_DROPDOWNS].map((d) => d.id)];
}

/** A click inside the Depth list (the scroll area already checked the pointer is in view). */
export function clickDepthGates(top0: number): boolean {
	const summary = top0 + depthRowsHeight() + DEPTH_SUMMARY_GAP;
	const onReset = MouseIn(BOX_LEFT, summary, DEFAULTS_BUTTON_WIDTH, DEPTH_BUTTON_HEIGHT);
	for (let i = 0; i < DEPTH_GATES.length; i++) {
		const top = top0 + i * DEPTH_ROW_HEIGHT;
		const step = MouseIn(DEPTH_CTRL_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT)
			? -DEPTH_STEP
			: MouseIn(DEPTH_PLUS_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT)
				? DEPTH_STEP
				: 0;
		if (!step) continue;
		// Consumed either way: a locked screen cannot be edited by touch.
		if (settingsLocked()) return true;
		const gate = DEPTH_GATES[i];
		const saved = setDepthOverride(gate.key, requiredDepth(gate.key) + step);
		log(`${gate.key} now needs ${saved}`);
		return true;
	}
	if (onReset) {
		if (settingsLocked()) return true;
		clearDepthOverrides();
		notifyLocal("Depth requirements reset to their defaults.");
		return true;
	}
	return false;
}
