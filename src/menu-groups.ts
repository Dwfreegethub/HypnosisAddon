// The settings screen's groups: a heading that folds its rows away, says how many are ticked, and
// ticks or unticks them all (v1.59.0, DW). Any tab with `{ heading }` rows gets this; Permissions is
// the one that has them. Imports no tab and not menu.ts.
//
// DW'S DECISIONS (2026-12-15):
//   - Groups start folded; a folded one still says "Body: 2 of 6".
//   - The box on a partly ticked group unticks it all first, and the next click ticks it all.
//   - Ticking all first lists what is about to be allowed, and asks.
//   - Unticking is at once, and can be undone.
//   - A search box opens the groups that match.
// Folding and searching are reading, so they work under the locks. Ticking, unticking and Undo do not.
import { log } from "./log";
import { LIMITS_LEFT } from "./menu-limits";
import { BOX_LEFT, ROWS_TOP, ROW_SPACING, removeControls, rowScroll, settingsLocked } from "./menu-parts";
import { onToggle } from "./menu-toggle";
import { PANEL_LEFT, PANEL_WIDTH, drawLeftTextFit, drawLeftTextWrap, mouseInScroll, tipArea, tipButton } from "./panel";
import { FeatureToggles, getFeatures, setFeature } from "./storage";

export interface Row {
	key: keyof FeatureToggles;
	label: string;
	/** Drawn indented under the row it depends on, and greyed and inert while that one is off
	 * (job3.md: Made to Touch Others under Made to Act). */
	needs?: keyof FeatureToggles;
	/** Indented only: it belongs with the row above but can be set without it. */
	under?: true;
	/** What it allows, shown when the pointer rests on the row (v1.16.37, review F8: the names alone
	 * did not say). From the Settings Reference wiki page. */
	tip?: string;
}

/** A group heading inside a checkbox list (job3.md §2B). Everything up to the next one is its group. */
export interface Heading {
	heading: string;
}

export type ListItem = Row | Heading;

export function isHeading(item: ListItem): item is Heading {
	return (item as Heading).heading !== undefined;
}

export function hasGroups(items: ListItem[]): boolean {
	return items.some(isHeading);
}

/** The rows under this heading. */
export function groupRows(items: ListItem[], heading: string): Row[] {
	const out: Row[] = [];
	let here = false;
	for (const item of items) {
		if (isHeading(item)) here = item.heading === heading;
		else if (here) out.push(item);
	}
	return out;
}

/** How many of these are on. One whose `needs` is off does nothing, so it does not count. */
export function countOn(rows: { key: string; needs?: string }[], isOn: (key: string) => boolean): number {
	return rows.filter((r) => isOn(r.key) && (!r.needs || isOn(r.needs))).length;
}

// --- State: this visit to the screen only ---------------------------------------------------------
let open = new Set<string>();
let query = "";
/** Which of the rows it found was gone to last. */
let matchAt = 0;
/** What was open before a search opened its matches; put back when the box is emptied. */
let openBeforeSearch: Set<string> | null = null;
/** The last group unticked whole, and what was on in it. */
let undo: { heading: string; keys: (keyof FeatureToggles)[] } | null = null;
/** The group whose "allow all of these?" is showing. */
let confirming: string | null = null;

/** Everything folded, nothing searched for: each time the screen opens. */
export function resetGroups(): void {
	open = new Set();
	undo = null;
	leaveGroupTab();
}

/** Another tab was chosen: the search and an unanswered question go; what is open stays open. */
export function leaveGroupTab(): void {
	if (openBeforeSearch) open = openBeforeSearch;
	openBeforeSearch = null;
	query = "";
	confirming = null;
}

/** The items to draw: all of them, less the rows of folded groups. */
export function shownItems(items: ListItem[]): ListItem[] {
	let shut = false;
	return items.filter((item) => {
		if (isHeading(item)) {
			shut = !open.has(item.heading);
			return true;
		}
		return !shut;
	});
}

