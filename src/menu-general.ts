// The settings screen's General tab below its tick boxes (split from menu.ts, v1.58.0): its dropdowns,
// the safeword, hard limits, and Export / Import / Reset.
import { extremeLocked, extremeRefusal } from "./extreme";
import { getHardLimits } from "./hard-limits";
import { openHardLimits } from "./hard-limits-window";
import {
	ATTEMPT_CAPTION_GAP,
	ATTEMPT_CAPTION_HEIGHT,
	BOX_LEFT,
	CAPTION_SIZE,
	DROPDOWN_LABEL_SIZE,
	DROPDOWN_LABEL_WIDTH,
	type DropdownRow,
	lockedTip,
	notifyLocal,
	rowScroll,
	settingsLocked,
} from "./menu-parts";
import { drawLeftTextFit, drawLeftTextWrap, mouseInScroll, tipButton } from "./panel";
import { offerSafewordOff, safewordIsOff, safewordStatusLine } from "./safeword-off";
import {
	ECHS_ICON_SPOTS,
	REPORT_WITHOUT,
	type ReportWithout,
	exportSettings,
	getEchsIconSpot,
	getPopupEnabled,
	getReportWithout,
	importSettings,
	resetSettings,
	setEchsIconSpot,
	setPopupEnabled,
	setReportWithout,
} from "./storage";

// Export / Import / Reset, at the end of the General tab (v1.16.38, DW; on Stats before).
const DATA_BUTTON_WIDTH = 200;
const DATA_BUTTON_HEIGHT = 60;
const DATA_BUTTON_GAP = 20;
const DATA_BUTTONS = ["Export", "Import", "Reset"] as const;

/** Reset is two-click: the first arms it, the second within the window commits. Wiping
 * every stat and toggle shouldn't be one misclick away, and a canvas screen has no
 * confirmation dialog to lean on. */
let resetArmedUntil = 0;
const RESET_ARM_MS = 5000;

function dataButtonLeft(index: number): number {
	return BOX_LEFT + index * (DATA_BUTTON_WIDTH + DATA_BUTTON_GAP);
}

/** The General tab's two choices (v1.16.37; on Trance Defaults before). Neither is held by the
 * settings lock: they are what you see, not what may be done to you. */
export const GENERAL_DROPDOWNS: DropdownRow[] = [
	{
		// Playing without ECHS (v1.20.0, DW): off by default. Held by the settings locks, unlike the two below.
		id: "HypnosisAddonReportWithout",
		label: "Played without ECHS, tell:",
		options: REPORT_WITHOUT,
		get: getReportWithout,
		set: (key) => setReportWithout(key as ReportWithout),
		caption: () =>
			getReportWithout() === "off"
				? "Nobody is told and nothing is kept. Pick someone and ECHS beeps them if you play without it."
				: "If BC shows something changed while ECHS was off, they get a beep. They need you as a friend.",
	},
	{
		// Where other players' ECHS icons are drawn (v1.7.0).
		id: "HypnosisAddonIconSpot",
		label: "ECHS icons over others:",
		options: ECHS_ICON_SPOTS.map((s) => ({ key: s.key, label: s.label })),
		get: getEchsIconSpot,
		set: (key) => setEchsIconSpot(key as Parameters<typeof setEchsIconSpot>[0]),
		caption: () =>
			getEchsIconSpot() === "off"
				? "You see no spiral over anyone. Others still see yours, if the box above is ticked."
				: "A spiral over each player who runs ECHS. If another add-on's icon covers it, move it here.",
		lockable: false,
	},
	{
		// The floating ECHS window in chat rooms (job4.md). On by default.
		id: "HypnosisAddonPopupEnabled",
		label: "ECHS popup in rooms:",
		options: [{ key: "on", label: "On" }, { key: "off", label: "Off" }],
		get: () => (getPopupEnabled() ? "on" : "off"),
		set: (key) => setPopupEnabled(key === "on"),
		caption: () =>
			getPopupEnabled()
				? "A spiral button in chat rooms opens a window listing the commands. Drag either to move it."
				: "No spiral button in rooms. The /echs commands still work as typed.",
		lockable: false,
	},
];

