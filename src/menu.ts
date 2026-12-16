import { announceIfChanged } from "./badge";
import { answerRenewal, extremeBannerText, extremeExpired, extremeLocked, renewalPrompt } from "./extreme";
import { clickHelp, closeHelp, drawHelp, isHelpOpen, openHelp } from "./help";
import { SPIRAL_ICON } from "./icon";
import { keyLockBannerText, keyLocked } from "./keylock";
import { RELEASE_SUFFIX, log, warn } from "./log";
import {
	ABOVE_DURATION,
	DURATION_ID,
	INDUCTION_DROPDOWNS,
	PULSE_COLOR_ID,
	PULSE_HEX_ID,
	TRANCE_DROPDOWNS,
	TRIGGER_DROPDOWNS,
	drawDurationControl,
	drawPulseControls,
	pulseControlsHeight,
	removePulseHexInput,
	tranceDropdownsHeight,
} from "./menu-choices";
import { clickDepthGates, depthControlIds, depthHeight, drawDepthGates } from "./menu-depth";
import {
	GENERAL_DROPDOWNS,
	clickDataBlock,
	clickLimitsBlock,
	clickSafewordBlock,
	dataBlockHeight,
	drawDataBlock,
	drawLimitsBlock,
	drawSafewordBlock,
	limitsBlockHeight,
	safewordBlockHeight,
} from "./menu-general";
import {
	GROUP_HEIGHT,
	GROUP_INDENT,
	GROUP_SEARCH_ID,
	type ListItem,
	type Row,
	SEARCH_BAND,
	clickGroupConfirm,
	clickGroupSearch,
	clickHeading,
	drawGroupConfirm,
	drawGroupSearch,
	drawHeading,
	drawRowMatch,
	hasGroups,
	isHeading,
	itemHeight,
	leaveGroupTab,
	resetGroups,
	shownItems,
} from "./menu-groups";
import {
	BOX_LEFT,
	type DropdownRow,
	ROWS_TOP,
	ROW_SPACING,
	drawDropdowns,
	dropdownSlot,
	noteRowsDrawn,
	notifyLocal,
	ownLocked,
	removeControls,
	removeDropdowns,
	rowScroll,
	rowsDrawnAt,
	settingsLocked,
} from "./menu-parts";
import { clickPlanted, closePlantedDetail, drawPlanted, resetPlanted } from "./menu-planted";
import { SET_RENAME_ID, clickSets, drawSets } from "./menu-sets";
import { DECAY_ID, TRUST_SEARCH_ID, clickStats, drawStats, resetStats } from "./menu-stats";
import { onToggle } from "./menu-toggle";
import { tellPlayer } from "./notify";
import {
	BACK_LEFT,
	BACK_SIZE,
	BACK_TOP,
	BLURB_Y,
	PANEL_HEIGHT,
	PANEL_LEFT,
	PANEL_TOP,
	PANEL_WIDTH,
	TITLE_Y,
	clampScroll,
	clearTipOverlap,
	clickScrollBar,
	drawLeftTextFit,
	drawLeftTextWrap,
	drawScrollArea,
	drawTabsAndPanel,
	flushTip,
	mouseInScroll,
	scrollBy,
	scrollContentWidth,
	scrollNeeded,
	scrollShows,
	scrollY,
	tabHitIndex,
	tipArea,
	tipButton,
} from "./panel";
import { safewordIsOff, safewordOffRefusal } from "./safeword-off";
import { FeatureToggles, getFeatures, getTriggerView, setFeature } from "./storage";
import { clickWizard, drawWizard, shouldShowWizard, startWizard } from "./wizard";

// Registered via BC's real extension-settings screen (Screens/Character/Preference/
// Preference.js, PreferenceRegisterExtensionSetting) — adds one button into
// Preferences > Extensions, same mechanism LSCG uses. All draw/click coordinates and
// primitive signatures below (DrawCheckbox, DrawText, MouseIn, DrawRect, DrawEmptyRect)
// are verified against the live client source, not guessed.
//
// LAYOUT: tabs across the top, one group of settings visible at a time. Replaced a
// three-groups-in-two-columns sheet that was already at the edge of the canvas at twelve
// rows; tabs mean the next group costs a tab rather than a redesign. The previous layout
// is tagged `menu-checkbox-layout` in git if it needs to come back.

interface Tab {
	name: string;
	blurb: string;
	/** Checkbox tabs, with optional group headings. Omitted for a tab that draws itself. */
	rows?: ListItem[];
	/** Checkboxes held above the scrolling list, always in view, side by side (job3.md §2C). */
	fixedRows?: Row[];
	/** Read-only tabs supply their own drawing instead of a row list. */
	render?: () => void;
	/** Drawn AFTER the rows, for a tab that has both checkboxes and other controls. */
	extra?: () => void;
	/** A tab that draws itself usually has to handle its own clicks too. Returns true when it
	 * consumed the click, so the generic row handling below knows to stop. */
	clickExtra?: () => boolean;
	/** A control that scrolls with the checkbox rows, drawn below the last of them. `top` is
	 * its screen y; `width` is what it may use before the scroll bar. */
	scrollExtra?: {
		height: () => number;
		draw: (top: number, width: number) => void;
		click: (top: number) => boolean;
		/** Called instead of draw while it is scrolled wholly out of view, for a control that owns
		 * a DOM element, which the scroll area's clip cannot hide. */
		hide?: () => void;
	};
	/** The DOM controls it can own: taken away when it is not the tab showing, and on every exit. */
	domIds?: () => string[];
	/** Where the rows' scroll area ends, for a tab with fixed controls under it. Default: the
	 * panel floor. */
	rowsBottom?: number;
}

