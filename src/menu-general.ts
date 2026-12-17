// The settings screen's General tab below its tick boxes (split from menu.ts, v1.58.0): its dropdowns,
// the safeword, and Export / Import / Reset.
import { dropdownsOf } from "./menu-choices";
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
	settingsLockRefusal,
} from "./menu-parts";
import { keysLocked, keysLockRefusal } from "./keylock";
import { onToggle } from "./menu-toggle";
import { drawLeftTextFit, drawLeftTextWrap, mouseInScroll, tipButton } from "./panel";
import { offerSafewordOff, safewordIsOff, safewordStatusLine } from "./safeword-off";
import { isSessionLive } from "./session";
import {
	type FeatureToggles,
	exportSettings,
	getFeatures,
	importSettings,
	resetSettings,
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

/** The General tab's choices (v1.16.37; on Trance Defaults before). */
export const GENERAL_DROPDOWNS: DropdownRow[] = dropdownsOf("General");

/** What a refused import says, from the Data tab button and `/echs import` alike, so the two
 * cannot drift apart. Import is the one data action the settings lock covers: it replaces every
 * toggle in one go without ending anything, so an open Import made the lock decorative — paste a
 * blob and every permission the lock was holding still is rewritten mid-session. Export only
 * reads. Reset stays open on purpose: it ends the session before it wipes (Known Bug #4), so it
 * is a way out, not a way round. */
export const IMPORT_LOCKED_MESSAGE = "Import refused: your settings are locked until this session ends.";

/** Why an import is refused now, or null. The button and `/echs import` both ask this. Besides the settings
 * locks (v1.66.4): the keys lock, as a backup replaces who holds her keys; and any session on her, locked
 * settings or not, as a backup would change what she allows under a trance that goes on. */
export function importRefusal(): string | null {
	return (
		settingsLockRefusal(IMPORT_LOCKED_MESSAGE) ??
		(keysLocked() ? `Import refused, as it replaces who holds your keys. ${keysLockRefusal()}` : null) ??
		(isSessionLive() ? "Import refused: a session is on you. Import again once it has ended." : null)
	);
}

/** Import, and let go of whatever the backup no longer allows, as unticking it by hand does. */
export function importBackup(text: string): { ok: boolean; message: string } {
	const before = { ...getFeatures() };
	const result = importSettings(text);
	if (!result.ok) return result;
	const now = getFeatures();
	const off = (Object.keys(before) as (keyof FeatureToggles)[]).filter((k) => before[k] && !now[k]);
	for (const key of off.includes("hypnoEnabled") ? (["hypnoEnabled"] as const) : off) onToggle(key, false);
	return result;
}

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
		const refusal = importRefusal();
		if (refusal) {
			notifyLocal(refusal);
			return;
		}
		navigator.clipboard?.readText().then(
			(text) => {
				// Again here: the clipboard read is async, and a session can start while the
				// browser is still asking.
				const refusedNow = importRefusal();
				if (refusedNow) {
					notifyLocal(refusedNow);
					return;
				}
				const result = importBackup(text);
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
	const refusal = importRefusal();
	DATA_BUTTONS.forEach((name, i) => {
		const isReset = name === "Reset";
		const locked = name === "Import" && refusal !== null;
		tipButton(
			dataButtonLeft(i),
			top,
			DATA_BUTTON_WIDTH,
			DATA_BUTTON_HEIGHT,
			isReset && armed ? "Confirm?" : name,
			isReset ? (armed ? "#ffb3b3" : "#ffe0e0") : locked ? "#ddd" : "White",
			"",
			!mouseInScroll(rowScroll) ? "" : isReset ? "Erases everything — asks once first" : locked ? (settingsLocked() ? lockedTip() : refusal!) : `${name} via clipboard`,
			locked,
		);
	});
}