/** What a refused import says, from the Data tab button and `/echs import` alike, so the two
 * cannot drift apart. Import is the one data action the settings lock covers: it replaces every
 * toggle in one go without ending anything, so an open Import made the lock decorative — paste a
 * blob and every permission the lock was holding still is rewritten mid-session. Export only
 * reads. Reset stays open on purpose: it ends the session before it wipes (Known Bug #4), so it
 * is a way out, not a way round. */
export const IMPORT_LOCKED_MESSAGE = "Import refused: your settings are locked until this session ends.";

/** Exported for test/import-lock.mjs, which cannot reach the canvas click handler. */
export function clickDataButton(index: number): void {
	const name = DATA_BUTTONS[index];
	if (name === "Export") {
		const blob = exportSettings();
		// Clipboard first — a 470-character blob is miserable to select out of the chat
		// log. Falls back to printing it, since clipboard access can be refused.
		navigator.clipboard?.writeText(blob).then(
			() => notifyLocal("Settings copied to clipboard. Keep it somewhere safe."),
			() => {
				notifyLocal("Could not reach the clipboard — copy the line below instead:");
				notifyLocal(blob);
			},
		);
		return;
	}
	if (name === "Import") {
		// Refused before the clipboard is read, so a locked click does not raise the browser's
		// clipboard prompt for nothing, and said out loud because the button being grey is easy
		// to miss (rule 5).
		if (settingsLocked()) {
			notifyLocal(extremeLocked() ? extremeRefusal() : IMPORT_LOCKED_MESSAGE);
			return;
		}
		navigator.clipboard?.readText().then(
			(text) => {
				// Again here: the clipboard read is async, and a session can start while the
				// browser is still asking.
				if (settingsLocked()) {
					notifyLocal(extremeLocked() ? extremeRefusal() : IMPORT_LOCKED_MESSAGE);
					return;
				}
				const result = importSettings(text);
				notifyLocal(result.ok ? `Imported: ${result.message}` : `Import failed: ${result.message}`);
			},
			() => notifyLocal("Could not read the clipboard — use /echs import <blob> instead."),
		);
		return;
	}
	if (Date.now() > resetArmedUntil) {
		resetArmedUntil = Date.now() + RESET_ARM_MS;
		notifyLocal("Click Reset again within 5 seconds to erase all trust, experience and settings.");
		return;
	}
	resetArmedUntil = 0;
	notifyLocal(resetSettings());
}

/** "Your safeword" (v1.28.1, DW: "add the safeword to the general tab as well"): whether it is on,
 * and, while it is, the button that turns it off after the same two warnings as /echs safewordoff.
 * While off there is no button: only her owner or a full keyholder turns it back on (safeword-off.ts).
 * Not held by the settings locks, as the command is not. */
const SAFEWORD_BUTTON_WIDTH = 360;
export function safewordBlockHeight(): number {
	return DATA_HEADING_HEIGHT + (safewordIsOff() ? 0 : DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP) + ATTEMPT_CAPTION_HEIGHT + 10;
}

export function drawSafewordBlock(top: number, width: number): void {
	const off = safewordIsOff();
	drawLeftTextFit(off ? "Your safeword: OFF" : "Your safeword: on", BOX_LEFT, top + DATA_HEADING_HEIGHT / 2, DROPDOWN_LABEL_WIDTH + 200, off ? "#a00000" : "Black", DROPDOWN_LABEL_SIZE);
	let y = top + DATA_HEADING_HEIGHT;
	if (!off) {
		tipButton(BOX_LEFT, y, SAFEWORD_BUTTON_WIDTH, DATA_BUTTON_HEIGHT, "Turn my safeword off…", "#ffe0e0", "", !mouseInScroll(rowScroll) ? "" : "Two warnings first. Only your BC owner or a full keyholder can turn it back on.");
		y += DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP;
	}
	drawLeftTextWrap(safewordStatusLine(), BOX_LEFT, y + ATTEMPT_CAPTION_HEIGHT / 2, width, ATTEMPT_CAPTION_HEIGHT, off ? "#a00000" : "#555", CAPTION_SIZE, 18);
}

