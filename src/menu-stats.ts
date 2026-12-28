// The settings screen's Stats tab (split from menu.ts, v1.58.0).
import { ACCESS_LABELS, ACCESS_WORDS, changeAccess } from "./access";
import { extremeLocked } from "./extreme";
import { log } from "./log";
import {
	BOX_LEFT,
	CLEAR_ALL_ARM_MS,
	DROPDOWN_LABEL_SIZE,
	DROPDOWN_LABEL_WIDTH,
	DROPDOWN_WIDTH,
	lockedTip,
	noteRowsDrawn,
	notifyLocal,
	removeControls,
	rowScroll,
	settingsLocked,
	showSelect,
} from "./menu-parts";
import {
	PANEL_LEFT,
	PANEL_WIDTH,
	clampScroll,
	clickScrollBar,
	drawLeftText,
	drawLeftTextFit,
	drawScrollArea,
	drawSmallText,
	mouseInScroll,
	scrollShows,
	scrollY,
	tipButton,
} from "./panel";
import {
	ACCESS_LEVELS,
	AccessLevel,
	DECAY_RATES,
	type DecayRate,
	accessLevelOf,
	experienceValue,
	forgetTrust,
	getDecayRate,
	getUsingSince,
	rawExperience,
	setDecayRate,
} from "./storage";
import { trustStatRows } from "./trust";

/** Columns for the Stats tab. */
const STAT_NAME_X = BOX_LEFT;
// 460 rather than 640. The widest thing in this column is a name and a member number —
// "WinnersDice [252905]" is about 340px — so 640 left a hand's width of nothing between the
// name and its value, and pushed the detail column out to where it had least room.
const STAT_VALUE_X = BOX_LEFT + 380;
const STAT_DETAIL_X = BOX_LEFT + 460;
/** What a name may use before it reaches the value column. BC names can run to 20 characters
 * and the member number adds nine more, so this one does need a cap now that the column is
 * only as wide as it has to be. */
const STAT_NAME_MAX = 365;
const STAT_LINE_HEIGHT = 40;
const STAT_EXPERIENCE_Y = 290;
const STAT_HEADER_Y = 330;
/** Where the trust list's scroll area runs (v1.16.38, DW: scroll bars, not pages). */
const STAT_LIST_TOP = 352;
const STAT_LIST_BOTTOM = 800;
/** The first row's centre, used for the lines shown in the list's place (nobody yet, the lock). */
const STAT_FIRST_ROW_Y = STAT_LIST_TOP + 20;
/** Trust fading, under the list. */
const STAT_DECAY_Y = 848;

// The search box, beside the list's header, clear of its short "detail" (players' reports). And a [x] at the
// end of each row (Valerie), which is why the detail column now has an edge to fit inside.
export const TRUST_SEARCH_ID = "HypnosisAddonTrustSearch";
const TRUST_SEARCH_LABEL_X = BOX_LEFT + 760;
const TRUST_SEARCH_LEFT = BOX_LEFT + 850;
const TRUST_SEARCH_WIDTH = 380;
const TRUST_SEARCH_HEIGHT = 40;
const STAT_FORGET_WIDTH = 90;
const STAT_FORGET_HEIGHT = 34;
// Left of the list's scroll bar (panel.ts SCROLLBAR_WIDTH, at the right of the scroll area).
const STAT_FORGET_LEFT = PANEL_LEFT + PANEL_WIDTH - 20 - 44 - STAT_FORGET_WIDTH - 12;
// Each person's access level (v1.17.0, DW): Blocked / Normal / Toy, just left of the [x].
const STAT_ACCESS_WIDTH = 82;
const STAT_ACCESS_GAP = 5;
/** One size for every button in a row: BC shrank each label to its button, so Toy was huge and Blocked tiny. */
const STAT_BUTTON_FONT = 20;
const STAT_ACCESS_LEFT = STAT_FORGET_LEFT - ACCESS_LEVELS.length * (STAT_ACCESS_WIDTH + STAT_ACCESS_GAP) - 4;
const STAT_ACCESS_COLORS: Record<AccessLevel, string> = { blocked: "#ffb3b3", normal: "#cfe8cf", toy: "#d8c7ff" };
const STAT_DETAIL_MAX = STAT_ACCESS_LEFT - STAT_DETAIL_X - 12;
/** Blocked takes two clicks, as [x] does: it forgets everything they planted. */
let statBlockArmed = 0;
let statBlockArmedUntil = 0;
/** What is typed in the search. Reset whenever the screen opens. */
let trustSearch = "";
/** The member number whose [x] has been clicked once, and until when that counts. */
let statForgetArmed = 0;
let statForgetArmedUntil = 0;

