// What the settings tabs share (split from menu.ts, v1.58.0): the locks, the one scroll area, the
// dropdown rows, and the paged lists' geometry. Imports no tab and not menu.ts.
import { extremeLocked, extremeRefusal } from "./extreme";
import { keyLockRefusal, keyLocked } from "./keylock";
import { log } from "./log";
import { tellPlayer } from "./notify";
import { CONTENT_LEFT, PANEL_LEFT, PANEL_WIDTH, type ScrollArea, drawLeftText, drawLeftTextFit, drawLeftTextWrap, tipButton } from "./panel";
import { isSessionLive } from "./session";
import { getFeatures } from "./storage";

export const BOX_LEFT = CONTENT_LEFT;
export const ROW_SPACING = 78;

// Prev / Next, for the Planted tab's pages.
export const PAGE_BUTTON_WIDTH = 110;
export const PAGE_BUTTON_HEIGHT = 46;
export const PAGE_PREV_LEFT = BOX_LEFT;
export const PAGE_NEXT_LEFT = BOX_LEFT + 130;

// --- Planted tab: the trigger inspector ------------------------------------------------
// A paged list, one row per trigger: the same summary `/echs triggers` prints (who, how strong,
// whether it is holding you), with Details and Purge. Details replaces the list with that one
// trigger in full, the settings-screen version of `/echs triggers <number>`: one deliberate
// step to see what a trigger does. Purge refuses while the trigger is holding you, exactly as
// `/echs forgettrigger` does; Clear All refuses while anything is, and asks once.
//
// Neither is under the settings lock, on purpose: removing something planted in you is "always
// available, never gated", the principle `/echs forgettrigger` states. What protects a scene is
// the refusal while a trigger holds you, and that applies here in full.
export const PLANTED_ROW_TOP = 295;
const PLANTED_ROW_STEP = 62;
export const PLANTED_ROW_HEIGHT = 48;
export const PLANTED_ROWS_PER_PAGE = 6;
export const PLANTED_BUTTON_WIDTH = 150;
export const PLANTED_PURGE_LEFT = CONTENT_LEFT + 1060;
export const PLANTED_DETAILS_LEFT = PLANTED_PURGE_LEFT - PLANTED_BUTTON_WIDTH - 16;
export const PLANTED_TEXT_MAX = PLANTED_DETAILS_LEFT - CONTENT_LEFT - 20;
const PLANTED_PAGE_TOP = 680;
export const CLEAR_ALL_TOP = 770;
export const CLEAR_ALL_HEIGHT = 60;
/** The detail view's Purge, right of its Back button. */
export const DETAIL_PURGE_LEFT = CONTENT_LEFT + PLANTED_BUTTON_WIDTH + 20;
export const CLEAR_ALL_ARM_MS = 5000;

export function plantedPageCount(count: number): number {
	return Math.max(1, Math.ceil(count / PLANTED_ROWS_PER_PAGE));
}

export function plantedRowTop(slot: number): number {
	return PLANTED_ROW_TOP + slot * PLANTED_ROW_STEP;
}

// --- Permissions tab: the attempt limit ------------------------------------------------
// One row of the settings screen that is not a checkbox: a dropdown with its label (left), and what
// the current choice MEANS written under it. The sizes are the old attempt button's.
export const ATTEMPT_BUTTON_HEIGHT = 44;
/** Two lines at CAPTION_SIZE, so a long caption is not shrunk. */
export const ATTEMPT_CAPTION_HEIGHT = 62;
export const ATTEMPT_CAPTION_GAP = 8;

function attemptControlHeight(): number {
	return ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT;
}