const TABS: Tab[] = [
	{
		name: "Permissions",
		blurb: "What others may do to you. All off by default. Triggers are persistent and outlive the session.",
		// v0.100.0 (job3.md): the master switch and the lock held at the top, always in view, and the
		// rest grouped under headings that fold (v1.59.0, menu-groups.ts). How inductions reach you moved to its own tab.
		domIds: () => [GROUP_SEARCH_ID],
		fixedRows: [
			{ key: "hypnoEnabled", label: "Hypnosis Enabled", tip: "The master switch. Off: nobody can hypnotize you, and a trance on you now ends, the same as the safeword." },
			{ key: "lockedWhileHypnotized", label: "Lock settings while a session is on you", tip: "While a session is on you, this screen is read-only until it ends. /echs safeword always works." },
		],
		rows: [
			{ heading: "Body" },
			{ key: "movementRestriction", label: "Movement Restriction", tip: "Lets you be held still: you cannot change your own pose, leave the room or walk on a map. Others can still adjust you." },
			{ key: "postureControl", label: "Posture Control", tip: "Lets them pose you: kneel, stand, all fours, lie down, arm poses. Also your face: eyes closed, mouth open, a smile, a blush." },
			{ key: "followControl", label: "Follow / Leash", tip: "\"Follow me\": you stay at their side, across room changes, on Bondage Club's own leash. Needs your BC setting that lets others leash you." },
			{ key: "stayControl", label: "Stay in the Room", tip: "\"You cannot leave this room\": the Leave button stays blocked while you are in that room, but you can still move. It holds even after they leave." },
			{ key: "clothingRestriction", label: "Clothing Restriction", tip: "Locks you out of the wardrobe while you are under." },
			{ key: "undressControl", label: "Undressing", tip: "Lets them have you take clothes off (\"take something off\", \"strip\")." },
			{ heading: "Voice & senses" },
			{ key: "speechRestriction", label: "Speech Restriction", tip: "\"You cannot speak\": mutes your room chat. Slash commands always get through." },
			{ key: "forcedSpeech", label: "Made to Speak (words said for you, or that you must say)", tip: "\"You will say 'I obey'\" says the words for you, now or from a trigger. \"Repeat after me: I obey\" makes you say them yourself: nothing else comes out until you do (emotes, OOC and commands still work). A gag still garbles them." },
			{ key: "hearingControl", label: "Hearing (hear only one voice, or only your name)", tip: "\"You hear only my voice\", or only lines with your name in them. Emotes and (out of character) text still get through." },
			{ key: "sightControl", label: "Sight (dimmed, very dark, or blind)", tip: "Dimmed, very dark, or blind: Bondage Club's own blindness, capped by your BC sensory settings. Nobody else sees a change." },
			{ key: "anonymousControl", label: "Anonymous (nobody has a name)", tip: "\"You don't know who anyone is\": on your screen everyone else gets a vague label instead of a name (Someone, A stranger, A figure...), one each and the same everywhere: in chat, actions and under their characters. Anything said OOC, in brackets, keeps its name. Nobody else sees a change." },
			{ key: "forgetControl", label: "Forgetting (the trance is gone when you wake)", tip: "When you wake, that part of the trance folds away in your chat into one gap line. OOC lines stay. Your hypnotist can give it back; the safeword always does. Only your screen changes." },
			{ key: "illusionControl", label: "Illusions (you see yourself otherwise)", tip: "Your own screen shows you otherwise than you are: still in clothes you were stripped of, naked while dressed, or tied up while free. Nobody else sees it." },
			{ heading: "Touch & arousal" },
			{ key: "selfTouchControl", label: "Self-Touch Control", tip: "\"You cannot touch yourself\" blocks your own touches on yourself; \"you cannot touch others\" your touches and items on anyone else." },
			{ key: "compelActivity", label: "Made to Act (touch yourself on command)", tip: "Lets them have you act on yourself on command (\"touch your breasts\")." },
			{ key: "compelTouchOthers", label: "Made to Touch Others", needs: "compelActivity", tip: "Lets them aim those commands at someone else in the room (\"kiss Rei\"). Not needed for the hypnotist themselves." },
			{ key: "arousalControl", label: "Arousal & Orgasm", tip: "Arousal raised or lowered, orgasm denied or forced, and numbness." },
		],
	},
	{
		// v0.100.0 (job3.md §2A): how someone gets you under, out of the Permissions list where these
		// sat at the bottom, three screens down. "Sink deeper" came from the Depth tab.
		name: "Inductions",
		blurb: "How someone gets you under: how many tries they get, whether you are asked, and how deep they can take you.",
		rows: [],
		domIds: () => INDUCTION_DROPDOWNS.map((d) => d.id),
		scrollExtra: dropdownsExtra(() => INDUCTION_DROPDOWNS),
	},
	{
		name: "Trance Defaults",
		blurb: "What being under is like, and what the room sees of it. On by default — this is the trance itself, not something granted.",
		domIds: () => [...TRANCE_DROPDOWNS.map((d) => d.id), PULSE_COLOR_ID, PULSE_HEX_ID],
		rows: [
			{ key: "tranceCannotMove", label: "Cannot Move" },
			{ key: "tranceNoOneMoves", label: "...and no one else can move you either", needs: "tranceCannotMove" },
			{ key: "tranceCannotSpeak", label: "Cannot Speak" },
			{ key: "blockOOC", label: "Silence OOC too (text in parentheses)" },
			{ key: "tranceClothingFreeze", label: "Clothes Look Unchanged" },
			{ key: "roomSeesReactions", label: "Others See Your Reactions" },
		],
		scrollExtra: {
			// The screen effect and the eyes (v1.9.1, v1.10.0), then the pulse colour. Where others'
			// icons go and the popup moved to General (v1.16.37).
			height: () => tranceDropdownsHeight() + pulseControlsHeight(),
			draw: (top, width) => {
				drawDropdowns(TRANCE_DROPDOWNS, top, width);
				drawPulseControls(top + tranceDropdownsHeight(), width);
			},
			click: () => false,
			hide: () => {
				removePulseHexInput();
				removeDropdowns(TRANCE_DROPDOWNS);
			},
		},
	},
	{
		name: "Awareness",
		blurb: "What you can be made unaware of. Hides the chat message only, unless you tick the screen box: your own screen still shows the truth (that is Illusions), and arousal still applies.",
		rows: [
			{ key: "suppressClothing", label: "Clothing Changes" },
			{ key: "suppressBondage", label: "Bondage Changes" },
			{ key: "hideBondageSight", label: "...and hide the bondage on your own screen" },
			{ key: "suppressActivities", label: "Touches / Activities" },
			{ key: "suppressTriggerSetup", label: "Trigger setup (hide what is planted)" },
		],
	},
	{
		// Triggers earned their own tab once there were three settings for them — a
		// permission, a scope and a duration. DW asked where the duration belonged, and
		// the honest answer was "nowhere yet".
		name: "Triggers",
		blurb: "Things that outlast the session. Both need a Deep trance by default, and someone you let use lasting effects.",
		domIds: () => [...TRIGGER_DROPDOWNS.map((d) => d.id), DURATION_ID],
		rows: [
			{ key: "triggerControl", label: "Allow triggers to be planted in you" },
			{ key: "carryForward", label: "Suggestions that outlive the trance" },
			{ key: "selfTrigger", label: "You can fire your own triggers" },
			{ key: "showTriggerWords", label: "Show trigger words when you list them" },
			{ key: "strictTriggerMatch", label: "Triggers fire only on whole words" },
		],
		// v1.16.37 (review F8): one scrolling page. The tick boxes had a box about four rows tall, the
		// fifth cut through by the label of the dropdowns fixed under it. Who else may fire them, the
		// longest a new one lasts, how long a fired one lasts, fading, drops, and her own list.
		scrollExtra: {
			height: () => (TRIGGER_DROPDOWNS.length + 1) * dropdownSlot(),
			draw: (top, width) => {
				drawDropdowns(TRIGGER_DROPDOWNS.slice(0, ABOVE_DURATION), top, width);
				drawDurationControl(top + ABOVE_DURATION * dropdownSlot(), width);
				drawDropdowns(TRIGGER_DROPDOWNS.slice(ABOVE_DURATION), top + (ABOVE_DURATION + 1) * dropdownSlot(), width);
			},
			click: () => false,
			hide: () => {
				removeDropdowns(TRIGGER_DROPDOWNS);
				removeControls([DURATION_ID]);
			},
		},
	},
	{
		// The trigger inspector (v0.88.0, design.md "Trigger Overhaul", decisions 7-9). A tab of its
		// own because it is a LIST, which grows, and the Triggers tab is already full of controls.
		name: "Planted",
		blurb: "Triggers planted in you. Details shows what one does; Forget gets rid of it for good.",
		render: drawPlanted,
		clickExtra: clickPlanted,
	},
	{
		// Trigger sets (v1.28.0, DW: "a tab in settings ... where you can keep and track your sets", and
		// "I was not thinking of the settings to be a full editor"): a list, each set's lines to read,
		// rename and forget. Recording, planting and teaching are in the popup. Not under the settings
		// locks: a set is the hypnotist's own words, not something that may be done to her.
		name: "Sets",
		blurb: "Your trigger sets. Record, plant and teach them from the popup's Sets tab.",
		domIds: () => [SET_RENAME_ID],
		render: drawSets,
		clickExtra: clickSets,
	},
	{
		// Depth earned its own tab rather than a column beside the permissions: thirteen
		// features times a tier control is more than the Permissions tab can carry, and the
		// two questions are genuinely different anyway. The checkbox asks "may they ever";
		// this asks "how far under do I have to be first".
		name: "Depth",
		blurb: "How deep you must be before each thing can reach you. The checkbox still has to be on.",
		domIds: depthControlIds,
		// v1.16.37 (review F8): scrolls like every other tab; it used Prev/Next pages.
		rows: [],
		scrollExtra: {
			height: depthHeight,
			draw: drawDepthGates,
			click: clickDepthGates,
			hide: () => {
				removeControls(depthControlIds());
			},
		},
	},
	{
		name: "Stats",
		blurb: "Trust and experience. Counts are shown because they are what is actually stored.",
		domIds: () => [DECAY_ID, TRUST_SEARCH_ID],
		render: drawStats,
		clickExtra: clickStats,
	},
	// v1.16.37 (review F8, DW): how ECHS behaves for you, moved off Trance Defaults, which is about
	// the trance. Last in the column (DW). Keyholders reach it with full keys only (DW).
	{
		name: "General",
		blurb: "How ECHS behaves for you: a safety net, what you see, and what others see of you. Only a full keyholder can change these.",
		domIds: () => GENERAL_DROPDOWNS.map((d) => d.id),
		rows: [
			{ key: "releaseOnDisconnect", label: "Release everything if you disconnect" },
			{ key: "commandPulse", label: "Pulse when a command lands or a trigger fires" },
			{ key: "showEchsIcon", label: "Show others that I run ECHS (a spiral over you in rooms)" },
		],
		// The two dropdowns, then the safeword (v1.28.1, DW), then Export / Import / Reset (v1.16.38, DW;
		// on Stats before).
		scrollExtra: {
			// v1.50.0: Hard limits between the safeword and the data, both her own consent lines.
			height: () => GENERAL_DROPDOWNS.length * dropdownSlot() + safewordBlockHeight() + limitsBlockHeight() + dataBlockHeight(),
			draw: (top, width) => {
				drawDropdowns(GENERAL_DROPDOWNS, top, width);
				drawSafewordBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot(), width);
				drawLimitsBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot() + safewordBlockHeight(), width);
				drawDataBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot() + safewordBlockHeight() + limitsBlockHeight(), width);
			},
			click: (top) =>
				clickSafewordBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot()) ||
				clickLimitsBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot() + safewordBlockHeight()) ||
				clickDataBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot() + safewordBlockHeight() + limitsBlockHeight()),
			hide: () => removeDropdowns(GENERAL_DROPDOWNS),
		},
	},
];