export function clickSafewordBlock(top: number): boolean {
	if (safewordIsOff()) return false;
	if (!MouseIn(BOX_LEFT, top + DATA_HEADING_HEIGHT, SAFEWORD_BUTTON_WIDTH, DATA_BUTTON_HEIGHT)) return false;
	offerSafewordOff();
	return true;
}

/** "Your hard limits" (v1.50.0, DW): how many, and the button that opens the window. Hers alone: no
 * lock holds it and no keyholder reaches it. */
const LIMITS_BUTTON_WIDTH = 360;
export function limitsBlockHeight(): number {
	return DATA_HEADING_HEIGHT + DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT + 10;
}

export function drawLimitsBlock(top: number, width: number): void {
	const n = getHardLimits().length;
	drawLeftTextFit(`Your hard limits: ${n || "none"}`, BOX_LEFT, top + DATA_HEADING_HEIGHT / 2, DROPDOWN_LABEL_WIDTH + 200, "Black", DROPDOWN_LABEL_SIZE);
	const y = top + DATA_HEADING_HEIGHT;
	tipButton(BOX_LEFT, y, LIMITS_BUTTON_WIDTH, DATA_BUTTON_HEIGHT, "Hard limits…", "#e8dcff", "", !mouseInScroll(rowScroll) ? "" : "Acts you never do, whatever else is set");
	drawLeftTextWrap("Acts nobody can make you do: not your keyholders, your owner or Extreme. Only you change them.", BOX_LEFT, y + DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2, width, ATTEMPT_CAPTION_HEIGHT, "#555", CAPTION_SIZE, 18);
}

export function clickLimitsBlock(top: number): boolean {
	if (!MouseIn(BOX_LEFT, top + DATA_HEADING_HEIGHT, LIMITS_BUTTON_WIDTH, DATA_BUTTON_HEIGHT)) return false;
	openHardLimits();
	return true;
}

/** "Your data": a heading, the three buttons, and what they do. Scrolls with the General tab. */
const DATA_HEADING_HEIGHT = 44;
export function dataBlockHeight(): number {
	return DATA_HEADING_HEIGHT + DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT + 10;
}

export function drawDataBlock(top: number, width: number): void {
	drawLeftTextFit("Your data:", BOX_LEFT, top + DATA_HEADING_HEIGHT / 2, DROPDOWN_LABEL_WIDTH, "Black", DROPDOWN_LABEL_SIZE);
	drawDataButtons(top + DATA_HEADING_HEIGHT);
	drawLeftTextWrap(
		"Export copies your settings to the clipboard; Import puts them back. Reset erases everything.",
		BOX_LEFT,
		top + DATA_HEADING_HEIGHT + DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
		width,
		ATTEMPT_CAPTION_HEIGHT,
		"#555",
		CAPTION_SIZE,
		18,
	);
}

/** A click on one of the three. Not under the settings lock: Export and Reset stay live (Reset is a
 * documented way out of the Extreme lock); Import refuses itself, out loud. */
export function clickDataBlock(top: number): boolean {
	for (let i = 0; i < DATA_BUTTONS.length; i++) {
		if (MouseIn(dataButtonLeft(i), top + DATA_HEADING_HEIGHT, DATA_BUTTON_WIDTH, DATA_BUTTON_HEIGHT)) {
			clickDataButton(i);
			return true;
		}
	}
	return false;
}

function drawDataButtons(top: number): void {
	const armed = Date.now() < resetArmedUntil;
	// Only Import greys out under the lock — see IMPORT_LOCKED_MESSAGE for why the other two
	// stay live.
	const importLocked = settingsLocked();
	DATA_BUTTONS.forEach((name, i) => {
		const isReset = name === "Reset";
		const locked = name === "Import" && importLocked;
		tipButton(
			dataButtonLeft(i),
			top,
			DATA_BUTTON_WIDTH,
			DATA_BUTTON_HEIGHT,
			isReset && armed ? "Confirm?" : name,
			isReset ? (armed ? "#ffb3b3" : "#ffe0e0") : locked ? "#ddd" : "White",
			"",
			!mouseInScroll(rowScroll) ? "" : isReset ? "Erases everything — asks once first" : locked ? lockedTip() : `${name} via clipboard`,
			locked,
		);
	});
}