// The dropdowns under the Trance Defaults rows (v1.9.1, v1.10.0). DOM <select>s, shown only while
// wholly in view, as the toy mode dropdown is, and removed off their tab and on every exit.
//
// The screen effect (v1.9.1, DW 2026-11-08): one dropdown for what was the Screen Fade tick box and
// v1.9.0's spiral tick box, which only worked together. None, the grey fade, or the spiral at three
// strengths. Her eyes while under (v1.10.0): BC's own eye expressions, and a colour (eyes.ts).
export interface DropdownRow {
	id: string;
	label: string;
	options: { key: string; label: string }[];
	get: () => string;
	set: (key: string) => void;
	caption: () => string;
	/** False for a preference the settings lock does not hold (where you see spirals, the popup). */
	lockable?: boolean;
}
// v1.16.37 (review F8): every choice on the screen is one of these now, the click-to-cycle buttons
// gone (DW: dropdowns). One label size for all of them; the labels used to shrink to fit, so
// "Screen effect:" was large and "Eye colour while under:" tiny.
export const DROPDOWN_LABEL_WIDTH = 520;
export const DROPDOWN_WIDTH = 630;
export const DROPDOWN_LABEL_SIZE = 28;
/** Every caption under a choice, one size (the lab showed them shrinking to different sizes). */
export const CAPTION_SIZE = 26;
export const CAPTION_COLOR = "#333";
/** One dropdown, its caption and the gap under it. A function: CYCLE_GAP is declared further down. */
export function dropdownSlot(): number {
	return attemptControlHeight() + CYCLE_GAP;
}

export function removeDropdowns(rows: DropdownRow[]): void {
	removeControls(rows.map((r) => r.id));
}

export function drawDropdowns(rows: DropdownRow[], top: number, width: number): void {
	rows.forEach((row, i) => drawDropdownRow(row, top + i * dropdownSlot(), width, row.lockable === false ? false : settingsLocked()));
}

export function drawDropdownRow(row: DropdownRow, top: number, width: number, locked: boolean): void {
	drawLeftTextFit(row.label, BOX_LEFT, top + ATTEMPT_BUTTON_HEIGHT / 2, DROPDOWN_LABEL_WIDTH, locked ? "Gray" : "Black", DROPDOWN_LABEL_SIZE);
	drawLeftTextWrap(
		row.caption(),
		BOX_LEFT,
		top + ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
		width,
		ATTEMPT_CAPTION_HEIGHT,
		locked ? "Gray" : CAPTION_COLOR,
		CAPTION_SIZE,
		18,
	);
	// A DOM element, which the scroll area's clip cannot hide: only while wholly in view.
	if (!wholeInView(top, ATTEMPT_BUTTON_HEIGHT)) return removeControls([row.id]);
	const pick = (key: string, label: string) => {
		// Again here, not only through `disabled`: a lock can begin while it is open.
		if (row.lockable !== false && settingsLocked()) return;
		row.set(key);
		log(`setting now: ${row.label} ${label}`);
	};
	showSelect(row.id, row.options, row.get(), pick, locked, BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20, top, DROPDOWN_WIDTH, ATTEMPT_BUTTON_HEIGHT);
}

// --- Inductions tab (v1.16.37, review F8): seven dropdowns -------------------------------------------
const CYCLE_GAP = 16;

/** Is this band wholly inside the scroll area? A DOM control is shown only then. */
export function wholeInView(top: number, height: number): boolean {
	return top >= rowScroll.top && top + height <= rowScroll.top + rowScroll.height;
}

export function notifyLocal(message: string): void {
	log(message);
	tellPlayer(message);
}

// --- Checkbox rows: one column, scrolling ---------------------------------------------
// History: a tab past six rows used to split into two columns (when Permissions reached eight,
// the Lock row had been drawn below the panel with no sign anything was missing). Two columns
// then filled too, and at thirteen rows Self-Touch Control was drawn under the attempt button
// (v0.85.4). Since v0.86.0 every checkbox tab is one full-width column in a scroll area
// (panel.ts), so a list can grow without re-laying out the screen, and a label never has to
// squeeze into half the panel.
export const ROWS_TOP = 270;

/** One area, re-sized for whichever tab is showing. The offset is reset on every tab change
 * and every visit — a list that opens half-scrolled hides its first rows. */
export const rowScroll: ScrollArea = {
	left: BOX_LEFT,
	top: ROWS_TOP,
	width: PANEL_LEFT + PANEL_WIDTH - 20 - BOX_LEFT,
	height: 0,
	content: 0,
	offset: 0,
	step: ROW_SPACING,
};

/** When the rows were last drawn. The wheel listener acts only while they are on screen: it
 * outlives the tab (and, if BC ever skips our unload, the screen), and a wheel turned over the
 * Depth tab or the help page must not scroll a list nobody can see. */
export let rowsDrawnAt = 0;
export function noteRowsDrawn(at: number = Date.now()): void {
	rowsDrawnAt = at;
}