/** The tabs a keyholder can reach (v1.14.0, job5.md; DW): their tick boxes, and (v1.14.1)
 * remoteChoices() on Inductions and Trance Defaults; (v1.16.2, job6.md stage 3) for full keys the
 * Triggers tab's choices, the Depth tab, and trust fading from Stats. In screen order. */
export const REMOTE_TABS = ["Permissions", "Inductions", "Trance Defaults", "Awareness", "Triggers", "Depth", "Stats", "General"];

export type RemoteRow = { key: keyof FeatureToggles; label: string; tab: string; heading: string; needs?: keyof FeatureToggles };

/** Every tick box a keyholder may switch, read from the tabs themselves so the remote can never
 * offer one the settings screen does not have, or miss one it gains. In screen order. */
export function remoteRows(): RemoteRow[] {
	const out: RemoteRow[] = [];
	for (const tab of TABS.filter((t) => REMOTE_TABS.includes(t.name))) {
		for (const r of tab.fixedRows ?? []) out.push({ key: r.key, label: r.label, tab: tab.name, heading: "", needs: r.needs });
		let heading = "";
		for (const item of tab.rows ?? []) {
			if (isHeading(item)) heading = item.heading;
			else out.push({ key: item.key, label: item.label, tab: tab.name, heading, needs: item.needs });
		}
	}
	return out;
}