// --- The search box --------------------------------------------------------------------------------
export const GROUP_SEARCH_ID = "HypnosisAddonPermissionSearch";
/** The band it takes between the fixed rows and the list. */
export const SEARCH_BAND = 58;
const SEARCH_LEFT = BOX_LEFT + 90;
const SEARCH_WIDTH = 420;
const SEARCH_HEIGHT = 44;
const NEXT_LEFT = SEARCH_LEFT + SEARCH_WIDTH + 20;
const NEXT_WIDTH = 110;

/** Is this row what she is looking for? Every word typed, in its name or what it says it allows. */
function rowMatches(row: Row): boolean {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	const text = `${row.label} ${row.tip ?? ""}`.toLowerCase();
	return words.length > 0 && words.every((w) => text.includes(w));
}

function search(items: ListItem[], text: string): void {
	query = text.trim();
	rowScroll.offset = 0;
	if (!query) {
		if (openBeforeSearch) open = openBeforeSearch;
		openBeforeSearch = null;
		return;
	}
	openBeforeSearch ??= new Set(open);
	const headings = items.filter(isHeading).map((h) => h.heading);
	open = new Set(headings.filter((h) => h.toLowerCase().includes(query.toLowerCase()) || groupRows(items, h).some(rowMatches)));
	goToMatch(items, 0);
}

/** The rows the search found, in screen order, each with its group. */
function matches(items: ListItem[]): { row: Row; heading: string }[] {
	return items.filter(isHeading).flatMap(({ heading }) => groupRows(items, heading).filter(rowMatches).map((row) => ({ row, heading })));
}

/** Show match number `index`, round again past the last: open its group if it was folded since, and
 * scroll just far enough when it is not wholly in view. */
function goToMatch(items: ListItem[], index: number): void {
	const found = matches(items);
	if (!found.length) return;
	matchAt = index % found.length;
	const { row, heading } = found[matchAt];
	open.add(heading);
	const shown = shownItems(items);
	const y = shown.slice(0, shown.indexOf(row)).reduce((h, item) => h + itemHeight(item), 0);
	const lowest = y + ROW_SPACING + 12 - rowScroll.height;
	rowScroll.offset = Math.max(0, lowest, Math.min(rowScroll.offset, y));
}

/** A click on Next. Searching is reading, so it works under the locks. */
export function clickGroupSearch(items: ListItem[], top: number): boolean {
	if (matches(items).length < 2 || !MouseIn(NEXT_LEFT, top, NEXT_WIDTH, SEARCH_HEIGHT)) return false;
	goToMatch(items, matchAt + 1);
	return true;
}

/** `top` is the band's. */
export function drawGroupSearch(items: ListItem[], top: number): void {
	const middle = top + SEARCH_HEIGHT / 2;
	drawLeftTextFit("Find:", BOX_LEFT, middle, SEARCH_LEFT - BOX_LEFT - 10, "Black", 28);
	if (!document.getElementById(GROUP_SEARCH_ID)) {
		const element = ElementCreateInput(GROUP_SEARCH_ID, "text", query, 40);
		element.placeholder = "leash, speak, blind...";
		element.addEventListener("input", function (this: HTMLInputElement) {
			search(items, this.value);
		});
		element.addEventListener("keydown", (event: KeyboardEvent) => {
			if (event.key === "Enter") goToMatch(items, matchAt + 1);
		});
	}
	ElementPosition(GROUP_SEARCH_ID, SEARCH_LEFT + SEARCH_WIDTH / 2, middle, SEARCH_WIDTH, SEARCH_HEIGHT);
	if (!query) return;
	const found = matches(items).length;
	const say = (text: string, left: number) => drawLeftTextFit(text, left, middle, LIMITS_LEFT - 20 - left, "#555", 24);
	if (found > 1) {
		tipButton(NEXT_LEFT, top, NEXT_WIDTH, SEARCH_HEIGHT, "Next", "White", "", ""); // no tip: it would cover the box
		say(`${matchAt + 1} of ${found} matches`, NEXT_LEFT + NEXT_WIDTH + 20);
	} else if (found) say("1 match", NEXT_LEFT);
	// A group's own name can match with none of its rows: it is open, which is the answer.
	else if (!open.size) say(`Nothing here matches "${query}".`, NEXT_LEFT);
}