/** Are the checkboxes currently frozen? Read live at draw and click time rather than
 * cached, so the lock lifts the instant a session ends without anything having to notice.
 *
 * From the whole SESSION, not just the trance — v0.65.1, DW's call. It used to read
 * `isHypnotized()`, which left the induction itself unlocked: someone could be three
 * questions into an attempt on you and you could still edit the permissions they were about
 * to reach, or move your own attempt limit up to give them another try. The label says "while
 * in trance" and the blurb has always said "until the session ends"; the second one was the
 * honest description and this makes it true. The cooldown after a spent attempt run is not
 * live — see isSessionLive.
 *
 * Tabs stay clickable and the exit button still works — the screen is readable while
 * locked, just not editable. `/echs safeword` remains the way out in every case, and
 * being a chat command it's untouched by any of this. */
export function settingsLocked(): boolean {
	return ownLocked() || keyLocked();
}

/** Her own locks: a session on her (if she asked for that) and Extreme. Unlike the keyholder lock,
 * these also hold her keyholder list (v1.16.2: under the keyholder lock she still manages it, except
 * that whoever locked it keeps full keys). */
export function ownLocked(): boolean {
	return (getFeatures().lockedWhileHypnotized && isSessionLive()) || extremeLocked();
}

/** Why a typed or clicked change to a setting is refused now, or null. For anything that changes what
 * a settings tab greys out under settingsLocked(), so a command is never the way round the lock. */
export function settingsLockRefusal(sessionWords = "Your settings are locked while a session is on you."): string | null {
	if (extremeLocked()) return extremeRefusal();
	if (keyLocked()) return keyLockRefusal();
	return settingsLocked() ? sessionWords : null;
}

/** The hover text on a locked control: which lock, and until when. */
export function lockedTip(): string {
	return extremeLocked() ? extremeRefusal() : keyLocked() ? keyLockRefusal() : "Locked until this session ends";
}

/** Prev, Next and "2 / 3" under a paged list. Nothing for a single page. */
export function drawPager(page: number, pages: number): void {
	if (pages <= 1) return;
	tipButton(PAGE_PREV_LEFT, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT, "Prev", "White", "", "", page === 0);
	tipButton(PAGE_NEXT_LEFT, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT, "Next", "White", "", "", page >= pages - 1);
	drawLeftText(`${page + 1} / ${pages}`, PAGE_NEXT_LEFT + PAGE_BUTTON_WIDTH + 20, PLANTED_PAGE_TOP + PAGE_BUTTON_HEIGHT / 2, "Gray");
}

/** The page a click on Prev or Next leads to, or null when it landed on neither. */
export function clickPager(page: number, pages: number): number | null {
	if (pages <= 1) return null;
	if (MouseIn(PAGE_PREV_LEFT, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT)) return Math.max(0, page - 1);
	if (MouseIn(PAGE_NEXT_LEFT, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT)) return Math.min(pages - 1, page + 1);
	return null;
}

/** A DOM dropdown at this place, made if it is not there. `pick` gets the key chosen. */
export function showSelect(id: string, options: { key: string; label: string }[], now: string, pick: (key: string, label: string) => void, locked: boolean, left: number, top: number, width: number, height: number): void {
	let element = document.getElementById(id) as HTMLSelectElement | null;
	if (!element) {
		element = ElementCreateDropdown(
			id,
			options.map((o) => o.label),
			function () {
				const picked = options[this.selectedIndex];
				if (picked) pick(picked.key, picked.label);
			},
		);
	}
	// Re-synced every frame: an import or a reset changes it underneath us.
	const index = options.findIndex((o) => o.key === now);
	if (index >= 0 && element.selectedIndex !== index) element.selectedIndex = index;
	element.disabled = locked;
	ElementPosition(id, left + width / 2, top + height / 2, width, height);
	// ElementPosition sets BC's own text size, about 40: too tall for this box, so letters lost their bottoms.
	if (typeof ElementSetFontSize === "function") ElementSetFontSize(element, DROPDOWN_LABEL_SIZE);
}

/** Take away any of these DOM controls that are there. */
export function removeControls(ids: string[]): void {
	for (const id of ids) if (document.getElementById(id)) ElementRemove(id);
}