function visibleTabs(): Tab[] {
	// Every tab, Stats included (v1.16.37: the Advanced button that hid it went to make room for General).
	const tabs = TABS;
	// "My triggers list: Hidden" turns the Planted tab off (v1.16.30, DW).
	return getTriggerView() === "hidden" ? tabs.filter((t) => t.name !== "Planted") : tabs;
}

/** The settings tabs shown now, by name. For the suite. */
export function visibleTabNames(): string[] {
	return visibleTabs().map((t) => t.name);
}

let activeTab = 0;

// --- Geometry ------------------------------------------------------------------------
// Screen chrome (tabs, panel, exit icon, text helpers) lives in panel.ts, shared with the
// help screen. What stays here is what only the settings screen has: checkbox rows and the
// data buttons.
/** Sits left of the exit icon at 1815, same size, so the two read as a pair. */
const HELP_LEFT = 1700;
const SETUP_WIDTH = 170;
const SETUP_LEFT = HELP_LEFT - SETUP_WIDTH - 20;
const HELP_TOP = BACK_TOP;
const HELP_SIZE = BACK_SIZE;
const BOX_SIZE = 70;

/** A list of dropdowns as a tab's scrolling extra. */
function dropdownsExtra(rows: () => DropdownRow[]): NonNullable<Tab["scrollExtra"]> {
	return {
		height: () => rows().length * dropdownSlot(),
		draw: (top, width) => drawDropdowns(rows(), top, width),
		click: () => false,
		hide: () => removeDropdowns(rows()),
	};
}

/** Every DOM control this screen can own. */
function ownedControlIds(): string[] {
	return [...new Set(TABS.flatMap((t) => t.domIds?.() ?? []))];
}

/** Remove every DOM control this screen owns. Called from all three exits. */
function removeScopeControl(): void {
	removeControls(ownedControlIds());
}