/** A pale band behind each row the search found, stronger on the one gone to last. */
export function drawRowMatch(items: ListItem[], row: Row, top: number, height: number, width: number): void {
	if (rowMatches(row)) DrawRect(BOX_LEFT, top - 3, width, height + 6, matches(items)[matchAt]?.row === row ? "#ffdf70" : "#fff3bf");
}

// --- The heading ----------------------------------------------------------------------------------
export const GROUP_HEIGHT = 64;
/** One heading and the gap under it. */
const GROUP_SPACING = ROW_SPACING;
export function itemHeight(item: ListItem): number {
	return isHeading(item) ? GROUP_SPACING : ROW_SPACING;
}
/** How far a group's rows sit in from its heading. */
export const GROUP_INDENT = 40;
const GROUP_BOX = 50;
const GROUP_PAD = (GROUP_HEIGHT - GROUP_BOX) / 2;
const GROUP_TEXT_LEFT = BOX_LEFT + GROUP_PAD + GROUP_BOX + 20;
const UNDO_WIDTH = 120;
const UNDO_HEIGHT = 46;

/** Undo is offered until something in the group is on again. */
function undoOffered(items: ListItem[], heading: string): boolean {
	const features = getFeatures();
	return undo?.heading === heading && !groupRows(items, heading).some((r) => features[r.key]);
}

function undoLeft(width: number): number {
	return BOX_LEFT + width - UNDO_WIDTH - 10;
}

export function drawHeading(items: ListItem[], heading: string, top: number, width: number): void {
	const features = getFeatures();
	const rows = groupRows(items, heading);
	const on = countOn(rows, (key) => !!features[key as keyof FeatureToggles]);
	const locked = settingsLocked();
	const tip = (text: string) => (mouseInScroll(rowScroll) ? text : "");
	const boxLeft = BOX_LEFT + GROUP_PAD;
	const boxTop = top + GROUP_PAD;
	DrawRect(BOX_LEFT, top, width, GROUP_HEIGHT, "#e8e8e8");
	DrawCheckbox(boxLeft, boxTop, GROUP_BOX, GROUP_BOX, "", on === rows.length, locked);
	// Partly ticked: a bar across the box.
	if (on > 0 && on < rows.length) DrawRect(boxLeft + 12, boxTop + GROUP_BOX / 2 - 5, GROUP_BOX - 24, 10, locked ? "Gray" : "Black");
	// Placed from a wider area, so it does not cover the group's own name and count.
	if (!locked && MouseIn(boxLeft, boxTop, GROUP_BOX, GROUP_BOX)) tipArea(BOX_LEFT, top, 520, GROUP_HEIGHT, tip(on ? "Untick all of these" : "Tick all of these. It shows you the list first."));
	const undoable = undoOffered(items, heading);
	const right = undoable ? undoLeft(width) - 20 : BOX_LEFT + width - 20;
	drawLeftTextFit(`${open.has(heading) ? "▼" : "▶"}  ${heading}: ${on} of ${rows.length}`, GROUP_TEXT_LEFT, top + GROUP_HEIGHT / 2, right - GROUP_TEXT_LEFT, "Black", 32);
	if (undoable) tipButton(undoLeft(width), top + (GROUP_HEIGHT - UNDO_HEIGHT) / 2, UNDO_WIDTH, UNDO_HEIGHT, "Undo", locked ? "#ddd" : "White", "", tip("Tick the ones that were ticked before"), locked);
}

/** Turn these on or off, each exactly as its own box would. */
function setAll(keys: (keyof FeatureToggles)[], value: boolean): void {
	for (const key of keys) {
		if (!!getFeatures()[key] === value) continue;
		setFeature(key, value);
		onToggle(key, value);
		log(`${key} set to ${value}`);
	}
}

