// The dropdowns and boxes of the Inductions, Trance Defaults and Triggers tabs, and the same choices as
// a keyholder may set them (split from menu.ts, v1.58.0).
import { DEPTH_GATES, MAX_GATE_DEPTH, requiredDepth, tierLabel, tierOf } from "./depth";
import { getScreenFade } from "./screen-effects";
import { applyTranceEyes, restoreTranceEyes } from "./eyes";
import { log } from "./log";
import {
	ATTEMPT_BUTTON_HEIGHT,
	ATTEMPT_CAPTION_GAP,
	ATTEMPT_CAPTION_HEIGHT,
	BOX_LEFT,
	CAPTION_COLOR,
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
	SETTINGS,
	type Setting,
	type SettingKey,
	clearDepthOverrides,
	getChoice,
	getDepthOverride,
	getFeatures,
	getPulseColor,
	getPulseCustom,
	getScreenEffect,
	getSpiralStrength,
	getTriggerDuration,
	setChoice,
	setDepthOverride,
	setPulseColor,
	setPulseCustom,
	setScreenEffect,
	setTranceEyeColor,
	setTranceEyes,
	setTriggerDuration,
	settingOf,
} from "./storage";
import { decayLifetimeText } from "./trigger-strength";
import { confirmWaysOut, leavesTooFew } from "./ways-out";

/** Her eyes changed while she is under: undo what is there and put the new choice on now. */
function reapplyTranceEyes(): void {
	if (!isHypnotized()) return;
	restoreTranceEyes();
	applyTranceEyes();
}

/** Settings whose change does something at once on her screen, or whose caption needs more than their value.
 * The rest are wholly described in settings.ts. */
const ON_SCREEN: Partial<Record<SettingKey, { set?: (value: string) => void; caption?: (value: string) => string }>> = {
	screenEffect: {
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
	},
	tranceEyes: {
		set: (key) => {
			setTranceEyes(key);
			log(`trance eyes: ${key || "unchanged"}`);
			reapplyTranceEyes();
		},
	},
	tranceEyeColor: {
		set: (key) => {
			setTranceEyeColor(key);
			log(`trance eye colour: ${key || "unchanged"}`);
			reapplyTranceEyes();
		},
	},
	pulseColor: {
		set: (key) => {
			setPulseColor(key);
			pulseHexError = "";
		},
		caption: (v) =>
			!getFeatures().commandPulse && !getSpiralStrength()
				? "The pulse is off and there is no spiral, so this does nothing until you choose one."
				: v === "custom"
					? "Your own colour: type a hex code below, the kind BC's colour picker uses."
					: "The pulse (on the General tab) and the trance spiral, if on. Only you see them.",
	},
	// What the setting COSTS: before v0.62.0 "Very fast" meant three weeks.
	triggerDecay: { caption: (v) => decayLifetimeText(v) },
};

/** Change a setting as her own dropdown does, with what that does on her screen. */
function pickSetting(key: SettingKey, value: string): void {
	if (ON_SCREEN[key]?.set) ON_SCREEN[key].set(value);
	else setChoice(key, value);
}

/** Her own dropdown. Turning the boop wake-up off (v1.80.0) is asked first when it leaves her one way out or none
 * (ways-out.ts); a keyholder's change asks in keyholder.ts instead. */
function pickOwnSetting(key: SettingKey, value: string): void {
	if (key === "boopWake" && leavesTooFew({ boop: value })) {
		void confirmWaysOut({ boop: value }).then((ok) => ok && setChoice(key, value));
		return;
	}
	pickSetting(key, value);
}

function rowOf(x: Setting & { key: SettingKey }): DropdownRow {
	return {
		id: x.id,
		label: `${x.label}:`,
		options: x.options,
		get: () => getChoice(x.key),
		set: (value) => pickOwnSetting(x.key, value),
		caption: () => (ON_SCREEN[x.key]?.caption ?? x.caption)?.(getChoice(x.key)) ?? "",
		lockable: x.lockable,
	};
}

/** A tab's dropdowns, in settings.ts's order. A number is a box to type in, which its tab draws. */
export function dropdownsOf(tab: Setting["tab"]): DropdownRow[] {
	return SETTINGS.filter((x: Setting) => x.tab === tab && !x.range).map(rowOf);
}

/** The pulse colour is drawn after these, with its hex box. */
export const TRANCE_DROPDOWNS: DropdownRow[] = dropdownsOf("Trance Defaults").filter((r) => r.id !== settingOf("pulseColor").id);