/** DOM controls are real elements over the canvas, so each one has to be taken away the moment its
 * own tab stops showing, or it floats on top of whatever is drawn next. */
function syncTabControls(tab: Tab): void {
	const keep = new Set(tab.domIds?.() ?? []);
	removeControls(ownedControlIds().filter((id) => !keep.has(id)));
}
/** The tab's blurb: up to two lines, centred just above the rows. */
const BLURB_HEIGHT = 62;
/** The fixed rows' band above the list: one row of checkboxes, and a gap under it. */
const FIXED_BAND = 92;
/** Where the second fixed checkbox starts, so two fit side by side. */
const FIXED_COLUMN = 560;
/** How far a dependent row is indented under the row it needs. */
const INDENT = 60;
/** Space above the first row inside the area, so the first box does not touch its top. */
const ROWS_PAD = 10;
/** The area stops this far above the panel floor. */
const ROWS_FLOOR_GAP = 20;
const ROWS_ON_SCREEN_MS = 500;

/** Where the search box's band starts, under the fixed rows. */
function searchTop(tab: Tab): number {
	return ROWS_TOP + (tab.fixedRows?.length ? FIXED_BAND : 0);
}

function layoutRows(tab: Tab): void {
	rowScroll.step = ROW_SPACING;
	rowScroll.top = searchTop(tab) + (hasGroups(tab.rows ?? []) ? SEARCH_BAND : 0);
	rowScroll.height = (tab.rowsBottom ?? PANEL_TOP + PANEL_HEIGHT - ROWS_FLOOR_GAP) - rowScroll.top;
	rowScroll.content = ROWS_PAD + itemsHeight(shownItems(tab.rows ?? [])) + (tab.scrollExtra?.height() ?? 0);
	clampScroll(rowScroll);
}

function itemsHeight(items: ListItem[]): number {
	return items.reduce((h, item) => h + itemHeight(item), 0);
}

/** The items showing (rows of a folded group are not), each with its screen y, scroll applied. */
function placedItems(tab: Tab): { item: ListItem; top: number }[] {
	let y = ROWS_PAD;
	return shownItems(tab.rows ?? []).map((item) => {
		const top = scrollY(rowScroll, y);
		y += itemHeight(item);
		return { item, top };
	});
}

/** A row's checkbox left edge: in from its group's heading, and from the row it needs. */
function rowLeft(tab: Tab, row: Row): number {
	return BOX_LEFT + (hasGroups(tab.rows ?? []) ? GROUP_INDENT : 0) + (row.needs ? INDENT : 0);
}

function scrollExtraTop(tab: Tab): number {
	return scrollY(rowScroll, ROWS_PAD + itemsHeight(shownItems(tab.rows ?? [])));
}

/** The fixed rows' checkbox left edges. */
function fixedLeft(i: number): number {
	return BOX_LEFT + i * FIXED_COLUMN;
}

function onSettingsWheel(event: WheelEvent): void {
	if (Date.now() - rowsDrawnAt > ROWS_ON_SCREEN_MS) return;
	if (!scrollNeeded(rowScroll) || !mouseInScroll(rowScroll) || !event.deltaY) return;
	// One row per notch, whatever the device reports: a trackpad sends many small deltas and a
	// mouse a few large ones, and pixel-exact scrolling would leave rows cut in half.
	scrollBy(rowScroll, Math.sign(event.deltaY) * rowScroll.step);
}

/** BC's extension-settings hooks do not forward the wheel (R132 Extensions.js has no wheel
 * member), so the screen listens on the canvas itself, from load to exit/unload. The arrows
 * work without it; a failure to attach is said, not swallowed. */
function attachWheel(): void {
	try {
		MainCanvas.canvas.addEventListener("wheel", onSettingsWheel);
	} catch (e) {
		warn("settings: could not listen for the mouse wheel; use the scroll arrows", e);
	}
}

function detachWheel(): void {
	try {
		MainCanvas.canvas.removeEventListener("wheel", onSettingsWheel);
	} catch {
		// Nothing was attached.
	}
}

/** May she not click this top-of-tab box to `next`? Locked as the rest of the screen is, except that
 * switching ECHS off always works under the keyholder lock (job6.md §5). */
export function fixedRowLocked(key: keyof FeatureToggles, next: boolean): boolean {
	// v1.27.0 (DW, "Held too"): with her safeword off, switching hypnosis off is held as well.
	if (key === "hypnoEnabled" && !next && safewordIsOff()) return true;
	if (!settingsLocked()) return false;
	return !(key === "hypnoEnabled" && !next && !ownLocked());
}

const LOCK_BANNER_BACK = "#ffe3a3";
const LOCK_BANNER_TEXT = "#5c3d00";

// --- The Extreme renewal prompt (v0.99.0, job2.md §4B) -------------------------------------------
// When a lock period has run out, opening the settings shows this instead of the tabs. The settings
// stay read-only until one of the two is chosen; leaving with the exit icon just asks again next time.
const RENEW_LEFT = PANEL_LEFT + 120;
const RENEW_TOP = PANEL_TOP + 360;
const RENEW_WIDTH = 520;
const RENEW_HEIGHT = 80;
const RENEW_GAP = 60;