export const DECAY_ID = "HypnosisAddonDecayRate";
const DECAY_HEIGHT = 44;

/** How fast trust fades without contact.
 *
 * Named speeds rather than a number, per DW: the player picks "Slowly", so what that means
 * behind the scenes can be retuned without their saved choice changing meaning. Lives on
 * the Stats tab because that is where trust is already shown — it is the one control that
 * changes what those numbers do. */
function drawDecayControl(): void {
	const locked = settingsLocked();
	drawLeftTextFit("Trust fades when you don't see someone:", BOX_LEFT, STAT_DECAY_Y, DROPDOWN_LABEL_WIDTH, locked ? "Gray" : "Black", DROPDOWN_LABEL_SIZE);
	const pick = (key: string) => {
		setDecayRate(key as DecayRate);
		log(`trust decay set to ${getDecayRate()}`);
	};
	showSelect(DECAY_ID, DECAY_RATES, getDecayRate(), pick, locked, BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20, STAT_DECAY_Y - DECAY_HEIGHT / 2, DROPDOWN_WIDTH, DECAY_HEIGHT);
}

/** The trust list in the shared scroll area: from under the header to above trust fading. */
function layoutStats(count: number): void {
	rowScroll.top = STAT_LIST_TOP;
	rowScroll.height = STAT_LIST_BOTTOM - STAT_LIST_TOP;
	rowScroll.content = count * STAT_LINE_HEIGHT + 8;
	rowScroll.step = STAT_LINE_HEIGHT;
	clampScroll(rowScroll);
}

/** Screen centre of list row `slot`, scroll applied. */
function statRowY(slot: number): number {
	return scrollY(rowScroll, 4 + slot * STAT_LINE_HEIGHT + STAT_LINE_HEIGHT / 2);
}

/** A row's button: BC's box and hover, our own label size. */
function statButton(left: number, top: number, width: number, label: string, color: string, tip: string, disabled: boolean): void {
	tipButton(left, top, width, STAT_FORGET_HEIGHT, "", color, "", tip, disabled);
	drawSmallText(label, left + width / 2, top + STAT_FORGET_HEIGHT / 2 + 1, STAT_BUTTON_FONT, disabled ? "Gray" : "Black", "center");
}

function statForgetTop(slot: number): number {
	return statRowY(slot) - STAT_FORGET_HEIGHT / 2;
}

function statAccessLeft(index: number): number {
	return STAT_ACCESS_LEFT + index * (STAT_ACCESS_WIDTH + STAT_ACCESS_GAP);
}

/** A click on one of a row's level buttons. Normal and Toy at once; Blocked needs a second click
 * within 5 seconds. What she is told comes from access.ts changeAccess, as the command's does.
 * Exported for the suite. */
