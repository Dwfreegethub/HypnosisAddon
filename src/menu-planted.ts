// The settings screen's Planted tab (split from menu.ts, v1.58.0).
import { extremeLocked } from "./extreme";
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
	lockedTip,
	notifyLocal,
	plantedPageCount,
	plantedRowTop,
} from "./menu-parts";
import { CONTENT_LEFT, PANEL_LEFT, PANEL_WIDTH, drawLeftTextFit, drawLeftTextWrap, tipButton } from "./panel";
import { tryForgetTrigger } from "./removal";
import { forgetAllTriggers, getTriggerRemoval } from "./storage";
import { clearAllRefusal, describeTriggerDetail, isTriggerInEffect, sweptTriggers, triggerPhrasesVisible, triggerRow } from "./voice";

const CLEAR_ALL_WIDTH = 260;
const CLEAR_ALL_NOTE_X = CONTENT_LEFT + CLEAR_ALL_WIDTH + 30;
const CLEAR_ALL_NOTE_WIDTH = PANEL_LEFT + PANEL_WIDTH - 40 - CLEAR_ALL_NOTE_X;
let plantedPage = 0;
/** 1-based index of the trigger shown in full, or 0 for the list. */
let plantedDetail = 0;
let clearAllArmedUntil = 0;

function drawPurgeButton(left: number, top: number, height: number, holding: boolean): void {
	// v1.29.0: by her removal setting. Struggle is a try, not a sure thing; Can't is greyed.
	const mode = getTriggerRemoval();
	const off = holding || extremeLocked() || mode === "cant";
	tipButton(
		left,
		top,
		PLANTED_BUTTON_WIDTH,
		height,
		holding ? "Holding" : mode === "struggle" ? "Try" : "Forget",
		off ? "#ddd" : "#ffe0e0",
		"",
		extremeLocked()
			? lockedTip()
			: holding
				? "It is holding you. /echs safeword clears it"
				: mode === "cant"
					? "You can't remove triggers (Triggers tab). Its planter or a full keyholder can"
					: mode === "struggle"
						? "Try to pull it out: it may go, weaken, go off or dig in. One try every 30 minutes"
						: "Forget this trigger",
		off,
	);
}

export function drawPlanted(): void {
	const all = sweptTriggers();
	if (plantedDetail > all.length) plantedDetail = 0;
	if (plantedDetail) {
		drawPlantedDetail(isTriggerInEffect(all[plantedDetail - 1]));
		return;
	}
	const pages = plantedPageCount(all.length);
	if (plantedPage >= pages) plantedPage = pages - 1;
	if (!all.length) drawLeftTextFit("No triggers are planted in you.", CONTENT_LEFT, PLANTED_ROW_TOP + 24, PLANTED_TEXT_MAX, "Gray");
	const reveal = triggerPhrasesVisible(false);
	const start = plantedPage * PLANTED_ROWS_PER_PAGE;
	all.slice(start, start + PLANTED_ROWS_PER_PAGE).forEach((t, slot) => {
		const top = plantedRowTop(slot);
		const holding = isTriggerInEffect(t);
		drawLeftTextFit(
			`${start + slot + 1}. ${triggerRow(t, reveal, all)}`,
			CONTENT_LEFT,
			top + PLANTED_ROW_HEIGHT / 2,
			PLANTED_TEXT_MAX,
			holding ? "#a00000" : "Black",
		);
		tipButton(PLANTED_DETAILS_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT, "Details", "White", "", "What it does");
		drawPurgeButton(PLANTED_PURGE_LEFT, top, PLANTED_ROW_HEIGHT, holding);
	});
	drawPager(plantedPage, pages);
	drawClearAll(all.length);
}

/** Clear All is drawn greyed with the reason beside it when it would refuse — a disabled button
 * with no reason is the silent refusal rule 5 forbids. It stays clickable, and says why. */