function drawRenewalPrompt(): void {
	const p = renewalPrompt();
	if (!p) return;
	DrawText(`Erotic Chat Hypnosis Suite (ECHS) v${__VERSION__}${RELEASE_SUFFIX} — Extreme`, MainCanvasWidth / 2, TITLE_Y, "Black");
	tipButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Decide later (your settings stay read-only)");
	DrawRect(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT, "White");
	DrawEmptyRect(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT, "Black", 3);
	drawLeftTextWrap(p.title, PANEL_LEFT + 60, PANEL_TOP + 120, PANEL_WIDTH - 120, 120, "Black");
	drawLeftTextWrap(
		"Either way, nothing in your settings changes now. Renewing keeps them read-only; unlocking makes them editable again.",
		PANEL_LEFT + 60, PANEL_TOP + 250, PANEL_WIDTH - 120, 90, "#555",
	);
	DrawButton(RENEW_LEFT, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT, p.unlock, "White", "", "");
	DrawButton(RENEW_LEFT + RENEW_WIDTH + RENEW_GAP, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT, p.renew, "#ffe0e0", "", "");
}

/** Exported for the suite. `renew` true is the right-hand button. */
export function clickRenewal(renew: boolean): string {
	const said = answerRenewal(renew);
	notifyLocal(said);
	return said;
}

function clickRenewalPrompt(): void {
	if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
		PreferenceSubscreenExtensionsClear();
	} else if (MouseIn(RENEW_LEFT, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT)) {
		clickRenewal(false);
	} else if (MouseIn(RENEW_LEFT + RENEW_WIDTH + RENEW_GAP, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT)) {
		clickRenewal(true);
	}
}

/** The Identifier this add-on registers under, used both to register the settings screen
 * below and to find it again when a chat command jumps straight to the help. */
const EXTENSION_ID = "HypnosisAddon";

/** The label on our entry in the Preferences > Extensions list.
 *
 * Deliberately the abbreviation and not the full name: BC draws this into a fixed-width list
 * button, the text it replaced was 15 characters, and "Erotic Chat Hypnosis Suite" is 26 — the
 * screen titles carry the full name where there is room for it.
 *
 * Exported because commands.ts spells out the manual path to this same entry for anyone whose
 * `/echs help` jump cannot run. That string is BUILT from this one rather than repeating it:
 * renaming one and not the other would send the player looking for a label that is not there,
 * and nothing at runtime would notice. */
export const EXTENSION_BUTTON_TEXT = "ECHS Hypnosis";

/** Open Preferences > Extensions > ECHS Hypnosis with the on-screen guide already showing —
 * the target of `/echs help`, so the full illustrated guide is one line away from chat.
 *
 * This does exactly what clicking our entry in the Extensions list does (verified against
 * R131): PreferenceOpenSubscreen switches to Preferences and builds the list from any screen,
 * then we enter our own entry — set it current, hide BC's list DOM, run its load — and open
 * help on top. load() closes help as part of its reset, so openHelp() comes last.
 *
 * Every BC global it touches is typeof-guarded: if a future release renames one, this returns
 * false rather than throwing, and the caller points the user at the manual path instead. */
export async function openHelpScreen(): Promise<boolean> {
	return enterSettings(true);
}

/** Open Preferences > Extensions > ECHS Hypnosis on its first tab, no guide: the ECHS popup's gear
 * (v1.13.4, DW). The same entry as `/echs help`, checked again against R134 (Preference.js
 * PreferenceOpenSubscreen, Extensions.js's list click). Leaving it is the game's own way back. */
export async function openSettingsScreen(): Promise<boolean> {
	return enterSettings(false);
}

async function enterSettings(withHelp: boolean): Promise<boolean> {
	try {
		if (typeof PreferenceOpenSubscreen !== "function" || typeof PreferenceExtensionsSettings === "undefined") {
			return false;
		}
		await PreferenceOpenSubscreen("Extensions");
		const screen = PreferenceExtensionsSettings[EXTENSION_ID];
		if (!screen) return false;
		PreferenceExtensionsCurrent = screen;
		// Mirror the list-entry click: hide BC's own Extensions list DOM so it does not float
		// over our canvas help. Best-effort — the guide still draws if these globals moved.
		if (typeof ElementWrap === "function" && typeof PreferenceIDs !== "undefined") {
			ElementWrap(PreferenceIDs.subscreen)?.toggleAttribute("hidden", true);
		}
		screen.load?.();
		if (withHelp) openHelp();
		return true;
	} catch {
		return false;
	}
}