export function clickStatAccess(): boolean {
	if (!mouseInScroll(rowScroll)) return false;
	const rows = trustStatRows(trustSearch);
	layoutStats(rows.length);
	for (let i = 0; i < rows.length; i++) {
		const li = ACCESS_LEVELS.findIndex((_, j) => MouseIn(statAccessLeft(j), statForgetTop(i), STAT_ACCESS_WIDTH, STAT_FORGET_HEIGHT));
		if (li < 0) continue;
		if (settingsLocked()) return true;
		const row = rows[i];
		const level = ACCESS_LEVELS[li];
		if (level === "blocked" && accessLevelOf(row.memberId) !== "blocked" && !(statBlockArmed === row.memberId && Date.now() < statBlockArmedUntil)) {
			statBlockArmed = row.memberId;
			statBlockArmedUntil = Date.now() + CLEAR_ALL_ARM_MS;
			return true;
		}
		statBlockArmed = 0;
		notifyLocal(changeAccess(row.memberId, row.name.replace(/\s*\(#\d+\)$/, ""), level));
		return true;
	}
	return false;
}

/** A click on a row's [x], if that is where it landed: the first arms it, a second within 5 seconds
 * deletes. Two clicks because this cannot be undone, and the buttons sit one above the other. */
function clickStatForget(): boolean {
	// Only inside the list: a row scrolled out of view still has coordinates.
	if (!mouseInScroll(rowScroll)) return false;
	const rows = trustStatRows(trustSearch);
	layoutStats(rows.length);
	const slot = rows.findIndex((_, i) => MouseIn(STAT_FORGET_LEFT, statForgetTop(i), STAT_FORGET_WIDTH, STAT_FORGET_HEIGHT));
	if (slot < 0) return false;
	if (settingsLocked()) return true;
	const row = rows[slot];
	if (statForgetArmed === row.memberId && Date.now() < statForgetArmedUntil) {
		statForgetArmed = 0;
		forgetTrust(row.memberId);
		notifyLocal(`Forgot ${row.name}.`);
		return true;
	}
	statForgetArmed = row.memberId;
	statForgetArmedUntil = Date.now() + CLEAR_ALL_ARM_MS;
	return true;
}

function removeTrustSearch(): void {
	removeControls([TRUST_SEARCH_ID]);
}

/** The search box: filters as it is typed, and works while the settings are locked, because finding
 * someone is reading, not editing. The same reasoning as paging. */
function drawTrustSearch(): void {
	drawLeftTextFit("Find:", TRUST_SEARCH_LABEL_X, STAT_HEADER_Y, TRUST_SEARCH_LEFT - TRUST_SEARCH_LABEL_X - 10, "Black");
	let element = document.getElementById(TRUST_SEARCH_ID) as HTMLInputElement | null;
	if (!element) {
		element = ElementCreateInput(TRUST_SEARCH_ID, "text", trustSearch, 40);
		element.placeholder = "Name or number";
		element.addEventListener("input", function (this: HTMLInputElement) {
			trustSearch = this.value;
			rowScroll.offset = 0;
			statForgetArmed = 0;
		});
	}
	ElementPosition(TRUST_SEARCH_ID, TRUST_SEARCH_LEFT + TRUST_SEARCH_WIDTH / 2, STAT_HEADER_Y, TRUST_SEARCH_WIDTH, TRUST_SEARCH_HEIGHT);
}

/** "3 Nov 2026", the same on every browser. */
export function usingSinceText(at: number): string {
	const d = new Date(at);
	const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
	return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** A list rather than a pick-one dropdown, deliberately: the ranking IS the information — who you
 * are closest to, and how far ahead of everyone else. Scrolls since v1.16.38 (DW); paged before. */
export function drawStats(): void {
	const line = (y: number, name: string, value: string, detail: string, color = "Black", detailMax = STAT_DETAIL_MAX) => {
		drawLeftTextFit(name, STAT_NAME_X, y, STAT_NAME_MAX, color);
		if (value) drawLeftText(value, STAT_VALUE_X, y, color);
		if (detail) drawLeftTextFit(detail, STAT_DETAIL_X, y, detailMax, "Gray");
	};

	drawDecayControl();
	// The Extreme lock hides the numbers (DW, 2026-11-05). Export and Reset, the documented way out,
	// are on the General tab since v1.16.38.
	if (extremeLocked()) {
		removeTrustSearch();
		drawLeftTextFit("Your Extreme lock hides these numbers until it ends.", STAT_NAME_X, STAT_FIRST_ROW_Y, PANEL_LEFT + PANEL_WIDTH - STAT_NAME_X - 40, "Gray");
		return;
	}
	// Since when she has used ECHS (v1.16.8): on the Experience row, so the trust list keeps its room.
	line(STAT_EXPERIENCE_Y, "Experience", experienceValue().toFixed(1), `${rawExperience().toFixed(2)} from inductions · using ECHS since ${usingSinceText(getUsingSince())}`, "Black", STAT_FORGET_LEFT + STAT_FORGET_WIDTH - STAT_DETAIL_X);
	// How many, in the header (v1.16.38): the list no longer says "page 1 / 3".
	const listed = trustStatRows(trustSearch).length;
	// No "value" / "detail" over an empty list (v1.16.41, review F11): headings for nothing.
	const anyone = trustStatRows().length > 0;
	line(STAT_HEADER_Y, anyone ? `Trust · ${listed} ${listed === 1 ? "person" : "people"}` : "Trust", "", "", "Gray");
	// The headings fitted to their columns (v1.17.0: the value column is narrower for the level buttons).
	if (anyone) {
		drawLeftTextFit("value", STAT_VALUE_X, STAT_HEADER_Y, STAT_DETAIL_X - STAT_VALUE_X - 8, "Gray");
		drawLeftTextFit("detail", STAT_DETAIL_X, STAT_HEADER_Y, STAT_DETAIL_MAX, "Gray");
	}

	// Nobody at all, and there is nothing to search. A search with no matches keeps its box.
	if (!trustStatRows().length) {
		removeTrustSearch();
		drawLeftText("Nobody yet — trust builds from conversation in the same room.", STAT_NAME_X, STAT_FIRST_ROW_Y, "Gray");
		return;
	}
	drawTrustSearch();
	const rows = trustStatRows(trustSearch);
	if (!rows.length) {
		drawLeftTextFit(`Nobody here matches "${trustSearch.trim()}".`, STAT_NAME_X, STAT_FIRST_ROW_Y, PANEL_LEFT + PANEL_WIDTH - STAT_NAME_X - 40, "Gray");
		return;
	}

	const locked = settingsLocked();
	layoutStats(rows.length);
	drawScrollArea(rowScroll, () => {
		rows.forEach((row, i) => {
			const y = statRowY(i);
			if (!scrollShows(rowScroll, y - STAT_LINE_HEIGHT / 2, STAT_LINE_HEIGHT)) return;
			line(y, row.name, row.trust, row.detail);
			const level = accessLevelOf(row.memberId);
			ACCESS_LEVELS.forEach((l, j) => {
				const blockArmed = l === "blocked" && statBlockArmed === row.memberId && Date.now() < statBlockArmedUntil;
				statButton(
					statAccessLeft(j), statForgetTop(i), STAT_ACCESS_WIDTH,
					blockArmed ? "Sure?" : ACCESS_LABELS[l],
					locked ? "#ddd" : blockArmed ? "#ffb3b3" : level === l ? STAT_ACCESS_COLORS[l] : "White",
					!mouseInScroll(rowScroll)
						? ""
						: locked
							? lockedTip()
							: blockArmed
								? "Click again to block them. Anything they planted in you is forgotten."
								: `${ACCESS_LABELS[l]}${level === l ? " (now)" : ""}: they ${l === "normal" ? "get what your usual settings allow" : ACCESS_WORDS[l]}`,
					locked,
				);
			});
			const armed = statForgetArmed === row.memberId && Date.now() < statForgetArmedUntil;
			statButton(
				STAT_FORGET_LEFT, statForgetTop(i), STAT_FORGET_WIDTH,
				armed ? "Sure?" : "Forget",
				locked ? "#ddd" : armed ? "#ffb3b3" : "White",
				!mouseInScroll(rowScroll) ? "" : locked ? lockedTip() : armed ? "Click again to delete this person's trust. It cannot be undone." : "Forget this person: deletes their trust",
				locked,
			);
		});
	});
	// The wheel scrolls it, as it does the other tabs' lists.
	noteRowsDrawn();
}

/** The list's scroll bar, then a row's level buttons, then its [x]. The Extreme lock hides them all. */
export function clickStats(): boolean {
	if (!extremeLocked()) {
		layoutStats(trustStatRows(trustSearch).length);
		if (!clickScrollBar(rowScroll) && !clickStatAccess()) clickStatForget();
	}
	return true;
}

/** Nothing searched for and nothing armed: on every visit to the screen. */
export function resetStats(): void {
	trustSearch = "";
	statForgetArmed = 0;
}
