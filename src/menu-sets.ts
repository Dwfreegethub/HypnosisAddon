// The settings screen's Sets tab (split from menu.ts, v1.58.0).
import { plural } from "./words";
import {
	CLEAR_ALL_ARM_MS,
	CLEAR_ALL_HEIGHT,
	CLEAR_ALL_TOP,
	DETAIL_PURGE_LEFT,
	PLANTED_BUTTON_WIDTH,
	PLANTED_DETAILS_LEFT,
	PLANTED_PURGE_LEFT,
	PLANTED_ROWS_PER_PAGE,
	PLANTED_ROW_HEIGHT,
	PLANTED_ROW_TOP,
	PLANTED_TEXT_MAX,
	clickPager,
	drawPager,
	notifyLocal,
	plantedPageCount,
	plantedRowTop,
	removeControls,
} from "./menu-parts";
import { CONTENT_LEFT, PANEL_WIDTH, drawLeftTextFit, drawLeftTextWrap, tipButton } from "./panel";
import { spokenCount } from "./routine";
import { MAX_SET_NAME_LENGTH, type TriggerSet, forgetTriggerSet, listTriggerSets, renameTriggerSet } from "./storage";

// --- Sets tab (v1.28.0) -------------------------------------------------------------------------
// The same rows, buttons and pages as the Planted tab. A set's detail shows its lines, a page at a
// time, with a box to rename it.
export const SET_RENAME_ID = "HypnosisAddonSetRename";
const SET_LINES_PER_PAGE = 8;
const SET_LINE_STEP = 46;
let setsPage = 0;
/** 1-based index of the set shown in full, or 0 for the list. */
let setDetail = 0;
let setLinesPage = 0;
let setForgetArmed = { index: 0, until: 0 };

/** A set's lines, {me} as whoever plants it. */
export function setDetailLines(set: TriggerSet): string[] {
	if (set.routine) return (set.lines ?? []).map((l, i) => `${i + 1}. ${l.split("{me}").join("[planter]")}`);
	const out: string[] = [];
	set.triggers.forEach((t, i) => {
		out.push(`${i + 1}. ${t.label.split("{me}").join("[planter]")}`);
		for (const l of t.lines) out.push(`      ${l.split("{me}").join("[planter]")}`);
	});
	return out;
}

/** One set's row: its name, size and where it came from. Exported for the suite. */
export function setRowText(set: TriggerSet, n: number): string {
	const size = set.routine ? `routine, ${plural(spokenCount(set.lines ?? []), "line")}` : plural(set.triggers.length, "trigger");
	return `${n}. ${set.name} · ${size} · ${set.from ? `learned from ${set.from}` : "recorded by you"}`;
}

function removeSetRename(): void {
	removeControls([SET_RENAME_ID]);
}

export function drawSets(): void {
	const all = listTriggerSets();
	if (setDetail > all.length) setDetail = 0;
	if (setDetail) return drawSetDetail(all[setDetail - 1]);
	removeSetRename();
	const pages = plantedPageCount(all.length);
	if (setsPage >= pages) setsPage = pages - 1;
	if (!all.length) drawLeftTextWrap("No sets yet. On the popup's Sets tab, name a set and press record while someone is under you, or learn one from someone.", CONTENT_LEFT, PLANTED_ROW_TOP + 24, PANEL_WIDTH - 120, 80, "Gray");
	const start = setsPage * PLANTED_ROWS_PER_PAGE;
	all.slice(start, start + PLANTED_ROWS_PER_PAGE).forEach((s, slot) => {
		const top = plantedRowTop(slot);
		const armed = setForgetArmed.index === start + slot + 1 && Date.now() < setForgetArmed.until;
		drawLeftTextFit(setRowText(s, start + slot + 1), CONTENT_LEFT, top + PLANTED_ROW_HEIGHT / 2, PLANTED_TEXT_MAX, "Black");
		tipButton(PLANTED_DETAILS_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT, "Lines", "White", "", "What it says, and rename it");
		tipButton(PLANTED_PURGE_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT, armed ? "Sure?" : "Forget", armed ? "#ffb3b3" : "#ffe0e0", "", "Forget this set (click twice)");
	});
	drawPager(setsPage, pages);
}