function drawClearAll(count: number): void {
	if (!count) return;
	const refusal = clearAllRefusal();
	const armed = !refusal && Date.now() < clearAllArmedUntil;
	tipButton(
		CONTENT_LEFT,
		CLEAR_ALL_TOP,
		CLEAR_ALL_WIDTH,
		CLEAR_ALL_HEIGHT,
		armed ? "Confirm?" : "Forget All",
		refusal ? "#ddd" : armed ? "#ffb3b3" : "#ffe0e0",
		"",
		refusal ? "Not while anything has hold of you" : "Forgets every trigger, asks once first",
		!!refusal,
	);
	drawLeftTextWrap(
		refusal ??
			(armed
				? `Click again to forget ${count === 1 ? "it" : `all ${count}`}, including any you cannot see. This cannot be undone.`
				: `Forgets ${count === 1 ? "the 1 trigger" : `all ${count} triggers`}, including any you cannot see.`),
		CLEAR_ALL_NOTE_X,
		CLEAR_ALL_TOP + CLEAR_ALL_HEIGHT / 2,
		CLEAR_ALL_NOTE_WIDTH,
		CLEAR_ALL_HEIGHT + 20,
		refusal || armed ? "#a00000" : "Gray",
	);
}

function drawPlantedDetail(holding: boolean): void {
	let y = PLANTED_ROW_TOP + 20;
	for (const line of describeTriggerDetail(plantedDetail, false)) {
		drawLeftTextWrap(line, CONTENT_LEFT, y, PANEL_WIDTH - 120, 64, "Black");
		y += 70;
	}
	tipButton(CONTENT_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT, "Back", "White", "", "Back to the list");
	drawPurgeButton(DETAIL_PURGE_LEFT, CLEAR_ALL_TOP, CLEAR_ALL_HEIGHT, holding);
}

/** Remove one trigger, or say why not. Exported for the suite, which drives it without a canvas. */
export function purgePlanted(index: number): string {
	// v1.29.0: her setting decides what a try does (removal.ts). A struggle says its own outcome.
	return tryForgetTrigger(index);
}

/** Clear All's click: refuse with the reason, arm, or clear. Exported for the suite. */
export function clickClearAll(): string {
	const refusal = clearAllRefusal();
	if (refusal) {
		clearAllArmedUntil = 0;
		return refusal;
	}
	if (Date.now() > clearAllArmedUntil) {
		clearAllArmedUntil = Date.now() + CLEAR_ALL_ARM_MS;
		return "Click Forget All again within 5 seconds to forget every trigger planted in you.";
	}
	clearAllArmedUntil = 0;
	const n = forgetAllTriggers();
	return `Forgot ${n === 1 ? "1 trigger" : `${n} triggers`}.`;
}

/** Every click on this tab is consumed, hit or miss: one falling through would reach the Stats
 * tab's handling below, whose Export/Import/Reset buttons sit at these same coordinates. */
export function clickPlanted(): boolean {
	const all = sweptTriggers();
	if (plantedDetail) {
		if (MouseIn(CONTENT_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT)) {
			plantedDetail = 0;
		} else if (MouseIn(DETAIL_PURGE_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT)) {
			const before = all.length;
			const said = purgePlanted(plantedDetail);
			if (said) notifyLocal(said);
			if (sweptTriggers().length < before) plantedDetail = 0;
		}
		return true;
	}
	const pages = plantedPageCount(all.length);
	const to = clickPager(plantedPage, pages);
	if (to !== null) {
		plantedPage = to;
		return true;
	}
	const start = plantedPage * PLANTED_ROWS_PER_PAGE;
	const onPage = Math.min(PLANTED_ROWS_PER_PAGE, all.length - start);
	for (let slot = 0; slot < onPage; slot++) {
		const top = plantedRowTop(slot);
		if (MouseIn(PLANTED_DETAILS_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT)) {
			plantedDetail = start + slot + 1;
			return true;
		}
		if (MouseIn(PLANTED_PURGE_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT)) {
			const said = purgePlanted(start + slot + 1);
			if (said) notifyLocal(said);
			return true;
		}
	}
	if (all.length && MouseIn(CONTENT_LEFT, CLEAR_ALL_TOP, CLEAR_ALL_WIDTH, CLEAR_ALL_HEIGHT)) {
		notifyLocal(clickClearAll());
	}
	return true;
}

/** Back to the list, nothing armed: on every change of tab. */
export function closePlantedDetail(): void {
	plantedDetail = 0;
	clearAllArmedUntil = 0;
}

/** The first page too: on every visit to the screen. */
export function resetPlanted(): void {
	closePlantedDetail();
	plantedPage = 0;
}