export function tranceDropdownsHeight(): number {
	return TRANCE_DROPDOWNS.length * dropdownSlot();
}

/** On the Trance Defaults tab, under the other dropdowns. */
export const PULSE_COLOR_ID = settingOf("pulseColor").id;
const PULSE_COLOR_DROPDOWN: DropdownRow = dropdownsOf("Trance Defaults").find((r) => r.id === PULSE_COLOR_ID)!;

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

/** A setting as a keyholder has it, changed the way she changes it, so what that does at once (the fade
 * coming off, her eyes redone mid-trance) happens as it would for her. */
function remoteSetting(x: Setting & { key: SettingKey }): RemoteChoice {
	const k = x.keyholder || {};
	return {
		key: x.key,
		label: k.label ?? x.label,
		tab: x.tab,
		options: k.options ?? x.options,
		off: k.off,
		moderate: k.moderate,
		range: x.range,
		labelOf: k.read,
		get: () => getChoice(x.key),
		set: (value) => pickSetting(x.key, value),
	};
}

const versionOrder = (a: string, b: string): number => {
	const [x, y] = [a, b].map((v) => v.split(".").map(Number));
	return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** Everything but tick boxes that a keyholder can change. First what v1.16.2 had (the Depth tab's numbers are
 * DEPTH_GATES), then each newer one by its version, so an older keyholder's list is unchanged. */
export function remoteChoices(): RemoteChoice[] {
	const theirs = (SETTINGS as (Setting & { key: SettingKey })[]).filter((x) => x.keyholder);
	const since = (x: Setting) => (x.keyholder && x.keyholder.since) || "";
	const first = theirs.filter((x) => !since(x));
	return [
		...first.filter((x) => x.tab !== "Depth").map(remoteSetting),
		...DEPTH_GATES.map((gate) => ({
			key: `depth:${gate.key}`,
			label: gate.label,
			tab: "Depth",
			options: [],
			range: { min: 0, max: MAX_GATE_DEPTH, steps: [-20, -5, 5, 20] },
			labelOf: (v: string) => `${v} (${tierLabel(tierOf(Number(v)))})`,
			get: () => String(requiredDepth(gate.key)),
			set: (v: string) => void setDepthOverride(gate.key, Number(v)),
		})),
		...first.filter((x) => x.tab === "Depth").map(remoteSetting),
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
		...theirs.filter(since).sort((a, b) => versionOrder(since(a), since(b))).map(remoteSetting),
	];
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
		pulseHexError ? "#a00000" : locked ? "Gray" : CAPTION_COLOR,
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

// Click-to-cycle buttons before, which only went forward (DW: dropdowns). Each says under it what the
// current choice MEANS, as the buttons did.
export const INDUCTION_DROPDOWNS: DropdownRow[] = dropdownsOf("Inductions");

// --- Triggers tab (v1.16.37, review F8): its choices, all dropdowns, scrolling with the tick boxes -----
export const DURATION_ID = settingOf("triggerDuration").id;
const DURATION_WIDTH = 160;

export const TRIGGER_DROPDOWNS: DropdownRow[] = dropdownsOf("Triggers");
/** How many of them go above the minutes box (drawDurationControl): as many as come before it. */
export const ABOVE_DURATION = SETTINGS.filter((x) => x.tab === "Triggers").findIndex((x) => x.key === "triggerDuration");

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
		locked ? "Gray" : CAPTION_COLOR,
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
			const want = Number(this.value);
			const input = this;
			const commit = () => {
				const saved = setTriggerDuration(want);
				input.value = String(saved);
				log(`trigger duration set to ${saved} min`);
			};
			// 0 is "until released" (v1.80.0): asked first when it leaves her one way out or none (ways-out.ts).
			if (want === 0 && leavesTooFew({ duration: 0 })) {
				input.value = String(getTriggerDuration());
				void confirmWaysOut({ duration: 0 }).then((ok) => ok && commit());
				return;
			}
			commit();
		});
		// No wheel listener of our own: ElementCreateInput (R132) already adds BC's, and a second
		// one stepped two at a time.
	}
	if (document.activeElement !== element) element.value = element.defaultValue = String(getTriggerDuration());
	element.disabled = locked;
	const left = BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20;
	ElementPosition(DURATION_ID, left + DURATION_WIDTH / 2, top + ATTEMPT_BUTTON_HEIGHT / 2, DURATION_WIDTH, ATTEMPT_BUTTON_HEIGHT);
}