const RENAME_LEFT = DETAIL_PURGE_LEFT + PLANTED_BUTTON_WIDTH + 40;
const RENAME_WIDTH = 360;
const RENAME_BUTTON_LEFT = RENAME_LEFT + RENAME_WIDTH + 20;

function drawSetDetail(set: TriggerSet): void {
	const lines = setDetailLines(set);
	const pages = Math.max(1, Math.ceil(lines.length / SET_LINES_PER_PAGE));
	if (setLinesPage >= pages) setLinesPage = pages - 1;
	drawLeftTextFit(`${set.name} · ${set.from ? `learned from ${set.from}` : "recorded by you"}`, CONTENT_LEFT, PLANTED_ROW_TOP - 10, PANEL_WIDTH - 120, "Black");
	lines.slice(setLinesPage * SET_LINES_PER_PAGE, (setLinesPage + 1) * SET_LINES_PER_PAGE).forEach((l, i) => {
		drawLeftTextFit(l, CONTENT_LEFT, PLANTED_ROW_TOP + 40 + i * SET_LINE_STEP, PANEL_WIDTH - 120, l.startsWith(" ") ? "#444" : "Black");
	});
	drawPager(setLinesPage, pages);
	tipButton(CONTENT_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT, "Back", "White", "", "Back to the list");
	let element = document.getElementById(SET_RENAME_ID) as HTMLInputElement | null;
	if (!element) {
		element = ElementCreateInput(SET_RENAME_ID, "text", set.name, MAX_SET_NAME_LENGTH);
		element.placeholder = "new name";
	}
	ElementPosition(SET_RENAME_ID, RENAME_LEFT + RENAME_WIDTH / 2, CLEAR_ALL_TOP + CLEAR_ALL_HEIGHT / 2, RENAME_WIDTH, CLEAR_ALL_HEIGHT);
	tipButton(RENAME_BUTTON_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT, "Rename", "White", "", "Give it the name in the box");
}

/** Forget's click: arm, then forget. Exported for the suite. */
export function clickForgetSet(index: number, now: number = Date.now()): string {
	const set = listTriggerSets()[index - 1];
	if (!set) return `There is no set ${index}.`;
	if (setForgetArmed.index !== index || now > setForgetArmed.until) {
		setForgetArmed = { index, until: now + CLEAR_ALL_ARM_MS };
		return `Click Forget again within 5 seconds to forget "${set.name}".`;
	}
	setForgetArmed = { index: 0, until: 0 };
	forgetTriggerSet(set.name);
	return `Forgot the set "${set.name}".`;
}

/** Rename's click. Exported for the suite. */
export function renameSetAt(index: number, to: string): string {
	const set = listTriggerSets()[index - 1];
	if (!set) return `There is no set ${index}.`;
	return renameTriggerSet(set.name, to) ?? `Renamed to "${to.trim()}".`;
}

export function clickSets(): boolean {
	const all = listTriggerSets();
	if (setDetail) {
		const set = all[setDetail - 1];
		const lines = set ? setDetailLines(set) : [];
		const pages = Math.max(1, Math.ceil(lines.length / SET_LINES_PER_PAGE));
		const to = clickPager(setLinesPage, pages);
		if (to !== null) setLinesPage = to;
		else if (MouseIn(CONTENT_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT)) {
			setDetail = 0;
			removeSetRename();
		} else if (set && MouseIn(RENAME_BUTTON_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT)) {
			const typed = String((document.getElementById(SET_RENAME_ID) as HTMLInputElement | null)?.value ?? "");
			notifyLocal(renameSetAt(setDetail, typed));
		}
		return true;
	}
	const pages = plantedPageCount(all.length);
	const to = clickPager(setsPage, pages);
	if (to !== null) {
		setsPage = to;
		return true;
	}
	const start = setsPage * PLANTED_ROWS_PER_PAGE;
	const onPage = Math.min(PLANTED_ROWS_PER_PAGE, all.length - start);
	for (let slot = 0; slot < onPage; slot++) {
		const top = plantedRowTop(slot);
		if (MouseIn(PLANTED_DETAILS_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT)) {
			setDetail = start + slot + 1;
			setLinesPage = 0;
			removeSetRename();
			return true;
		}
		if (MouseIn(PLANTED_PURGE_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT)) {
			notifyLocal(clickForgetSet(start + slot + 1));
			return true;
		}
	}
	return true;
}