/** One frame of the settings screen. Buttons queue their hover tip; run() draws it last. */
function runSettings(): void {
	noteRowsDrawn(0);
	if (isHelpOpen()) {
		// DOM controls belong to the settings screen and would float over the help
		// text, which is canvas — they have to go before help draws over them.
		removeScopeControl();
		drawHelp("Erotic Chat Hypnosis Suite (ECHS) — help");
		return;
	}
	// A run-out Extreme period owns the screen until it is answered (job2.md §4B).
	if (extremeExpired()) {
		removeScopeControl();
		drawRenewalPrompt();
		return;
	}
	// First-run (or re-run) setup owns the whole screen; it is never shown mid-session,
	// because it changes consent settings and those are locked while a trance is on you.
	if (shouldShowWizard() && !settingsLocked()) {
		removeScopeControl();
		tipButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Exit");
		drawWizard();
		return;
	}
	// The version rides the title rather than getting a line of its own: it is the one
	// place a player already looks when something is not behaving, and DrawText here is
	// centred on a 2000-wide canvas with room to spare. Same __VERSION__ define as the
	// chat banner and the corner watermark, so all three cannot disagree.
	DrawText(`Erotic Chat Hypnosis Suite (ECHS) v${__VERSION__}${RELEASE_SUFFIX} — settings`, MainCanvasWidth / 2, TITLE_Y, "Black");
	tipButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Exit");
	tipButton(HELP_LEFT, HELP_TOP, HELP_SIZE, HELP_SIZE, "?", "White", "", "How this add-on works");
	if (!settingsLocked()) {
		tipButton(SETUP_LEFT, HELP_TOP, SETUP_WIDTH, HELP_SIZE, "Setup", "White", "", "Run the setup again");
	}

	const tabs = visibleTabs();
	if (activeTab >= tabs.length) activeTab = 0;
	drawTabsAndPanel(tabs.map((t) => t.name), activeTab);

	const tab = tabs[activeTab];
	const locked = settingsLocked();
	// Fitted, not just drawn: these run long, and the panel edge is not a hint the
	// canvas takes on its own.
	if (locked) {
		// A banner rather than the grey blurb line it replaces (v0.98.0, job.md): greyed controls
		// alone read as a broken screen, not a locked one.
		DrawRect(BOX_LEFT - 20, BLURB_Y - 24, PANEL_LEFT + PANEL_WIDTH - BOX_LEFT, 48, LOCK_BANNER_BACK);
		drawLeftTextFit(
			extremeLocked()
				? extremeBannerText()
				: keyLocked() && !ownLocked()
					? keyLockBannerText()
					: "Read-only: locked while someone is working on you, until the session ends. /echs safeword always works.",
			BOX_LEFT,
			BLURB_Y,
			PANEL_LEFT + PANEL_WIDTH - BOX_LEFT - 40,
			LOCK_BANNER_TEXT,
		);
	} else {
		// Wrapped onto two lines, not cut with "…" (v1.16.37, review F8): the cut fell exactly where the
		// blurb said something ("…(that is Clothing Illu…"). Above the rows, which start at 270.
		drawLeftTextWrap(tab.blurb, BOX_LEFT, BLURB_Y - 3, PANEL_LEFT + PANEL_WIDTH - BOX_LEFT - 40, BLURB_HEIGHT, "Gray", 26, 20);
	}

	syncTabControls(tab);

	if (tab.render) {
		tab.render();
		return;
	}
	const features = getFeatures();
	const rows = tab.rows ?? [];
	// "Allow all of these?" takes the place of the boxes and the list until it is answered.
	if (drawGroupConfirm(rows)) return;
	layoutRows(tab);
	const contentWidth = scrollContentWidth(rowScroll);
	// The fixed rows, above the list and outside its clip: always in view (job3.md §2C).
	(tab.fixedRows ?? []).forEach((row, i) => {
		const left = fixedLeft(i);
		DrawCheckbox(left, ROWS_TOP, BOX_SIZE, BOX_SIZE, "", features[row.key], locked);
		if (row.tip) tipArea(left, ROWS_TOP, FIXED_COLUMN - 20, BOX_SIZE, row.tip);
		drawLeftTextFit(row.label, left + BOX_SIZE + 20, ROWS_TOP + 26, FIXED_COLUMN - BOX_SIZE - 40, locked ? "Gray" : "Black");
	});
	if (hasGroups(rows)) drawGroupSearch(rows, searchTop(tab));
	drawScrollArea(rowScroll, () => {
		for (const { item, top } of placedItems(tab)) {
			if (isHeading(item)) {
				if (scrollShows(rowScroll, top, GROUP_HEIGHT)) drawHeading(rows, item.heading, top, contentWidth);
				continue;
			}
			if (!scrollShows(rowScroll, top, BOX_SIZE)) continue;
			const left = rowLeft(tab, item);
			drawRowMatch(rows, item, top, BOX_SIZE, contentWidth);
			// A dependent row is inert while the row it needs is off.
			const inert = locked || (!!item.needs && !features[item.needs]);
			// Empty label — DrawCheckbox centers its own at a fixed offset regardless of
			// Width, which overlaps the box for anything but very short text. Draw the
			// label ourselves, left-aligned and clear of the box.
			DrawCheckbox(left, top, BOX_SIZE, BOX_SIZE, "", features[item.key], inert);
			// Only while the pointer is in the list: a row half scrolled out would raise it from its clipped half.
			if (item.tip && mouseInScroll(rowScroll)) tipArea(left, top, Math.min(contentWidth - (left - BOX_LEFT), BOX_SIZE + 20 + 640), BOX_SIZE, item.tip);
			drawLeftTextFit(item.label, left + BOX_SIZE + 20, top + 26, contentWidth - (left - BOX_LEFT) - BOX_SIZE - 20, inert ? "Gray" : "Black");
		}
		const extra = tab.scrollExtra;
		if (extra) {
			const top = scrollExtraTop(tab);
			if (scrollShows(rowScroll, top, extra.height())) extra.draw(top, contentWidth);
			else extra.hide?.();
		}
	});
	noteRowsDrawn();
	tab.extra?.();
}