/** A click on the list, on this heading? True when it was, whatever came of it. */
export function clickHeading(items: ListItem[], heading: string, top: number, width: number): boolean {
	if (!MouseIn(BOX_LEFT, top, width, GROUP_HEIGHT)) return false;
	const onBox = MouseIn(BOX_LEFT + GROUP_PAD, top + GROUP_PAD, GROUP_BOX, GROUP_BOX);
	const onUndo = undoOffered(items, heading) && MouseIn(undoLeft(width), top + (GROUP_HEIGHT - UNDO_HEIGHT) / 2, UNDO_WIDTH, UNDO_HEIGHT);
	if (!onBox && !onUndo) {
		if (open.has(heading)) open.delete(heading);
		else open.add(heading);
		return true;
	}
	if (settingsLocked()) return true;
	if (onUndo) {
		const keys = undo!.keys;
		undo = null;
		setAll(keys, true);
		return true;
	}
	const features = getFeatures();
	const rows = groupRows(items, heading);
	if (!countOn(rows, (key) => !!features[key as keyof FeatureToggles])) {
		confirming = heading;
		return true;
	}
	const was = rows.map((r) => r.key).filter((key) => features[key]);
	setAll(was, false);
	undo = { heading, keys: was };
	return true;
}

// --- "Allow all of these?" ------------------------------------------------------------------------
// In place of the boxes and the list, so nothing else can be clicked while it asks.
const CONFIRM_LIST_TOP = ROWS_TOP + 130;
const CONFIRM_ROW = 46;
const CONFIRM_BUTTON_TOP = 800;
const CONFIRM_BUTTON_WIDTH = 300;
const CONFIRM_BUTTON_HEIGHT = 64;
const CONFIRM_CANCEL_LEFT = BOX_LEFT + CONFIRM_BUTTON_WIDTH + 40;

/** Draws the question if one is open. A lock that began meanwhile closes it. */
export function drawGroupConfirm(items: ListItem[]): boolean {
	if (confirming && settingsLocked()) confirming = null;
	if (!confirming) return false;
	removeControls([GROUP_SEARCH_ID]);
	const rows = groupRows(items, confirming);
	const width = PANEL_LEFT + PANEL_WIDTH - BOX_LEFT - 40;
	drawLeftTextFit(`Allow everything under ${confirming}?`, BOX_LEFT, ROWS_TOP + 30, width, "Black");
	drawLeftTextWrap("Others could do all of these to you while you are under. Rest the pointer on one to see what it means.", BOX_LEFT, ROWS_TOP + 85, width, 40, "#555", 24);
	rows.forEach((row, i) => {
		const top = CONFIRM_LIST_TOP + i * CONFIRM_ROW;
		drawLeftTextFit(`•  ${row.label}`, BOX_LEFT + 20, top + CONFIRM_ROW / 2, width - 20, "Black", 28);
		if (row.tip) tipArea(BOX_LEFT + 20, top, 700, CONFIRM_ROW - 2, row.tip);
	});
	tipButton(BOX_LEFT, CONFIRM_BUTTON_TOP, CONFIRM_BUTTON_WIDTH, CONFIRM_BUTTON_HEIGHT, `Allow all ${rows.length}`, "White", "", "");
	tipButton(CONFIRM_CANCEL_LEFT, CONFIRM_BUTTON_TOP, CONFIRM_BUTTON_WIDTH, CONFIRM_BUTTON_HEIGHT, "Cancel", "White", "", "");
	return true;
}

/** True while the question is open: it takes every click in the panel. */
export function clickGroupConfirm(items: ListItem[]): boolean {
	if (!confirming) return false;
	if (MouseIn(BOX_LEFT, CONFIRM_BUTTON_TOP, CONFIRM_BUTTON_WIDTH, CONFIRM_BUTTON_HEIGHT)) {
		// Again here: a lock can begin between the last frame and the click.
		if (!settingsLocked()) setAll(groupRows(items, confirming).map((r) => r.key), true);
		confirming = null;
	} else if (MouseIn(CONFIRM_CANCEL_LEFT, CONFIRM_BUTTON_TOP, CONFIRM_BUTTON_WIDTH, CONFIRM_BUTTON_HEIGHT)) {
		confirming = null;
	}
	return true;
}