export function installMenu(): void {
	PreferenceRegisterExtensionSetting({
		Identifier: EXTENSION_ID,
		ButtonText: EXTENSION_BUTTON_TEXT,
		// Our spiral icon beside the label in Preferences > Extensions (icon.ts). Undefined
		// if it could not be built, which BC accepts — the entry then shows text only.
		Image: SPIRAL_ICON,
		// Always open on the first tab — coming back to a screen part-way through a
		// previous visit's navigation is disorienting.
		load: () => {
			activeTab = 0;
			resetStats();
			resetPlanted();
			resetGroups();
			rowScroll.offset = 0;
			attachWheel();
			removeScopeControl();
			closeHelp();
		},
		// Every path ends in flushTip, so the hover tip a button queued is drawn last, on top — and
		// any DOM control under it steps aside, since canvas cannot draw over one (DW: the page-3
		// "earned only" tip went under the v0.98.0 number boxes).
		run: () => {
			try {
				runSettings();
			} finally {
				clearTipOverlap(flushTip(), ownedControlIds());
			}
		},
		click: () => {
			if (extremeExpired()) {
				clickRenewalPrompt();
				return;
			}
			if (shouldShowWizard() && !settingsLocked()) {
				if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
					PreferenceSubscreenExtensionsClear();
					return;
				}
				clickWizard();
				return;
			}
			if (isHelpOpen()) {
				clickHelp();
				return;
			}
			if (!settingsLocked() && MouseIn(SETUP_LEFT, HELP_TOP, SETUP_WIDTH, HELP_SIZE)) {
				startWizard();
				return;
			}
			if (MouseIn(HELP_LEFT, HELP_TOP, HELP_SIZE, HELP_SIZE)) {
				removeScopeControl();
				openHelp();
				return;
			}
			if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
				PreferenceSubscreenExtensionsClear();
				return;
			}
			const tabs = visibleTabs();
			const hitTab = tabHitIndex(tabs.length);
			if (hitTab !== null) {
				activeTab = hitTab;
				closePlantedDetail();
				leaveGroupTab();
				rowScroll.offset = 0;
				removeScopeControl();
				return;
			}
			// The scroll bar first: scrolling is not a setting, so it works while locked, and a
			// click on the bar must never reach a row under it.
			const tab = tabs[activeTab];
			if (tab.rows) {
				if (clickGroupConfirm(tab.rows)) return;
				layoutRows(tab);
				if (clickScrollBar(rowScroll)) return;
				if (hasGroups(tab.rows) && clickGroupSearch(tab.rows, searchTop(tab))) return;
			}
			// The fixed rows above the list.
			const fixed = (tab.fixedRows ?? []).find((_, i) => MouseIn(fixedLeft(i), ROWS_TOP, BOX_SIZE, BOX_SIZE));
			if (fixed) {
				const next = !getFeatures()[fixed.key];
				if (fixedRowLocked(fixed.key, next)) {
					if (fixed.key === "hypnoEnabled" && !next && safewordIsOff()) tellPlayer(safewordOffRefusal());
					return;
				}
				setFeature(fixed.key, next);
				onToggle(fixed.key, next);
				log(`${fixed.key} set to ${next}`);
				return;
			}
			// A tab that draws itself handles its own clicks.
			if (tab.clickExtra?.() || tab.render) return;
			// Checked here as well as at draw time, not just relied on visually: a greyed
			// checkbox that still toggles when clicked is worse than no lock at all.
			// Outside the scroll area nothing in the list is clickable: a row scrolled out of
			// view still has coordinates, and they are wherever it WOULD be drawn.
			if (!mouseInScroll(rowScroll)) return;
			if (tab.scrollExtra?.click(scrollExtraTop(tab))) return;
			// Only the visible tab's rows are clickable — hidden tabs' rows occupy the same
			// coordinates, so without this a single click would toggle one row per tab.
			const items = placedItems(tab);
			// A heading folds under the locks too; it checks them itself before it ticks anything.
			if (items.some(({ item, top }) => isHeading(item) && clickHeading(tab.rows ?? [], item.heading, top, scrollContentWidth(rowScroll)))) return;
			if (settingsLocked()) return;
			const features = getFeatures();
			for (const { item, top } of items) {
				if (isHeading(item)) continue;
				if (item.needs && !features[item.needs]) continue; // inert while what it needs is off
				if (!MouseIn(rowLeft(tab, item), top, BOX_SIZE, BOX_SIZE)) continue;
				const next = !features[item.key];
				setFeature(item.key, next);
				onToggle(item.key, next);
				log(`${item.key} set to ${next}`);
				return;
			}
		},
		// Both exit paths matter: exit() for our own back button, unload() for BC tearing
		// the screen down some other way. Missing either leaves the dropdown floating.
		// Both exit paths also close help: it is a module-level flag shared with the remote
		// panel, so leaving it set would greet the next screen with a help page.
		unload: () => {
			removeScopeControl();
			closeHelp();
			detachWheel();
		},
		exit: () => {
			removeScopeControl();
			closeHelp();
			detachWheel();
			// Hypnosis switched on or off here: the room hears at once (People tab, review F10).
			announceIfChanged();
			return true;
		},
	});
}
