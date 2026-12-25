// The ECHS popup (job4.md; DW, 2026-11-21). Players found ECHS hard to use because the typed
// commands are hard to find, and newer add-ons open small floating windows instead. This is ours:
// a round launcher in the chat room, and a window that can be dragged anywhere.
//
// Tabs: Me, People, Suggestions, Triggers, Sets, Access and Commands, with the safeword pinned at
// the bottom. Started as job4.md's stage 1 (the window, the setting, the commands); the rest grew in.
//
// CLICKING FILLS THE CHAT BOX, never sends (DW): the player presses Enter, and can edit the line or
// make it a whisper first. Commands and suggestions are both typed things, so the popup teaches the
// wording instead of hiding it.
//
// THE ONE EXCEPTION IS THE SAFEWORD BUTTON, which runs the safeword at once. Rule 2: it must always
// work, from any state, with nothing between the player and it. A button that only types it would
// put a second step in the way.
//
// HTML, not the canvas. The window is a plain DOM element over BC's page, like BC's own chat log
// and other add-ons' windows, so it can be dragged without fighting BC's click handling. Built and
// removed by a light timer: it shows only on the chat room screen, only while the setting is on.

import { plural } from "./words";
import { log, isTestingMode, RELEASE_SUFFIX } from "./log";
import { roomName } from "./names";
import { versionAtLeast } from "./update";
import { commandHelp } from "./commands";
import { openSettingsScreen, EXTENSION_BUTTON_TEXT } from "./menu";
import {
	safeword,
	getPendingPrompt,
	getPendingExtend,
	isRisingGently,
	isHypnotized,
	isSessionLive,
	currentHypnotistId,
	currentTier,
	inductionStanding,
} from "./session";
import { subjectsUnderUs, requestSafewordFor, getSessionView } from "./session-view";
import { el, chip, setStatus, startStatusFor, currentStatus, clearTypedStatus, typeIt, spokenPart, switchWhisper, chatValue, foldHead, foldGroup, onRedraw, setLineCollector } from "./popup-parts";
import { roomOthers, shownName, induceTarget, popupPeople, PopupPerson } from "./popup-people";
import { keysKey, askHeldSettings, renderKeys } from "./popup-keys";
import { tierLabel, type GateReport } from "./depth";
import { groupMembers, currentGroupName, groupCalling } from "./group";
import { extremeLocked } from "./extreme";
import { suggestCategories, suggestionText, SuggestItem, SuggestCategory, notInTrigger, findSuggestions, findWords, TILE_GROUPS } from "./popup-suggest";
import { pickSlots, pickItems, pickChoices, pickActionId, pickLine, setPendingPick, PICK_IN_COMPULSION_VERSION } from "./popup-items";
import { TOUCH_VERBS, TOUCH_AREAS, PICKER_CHIPS, touchLine, areaAllowed, verbActivity, TouchWho } from "./popup-touch";
import { PLANT_GROUPS, plantedLines, FORGET_ALL, COMPULSION_LINES, compulsionLines, TriggerLine } from "./popup-triggers";
import { askPlanted, plantedNote, plantedStatus, plantedHeading, plantedTitle, plantedState, compulsionNumbers, foundNote } from "./planted";
import { foundLine, PROBE_LINE } from "./discovery";
import { sweptTriggers, triggerRow, triggersHiddenLine, triggerPhrasesVisible, isTriggerInEffect } from "./voice";
import { listTriggers, getTriggerView, getTriggerDecayRate, DECAY_RATES } from "./storage";
import { getPopupEnabled, getPopupWhisper, getPopupPos, setPopupPos, PopupSpot, getPopupSize, setPopupSize, getPopupPins, togglePopupPin, getPopupRecent, notePopupRecent } from "./storage";
import { SPIRAL_ICON } from "./icon";
import { peerFor } from "./badge";
import { setsKey, setRecording, setPlaying, lastSetSummary, startSetRecording, stopSetRecording, cancelSetRecording, plantSet, stopSet, SETS_VERSION, ROUTINE_VERSION, TEACH_VERSION, canTrade, teachSet, askSetList, requestSet, theirSetList, setAsText, readSetText, saveWrittenSet, exportSetText, splitImported, addToSetText, readRoutineText, addRoutineWait, setSize } from "./trigger-sets";
import { spokenCount, MAX_ROUTINE_LINES } from "./routine";
import { listTriggerSets, forgetTriggerSet, MAX_SET_TRIGGERS, getTriggerRemoval, listRemembered, forgetRemembered, listPlantedNotes, MAX_REMEMBERED, type RememberedTrigger } from "./storage";
import { safewordIsOff, safewordOffShort } from "./safeword-off";
import { onNowChips, onYouNow } from "./on-now";

export const POPUP_ID = "echs-popup";
export const LAUNCHER_ID = "echs-popup-launcher";
const STYLE_ID = "echs-popup-style";
const TICK_MS = 250;
/** A press that moves less than this is a click, not a drag. */
const DRAG_SLOP = 5;
export const LAUNCHER_SIZE = 44;
// 440 x 540 since v1.16.41 (review F11): at 340 the tab row wrapped once Suggestions appeared
// ("Commands" alone on a second row), and the long Suggestions and Triggers lists had little room.
// All seven tabs fit on one row at 440 (true since v1.102.4, which tightened them; live test 65 measures it). A size the player set by dragging still wins.
export const WINDOW_WIDTH = 440;
export const WINDOW_HEIGHT = 540;
/** How much of a dragged window must stay on screen, so it can always be caught again. */
const KEEP_VISIBLE = 60;
/** The smallest the window may be resized to (v1.13.2): the tabs and the Safeword button still fit. */
export const MIN_WIDTH = 260;
export const MIN_HEIGHT = 220;
/** How long the size must stay put before it is saved: one save per resize, not one per frame. */
const SIZE_SAVE_MS = 400;

/** The groups shown, in this order. Testing commands only work in the testing room, so they are
 * only listed there. */
const GROUP_ORDER = ["Session", "Data", "Diagnostics", "Testing"];
const GROUP_TITLES: Record<string, string> = {
	Session: "Hypnosis",
	Data: "Your data",
	Diagnostics: "Checking things",
	Testing: "Testing room only",
};

let open = false;
let timer: any = null;
/** Which +/- groups are expanded. Session starts open: it is what a newcomer needs first. */
const expanded = new Set<string>(["Session"]);
export type PopupTab = "me" | "people" | "suggest" | "triggers" | "sets" | "keys" | "commands";
let tab: PopupTab = "people";
/** Which Suggestions groups are open. Trance first: waking and going deeper are needed most. */
const suggestOpen = new Set<string>(["trance"]);
/** Which suggestions have their other wordings showing. */
const altOpen = new Set<string>();
/** The Suggestions tab's Find box (v1.67.0): its id, what is typed, and the groups closed by hand
 * while searching (every group with a match starts open). The groups opened without a search are
 * suggestOpen, untouched by a search, so clearing it puts them back. */
export const SUGGEST_FIND_ID = "echs-pop-suggest-find";
let suggestFind = "";
/** The Commands tab's own search (v1.105.0). */
export const COMMANDS_FIND_ID = "echs-pop-commands-find";
let commandsFind = "";
/** "Only what lands now" (v1.74.0, job17 item 2): hide the lines her report greys, not just grey them. */
let onlyLands = false;
const findShut = new Set<string>();
/** The subject the Suggestions tab is for, when more than one is under you. */
let chosenSubject: number | null = null;
/** The touch picker (v1.19.2): who ("self", "me" or a member number), real or phantom, which touch. */
let pickWho: "self" | "me" | number = "self";
let pickPhantom = false;
let pickVerb = 0;
// The bondage picker (v1.23.0): slot, item, its options, and the search text.
let itemSlot = "ItemArms";
let itemAsset = "";
let itemFilter = "";
let itemChosen: Record<string, number> = {};
/** For switching tabs by themselves only when something CHANGES, never against the player's click. */
let wasSubjectSide = false;
let hadSubjects = 0;
/** Which tab was last drawn, so its scroll position survives a redraw. */
let drawnTab: PopupTab | null = null;
/** The window's changing parts, kept so it can be redrawn as the room changes. */
let bodyEl: any = null;
let statusEl: any = null;
let tabsEl: any = null;
/** What the window last showed, so it is rebuilt only when that changes. */
let shownKey = "";

// --- Pure parts (tested directly) -----------------------------------------------------------

export type PopupCommand = { tag: string; args: string; description: string; text: string };

/** The command groups the popup lists. `testing` decides whether the Testing group appears. */
export function popupGroups(testing: boolean, asSubject = subjectSide() !== null): { group: string; title: string; commands: PopupCommand[] }[] {
	// v1.16.41 (review F11): the list opened with /echs agree, ignore and fight, which answer an
	// induction on you. Unless one is on you (asked, inducing or under), /echs induce comes first.
	const listed = commandHelp();
	const all = asSubject ? listed : [...listed.filter((c) => c.tag === "induce"), ...listed.filter((c) => c.tag !== "induce")];
	return GROUP_ORDER.filter((g) => testing || g !== "Testing")
		.map((group) => ({
			group,
			title: GROUP_TITLES[group] ?? group,
			commands: all
				.filter((c) => c.group === group)
				.map((c) => ({ tag: c.tag, args: c.args, description: c.description, text: commandText(c.tag, c.args) })),
		}))
		.filter((g) => g.commands.length > 0);
}

/** What a click types. A command that takes something gets a trailing space, so the player can type
 * straight on; one that takes nothing is complete as it stands. */
function commandText(tag: string, args: string): string {
	return `/echs ${tag}${args ? " " : ""}`;
}

/** Keeps a box of size w×h inside a view of vw×vh with at least KEEP_VISIBLE of it showing.
 * Small boxes (the launcher) are kept wholly on screen. */
export function clampPos(x: number, y: number, w: number, h: number, vw: number, vh: number): { x: number; y: number } {
	const keepW = Math.min(w, KEEP_VISIBLE);
	const minX = w <= KEEP_VISIBLE ? 0 : keepW - w;
	const maxX = Math.max(0, vw - keepW);
	const maxY = Math.max(0, vh - Math.min(h, KEEP_VISIBLE));
	return { x: Math.min(Math.max(x, minX), maxX), y: Math.min(Math.max(y, 0), maxY) };
}

// --- Finishing a compulsion (v1.16.27) -----------------------------------------------------------
// The Triggers tab types the start of a compulsion ("Sena, when anyone kisses you, "); what it does
// comes from the Suggestions tab. A click there used to replace the line (UI lab review, F2). Now,
// while the chat box still holds exactly that start, a click adds its wording to the end and greys
// what a trigger can't hold (DW, 2026-11-24). Sending the line, or typing over it, ends it.

/** The start typed from the Triggers tab, while it is still what the chat box holds. */
let finishing: string | null = null;
/** And who it is said to. */
let finishingTo: number | null = null;

/** The start being finished, or null once the chat box holds anything else (sent, edited). */
function finishingStart(): string | null {
	if (finishing === null) return null;
	if (spokenPart(chatValue() ?? "").trimEnd() !== finishing.trimEnd()) finishing = null;
	return finishing;
}

/** A Triggers line or choice that leaves the line open for what it does ("…, " with a finish). */
function startsCompulsion(text: string, finish: string | undefined): boolean {
	return !!finish && /,\s*$/.test(text);
}

/** Type a compulsion start and go to Suggestions to finish it. */
function typeStart(status: any, text: string, to: number): void {
	const kept = collectForSet(text);
	if (kept != null) return setStatus(status, kept);
	if (chatValue() === null) return setStatus(status, "No chat box to type into. This works in a chat room.");
	typeIt(status, text, "", to);
	finishing = text;
	finishingTo = to;
	setPopupTab("suggest");
	setStatus(status, "Typed the start. Now click what they will do: it is added to the line.");
}

// The tabs' own files draw the window again through this (popup-parts.ts).
onRedraw(renderBody);

// --- Visibility -------------------------------------------------------------------------------

/** The chat room itself (R134 Common.js `CurrentScreen`), with no character's item menu open over
 * it: that menu (`CurrentCharacter`) is drawn on the same screen, and the launcher would sit on
 * its buttons. */
function inChatRoom(): boolean {
	if (typeof CurrentScreen === "undefined" || CurrentScreen !== "ChatRoom") return false;
	return typeof CurrentCharacter === "undefined" || CurrentCharacter == null;
}

/** One look at the world: build what should be there, remove what should not. Exported so the
 * suite can drive it without a real timer. */
export function popupTick(): void {
	if (typeof document === "undefined" || !document.body) return;
	const show = getPopupEnabled() && inChatRoom();
	const launcher = document.getElementById(LAUNCHER_ID);
	if (!show) {
		launcher?.remove();
		removeWindow();
		return;
	}
	if (!launcher) buildLauncher();
	const win = document.getElementById(POPUP_ID);
	if (open && !win) buildWindow();
	if (!open && win) removeWindow();
	autoSwitch();
	stepAside();
	labelSafewordButton();
	clearTypedStatus(statusEl);
	// People come and go, and sessions change: redraw when what the window would show has changed.
	if (open && document.getElementById(POPUP_ID) && viewKey() !== shownKey) renderBody();
}

/** While ECHS's own box is up (the induction choice, "stay under?"), the window folds to its header
 * and safeword and moves to the top, so it never covers the box (v1.16.29, UI lab review F4). The
 * box has the same buttons as the Me tab. Back as it was once the box is answered. */
function stepAside(): void {
	const win: any = document.getElementById(POPUP_ID);
	if (!win) return;
	const box = !!getPendingPrompt() || !!getPendingExtend();
	const aside = /(?:^|\s)echs-pop-aside(?:\s|$)/.test(String(win.className ?? ""));
	if (box === aside) return;
	win.className = box ? `${win.className} echs-pop-aside` : String(win.className).replace(/\s*echs-pop-aside(?=\s|$)/, "");
	win.dataset ??= {};
	if (box) {
		win.dataset.top = win.style.top;
		win.style.top = "8px";
	} else if (win.dataset.top !== undefined) {
		win.style.top = win.dataset.top;
		delete win.dataset.top;
	}
}

/** Someone just started on you → Me. Someone just went under you → Suggestions. The tab you were
 * on is gone → People. Otherwise the player's own choice stands. */
function autoSwitch(): void {
	const me = subjectSide() !== null;
	const subs = popupSubjects().length;
	if (me && !wasSubjectSide) tab = "me";
	else if (subs > hadSubjects) tab = "suggest";
	if (!availableTabs().includes(tab)) tab = "people";
	wasSubjectSide = me;
	hadSubjects = subs;
}

/** One tab of the window. A new tab is a row in TABS and nothing else here. */
interface Tab {
	id: PopupTab;
	label: string;
	/** Left out: always there. */
	shown?: () => boolean;
	/** What it shows, as one string: it is drawn again when this changes. */
	key?: () => string;
	/** Sent as the tab is about to be drawn, if it needs anything from someone else. Drawing itself
	 * never sends. */
	ask?: () => void;
	render: (body: any, status: any) => void;
}

/** The tabs, in order. */
const TABS: Tab[] = [
	{ id: "me", label: "Me", shown: () => subjectSide() !== null, key: () => [subjectSide(), getPendingExtend() ? "extend" : isRisingGently() ? "rising" : "", subjectSide() === "under" ? JSON.stringify(meView().onYou) : "", JSON.stringify(inductionStanding())].join("#"), render: renderMe },
	{ id: "people", label: "People", key: peopleKey, render: renderPeople },
	{ id: "suggest", label: "Suggestions", shown: () => popupSubjects().length > 0 || !!pickTarget(), key: () => `${suggestKey()}#${pickTarget() ? "pick" : ""}`, render: renderSuggest },
	{ id: "triggers", label: "Triggers", key: () => `${triggersKey()}#${pickTarget() ? "pick" : ""}`, ask: () => askPlantedLists(), render: renderTriggers },
	// Trigger sets on a tab of their own (v1.29.1, DW: "move trigger sets to it's own tab in the Window").
	{ id: "sets", label: "Sets", key: () => [setsKey(), currentSubject()?.id ?? "", traders().map((t) => t.id).join(",")].join("#"), render: renderSetsTab },
	{ id: "keys", label: "Access", key: keysKey, ask: () => askHeldSettings(), render: renderKeys },
	{ id: "commands", label: "Commands", render: renderCommands },
];

const shownTabs = (): Tab[] => TABS.filter((t) => t.shown?.() ?? true);

export function availableTabs(): PopupTab[] {
	return shownTabs().map((t) => t.id);
}

function suggestKey(): string {
	const who = currentSubject();
	return [
		popupSubjects().map((s) => `${s.id}:${s.name}`).join("|"),
		String(chosenSubject),
		JSON.stringify(who ? (getSessionView(who.id)?.gates ?? null) : null),
		// What is on them (v1.96.1): left out of the key in v1.96.0, so a change showed only with the next one.
		JSON.stringify(who ? (getSessionView(who.id)?.onNow ?? null) : null),
		who ? (getSessionView(who.id)?.depthBand ?? "") : "",
		finishingStart() ?? "",
		`${String(pickWho)}:${pickPhantom}:${pickVerb}`,
		roomOthers().map((c) => `${c.MemberNumber}:${shownName(c)}`).join(","),
	].join("#");
}

function viewKey(): string {
	return [availableTabs().join(","), tab, safewordIsOff() ? "nosw" : "", TABS.find((t) => t.id === tab)?.key?.() ?? ""].join("#");
}

// --- Me (stage 3): the subject's own side ------------------------------------------------------

export type SubjectSide = "prompt" | "inducing" | "under" | null;

/** Where we stand as a SUBJECT: being asked, in the induction window, or under. */
export function subjectSide(): SubjectSide {
	if (getPendingPrompt()) return "prompt";
	if (isHypnotized()) return "under";
	if (isSessionLive()) return "inducing";
	return null;
}

function hypnotistName(): string {
	const id = currentHypnotistId();
	const c = roomOthers().find((x: any) => x?.MemberNumber === id);
	return c ? shownName(c) : id != null ? `#${id}` : "someone";
}

/** The Me tab's lines and buttons. Each button types its command, as everywhere else. */
export function meView(): { lines: string[]; buttons: { label: string; text: string; tip: string }[]; onYou?: { labels: string[]; hidden: boolean } } {
	const side = subjectSide();
	const b = (label: string, tag: string, tip: string) => ({ label, text: `/echs ${tag}`, tip });
	if (side === "prompt") {
		const p = getPendingPrompt()!;
		return {
			lines: [`${p.hypnotistName} is trying to hypnotize you.`, "Choose how you respond. They are never told which."],
			buttons: [b("Agree", "agree", "Go along with it: easier for them"), b("Ignore", "ignore", "Neither help nor resist"), b("Fight", "fight", "Resist: harder for them")],
		};
	}
	// Not a Wake button (v1.16.29, UI lab review F4): /echs wake is for a trance, and refuses here.
	// What she chose, and the other two to change it (session.ts answerPrompt takes it until the
	// roll, and between attempts for the next one). Toy mode has no roll to change.
	if (side === "inducing") {
		const st = inductionStanding();
		const who = hypnotistName();
		const lines =
			st?.phase === "AttemptFailed"
				? [`${who}'s attempt missed (${st.attempts} of ${st.maxAttempts}).`, "If they try again, you meet it the way you chose."]
				: [`An induction with ${who} is under way.`];
		const CHOICE: Record<string, [string, string]> = {
			agree: ["Agree", "Go along with it: easier for them"],
			ignore: ["Ignore", "Neither help nor resist"],
			fight: ["Fight", "Resist: harder for them"],
		};
		if (!st || st.toy || !st.choice) return { lines: st?.toy ? [...lines, "Toy mode: it takes you whatever you choose."] : lines, buttons: [] };
		lines.push(`You chose ${CHOICE[st.choice][0]}. Change it:`);
		const others = (Object.keys(CHOICE) as (keyof typeof CHOICE)[]).filter((c) => c !== st.choice);
		return { lines, buttons: others.map((c) => b(CHOICE[c][0], c, CHOICE[c][1])) };
	}
	if (side === "under") {
		const out = [
			b("Wake", "wake", "Wake yourself, if the trance is shallow enough"),
			// Named for what they do once you are under (v1.16.42, review F11, DW: "Agree" and
			// "Ignore" said nothing here). They still type /echs fight, agree and ignore.
			b("Fight it", "fight", "Push back up, and fight going deeper"),
			b("Let it", "agree", "Stop resisting"),
			b("Drift", "ignore", "Neither help nor resist going deeper"),
			b("What is on me", "effects", "List everything on you now, hidden effects too"),
		];
		const ext = getPendingExtend();
		// The check-in's three answers first while it is up (v1.38.0); "Wake now" alone while she is
		// being counted up, for cutting the count short.
		if (ext)
			out.unshift(
				b("Stay under", "stay", "You are being checked on: stay under for another stretch"),
				b("Wake gently", "gentle", "Drift up slowly over a few minutes"),
				b("Wake now", "wake", "Let the trance end now"),
			);
		else if (isRisingGently()) out.unshift(b("Wake now", "wake", "Stop drifting and wake now"));
		// The tier names from the Depth tab, from full depth, so it never tells her she is shallower
		// than she is (rule 4). Hidden under the Extreme lock, which hides her depth everywhere.
		const lines = [`You are under ${hypnotistName()}.`];
		if (!extremeLocked()) lines.push(`Depth: ${tierLabel(currentTier())}`);
		return { lines, buttons: out, onYou: onYouNow(suggestCategories().flatMap((c) => c.items)) };
	}
	return { lines: ["Nobody has you under."], buttons: [] };
}

// --- Suggestions (stage 3): the hypnotist's side ---------------------------------------------

/** Whether a suggestion would land, from the subject's own report (stage 4). "unknown" when they
 * sent none: an older build, so nothing is greyed. Releases and the always-allowed lines (wake,
 * deeper) are always "ok": a release skips the permission check and is never depth-gated
 * (voice.ts). A line needing any of several permissions lands if any one does. */
export type Gate = "ok" | "deeper" | "who" | "off" | "unknown";
function gateOf(it: SuggestItem, gates: GateReport | null): Gate {
	if (!gates) return "unknown";
	if (it.release || !it.permission) return "ok";
	const keys = it.permission.split(" / ");
	if (keys.some((k) => gates.ok.includes(k))) return "ok";
	if (keys.some((k) => gates.deeper.includes(k))) return "deeper";
	// v1.60.0: allowed, but not from you (their "Lasting effects are for").
	if (keys.some((k) => gates.who?.includes(k))) return "who";
	return "off";
}

/** Everyone in the room who is under YOU, by their last report to you. */
function popupSubjects(): { id: number; name: string }[] {
	return roomOthers()
		.filter((c) => getSessionView(c.MemberNumber)?.phase === "Hypnotized")
		.map((c) => ({ id: c.MemberNumber, name: shownName(c) }));
}

/** Who the Suggestions tab is for: the one chosen, or the first if that one is gone. */
export function currentSubject(): { id: number; name: string } | null {
	const subs = popupSubjects();
	return subs.find((s) => s.id === chosenSubject) ?? subs[0] ?? null;
}

function chooseSubject(id: number): void {
	chosenSubject = id;
	if (bodyEl) renderBody();
}

function removeWindow(): void {
	document.getElementById(POPUP_ID)?.remove();
	bodyEl = statusEl = tabsEl = null;
	// The pinned safeword button goes with the window (v1.55.1): its click held the closed window.
	safewordBtn = null;
	sizeWatch?.disconnect?.();
	sizeWatch = null;
	if (sizeTimer) clearTimeout(sizeTimer);
	sizeTimer = null;
}

// --- Resizing (v1.13.2, DW) ------------------------------------------------------------------
// The browser's own grip in the bottom-right corner (CSS resize), so nothing here fights BC for the
// mouse. Dragging it writes an inline width and height on the window; a ResizeObserver notices, and
// once the size has stayed put for SIZE_SAVE_MS it is saved, once. Double-clicking the title bar puts
// it back to the normal size. Clamped on screen when applied, so a smaller window never loses it.
let sizeWatch: any = null;
let sizeTimer: any = null;

/** Keeps a size between the minimum and what the screen can show. */
export function clampSize(w: number, h: number, vw: number, vh: number): { w: number; h: number } {
	return {
		w: Math.round(Math.max(MIN_WIDTH, Math.min(w, Math.max(MIN_WIDTH, vw - 8)))),
		h: Math.round(Math.max(MIN_HEIGHT, Math.min(h, Math.max(MIN_HEIGHT, vh - 8)))),
	};
}

function applySize(win: any): void {
	const saved = getPopupSize();
	if (!saved) return;
	const { vw, vh } = viewSize();
	const z = clampSize(saved.w, saved.h, vw, vh);
	win.style.width = `${z.w}px`;
	win.style.height = `${z.h}px`;
}

/** Saves the window's size if the player has set one (an inline size) and it differs from the saved. */
export function noteWindowSize(win: any): void {
	if (!win?.style?.width && !win?.style?.height) return;
	const w = Math.round(win.offsetWidth || parseFloat(win.style.width) || 0);
	const h = Math.round(win.offsetHeight || parseFloat(win.style.height) || 0);
	if (!w || !h) return;
	const saved = getPopupSize();
	if (saved && saved.w === w && saved.h === h) return;
	setPopupSize({ w, h });
}

function watchSize(win: any): void {
	if (typeof ResizeObserver !== "function") return;
	sizeWatch = new ResizeObserver(() => {
		if (sizeTimer) clearTimeout(sizeTimer);
		sizeTimer = setTimeout(() => {
			sizeTimer = null;
			noteWindowSize(win);
		}, SIZE_SAVE_MS);
	});
	sizeWatch.observe(win);
}

/** Back to the normal size, and forget the saved one. */
function resetWindowSize(): void {
	const win: any = document.getElementById(POPUP_ID);
	if (win) {
		win.style.width = "";
		win.style.height = "";
	}
	setPopupSize(null);
	if (statusEl) setStatus(statusEl, "Back to the normal size.");
}

export function isPopupOpen(): boolean {
	return open;
}

export function getPopupTab(): PopupTab {
	return tab;
}

export function setPopupTab(value: PopupTab): void {
	tab = value;
	if (bodyEl) renderBody();
}

/** The one person whose safeword button on the People tab was clicked once, and when. */
let peopleSure = { id: 0, at: 0 };
const PEOPLE_SURE_MS = 5_000;
const sureOf = (id: number): boolean => peopleSure.id === id && Date.now() - peopleSure.at < PEOPLE_SURE_MS;

function peopleKey(): string {
	const sure = popupPeople().find((p) => sureOf(p.id))?.id ?? "";
	return `${groupMembers().join(",")}:${currentGroupName()}:${groupCalling()}:${sure}|` + popupPeople()
		.map((p) => `${p.id}:${p.name}:${p.status}:${p.version}`)
		.join("|");
}

export function setPopupOpen(value: boolean): void {
	open = value;
	popupTick();
}

// --- Building -----------------------------------------------------------------------------------

function viewSize(): { vw: number; vh: number } {
	return { vw: window.innerWidth || 1280, vh: window.innerHeight || 720 };
}

function place(node: any, which: PopupSpot, w: number, h: number, fallback: { x: number; y: number }): void {
	const { vw, vh } = viewSize();
	const saved = getPopupPos(which) ?? fallback;
	const p = clampPos(saved.x, saved.y, w, h, vw, vh);
	node.style.left = `${p.x}px`;
	node.style.top = `${p.y}px`;
}

/** Drag `node` by `handle`. `onClick` runs instead when the press barely moved. Saves where it was
 * left, once, on release — not on every move, which would be a settings save per mouse event. */
function makeDraggable(node: any, handle: any, which: PopupSpot, onClick?: () => void): void {
	handle.addEventListener("pointerdown", (ev: any) => {
		if (ev.button !== undefined && ev.button !== 0) return;
		// A press on a button inside the header is that button's, not a drag.
		if (handle !== node && ev.target !== handle && ev.target?.closest?.("button")) return;
		ev.preventDefault?.();
		ev.stopPropagation?.();
		const startX = ev.clientX;
		const startY = ev.clientY;
		const left0 = parseFloat(node.style.left) || 0;
		const top0 = parseFloat(node.style.top) || 0;
		let moved = false;
		const move = (e: any) => {
			const dx = e.clientX - startX;
			const dy = e.clientY - startY;
			if (!moved && Math.abs(dx) + Math.abs(dy) < DRAG_SLOP) return;
			moved = true;
			const { vw, vh } = viewSize();
			const p = clampPos(left0 + dx, top0 + dy, node.offsetWidth || LAUNCHER_SIZE, node.offsetHeight || LAUNCHER_SIZE, vw, vh);
			node.style.left = `${p.x}px`;
			node.style.top = `${p.y}px`;
		};
		const up = () => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", up);
			if (moved) setPopupPos(which, parseFloat(node.style.left) || 0, parseFloat(node.style.top) || 0);
			else onClick?.();
		};
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", up);
	});
}

function buildLauncher(): void {
	ensureStyle();
	const b = el("button", "echs-pop-launcher");
	b.id = LAUNCHER_ID;
	b.type = "button";
	b.title = "ECHS — commands and help (drag to move)";
	if (SPIRAL_ICON) {
		const img = el("img", "");
		img.src = SPIRAL_ICON;
		img.alt = "ECHS";
		img.draggable = false;
		b.appendChild(img);
	} else b.textContent = "E";
	place(b, "launcher", LAUNCHER_SIZE, LAUNCHER_SIZE, { x: 10, y: Math.round(viewSize().vh * 0.45) });
	makeDraggable(b, b, "launcher", () => setPopupOpen(!open));
	document.body.appendChild(b);
}

function buildWindow(): void {
	ensureStyle();
	const win = el("div", "echs-pop");
	win.id = POPUP_ID;

	const head = el("div", "echs-pop-head");
	head.appendChild(el("span", "echs-pop-title", "ECHS"));
	head.appendChild(el("span", "echs-pop-ver", `v${__VERSION__}${RELEASE_SUFFIX}`));
	// The gear (v1.13.4, DW): straight into the ECHS settings. The window hides on the settings screen
	// by itself (it shows only in a room) and is open again when the player comes back.
	const gear = el("button", "echs-pop-x echs-pop-gear", "⚙");
	gear.type = "button";
	gear.title = "ECHS settings";
	gear.setAttribute?.("aria-label", "ECHS settings");
	gear.addEventListener("click", () => {
		openSettingsScreen()
			.then((ok) => {
				if (!ok && statusEl) setStatus(statusEl, `Couldn't open them from here. They're under Preferences > Extensions > ${EXTENSION_BUTTON_TEXT}.`);
			})
			.catch(() => statusEl && setStatus(statusEl, `Couldn't open them from here. They're under Preferences > Extensions > ${EXTENSION_BUTTON_TEXT}.`));
	});
	head.appendChild(gear);
	const close = el("button", "echs-pop-x", "×");
	close.type = "button";
	close.title = "Close (the spiral button opens it again)";
	close.addEventListener("click", () => setPopupOpen(false));
	head.appendChild(close);
	win.appendChild(head);
	win.appendChild(el("div", "echs-pop-aside-note", "Answer in the box on the screen. This window comes back once you have."));

	tabsEl = el("div", "echs-pop-tabs");
	win.appendChild(tabsEl);
	bodyEl = el("div", "echs-pop-body");
	win.appendChild(bodyEl);
	const status = el("div", "echs-pop-status", currentStatus());
	statusEl = status;
	win.appendChild(status);
	renderBody();

	const foot = el("div", "echs-pop-foot");
	// v1.27.0: with her safeword off (safeword-off.ts) it says so instead; safeword() refuses and says how out.
	const sw = el("button", "echs-pop-safeword", "");
	sw.type = "button";
	safewordBtn = sw;
	labelSafewordButton();
	sw.addEventListener("click", () => {
		// v1.51.0 (DW): with someone under us and nobody under-ing us, it is THEIR safeword, sent.
		const them = hypnotistSafewordFor();
		if (them.length) {
			for (const m of them) requestSafewordFor(m);
			setStatus(status, `Safeword sent for ${them.map((m) => roomName(m)).join(", ")}: their trance, effects and the restraints from it are released.`);
			labelSafewordButton();
			return;
		}
		const refused = safewordIsOff();
		safeword();
		setStatus(status, refused ? safewordOffShort() : "Safeword used: everything stopped.");
	});
	foot.appendChild(sw);
	win.appendChild(foot);

	head.title = "Drag to move. Double-click for the normal size.";
	head.addEventListener("dblclick", (ev: any) => {
		if (ev?.target?.closest?.("button")) return;
		resetWindowSize();
	});
	applySize(win);
	const z = getPopupSize();
	place(win, "window", z?.w ?? WINDOW_WIDTH, z?.h ?? WINDOW_HEIGHT, { x: 70, y: Math.round(viewSize().vh * 0.2) });
	makeDraggable(win, head, "window");
	document.body.appendChild(win);
	watchSize(win);
}

/** The pinned safeword button, so its words follow whether it is off. */
let safewordBtn: any = null;
function labelSafewordButton(): void {
	if (!safewordBtn) return;
	const them = hypnotistSafewordFor();
	const text = them.length
		? `Safeword for ${them.length === 1 ? roomName(them[0]) : "them"} — release ${them.length === 1 ? "them" : "all"}`
		: safewordIsOff()
			? "Safeword is off"
			: "Safeword — stop everything";
	const title = them.length
		? "Ends their trance and every effect at once, and takes off the restraints you or they put on them while under. For when you have to go."
		: safewordIsOff()
			? safewordOffShort()
			: "Ends any trance and releases every effect, at once.";
	if (safewordBtn.textContent !== text) safewordBtn.textContent = text;
	if (safewordBtn.title !== title) safewordBtn.title = title;
}

/** Whom the pinned button releases as the hypnotist (v1.51.0): the people we have under, unless
 * someone has us under, when it stays our own safeword. */
function hypnotistSafewordFor(): number[] {
	return isSessionLive() ? [] : subjectsUnderUs();
}

/** The tab row and whichever tab is chosen. */
function renderBody(): void {
	if (!bodyEl || !statusEl) return;
	labelSafewordButton();
	const tabs = shownTabs();
	if (!tabs.some((t) => t.id === tab)) tab = "people";
	startStatusFor(statusEl, tab);
	if (tabsEl) {
		tabsEl.textContent = "";
		for (const t of tabs) {
			const b = el("button", `echs-pop-tab${t.id === tab ? " echs-pop-tab-on" : ""}`, t.label);
			b.type = "button";
			b.addEventListener("click", () => setPopupTab(t.id));
			tabsEl.appendChild(b);
		}
	}
	const keep = drawnTab === tab ? bodyEl.scrollTop || 0 : 0;
	const shown = tabs.find((t) => t.id === tab)!;
	shown.ask?.();
	shown.render(bodyEl, statusEl);
	bodyEl.scrollTop = keep;
	drawnTab = tab;
	shownKey = viewKey();
}

function renderMe(body: any, status: any): void {
	body.textContent = "";
	const v = meView();
	for (const line of v.lines) body.appendChild(el("div", "echs-pop-hint", line));
	// What is on her (v1.98.2, on-now.ts): only what she would know of, and a note when there is more.
	const on = v.onYou;
	if (on && (on.labels.length || on.hidden)) {
		const now = el("div", "echs-pop-buttons echs-pop-quick echs-pop-onnow");
		now.appendChild(el("span", "echs-pop-keys-label", "On you now:"));
		if (!on.labels.length) now.appendChild(el("span", "echs-pop-hint", "nothing you know of"));
		for (const label of on.labels) now.appendChild(el("span", "echs-pop-item echs-pop-tile", label));
		body.appendChild(now);
		if (on.hidden) body.appendChild(el("div", "echs-pop-hint", "There are hidden effects on you."));
	}
	const row = el("div", "echs-pop-buttons");
	for (const x of v.buttons) {
		const btn = el("button", "echs-pop-chip", x.label);
		btn.type = "button";
		btn.title = `${x.tip} (types ${x.text})`;
		btn.addEventListener("click", () => typeIt(status, x.text, "Typed. Press Enter to send it."));
		row.appendChild(btn);
	}
	body.appendChild(row);
	// Only the news that it is off. The switch is on Access (v1.102.3, DW): not beside Wake mid-trance.
	if (safewordIsOff()) body.appendChild(el("div", "echs-pop-hint", safewordOffShort()));
}

/** The whisper switch (v1.99.0, popup-parts.ts): one setting, on both tabs that type lines to someone. */
function whisperSwitch(body: any, who: { name: string }, status: any): void {
	const on = getPopupWhisper();
	const row = el("div", "echs-pop-buttons");
	const c = chip(`Whisper: ${on ? "on" : "off"}`, on ? "Lines are typed as whispers, so only they see them. Click to say them out loud." : "Lines are said out loud. Click to have them typed as whispers, so only they see them.", () => {
		switchWhisper(!on);
		renderBody();
		setStatus(status, on ? "Lines are said out loud again." : `Lines are typed as whispers now. Only ${who.name} will see them.`);
	});
	if (on) c.className += " echs-pop-chip-on";
	c.setAttribute?.("aria-pressed", String(on));
	row.appendChild(c);
	body.appendChild(row);
}

function renderSuggest(body: any, status: any): void {
	// Typing in the Find box when something else redraws the tab: it keeps the caret.
	const typing = typeof document !== "undefined" && (document as any).activeElement?.id === SUGGEST_FIND_ID;
	body.textContent = "";
	const subs = popupSubjects();
	const picking = pickTarget();
	const who = picking ?? currentSubject();
	if (!who) {
		body.appendChild(el("div", "echs-pop-empty", "Nobody is under you right now."));
		return;
	}
	if (picking) pickBanner(body, status);
	if (subs.length > 1 && !picking) {
		const row = el("div", "echs-pop-buttons");
		for (const s of subs) {
			const chip = el("button", `echs-pop-chip${s.id === who.id ? " echs-pop-chip-on" : ""}`, s.name);
			chip.type = "button";
			chip.addEventListener("click", () => chooseSubject(s.id));
			row.appendChild(chip);
		}
		body.appendChild(row);
	}
	const start = picking ? null : finishingStart();
	// Her depth (v1.74.0, job17 item 3): the band her ECHS sends ("deeply under"), never the number.
	const band = picking ? null : getSessionView(who.id)?.depthBand ?? null;
	if (band) body.appendChild(el("div", "echs-pop-desc echs-pop-depth", `${who.name} is ${band}.`));
	if (!picking) whisperSwitch(body, who, status);
	if (!picking && !start) onNowRow(body, who, status);
	if (picking) {
		// the banner above says it all
	} else if (start) {
		const banner = el("div", "echs-pop-finish", `Finishing: "${start.trimEnd()} …". Click what they will do and it is added to the line. Greyed lines can't go in a trigger.`);
		body.appendChild(banner);
		const row = el("div", "echs-pop-buttons");
		row.appendChild(
			chip("start over", "Leave the chat box as it is and type lines on their own again", () => {
				finishing = null;
				renderBody();
				setStatus(status, "Clicks type lines on their own again.");
			}),
		);
		body.appendChild(row);
	} else body.appendChild(el("div", "echs-pop-hint", `Speaking to ${who.name}. Click a line to type it with their name. ↺ gives something back.`));
	const gates = picking ? null : getSessionView(who.id)?.gates ?? null;
	if (!gates && !picking) body.appendChild(el("div", "echs-pop-hint", `${who.name}'s ECHS doesn't say what they allow (an older version), so nothing is greyed.`));
	quickLines(body, who, status, gates);
	// Find (v1.67.0). Typing redraws only the lists under it, so the box keeps its focus.
	const findRow = el("div", "echs-pop-buttons");
	findRow.appendChild(el("span", "echs-pop-keys-label", "Find:"));
	const box = el("input", "echs-pop-select echs-pop-find");
	box.type = "text";
	box.id = SUGGEST_FIND_ID;
	box.placeholder = "kneel, see, moan...";
	box.value = suggestFind;
	findRow.appendChild(box);
	const lists = el("div", "");
	const fill = () => fillSuggestions(lists, who, status, gates);
	const clear = el("button", "echs-pop-more", "×");
	clear.type = "button";
	clear.title = "Clear the search";
	clear.addEventListener("click", () => {
		suggestFind = "";
		box.value = "";
		findShut.clear();
		fill();
		box.focus?.();
	});
	findRow.appendChild(clear);
	// Only with her report: without one nothing is greyed, so there is nothing to hide.
	if (gates)
		findRow.appendChild(
			chip(onlyLands ? "only what lands now: on" : "only what lands now", onlyLands ? "Show every line again, greyed where it won't land" : `Hide the lines that won't land on ${who.name} right now`, () => {
				onlyLands = !onlyLands;
				renderBody();
			}),
		);
	body.appendChild(findRow);
	body.appendChild(lists);
	box.addEventListener("input", () => {
		const was = suggestFind.trim();
		suggestFind = box.value;
		if (suggestFind.trim() !== was) findShut.clear();
		fill();
	});
	fill();
	if (typing) {
		box.focus?.();
		box.setSelectionRange?.(box.value.length, box.value.length);
	}
}

/** The Suggestions groups under the Find box: every group, or with a search only what matches. */
function fillSuggestions(body: any, who: { id: number; name: string }, status: any, gates: GateReport | null): void {
	body.textContent = "";
	const fill = () => fillSuggestions(body, who, status, gates);
	// "Only what lands now": a line her report says won't land (not allowed, not from you, or needs
	// her deeper) is left out. Without her report, gateOf says "unknown" and nothing is left out.
	const shown = (it: SuggestItem) => !onlyLands || ["ok", "unknown"].includes(gateOf(it, gates));
	// A group none of whose own lines is allowed goes whole, its ↺ releases and picker too: nothing in
	// it can be on her from you, so there is nothing to release.
	const noneLand = (cat: SuggestCategory) => {
		const gated = cat.items.filter((i) => !i.release && i.permission);
		return gates !== null && gated.length > 0 && gated.every((i) => ["off", "who"].includes(gateOf(i, gates)));
	};
	const cats = suggestCategories()
		.filter((c) => !onlyLands || !noneLand(c))
		.map((c) => ({ ...c, items: c.items.filter(shown) }))
		.filter((c) => !onlyLands || c.items.length);
	if (findWords(suggestFind).length) {
		const found = findSuggestions(cats, suggestFind);
		const count = found.reduce((n, f) => n + f.items.length, 0);
		body.appendChild(el("div", "echs-pop-hint", count ? `${plural(count, "line")} ${count === 1 ? "matches" : "match"}` : `Nothing matches "${suggestFind.trim()}".`));
		for (const f of found) {
			const open = new Set(findShut.has(f.cat.key) ? [] : [f.cat.key]);
			const toggled = () => {
				if (open.has(f.cat.key)) findShut.delete(f.cat.key);
				else findShut.add(f.cat.key);
				fill();
			};
			if (!foldHead(body, open, f.cat.key, `${f.cat.title} (${f.items.length})`, { redraw: toggled })) continue;
			const list = el("div", "echs-pop-list");
			if (f.whole && f.cat.key === "touch") list.appendChild(touchPicker(who, status, gates));
			if (f.whole && f.cat.key === "clothes") list.appendChild(pickTarget() ? noItemsInSets() : itemPicker(who, status, gates));
			for (const x of f.items) list.appendChild(suggestButton(x.item, who, status, gateOf(x.item, gates), x.alt));
			body.appendChild(list);
		}
		return;
	}
	for (const cat of cats) {
		// Judged on what needs a permission: releases and wake/deeper always land, so they say nothing
		// about whether the group is allowed. A group of only those (Trance) is never "not allowed".
		const none = noneLand(cat);
		if (!foldHead(body, suggestOpen, cat.key, `${cat.title}${none ? "  (not allowed)" : ""}`, { cls: none ? " echs-pop-off" : "", redraw: fill })) continue;
		const list = el("div", "echs-pop-list");
		if (cat.key === "touch") list.appendChild(touchPicker(who, status, gates));
		if (cat.key === "clothes") list.appendChild(pickTarget() ? noItemsInSets() : itemPicker(who, status, gates));
		if (TILE_GROUPS.has(cat.key)) list.appendChild(suggestTiles(cat.items, who, status, gates));
		else for (const it of cat.items) list.appendChild(suggestButton(it, who, status, gateOf(it, gates)));
		body.appendChild(list);
	}
}

/** The touch picker (v1.19.2, DW): who, real or phantom, the touch, then a click on an area types
 * the line (popup-touch.ts). Areas BC won't allow that touch on are greyed, not hidden. */
function touchPicker(subject: { id: number; name: string }, status: any, gates: GateReport | null): any {
	const box = el("div", "echs-pop-picker");
	box.appendChild(el("div", "echs-pop-hint", "Touch picker: who, the touch, then click where. Phantom: only they feel it, with a real touch's arousal."));
	const others = roomOthers().filter((c) => c.MemberNumber !== subject.id);
	if (typeof pickWho === "number" && !others.some((c) => c.MemberNumber === pickWho)) pickWho = "self";
	if (pickPhantom && typeof pickWho === "number") pickWho = "self";
	const set = (fn: () => void) => () => {
		fn();
		renderBody();
	};
	const row = (label: string) => {
		const r = el("div", "echs-pop-buttons");
		r.appendChild(el("span", "echs-pop-pick-label", label));
		box.appendChild(r);
		return r;
	};
	const on = (b: any, yes: boolean) => {
		if (yes) b.className += " echs-pop-chip-on";
		return b;
	};
	// Who. A crowded room (DW's worry): the first few as buttons, the rest in a list.
	const whoRow = row("Who");
	whoRow.appendChild(on(chip("themselves", `On ${subject.name}`, set(() => (pickWho = "self"))), pickWho === "self"));
	whoRow.appendChild(on(chip("me", "On you", set(() => (pickWho = "me"))), pickWho === "me"));
	for (const c of others.slice(0, PICKER_CHIPS)) {
		const tip = pickPhantom ? "A phantom touch is only ever on them" : `On ${shownName(c)} (needs their Made to Touch Others)`;
		whoRow.appendChild(on(chip(shownName(c), tip, set(() => (pickWho = c.MemberNumber)), pickPhantom), pickWho === c.MemberNumber));
	}
	if (others.length > PICKER_CHIPS) {
		const sel = el("select", "echs-pop-select");
		const rest = others.slice(PICKER_CHIPS);
		const first = el("option", "", `${rest.length} more…`);
		first.value = "";
		sel.appendChild(first);
		for (const c of rest) {
			const o = el("option", "", shownName(c));
			o.value = String(c.MemberNumber);
			if (pickWho === c.MemberNumber) o.selected = true;
			sel.appendChild(o);
		}
		sel.disabled = pickPhantom;
		sel.addEventListener("change", () => {
			if (!sel.value) return;
			pickWho = Number(sel.value);
			renderBody();
		});
		whoRow.appendChild(sel);
	}
	const kindRow = row("Kind");
	kindRow.appendChild(on(chip("real", "A real touch, done by them in the room", set(() => (pickPhantom = false))), !pickPhantom));
	kindRow.appendChild(on(chip("phantom", "Only they feel it; nobody touches them (needs their Arousal & Orgasm)", set(() => (pickPhantom = true))), pickPhantom));
	const verbRow = row("Touch");
	TOUCH_VERBS.forEach((v, i) => {
		const can = !pickPhantom || !!v.phantom;
		verbRow.appendChild(on(chip(v.word, can ? v.word : "There's no phantom version of this touch", set(() => (pickVerb = i)), !can), pickVerb === i));
	});
	const verb = TOUCH_VERBS[pickVerb] ?? TOUCH_VERBS[0];
	const other = typeof pickWho === "number" ? others.find((c) => c.MemberNumber === pickWho) : null;
	const target: TouchWho = other ? { kind: "other", name: shownName(other) } : pickWho === "me" ? { kind: "me" } : { kind: "self" };
	const areaRow = row("Where");
	const onSelf = target.kind === "self";
	// What it needs, greyed the way the other lines are.
	const gate = gateOf({ id: "x-picker", label: "", phrase: "", release: false, permission: pickPhantom ? "arousalControl" : "compelActivity", alternates: [] }, gates);
	const othersOff = !pickPhantom && target.kind === "other" && gates !== null && !gates.ok.includes("compelTouchOthers") && !gates.deeper.includes("compelTouchOthers");
	const start = finishingStart();
	for (const a of TOUCH_AREAS) {
		const line = touchLine(verb, target, a.word, pickPhantom);
		if (!line) continue;
		// BC's own table: on herself for "themselves", otherwise on the one it's aimed at.
		const bcOff = !pickPhantom && !areaAllowed(verbActivity(verb, a.word, onSelf), a.zones, onSelf);
		const inTrigger = start && !onSelf ? "A trigger can't aim at a person yet, only at them." : null;
		const off = bcOff || gate === "off" || othersOff || !!inTrigger;
		const text = start && !inTrigger ? `${start}${line}` : suggestionText(subject.name, line);
		const tip = inTrigger ?? (bcOff ? `BC doesn't allow "${verb.word}" there. ${text}` : text);
		const done =
			bcOff ? `Typed, but BC doesn't allow "${verb.word}" on the ${a.word}. It won't land.`
			: gate === "off" || othersOff ? `Typed, but ${subject.name} hasn't allowed this. It won't land.`
			: gate === "deeper" ? `Typed, but ${subject.name} isn't deep enough for this yet.`
			: `Typed. Press Enter to say it to ${subject.name}.`;
		areaRow.appendChild(
			chip(a.word, tip, () => {
				if (inTrigger) return setStatus(status, `Not added. ${inTrigger}`);
				if (!start || finishingStart() !== start) return typeIt(status, suggestionText(subject.name, line), done, subject.id);
				finishing = null;
				typeIt(status, text, 'Added. Press Enter, then "remember trigger" (Triggers tab) keeps it.', finishingTo);
				renderBody();
			}, off),
		);
	}
	return box;
}

/** The bondage picker (v1.23.0, DW): any BC item in any item slot, with its options, as an illusion
 * only they see. Clicking types the line; pressing Enter on it sends her ECHS the exact item
 * (popup-items.ts). Not while finishing a compulsion: that line goes into the chat box as words, and
 * the picked item can't ride in it. */
function itemPicker(subject: { id: number; name: string }, status: any, gates: GateReport | null): any {
	const box = el("div", "echs-pop-picker");
	box.appendChild(el("div", "echs-pop-hint", "Bondage picker: any item and its options. Only they see it, until you say it feels real."));
	const slots = pickSlots();
	if (!slots.length) {
		box.appendChild(el("div", "echs-pop-hint", "BC's items aren't loaded here."));
		return box;
	}
	if (!slots.some((x) => x.group === itemSlot)) itemSlot = slots[0].group;
	const row = (label: string) => {
		const r = el("div", "echs-pop-buttons");
		r.appendChild(el("span", "echs-pop-pick-label", label));
		box.appendChild(r);
		return r;
	};
	// Slot.
	const slotSel = el("select", "echs-pop-select");
	for (const x of slots) {
		const o = el("option", "", x.label);
		o.value = x.group;
		if (x.group === itemSlot) o.selected = true;
		slotSel.appendChild(o);
	}
	slotSel.addEventListener("change", () => {
		itemSlot = slotSel.value;
		itemAsset = "";
		itemChosen = {};
		renderBody();
	});
	row("Slot").appendChild(slotSel);
	// Item, with a search box that narrows the list without redrawing the popup.
	const itemRow = row("Item");
	const search = el("input", "echs-pop-select");
	search.type = "text";
	search.placeholder = "search";
	search.value = itemFilter;
	search.size = 10;
	const itemSel = el("select", "echs-pop-select");
	const fill = () => {
		itemSel.textContent = "";
		const items = pickItems(itemSlot, itemFilter);
		const first = el("option", "", items.length ? `${plural(items.length, "item")}…` : "nothing matches");
		first.value = "";
		itemSel.appendChild(first);
		for (const it of items) {
			const o = el("option", "", it.label);
			o.value = it.asset;
			if (it.asset === itemAsset) o.selected = true;
			itemSel.appendChild(o);
		}
	};
	fill();
	search.addEventListener("input", () => {
		itemFilter = search.value;
		fill();
	});
	itemSel.addEventListener("change", () => {
		if (!itemSel.value) return;
		itemAsset = itemSel.value;
		itemChosen = {};
		renderBody();
	});
	itemRow.appendChild(search);
	itemRow.appendChild(itemSel);
	if (!itemAsset) return box;
	// Its options.
	const choices = pickChoices(itemSlot, itemAsset);
	for (const c of choices) {
		const sel = el("select", "echs-pop-select");
		c.options.forEach((o, i) => {
			const opt = el("option", "", o.label);
			opt.value = String(i);
			if ((itemChosen[c.key] ?? 0) === i) opt.selected = true;
			sel.appendChild(opt);
		});
		sel.addEventListener("change", () => {
			itemChosen[c.key] = Number(sel.value);
		});
		row(c.label).appendChild(sel);
	}
	const label = pickItems(itemSlot).find((i) => i.asset === itemAsset)?.label ?? itemAsset;
	const line = pickLine(label);
	const gate = gateOf({ id: "x-picker-item", label: "", phrase: "", release: false, permission: "illusionControl", alternates: [] }, gates);
	const go = row("");
	go.appendChild(
		chip("type it", suggestionText(subject.name, line), () => {
			const id = pickActionId(itemSlot, itemAsset, itemChosen, choices);
			// Finishing a compulsion (v1.35.0): added to the line, and the item goes ahead of it.
			const start = finishingStart();
			if (start) {
				if (!versionAtLeast(peerFor(subject.id)?.version, PICK_IN_COMPULSION_VERSION)) {
					return setStatus(status, `Not added. ${subject.name}'s ECHS is too old for a picked item in a compulsion (needs v${PICK_IN_COMPULSION_VERSION}). Plant it with "your trigger word is …" instead.`);
				}
				const added = `${start}${line}`;
				setPendingPick(added, id, subject.id, Date.now(), true);
				finishing = null;
				typeIt(
					status,
					added,
					`${gate === "deeper" ? `Added, but ${subject.name} isn't deep enough for this yet. ` : "Added. "}Press Enter: ${subject.name}'s ECHS gets the exact item with the line. Then "remember trigger" (Triggers tab) keeps it.`,
					finishingTo,
				);
				renderBody();
				return;
			}
			const text = suggestionText(subject.name, line);
			setPendingPick(text, id, subject.id);
			typeIt(
				status,
				text,
				gate === "off" ? `Typed, but ${subject.name} hasn't allowed illusions. It won't land.` : gate === "who" ? `Typed, but ${notForYou(subject.name)} It won't land.` : gate === "deeper" ? `Typed, but ${subject.name} isn't deep enough for this yet.` : `Typed. Press Enter: ${subject.name}'s ECHS gets the exact item and options as it's said.`,
				subject.id,
			);
		}, gate === "off"),
	);
	return box;
}

/** One suggestion: the line itself types its first wording; a + beside it opens the other wordings
 * one level down, each of which types itself (DW, 2026-11-21). */
/** Why a lasting effect is greyed for this hypnotist alone. */
function notForYou(name: string): string {
	return `${name}'s "Lasting effects are for" setting doesn't include you.`;
}

/** `alt`: the other wording a search matched, shown under the line while its wordings are folded. */
function suggestButton(it: SuggestItem, who: { id: number; name: string }, status: any, gate: Gate, alt?: string): any {
	const wrap = el("div", `echs-pop-sug${gate === "off" || gate === "who" ? " echs-pop-off" : gate === "deeper" ? " echs-pop-deeper" : ""}`);
	const row = el("div", "echs-pop-row");
	// Greyed, not disabled: the subject's client decides (rule 1), and the hint may be a beat stale.
	// What the status says on a click is the honest part (rule 5).
	const say = makeSay(it, who, status, gate);
	const main = say(it.phrase, `${it.release ? "↺ " : ""}${it.label}`, `echs-pop-item echs-pop-say${it.release ? " echs-pop-release" : ""}`);
	row.appendChild(main);
	row.appendChild(pinButton(it, it.phrase));
	if (gate === "deeper") row.appendChild(el("span", "echs-pop-state echs-pop-tag", "deeper"));
	// Over the moment it lands; in a trigger, no expiry timer (v1.16.11).
	if (it.instant) {
		const tag = el("span", "echs-pop-state echs-pop-tag", "instant");
		tag.title = "Over the moment it lands. In a trigger it starts no expiry timer.";
		row.appendChild(tag);
	}
	const isOpen = altOpen.has(it.id);
	if (it.alternates.length) {
		// An arrow, not "+2" (v1.102.5, DW): beside "sink deeper" that read as two steps deeper.
		const count = it.alternates.length;
		const more = el("button", "echs-pop-more echs-pop-other", isOpen ? "▴" : "▾");
		more.type = "button";
		more.title = isOpen ? "Hide the other wordings" : count === 1 ? "1 other way to say it" : `${count} other ways to say it`;
		more.addEventListener("click", () => {
			if (altOpen.has(it.id)) altOpen.delete(it.id);
			else altOpen.add(it.id);
			renderBody();
		});
		row.appendChild(more);
	}
	wrap.appendChild(row);
	if (isOpen) {
		const alts = el("div", "echs-pop-alts");
		for (const a of it.alternates) alts.appendChild(say(a, a, `echs-pop-item echs-pop-alt${it.release ? " echs-pop-release" : ""}`));
		wrap.appendChild(alts);
	} else if (alt) {
		const alts = el("div", "echs-pop-alts");
		alts.appendChild(say(alt, `also: "${alt}"`, `echs-pop-item echs-pop-alt${it.release ? " echs-pop-release" : ""}`));
		wrap.appendChild(alts);
	}
	return wrap;
}

/** The ☆ beside a line: pins it to the top of the tab, or ★ unpins it (v1.90.0). */
function pinButton(it: SuggestItem, phrase: string): any {
	const pinned = getPopupPins().some((p) => p.id === it.id && p.phrase === phrase);
	const b = el("button", "echs-pop-more echs-pop-pin", pinned ? "★" : "☆");
	b.type = "button";
	b.title = pinned ? "Unpin: take it off the top of this tab" : "Pin: keep this line at the top of this tab";
	b.addEventListener("click", () => {
		togglePopupPin({ id: it.id, phrase });
		renderBody();
	});
	return b;
}

/** The short lines of a group as a grid of small buttons (v1.90.0, job17 item 17): Face and Body &
 * pose, a few rows instead of one row each. The other wordings are in the tooltip; a search still
 * lists them as rows. */
function suggestTiles(items: SuggestItem[], who: { id: number; name: string }, status: any, gates: GateReport | null): any {
	const grid = el("div", "echs-pop-tiles");
	for (const it of items) {
		const gate = gateOf(it, gates);
		const cls = `echs-pop-item echs-pop-say echs-pop-tile${it.release ? " echs-pop-release" : ""}${gate === "off" || gate === "who" ? " echs-pop-off" : gate === "deeper" ? " echs-pop-tile-deeper" : ""}`;
		const b = makeSay(it, who, status, gate)(it.phrase, `${it.release ? "↺ " : ""}${it.label}`, cls);
		if (it.alternates.length) b.title += `\nAlso: ${it.alternates.map((a) => `"${a}"`).join(", ")}`;
		if (gate === "deeper") b.title = `Needs ${name} deeper. ${b.title}`;
		grid.appendChild(b);
	}
	return grid;
}

/** Pinned and recent lines at the top of the tab (v1.90.0, job17 item 17). Recent is what was clicked
 * on this tab, not what was typed in chat (DW: popup lines only). Hidden while both are empty. */
/** What is on them now (v1.96.0, on-now.ts): one chip each, named for the effect; a click types its
 * release. Nothing from an older ECHS, or when nothing holds them. */
function onNowRow(body: any, who: { id: number; name: string }, status: any): void {
	const ids = getSessionView(who.id)?.onNow;
	if (!ids?.length) return;
	const chips = onNowChips(ids, suggestCategories().flatMap((c) => c.items));
	if (!chips.length) return;
	const row = el("div", "echs-pop-buttons echs-pop-quick echs-pop-onnow");
	row.appendChild(el("span", "echs-pop-keys-label", "On them now:"));
	for (const c of chips) {
		if (!c.release) {
			const plain = el("span", "echs-pop-item echs-pop-tile echs-pop-off", c.label);
			plain.title = "Nothing said lifts this; it ends with the trance.";
			row.appendChild(plain);
			continue;
		}
		const b = makeSay(c.release, who, status, "ok")(c.phrase, `↺ ${c.label}`, "echs-pop-item echs-pop-say echs-pop-tile echs-pop-release");
		b.title = `Click to type the release: "${c.phrase}"`;
		row.appendChild(b);
	}
	body.appendChild(row);
}

function quickLines(body: any, who: { id: number; name: string }, status: any, gates: GateReport | null): void {
	const byId = new Map(suggestCategories().flatMap((c) => c.items).map((i) => [i.id, i] as [string, SuggestItem]));
	const pins = getPopupPins().filter((p) => byId.has(p.id));
	const recent = getPopupRecent().filter((r) => byId.has(r.id));
	if (!pins.length && !recent.length) return;
	const strip = (label: string, lines: { id: string; phrase: string }[], pinned: boolean) => {
		if (!lines.length) return;
		const row = el("div", "echs-pop-buttons echs-pop-quick");
		row.appendChild(el("span", "echs-pop-keys-label", label));
		for (const q of lines) {
			const it = byId.get(q.id)!;
			const gate = gateOf(it, gates);
			const text = q.phrase === it.phrase ? it.label : q.phrase;
			const cls = `echs-pop-item echs-pop-say echs-pop-tile${it.release ? " echs-pop-release" : ""}${gate === "off" || gate === "who" ? " echs-pop-off" : gate === "deeper" ? " echs-pop-tile-deeper" : ""}`;
			row.appendChild(makeSay(it, who, status, gate)(q.phrase, `${it.release ? "↺ " : ""}${text}`, cls));
			if (pinned || !getPopupPins().some((p) => p.id === q.id && p.phrase === q.phrase)) row.appendChild(pinButton(it, q.phrase));
		}
		body.appendChild(row);
	};
	strip("Pinned:", pins, true);
	strip("Recent:", recent.filter((r) => !pins.some((p) => p.id === r.id && p.phrase === r.phrase)), false);
}

/** What a click on one line types, for a row, a small button or a quick line: the same checks and
 * the same status everywhere. */
function makeSay(it: SuggestItem, who: { id: number; name: string }, status: any, gate: Gate): (phrase: string, label: string, cls: string) => any {
	const { id, name } = who;
	const done =
		gate === "off"
			? `Typed, but ${name} hasn't allowed this. It won't land.`
			: gate === "who"
				? `Typed, but ${notForYou(name)} It won't land.`
			: gate === "deeper"
				? `Typed, but ${name} isn't deep enough for this yet. Take them deeper first.`
				: `Typed. Press Enter to say it to ${name}.`;
	const why = gate === "off" ? `${name} hasn't allowed this. ` : gate === "who" ? `${notForYou(name)} ` : gate === "deeper" ? `Needs ${name} deeper. ` : "";
	const start = pickTarget() ? null : finishingStart();
	const say = (phrase: string, label: string, cls: string) => {
		// Finishing a compulsion (v1.16.27): add to the line, or grey what a trigger can't hold. Building a
		// set (v1.71.0) greys the same: a set holds only what a trigger can.
		const refused = start || pickTarget() ? notInTrigger(it, phrase) : null;
		const text = start ? `${start}${phrase}` : suggestionText(name, phrase);
		const b = el("button", `${cls}${refused ? " echs-pop-off" : ""}`, label);
		b.type = "button";
		b.title = refused ? `${refused} ${phrase}` : `${why}${text}`;
		b.addEventListener("click", () => {
			if (refused) return setStatus(status, `Not added. ${refused}`);
			// Building a set collects the line instead, so it is not one of the recent lines.
			const picking = !!pickTarget();
			if (!picking) notePopupRecent({ id: it.id, phrase });
			if (!start) {
				typeIt(status, text, done, id);
				// Redrawn so the recent lines show it; the click itself is done.
				if (!picking) renderBody();
				return;
			}
			// Checked again at the click: the line may have been sent since this was drawn.
			if (finishingStart() !== start) return typeIt(status, suggestionText(name, phrase), done, id);
			finishing = null;
			typeIt(
				status,
				text,
				`${gate === "off" ? `Added, but ${name} hasn't allowed this. It won't land. ` : gate === "who" ? `Added, but ${notForYou(name)} It won't land. ` : gate === "deeper" ? `Added, but ${name} isn't deep enough for this yet. ` : "Added. "}Press Enter, add any more lines or options, then "remember trigger" (Triggers tab) keeps it.`,
				finishingTo,
			);
			renderBody();
		});
		return b;
	};
	return say;
}

// --- Triggers (stage 5) ----------------------------------------------------------------------
// Three parts, by role. Planting: for whoever is under you now. What you planted: per person here
// you hold notes on (planted.ts — the subject's client is asked, once in a while, and answers only
// about your own; nothing is decided from the notes). In you: the subject's own triggers and fade
// speed, numbered exactly as /echs triggers numbers them, because the commands it types use them.

/** Which Triggers groups are open. Planting starts open: it is what this tab is mostly for. */
const triggerOpen = new Set<string>(["plant", "mine"]);
/** When we last asked each person for their planted list from here, so the tab never floods. */
const plantedAskedAt = new Map<number, number>();
const PLANTED_REASK_MS = 30_000;

/** The people whose planted lists this tab shows: here now, and either under you or on your notes. */
function plantedPeople(): { id: number; name: string }[] {
	const under = new Set(popupSubjects().map((s) => s.id));
	return roomOthers()
		.filter((c) => under.has(c.MemberNumber) || plantedNote(c.MemberNumber))
		.map((c) => ({ id: c.MemberNumber, name: shownName(c) }));
}

/** Whose "What you found" group shows (v1.30.0): here, and under you or already searched. */
function foundPeople(): { id: number; name: string }[] {
	const under = new Set(popupSubjects().map((s) => s.id));
	return roomOthers()
		.filter((c) => under.has(c.MemberNumber) || foundNote(c.MemberNumber))
		.map((c) => ({ id: c.MemberNumber, name: shownName(c) }));
}

/** Ask each of them, at most once every PLANTED_REASK_MS. One message per person, never per row. */
function askPlantedLists(now: number = Date.now()): void {
	for (const p of plantedPeople()) {
		if (now - (plantedAskedAt.get(p.id) ?? 0) < PLANTED_REASK_MS) continue;
		plantedAskedAt.set(p.id, now);
		askPlanted(p.id, now);
	}
}

function triggersKey(): string {
	const who = currentSubject();
	const planted = plantedPeople().map((p) => `${p.id}:${plantedStatus(p.id)}:${plantedNote(p.id)?.updatedAt ?? 0}`);
	const mine = listTriggers().map((t) => `${t.key}:${isTriggerInEffect(t) ? 1 : 0}`);
	const found = foundPeople().map((p) => `${p.id}:${foundNote(p.id)?.updatedAt ?? 0}`);
	return [who?.id ?? "", planted.join(","), mine.join(","), getTriggerDecayRate(), getTriggerView(), extremeLocked() ? "x" : "", getTriggerRemoval(), found.join(",")].join("|");
}

function triggerGroup(body: any, key: string, title: string, fill: (list: any) => void): void {
	foldGroup(body, triggerOpen, key, title, fill);
}

function triggerLineButton(line: TriggerLine, who: { id: number; name: string }, status: any): any {
	const { id, name } = who;
	const text = suggestionText(name, line.phrase);
	const b = el("button", `echs-pop-item echs-pop-say${line.release ? " echs-pop-release" : ""}`, `${line.release ? "↺ " : ""}${line.label}`);
	b.type = "button";
	b.title = text;
	b.addEventListener("click", () => {
		if (startsCompulsion(text, line.finish)) return typeStart(status, text, id);
		typeIt(status, text, line.finish ? `Typed. Finish it (${line.finish}), then press Enter.` : `Typed. Press Enter to say it to ${name}.`, id);
	});
	return b;
}

// --- Trigger sets (v1.26.0, trigger-sets.ts; their own tab since v1.29.1) ---------------------------
// Record what you plant into a named set; plant a whole set in whoever is under you. The name being
// typed survives a redraw. Teach a set, or learn one, with someone here (v1.28.0); the list with
// rename lives on the settings screen's Sets tab.

let setNameDraft = "";
/** What "record" and "write" make (v1.78.0): a set of triggers, or a routine. */
let setKindRoutine = false;
/** The set whose lines are shown, and the one a second "forget" click would forget. */
let setShown = "";
let setForgetArmed = "";
/** The set whose "teach to" row is open. */
let setTeachOpen = "";
/** A set being written or edited by hand (v1.70.0): `was` is the name of the one edited, "" for a new one. */
let setEdit: { was: string; name: string; text: string; routine: boolean } | null = null;
/** Clicks on the Suggestions and Triggers tabs add to the set being written (v1.71.0; DW 2026-12-18, job17 8b
 * part 2), with no one under you. */
let setPicking = false;
/** Who the lists speak to while building a set: no one, so the line is typed as "(set), …" and taken back off. */
const SET_PICK_NAME = "(set)";

function pickTarget(): { id: number; name: string } | null {
	return setEdit && setPicking ? { id: 0, name: SET_PICK_NAME } : null;
}

function collectForSet(text: string): string | null {
	if (!pickTarget() || !setEdit) return null;
	const prefix = `${SET_PICK_NAME}, `;
	const line = (text.startsWith(prefix) ? text.slice(prefix.length) : text).replace(/^\s+/, "");
	setEdit.text = addToSetText(setEdit.text, line);
	if (/,\s*$/.test(line)) return `Added "${line.trim()}". Now click what it does: it goes on the end of that line.`;
	if (/\bis\s*$/.test(line)) return `Added "${line.trim()} …". Type the word at the end of that line in the set's box (Sets tab).`;
	return `Added to the set: "${line.trim()}".`;
}
setLineCollector(collectForSet);

/** Triggers you planted, in your words (v1.72.0): into the set box, or forgotten. Folded at first. */
const rememberedOpen = new Set<string>();
function renderRemembered(list: any, status: any): void {
	const all = listRemembered();
	if (!all.length) return;
	if (!foldHead(list, rememberedOpen, "remembered", `Triggers you planted (${all.length} of the last ${MAX_REMEMBERED})`, { redraw: renderBody })) return;
	list.appendChild(el("div", "echs-pop-hint", '"add to set" puts its lines in the set box. Only lines your ECHS saw you say are kept here; whether it is still in them is their ECHS\'s to say.'));
	const notes = listPlantedNotes();
	for (const r of [...all].reverse()) {
		const row = el("div", "echs-pop-entry");
		const still = stillPlanted(r, notes);
		row.appendChild(el("div", "echs-pop-person", `${r.label} · ${r.subjectName} · ${new Date(r.at).toLocaleDateString()}${still ? " · still planted" : ""}`));
		const chips = el("div", "echs-pop-buttons");
		chips.appendChild(chip("add to set", setEdit ? "Add its lines to the set you are writing" : "Start a new set with its lines", () => {
			if (!setEdit) setEdit = { was: "", name: "", text: "", routine: false };
			setEdit.text = [setEdit.text.trimEnd(), r.lines.join("\n")].filter(Boolean).join("\n\n");
			setStatus(status, `Added ${r.label} to the set's box.`);
			renderBody();
		}));
		chips.appendChild(chip("lines", "Show what you said", () => {
			const key = `lines-${r.at}`;
			if (rememberedOpen.has(key)) rememberedOpen.delete(key);
			else rememberedOpen.add(key);
			renderBody();
		}));
		chips.appendChild(chip("forget", "Take it off this list (nothing changes in them)", () => {
			forgetRemembered(r.at);
			setStatus(status, `Forgot ${r.label} from your list.`);
			renderBody();
		}));
		row.appendChild(chips);
		if (rememberedOpen.has(`lines-${r.at}`)) for (const l of r.lines) row.appendChild(el("div", "echs-pop-hint", `   ${l}`));
		list.appendChild(row);
	}
}

/** Her last known list (planted.ts notes) has a trigger by this word. Only words: a compulsion's wording there is
 * ECHS's own, not what was said. */
function stillPlanted(r: RememberedTrigger, notes: ReturnType<typeof listPlantedNotes>): boolean {
	const word = /^"(.+)"$/.exec(r.label)?.[1]?.toLowerCase();
	return !!word && !!notes[r.subject]?.triggers.some((t) => t.word.toLowerCase() === word);
}

/** Over the Suggestions and Triggers tabs while building a set. */
function pickBanner(body: any, status: any): void {
	const name = setEdit?.name.trim() || "the new set";
	body.appendChild(el("div", "echs-pop-finish", `Adding to "${name}": a click adds the line to the set, not to the chat. Greyed lines can't go in a set.`));
	const row = el("div", "echs-pop-buttons");
	row.appendChild(chip("back to the set", "See the lines and save it (Sets tab)", () => setPopupTab("sets")));
	row.appendChild(chip("stop adding", "Clicks type into the chat again", () => {
		setPicking = false;
		setStatus(status, "Clicks type into the chat again. The set is still open on the Sets tab.");
		renderBody();
	}));
	body.appendChild(row);
}

/** The bondage picker sends the item itself, ahead of the line, so it can't be kept in words. */
function noItemsInSets(): any {
	return el("div", "echs-pop-hint", "The bondage picker can't go in a set: it sends the item itself. Clothing lines below can.");
}

const SET_EDIT_HINT =
	'One line each, as you would say it, with no name. Start a trigger with its word ("your trigger word is sleepy") or ' +
	'a "when" ("when anyone kisses your neck, kneel"), then what it does, and end it with "remember trigger". ' +
	"Your own name in a line means whoever plants the set. To import one, paste it here: an \"ECHS set:\" first line gives its name.";

const ROUTINE_EDIT_HINT =
	"A routine: one line each, as you would say it to her, with no name. Every line is said in order, 10 seconds apart; " +
	'a line like "wait 30 seconds" holds the next one longer (up to 10 minutes). It runs only while she is under you. ' +
	"Your own name in a line means whoever runs it.";

/** What each kind keeps, under the buttons that pick it (v1.98.1, DW job18 item 10). */
const SET_KIND_HINT = 'Set of triggers: keeps only triggers, each from its word to "remember trigger". Planted 4 seconds a line.';
const ROUTINE_KIND_HINT =
	'Routine: keeps everything you say to them, in order: suggestions ("you cannot move"), triggers you plant and talk, together. Run later on someone under you, 10 seconds a line.';
/** Under the marks of a set of triggers that left out something a routine would keep, or null. */
function routineWouldKeep(notes: { ok: boolean; text: string }[]): any {
	return notes.some((n) => !n.ok && /^(?:no trigger started|not something a trigger holds), left out/.test(n.text))
		? el("div", "echs-pop-hint", "A routine keeps those lines too: suggestions, triggers and talk together, in order.")
		: null;
}

/** The editor, in place of the list. Each line is checked as you type, the way recording marks them. */
function renderSetEditor(list: any, status: any): void {
	const edit = setEdit!;
	list.appendChild(el("div", "echs-pop-hint", edit.routine ? ROUTINE_EDIT_HINT : SET_EDIT_HINT));
	const name = el("input", "echs-pop-select");
	name.type = "text";
	name.placeholder = "set name";
	name.maxLength = 40;
	name.size = 20;
	name.value = edit.name;
	name.addEventListener("input", () => (edit.name = name.value));
	list.appendChild(name);
	const box = el("textarea", "echs-pop-select");
	box.rows = 12;
	box.style.width = "100%";
	box.style.boxSizing = "border-box";
	box.placeholder = edit.routine ? "sink deeper for me\nkneel\nwait 30 seconds\nyou feel warm and heavy" : "your trigger word is sleepy\nyou cannot move\nremember trigger";
	box.value = edit.text;
	list.appendChild(box);
	const notes = el("div", "");
	list.appendChild(notes);
	const check = (): void => {
		notes.textContent = "";
		if (edit.routine) {
			const r = readRoutineText(edit.text);
			notes.appendChild(el("div", "echs-pop-desc", `${plural(spokenCount(r.lines), "line")} so far (up to ${MAX_ROUTINE_LINES}, waits included).`));
			for (const n of r.notes) notes.appendChild(el("div", n.ok ? "echs-pop-hint" : "echs-pop-desc", `${n.ok ? "✓" : "✗"} ${n.text}`));
			return;
		}
		const read = readSetText(edit.text);
		notes.appendChild(el("div", "echs-pop-desc", `${plural(read.triggers.length, "trigger")} so far (up to ${MAX_SET_TRIGGERS}).`));
		for (const n of read.notes) notes.appendChild(el("div", n.ok ? "echs-pop-hint" : "echs-pop-desc", `${n.ok ? "✓" : "✗"} ${n.text}`));
		const more = routineWouldKeep(read.notes);
		if (more) notes.appendChild(more);
	};
	box.addEventListener("input", () => {
		// A set pasted from "copy" (v1.70.0): its first line is its name.
		const pasted = splitImported(box.value);
		if (pasted.name) {
			edit.name = name.value = pasted.name;
			box.value = pasted.text;
			if (!!pasted.routine !== edit.routine) {
				edit.routine = !!pasted.routine;
				edit.text = box.value;
				renderBody();
				return;
			}
		}
		edit.text = box.value;
		check();
	});
	check();
	const add = el("div", "echs-pop-buttons");
	add.appendChild(chip("add from Suggestions", "Click lines on the Suggestions tab to add them here", () => {
		setPicking = true;
		setPopupTab("suggest");
	}));
	add.appendChild(chip("add from Triggers", "The trigger word, options and remember trigger, from the Triggers tab", () => {
		setPicking = true;
		setPopupTab("triggers");
	}));
	if (!edit.was)
		add.appendChild(chip(edit.routine ? "make it a set of triggers" : "make it a routine", "Switch what kind of set this is", () => {
			edit.routine = !edit.routine;
			renderBody();
		}));
	list.appendChild(add);
	const chips = el("div", "echs-pop-buttons");
	chips.appendChild(chip("save", "Keep it as a set", () => {
		const r = saveWrittenSet(edit.name, edit.text, edit.was, edit.routine);
		setStatus(status, r.text);
		if (!r.saved) return;
		setEdit = null;
		setPicking = false;
		renderBody();
	}));
	chips.appendChild(chip("cancel", "Close without saving", () => {
		setEdit = null;
		setPicking = false;
		setStatus(status, "Nothing was changed.");
		renderBody();
	}));
	list.appendChild(chips);
	renderRemembered(list, status);
}

/** People here who can be taught a set, or asked for one. */
function traders(): { id: number; name: string }[] {
	return roomOthers()
		.filter((c) => canTrade(c.MemberNumber))
		.map((c) => ({ id: c.MemberNumber, name: shownName(c) }));
}

function renderSets(body: any, status: any, who: { id: number; name: string } | null): void {
	const sets = listTriggerSets();
	const rec = setRecording();
	const play = setPlaying();
	const title = rec
		? `Recording "${rec.name}"`
		: play
			? `${play.routine ? "Running" : "Planting"} "${play.name}"`
			: setEdit
				? setEdit.was
					? `Editing "${setEdit.was}"`
					: setEdit.routine
						? "A new routine"
						: "A new set"
				: `Your sets and routines (${sets.length})`;
	body.appendChild(el("div", "echs-pop-person", title));
	const list = el("div", "echs-pop-list");
	body.appendChild(list);
	{
		if (rec?.routine) {
			list.appendChild(el("div", "echs-pop-hint", `Recording a routine from what you say to ${rec.subjectName}: every line to them, by name or whispered, in order. Up to ${MAX_ROUTINE_LINES} lines; ${rec.lines.length} so far. A wait button holds the next line longer when it is run.`));
			for (const n of rec.notes) list.appendChild(el("div", "echs-pop-desc", `${n.ok ? "✓" : "✗"} ${n.text}`));
			const waits = el("div", "echs-pop-buttons");
			for (const [label, ms] of [["wait 30 s", 30_000], ["wait 1 min", 60_000], ["wait 2 min", 120_000]] as [string, number][])
				waits.appendChild(chip(label, "Hold the next line this long when the routine is run", () => setStatus(status, addRoutineWait(ms))));
			list.appendChild(waits);
			const chips = el("div", "echs-pop-buttons");
			chips.appendChild(chip("stop and save", "Keep what you said as the routine", () => setStatus(status, stopSetRecording())));
			chips.appendChild(chip("cancel", "Throw this recording away", () => {
				cancelSetRecording();
				setStatus(status, "Recording thrown away. Nothing was saved.");
			}));
			list.appendChild(chips);
			return;
		}
		if (rec) {
			list.appendChild(el("div", "echs-pop-hint", `Recording from what you plant in ${rec.subjectName}. Plant triggers the usual way, each ending with "remember trigger". Up to ${MAX_SET_TRIGGERS}. ${rec.kept.length} kept so far${rec.open ? `, ${rec.open.label} open` : ""}.`));
			for (const n of rec.notes) list.appendChild(el("div", "echs-pop-desc", `${n.ok ? "✓" : "✗"} ${n.text}`));
			const more = routineWouldKeep(rec.notes);
			if (more) list.appendChild(more);
			const chips = el("div", "echs-pop-buttons");
			chips.appendChild(chip("stop and save", "Keep the finished triggers as the set", () => setStatus(status, stopSetRecording())));
			chips.appendChild(chip("cancel", "Throw this recording away", () => {
				cancelSetRecording();
				setStatus(status, "Recording thrown away. Nothing was saved.");
			}));
			list.appendChild(chips);
			return;
		}
		if (setEdit && !play) {
			renderSetEditor(list, status);
			return;
		}
		if (play) {
			const what =
				play.phase === "asking"
					? `Asking ${play.subjectName} first…`
					: play.phase === "checking"
						? play.routine ? "All said." : "All said. Checking what took…"
						: `Saying line ${play.sent} of ${play.total} to ${play.subjectName}, ${play.routine ? "10 seconds apart or as its waits say" : "one every 4 seconds"}. Typing anything yourself stops it.`;
			list.appendChild(el("div", "echs-pop-hint", what));
			list.appendChild(chip("stop", play.routine ? "Stop the routine" : "Stop planting the set", () => stopSet()));
			return;
		}
		const summary = lastSetSummary();
		if (summary) list.appendChild(el("div", "echs-pop-desc", summary));
		const peer = who ? peerFor(who.id) : undefined;
		const tooOld = !!who && !versionAtLeast(peer?.version, SETS_VERSION);
		if (!sets.length) list.appendChild(el("div", "echs-pop-empty", 'No sets yet. Write one with "write a set" below, or put someone under, name a set and press record, then plant triggers the usual way.'));
		for (const s of sets) {
			const row = el("div", "echs-pop-entry");
			row.appendChild(el("div", "echs-pop-person", `${s.name} · ${setSize(s)}${s.from ? ` · from ${s.from}` : ""}`));
			const chips = el("div", "echs-pop-buttons");
			const routineOld = !!who && !!s.routine && !versionAtLeast(peer?.version, ROUTINE_VERSION);
			const why = !who
				? "Put someone under first."
				: tooOld
					? `${who.name}'s ECHS is too old for sets (needs v${SETS_VERSION}).`
					: routineOld
						? `${who.name}'s ECHS is too old for routines (needs v${ROUTINE_VERSION}).`
						: "";
			const verb = s.routine ? "run on" : "plant in";
			const tip = s.routine ? `Say its lines to ${who?.name}, 10 seconds apart or as its waits say. Their settings decide each line.` : `Say its lines to ${who?.name}, 4 seconds apart. Their settings decide each trigger.`;
			chips.appendChild(
				chip(who ? `${verb} ${who.name}` : s.routine ? "run" : "plant", why || tip, () => {
					if (why) return setStatus(status, why);
					const refused = plantSet(s.name, who!.id);
					setStatus(status, refused ?? `Asking ${who!.name} first. The lines start when they agree.`);
				}, !!why),
			);
			chips.appendChild(chip(setShown === s.name ? "hide lines" : "lines", "Show what it says", () => {
				setShown = setShown === s.name ? "" : s.name;
				renderBody();
			}));
			chips.appendChild(chip("copy", "Copy it as text, to share or keep. \"import\" reads it back.", () => {
				const text = exportSetText(s);
				const clip = (globalThis as any).navigator?.clipboard;
				if (!clip?.writeText) return setStatus(status, 'Could not reach the clipboard. Press "edit" and copy the lines from the box.');
				clip.writeText(text).then(
					() => setStatus(status, `Copied "${s.name}". Paste it into "import" to bring it back.`),
					() => setStatus(status, 'Could not reach the clipboard. Press "edit" and copy the lines from the box.'),
				);
			}));
			chips.appendChild(chip("edit", "Change its lines or its name", () => {
				setEdit = { was: s.name, name: s.name, text: setAsText(s), routine: !!s.routine };
				renderBody();
			}));
			chips.appendChild(chip(setTeachOpen === s.name ? "teach: pick who" : "teach…", "Offer it to someone here. They choose whether to learn it.", () => {
				setTeachOpen = setTeachOpen === s.name ? "" : s.name;
				renderBody();
			}));
			chips.appendChild(chip(setForgetArmed === s.name ? "forget: click again" : "forget", "Forget this set", () => {
				if (setForgetArmed !== s.name) {
					setForgetArmed = s.name;
					renderBody();
					return;
				}
				setForgetArmed = "";
				forgetTriggerSet(s.name);
				setStatus(status, `Forgot the set "${s.name}".`);
				renderBody();
			}));
			row.appendChild(chips);
			if (setTeachOpen === s.name) {
				const people = traders();
				const to = el("div", "echs-pop-buttons");
				if (!people.length) to.appendChild(el("div", "echs-pop-hint", `Nobody here has an ECHS new enough to learn sets (v${TEACH_VERSION}).`));
				for (const p of people)
					to.appendChild(chip(`teach ${p.name}`, `Offer "${s.name}" to ${p.name}`, () => {
						setTeachOpen = "";
						setStatus(status, teachSet(s.name, p.id) ?? `Offered "${s.name}" to ${p.name}. They choose whether to learn it.`);
						renderBody();
					}));
				row.appendChild(to);
			}
			if (setShown === s.name && s.routine) (s.lines ?? []).forEach((l, i) => row.appendChild(el("div", "echs-pop-hint", `${i + 1}. ${l}`)));
			else if (setShown === s.name)
				s.triggers.forEach((t, i) => {
					row.appendChild(el("div", "echs-pop-desc", `${i + 1}. ${t.label}`));
					for (const l of t.lines) row.appendChild(el("div", "echs-pop-hint", `   ${l}`));
				});
			list.appendChild(row);
		}
		renderRemembered(list, status);
		// Learn one from someone here (v1.28.0): ask what they know, then ask for one.
		const people = traders();
		if (people.length) {
			list.appendChild(el("div", "echs-pop-hint", "Learn a set from someone here: see what they know, then ask for one. They choose."));
			const askRow = el("div", "echs-pop-buttons");
			for (const p of people) askRow.appendChild(chip(`${p.name}'s sets`, `Ask ${p.name}'s ECHS which sets they know`, () => setStatus(status, askSetList(p.id) ?? `Asking ${p.name}…`)));
			list.appendChild(askRow);
			for (const p of people) {
				const theirs = theirSetList(p.id);
				if (!theirs) continue;
				if (!theirs.sets) {
					list.appendChild(el("div", "echs-pop-desc", `${p.name}: asking…`));
					continue;
				}
				if (!theirs.sets.length) {
					list.appendChild(el("div", "echs-pop-desc", `${p.name} knows no sets.`));
					continue;
				}
				list.appendChild(el("div", "echs-pop-desc", `${p.name} knows:`));
				const row = el("div", "echs-pop-buttons");
				for (const t of theirs.sets)
					row.appendChild(chip(`${t.name} (${t.routine ? `routine, ${t.count}` : t.count})`, `Ask ${p.name} to teach you "${t.name}"`, () => setStatus(status, requestSet(p.id, t.name) ?? `Asked ${p.name} to teach you "${t.name}". They choose.`)));
				list.appendChild(row);
			}
		}
		// Record a new one.
		const rowRec = el("div", "echs-pop-buttons");
		const name = el("input", "echs-pop-select");
		name.type = "text";
		name.placeholder = setKindRoutine ? "new routine name" : "new set name";
		name.maxLength = 40;
		name.size = 14;
		name.value = setNameDraft;
		name.addEventListener("input", () => (setNameDraft = name.value));
		const rowKind = el("div", "echs-pop-buttons");
		rowKind.appendChild(el("div", "echs-pop-desc", "Make a new"));
		for (const routine of [false, true]) {
			const c = chip(routine ? "routine" : "set of triggers", routine ? ROUTINE_KIND_HINT : SET_KIND_HINT, () => {
				setKindRoutine = routine;
				renderBody();
			});
			if (setKindRoutine === routine) c.className += " echs-pop-chip-on";
			rowKind.appendChild(c);
		}
		list.appendChild(rowKind);
		list.appendChild(el("div", "echs-pop-hint", setKindRoutine ? ROUTINE_KIND_HINT : SET_KIND_HINT));
		rowRec.appendChild(name);
		rowRec.appendChild(
			chip(who ? `record from ${who.name}` : "record", who ? (setKindRoutine ? `Record what you say to ${who.name} as a routine` : `Record the triggers you plant in ${who.name}`) : "Put someone under first.", () => {
				if (!who) return setStatus(status, `Put someone under first: a ${setKindRoutine ? "routine" : "set"} is recorded from what you say to them.`);
				const refused = startSetRecording(setNameDraft, who.id, setKindRoutine);
				if (refused) return setStatus(status, refused);
				setNameDraft = "";
				setStatus(status, setKindRoutine ? `Recording a routine. Talk to ${who.name} as you usually would; press "stop and save" when done.` : `Recording. Plant triggers in ${who.name} the usual way; press "stop and save" when done.`);
			}, !who),
		);
		rowRec.appendChild(chip(setKindRoutine ? "write a routine" : "write a set", "Type its lines yourself; no one needs to be under you", () => {
			setEdit = { was: "", name: setNameDraft, text: "", routine: setKindRoutine };
			setNameDraft = "";
			renderBody();
		}));
		rowRec.appendChild(chip("import", "Paste a set or routine someone copied; every line is checked before you save", () => {
			setEdit = { was: "", name: "", text: "", routine: setKindRoutine };
			renderBody();
		}));
		list.appendChild(rowRec);
	}
}

/** The Sets tab (v1.29.1): what was a group on the Triggers tab, on its own. */
function renderSetsTab(body: any, status: any): void {
	body.textContent = "";
	renderSets(body, status, currentSubject());
}

function renderTriggers(body: any, status: any): void {
	body.textContent = "";
	// Triggers in you (v1.16.42, review F11, DW): first when you have any, and not shown at all
	// when you have none (it was an empty "(0)" with fade buttons at the bottom, under tools
	// for planting in others).
	const mine = sweptTriggers();
	const drawMine = (): void => {
		const locked = extremeLocked();
		triggerGroup(body, "mine", `Triggers in you (${mine.length})`, (list) => {
			if (!mine.length) list.appendChild(el("div", "echs-pop-empty", "Nothing is planted in you."));
			const reveal = triggerPhrasesVisible(false);
			// "My triggers list: Hidden" (v1.16.30, DW): how many, nothing more.
			const hidden = getTriggerView() === "hidden";
			if (hidden && mine.length) list.appendChild(el("div", "echs-pop-hint", triggersHiddenLine(mine.length)));
			(hidden ? [] : mine).forEach((t, i) => {
				const n = i + 1;
				const holding = isTriggerInEffect(t);
				const row = el("div", "echs-pop-entry");
				row.appendChild(el("div", "echs-pop-desc", `${n}. ${triggerRow(t, reveal, mine)}`));
				const chips = el("div", "echs-pop-buttons");
				chips.appendChild(chip("details", `/echs triggers ${n}`, () => typeIt(status, `/echs triggers ${n}`, "Typed. Press Enter to see it in full.")));
				// Typed even when it will be refused, and the status says why: the command decides (rule 1),
				// and a refusal said out loud beats a button that silently does nothing (rule 5).
				// v1.29.0: her removal setting (removal.ts). Struggle is a try; Can't is refused.
				const removal = getTriggerRemoval();
				const why = locked
					? "Your Extreme lock is on: triggers can only be added until it ends."
					: holding
						? "It is holding you: wait, have it released, or use the safeword."
						: removal === "cant"
							? "You can't remove triggers (your Triggers tab setting). Its planter or a full keyholder can."
							: "";
				const tryIt = removal === "struggle";
				chips.appendChild(
					chip(
						tryIt ? "try to remove" : "forget",
						why || (tryIt ? `/echs forgettrigger ${n}: it may go, weaken, go off or dig in. One try every 30 minutes.` : `/echs forgettrigger ${n}`),
						() => typeIt(status, `/echs forgettrigger ${n}`, why ? `Typed, but it will be refused. ${why}` : tryIt ? "Typed. Press Enter to try." : "Typed. Press Enter to forget it."),
						!!why,
					),
				);
				row.appendChild(chips);
				list.appendChild(row);
			});
			if ((mine.length > 1 || (hidden && mine.length)) && getTriggerRemoval() === "legacy")
				list.appendChild(
					chip(
						"forget all",
						locked ? "Your Extreme lock is on." : "/echs forgettrigger all (asks first)",
						() => typeIt(status, "/echs forgettrigger all", locked ? "Typed, but it will be refused: your Extreme lock is on." : "Typed. Press Enter; it asks you to confirm."),
						locked,
					),
				);
			list.appendChild(el("div", "echs-pop-hint", "How fast your triggers fade:"));
			const rates = el("div", "echs-pop-buttons");
			const now = getTriggerDecayRate();
			for (const r of DECAY_RATES) {
				const c = chip(
					r.label,
					locked ? "Your Extreme lock is on." : `/echs triggerdecay ${r.key}`,
					() => typeIt(status, `/echs triggerdecay ${r.key}`, locked ? "Typed, but it will be refused: your Extreme lock is on." : "Typed. Press Enter to set it."),
					locked,
				);
				if (r.key === now) c.className += " echs-pop-chip-on";
				rates.appendChild(c);
			}
			list.appendChild(rates);
		});
	};
	if (mine.length) drawMine();
	const picking = pickTarget();
	const who = picking ?? currentSubject();
	// 1. Planting, for whoever is under you, or into the set being built (v1.71.0).
	if (who) {
		if (picking) pickBanner(body, status);
		else body.appendChild(el("div", "echs-pop-hint", `Planting in ${who.name}. Needs a Deep trance, and to be someone their "Lasting effects are for" setting lets in.`));
		if (!picking) whisperSwitch(body, who, status);
		for (const g of PLANT_GROUPS)
			triggerGroup(body, g.key, g.title, (list) => {
				if (g.hint) list.appendChild(el("div", "echs-pop-hint", g.hint));
				for (const line of g.lines) {
					if (!line.choices) {
						list.appendChild(triggerLineButton(line, who, status));
						continue;
					}
					// A line with a list: the button opens it, and each choice types its own start.
					const key = `choices-${g.key}-${line.id}`;
					const isOpen = triggerOpen.has(key);
					const b = el("button", "echs-pop-item echs-pop-say", `${isOpen ? "−" : "+"} ${line.label}`);
					b.type = "button";
					b.setAttribute?.("aria-expanded", String(isOpen));
					b.addEventListener("click", () => {
						if (triggerOpen.has(key)) triggerOpen.delete(key);
						else triggerOpen.add(key);
						renderBody();
					});
					list.appendChild(b);
					if (!isOpen) continue;
					const chips = el("div", "echs-pop-buttons");
					for (const choice of line.choices) {
						const text = suggestionText(who.name, choice.phrase);
						chips.appendChild(
							chip(choice.label, text, () =>
								startsCompulsion(text, line.finish) ? typeStart(status, text, who.id) : typeIt(status, text, `Typed. Finish it (${line.finish}), then press Enter.`, who.id),
							),
						);
					}
					list.appendChild(chips);
				}
			});
	} else {
		// Shown greyed rather than hidden (DW, 2026-11-22: the compulsions seemed missing), so the
		// lines can be read before anyone is under; a click says why it typed nothing.
		// Folded under one heading while nobody is under you (v1.16.42, review F11, DW): readable in
		// one click, out of the way otherwise.
		triggerGroup(body, "plant-preview", "Planting triggers (put someone under first)", (outer) => {
			outer.appendChild(el("div", "echs-pop-hint", "To plant a trigger, put someone under first (a Deep trance). The lines are here to read."));
			for (const g of PLANT_GROUPS)
				triggerGroup(outer, g.key, g.title, (list) => {
					if (g.hint) list.appendChild(el("div", "echs-pop-hint", g.hint));
					for (const line of g.lines) {
						// A line with a list still opens, to read (v1.16.22): the items were invisible here.
						const key = `choices-${g.key}-${line.id}`;
						const isOpen = !!line.choices && triggerOpen.has(key);
						const label = `${line.choices ? (isOpen ? "− " : "+ ") : ""}${line.release ? "↺ " : ""}${line.label}`;
						const b = el("button", `echs-pop-item echs-pop-off${line.release ? " echs-pop-release" : ""}`, label);
						b.type = "button";
						b.title = line.choices ? "Opens the list to read. Put someone under first to use it." : "Put someone under first.";
						b.addEventListener("click", () => {
							if (line.choices) {
								if (triggerOpen.has(key)) triggerOpen.delete(key);
								else triggerOpen.add(key);
								renderBody();
								return;
							}
							setStatus(status, "Nobody is under you: put someone under first, then this types it for them.");
						});
						list.appendChild(b);
						if (!isOpen) continue;
						const chips = el("div", "echs-pop-buttons");
						for (const choice of line.choices!) {
							chips.appendChild(chip(choice.label, "Put someone under first.", () => setStatus(status, "Nobody is under you: put someone under first, then this types it for them."), true));
						}
						list.appendChild(chips);
					}
				});
		});
	}
	// 2. What you planted, per person here.
	for (const p of plantedPeople()) {
		triggerGroup(body, `planted-${p.id}`, `What you planted in ${p.name}`, (list) => {
			list.appendChild(el("div", "echs-pop-hint", plantedHeading(p.id, p.name)));
			const entries = plantedNote(p.id)?.triggers ?? [];
			const numbers = compulsionNumbers(entries);
			const compulsions = numbers.filter(Boolean).length;
			entries.forEach((t, i) => {
				const row = el("div", "echs-pop-entry");
				row.appendChild(el("div", "echs-pop-person", plantedTitle(t, numbers[i])));
				const detail = [plantedState(t), t.does.join("; ")].filter(Boolean).join(" · ");
				if (detail) row.appendChild(el("div", "echs-pop-desc", detail));
				if (t.word) {
					const chips = el("div", "echs-pop-buttons");
					for (const line of plantedLines(t.word)) {
						const text = suggestionText(p.name, line.phrase);
						chips.appendChild(chip(line.label, text, () => typeIt(status, text, `Typed. Press Enter to say it to ${p.name}.`, p.id)));
					}
					row.appendChild(chips);
				} else {
					// A compulsion: no word, so it goes by its number among yours (v1.19.6, DW: two on
					// blindfolds and no way to remove one without removing them all).
					const chips = el("div", "echs-pop-buttons");
					for (const line of compulsionLines(numbers[i]!)) {
						const text = suggestionText(p.name, line.phrase);
						chips.appendChild(chip(line.label, text, () => typeIt(status, text, `Typed. Press Enter to say it to ${p.name}.`, p.id)));
					}
					row.appendChild(chips);
				}
				list.appendChild(row);
			});
			// More than one compulsion: the lines that act on all of them at once.
			if (compulsions > 1) {
				const row = el("div", "echs-pop-entry");
				row.appendChild(el("div", "echs-pop-person", `All ${compulsions} compulsions`));
				const chips = el("div", "echs-pop-buttons");
				for (const line of COMPULSION_LINES) {
					const text = suggestionText(p.name, line.phrase);
					chips.appendChild(chip(line.label, text, () => typeIt(status, text, `Typed. Press Enter to say it to ${p.name}.`, p.id)));
				}
				row.appendChild(chips);
				list.appendChild(row);
			}
			if (entries.length) list.appendChild(triggerLineButton(FORGET_ALL, p, status));
		});
	}
	// 3. What you found in them by asking (v1.30.0, discovery.ts): others' triggers, as far as it is known.
	for (const p of foundPeople()) {
		triggerGroup(body, `found-${p.id}`, `What you found in ${p.name}`, (list) => {
			const note = foundNote(p.id);
			list.appendChild(
				el(
					"div",
					"echs-pop-hint",
					!note
						? "Ask while they are under: the deeper they are, the more slips out. Once every 10 minutes; after something is found, each search is harder and brings them up."
						: note.count === 0
							? "Nothing besides yours, when last asked."
							: note.count > 0
								? `${plural(note.count, "trigger")} besides yours, when last asked.`
								: note.sensed
									? "Something is there. Ask when they are deeper."
									: "",
				),
			);
			for (const f of note?.found ?? []) {
				const row = el("div", "echs-pop-entry");
				row.appendChild(el("div", "echs-pop-desc", foundLine(f)));
				list.appendChild(row);
			}
			const text = suggestionText(p.name, PROBE_LINE);
			const chips = el("div", "echs-pop-buttons");
			chips.appendChild(chip("Ask what is planted", text, () => typeIt(status, text, `Typed. Press Enter to ask ${p.name}.`, p.id)));
			list.appendChild(chips);
		});
	}
}

function renderPeople(body: any, status: any): void {
	body.textContent = "";
	const people = popupPeople();
	if (!people.length) {
		body.appendChild(el("div", "echs-pop-empty", "Nobody else here is running ECHS, or those who are have chosen not to be shown."));
		return;
	}
	body.appendChild(el("div", "echs-pop-hint", popupSubjects().length ? "Click someone to type an induction for them, or to see suggestions if they are under you. They decide, on their own screen, how to respond." : "Click someone to type an induction for them. They decide, on their own screen, how to respond."));
	// Group hypnosis (v1.52.0, job9.md): everyone at once, typed like the rest. While a group is
	// going (v1.53.0), the group instead: who is in it, its name, and add / remove / dismiss.
	renderGroup(body, status, people);
	for (const p of people) {
		const item = el("button", "echs-pop-item");
		item.type = "button";
		const under = getSessionView(p.id)?.phase === "Hypnotized";
		item.title = under ? `Suggestions for ${p.name}` : p.text;
		const line = el("div", "echs-pop-person", p.name);
		if (p.status) line.appendChild(el("span", "echs-pop-state", p.status));
		if (p.version) line.appendChild(el("span", "echs-pop-peer-ver", `v${p.version}`));
		item.appendChild(line);
		if (!under) {
			item.addEventListener("click", () => typeIt(status, p.text, `Typed. Press Enter to start the induction on ${p.name}.`));
			body.appendChild(item);
			continue;
		}
		// Under us (v1.104.0, DW): an induction would only be refused, so the name opens their suggestions.
		const suggest = () => {
			chosenSubject = p.id;
			setPopupTab("suggest");
		};
		item.addEventListener("click", suggest);
		const row = el("div", "echs-pop-row echs-pop-under");
		row.appendChild(item);
		row.appendChild(chip("suggest", `Suggestions for ${p.name}`, suggest));
		// Theirs alone; the red button at the bottom is for everyone under us. Two clicks, as it sits by suggest.
		const sure = sureOf(p.id);
		const sw = chip(sure ? "Sure?" : "safeword", `Release ${p.name} only: their trance, effects and the restraints from it. Click twice.`, () => {
			if (!sureOf(p.id)) {
				peopleSure = { id: p.id, at: Date.now() };
				setStatus(status, `Click again within 5 seconds to release ${p.name} only.`);
			} else {
				peopleSure = { id: 0, at: 0 };
				requestSafewordFor(p.id);
				setStatus(status, `Safeword sent for ${p.name}: their trance, effects and the restraints from it are released.`);
			}
			renderBody();
		});
		sw.className += sure ? " echs-pop-sw echs-pop-sure" : " echs-pop-sw";
		row.appendChild(sw);
		body.appendChild(row);
	}
}

function renderGroup(body: any, status: any, people: PopupPerson[]): void {
	const members = groupMembers();
	if (!members.length) {
		const all = el("button", "echs-pop-item");
		all.type = "button";
		all.title = "/echs group";
		const line = el("div", "echs-pop-person", "Everyone in the room");
		if (groupCalling()) line.appendChild(el("span", "echs-pop-state", "answering…"));
		all.appendChild(line);
		all.addEventListener("click", () => typeIt(status, "/echs group", "Typed. Press Enter to reach for everyone here at once. Each decides on their own screen; you get one summary."));
		body.appendChild(all);
		return;
	}
	const name = currentGroupName();
	const named = (id: number) => people.find((p) => p.id === id)?.name ?? `#${id}`;
	body.appendChild(el("div", "echs-pop-hint", `Your group${name ? ` ("${name}")` : ""}: ${members.map(named).join(", ")}. Speak to them all with "${name || "everyone"}, …"; their own names still reach one.`));
	const chips = el("div", "echs-pop-buttons");
	chips.appendChild(chip("name the group…", "Types /echs group name; add the name and press Enter. After that only the name reaches the group, not \"everyone\".", () => typeIt(status, "/echs group name ", "Typed. Add the name, then press Enter.")));
	chips.appendChild(chip("dismiss the group", "Types /echs group disband. Nobody wakes: each stays under you, one-on-one.", () => typeIt(status, "/echs group disband", "Typed. Press Enter: the group ends, and everyone stays under you one-on-one.")));
	const pool = roomOthers();
	for (const p of people) {
		const c = pool.find((x) => x.MemberNumber === p.id);
		if (!c) continue;
		if (members.includes(p.id)) chips.appendChild(chip(`remove ${p.name}`, `Types /echs group remove. ${p.name} stays under you, one-on-one.`, () => typeIt(status, `/echs group remove ${induceTarget(c, pool)}`, "Typed. Press Enter to take them out of the group.")));
		else if (getSessionView(p.id)?.phase === "Hypnotized") chips.appendChild(chip(`add ${p.name}`, `Types /echs group add. ${p.name} is under you; this makes them one of the group.`, () => typeIt(status, `/echs group add ${induceTarget(c, pool)}`, "Typed. Press Enter to add them to the group.")));
	}
	body.appendChild(chips);
}

/** Find (v1.105.0), then the groups. Typing redraws only the lists, so the box keeps its focus. */
function renderCommands(body: any, status: any): void {
	const typing = (document as any).activeElement?.id === COMMANDS_FIND_ID;
	body.textContent = "";
	const findRow = el("div", "echs-pop-buttons");
	findRow.appendChild(el("span", "echs-pop-keys-label", "Find:"));
	const box = el("input", "echs-pop-select echs-pop-find");
	box.type = "text";
	box.id = COMMANDS_FIND_ID;
	box.placeholder = "trust, trigger, export...";
	box.value = commandsFind;
	findRow.appendChild(box);
	const lists = el("div", "");
	const clear = el("button", "echs-pop-more", "×");
	clear.type = "button";
	clear.title = "Clear the search";
	clear.addEventListener("click", () => {
		box.value = commandsFind = "";
		fillCommands(lists, status);
		box.focus?.();
	});
	findRow.appendChild(clear);
	box.addEventListener("input", () => {
		commandsFind = box.value;
		fillCommands(lists, status);
	});
	body.appendChild(findRow);
	body.appendChild(lists);
	fillCommands(lists, status);
	if (typing) {
		box.focus?.();
		box.setSelectionRange?.(box.value.length, box.value.length);
	}
}

/** Every group, folded as she left them; with a search, only the commands with all its words, groups open. */
function fillCommands(body: any, status: any): void {
	body.textContent = "";
	const words = findWords(commandsFind);
	const matches = (c: PopupCommand) => {
		const text = `/echs ${c.tag} ${c.args} ${c.description}`.toLowerCase();
		return words.every((w) => text.includes(w));
	};
	const groups = popupGroups(isTestingMode())
		.map((g) => ({ ...g, commands: g.commands.filter(matches) }))
		.filter((g) => g.commands.length);
	if (words.length) {
		const count = groups.reduce((n, g) => n + g.commands.length, 0);
		body.appendChild(el("div", "echs-pop-hint", count ? `${plural(count, "command")} ${count === 1 ? "matches" : "match"}` : `Nothing matches "${commandsFind.trim()}".`));
	}
	for (const g of groups) {
		if (words.length) body.appendChild(el("div", "echs-pop-person", `${g.title} (${g.commands.length})`));
		else if (!foldHead(body, expanded, g.group, g.title, { redraw: () => fillCommands(body, status) })) continue;
		const list = el("div", "echs-pop-list");
		for (const c of g.commands) {
			const item = el("button", "echs-pop-item");
			item.type = "button";
			item.appendChild(el("div", "echs-pop-cmd", `/echs ${c.tag}${c.args ? " " + c.args : ""}`));
			item.appendChild(el("div", "echs-pop-desc", c.description));
			item.addEventListener("click", () =>
				typeIt(status, c.text, c.args ? `Typed. Finish it (${c.args}), then press Enter.` : "Typed. Press Enter to send it."),
			);
			list.appendChild(item);
		}
		body.appendChild(list);
	}
}

function ensureStyle(): void {
	if (document.getElementById(STYLE_ID)) return;
	const s = el("style", "");
	s.id = STYLE_ID;
	s.textContent = POPUP_CSS;
	document.head.appendChild(s);
}

// The button sits on the page itself, so an add-on's page-wide style for buttons or pictures reached it: DW's
// spiral was half size at the button's bottom edge (v1.66.6). The id twice and !important outrank any
// stylesheet, and the picture is placed by itself, so nothing about the button's own layout can move it.
// No `display` on the button, and not its position: dragging sets that.
const LAUNCHER_LOCK = `#${LAUNCHER_ID}#${LAUNCHER_ID}{box-sizing:border-box!important;width:${LAUNCHER_SIZE}px!important;height:${LAUNCHER_SIZE}px!important;
 min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;padding:0!important;margin:0!important}
#${LAUNCHER_ID}#${LAUNCHER_ID} img{position:absolute!important;inset:4px!important;display:block!important;box-sizing:border-box!important;
 width:calc(100% - 8px)!important;height:calc(100% - 8px)!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;
 margin:0!important;padding:0!important;border:0!important;transform:none!important;object-fit:contain!important}`;

// Dark, like the other add-ons' windows players already know; everything under .echs-pop* so it
// cannot restyle BC or another add-on.
const POPUP_CSS = `
.echs-pop-launcher{position:fixed;z-index:1000;width:${LAUNCHER_SIZE}px;height:${LAUNCHER_SIZE}px;border-radius:50%;
 padding:4px;border:2px solid #2c2352;background:#f4f0ff;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.4);touch-action:none}
.echs-pop-launcher img{pointer-events:none}
${LAUNCHER_LOCK}
.echs-pop-launcher:hover{background:#fff}
.echs-pop{position:fixed;z-index:1000;width:${WINDOW_WIDTH}px;height:min(${WINDOW_HEIGHT}px,80vh);max-height:90vh;max-width:90vw;
 min-width:${MIN_WIDTH}px;min-height:${MIN_HEIGHT}px;resize:both;overflow:hidden;display:flex;flex-direction:column;
 background:#0e1424;color:#d8e2ff;border:1px solid #3b4f86;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.55);
 font:13px/1.35 "Segoe UI",Arial,sans-serif}
.echs-pop button{font:inherit;color:inherit}
.echs-pop-head{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #2a3866;cursor:move;touch-action:none;user-select:none}
.echs-pop-title{font-weight:700;letter-spacing:.2em}
.echs-pop-ver{opacity:.6;font-size:11px;flex:1}
.echs-pop-x{background:none;border:1px solid #3b4f86;border-radius:4px;width:24px;height:24px;cursor:pointer}
.echs-pop-x:hover{background:#26335c}
.echs-pop-gear{font-size:15px;line-height:1;padding:0}
.echs-pop-tabs{display:flex;flex-wrap:wrap;gap:3px;padding:6px 8px 0}
.echs-pop-tab{padding:3px 6px;border:1px solid #3b4f86;border-bottom:none;border-radius:4px 4px 0 0;font-size:12px;background:none;cursor:pointer}
.echs-pop-tab:hover{background:#1b2648}
.echs-pop-tab-on,.echs-pop-tab-on:hover{background:#26335c;font-weight:600}
.echs-pop-hint,.echs-pop-empty{font-size:12px;opacity:.75;padding:4px 2px 6px}
.echs-pop-aside{height:auto!important;min-height:0!important;resize:none}
.echs-pop-aside .echs-pop-tabs,.echs-pop-aside .echs-pop-body,.echs-pop-aside .echs-pop-status{display:none}
.echs-pop-aside-note{display:none;font-size:12px;padding:6px 8px;opacity:.85}
.echs-pop-aside .echs-pop-aside-note{display:block}
.echs-pop-finish{font-size:12px;padding:5px 7px;margin:2px 0 4px;border-left:3px solid #8fa8ff;background:#1b2648;border-radius:3px}
.echs-pop-person{font-weight:600}
.echs-pop-row{display:flex;align-items:stretch}
.echs-pop-row .echs-pop-item{flex:1}
.echs-pop-under{align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #1d2747}
.echs-pop-under .echs-pop-item{border-bottom:none;min-width:0}
.echs-pop .echs-pop-sw{background:#6d1021;border-color:#a3182f}
.echs-pop .echs-pop-sw:hover{background:#8a1529}
.echs-pop .echs-pop-sure{background:#b51c36}
.echs-pop-tiles{display:flex;flex-wrap:wrap;gap:4px;padding:3px 0 6px}
.echs-pop-item.echs-pop-tile{display:inline-block;width:auto;border:1px solid #3b4f86;border-radius:10px;padding:2px 8px}
.echs-pop-tile-deeper{border-style:dashed!important;color:#c9cfe0}
.echs-pop-quick{align-items:center;gap:4px}
.echs-pop-pin{min-width:22px;border-bottom:none}
.echs-pop-say{color:#e4ecff}
.echs-pop-say.echs-pop-release,.echs-pop-alt.echs-pop-release{color:#9fe0b8}
.echs-pop-more{background:none;border:none;border-bottom:1px solid #1d2747;color:#9fd0ff;font-size:11px;min-width:34px;cursor:pointer}
.echs-pop-more:hover{background:#1b2648}
.echs-pop .echs-pop-other{font-size:20px;line-height:1}
.echs-pop-alts{margin-left:14px;border-left:2px solid #26335c}
.echs-pop-alt{font-size:12px;opacity:.85}
.echs-pop-tag{align-self:center;margin:0 4px}
.echs-pop-entry{padding:4px 6px;border-bottom:1px solid #1d2747}
.echs-pop-entry .echs-pop-buttons{padding:3px 0 0}
.echs-pop-off{opacity:.38}
.echs-pop-off:hover{opacity:.6}
.echs-pop-deeper .echs-pop-say{color:#c9cfe0}
.echs-pop-buttons{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 6px}
.echs-pop-chip{background:#18213b;border:1px solid #3b4f86;border-radius:12px;padding:3px 10px;cursor:pointer}
.echs-pop-chip:hover{background:#22305a}
.echs-pop-chip-on{background:#3b4f86;font-weight:600}
.echs-pop-picker{border:1px solid #2a3760;border-radius:8px;padding:6px 8px;margin:4px 0 8px}
.echs-pop-pick-label{min-width:46px;color:#8a93b8;font-size:11px;align-self:center}
.echs-pop-select{background:#18213b;color:inherit;border:1px solid #3b4f86;border-radius:12px;padding:2px 6px}
.echs-pop-find{flex:1;min-width:0}
.echs-pop-keys-label{align-self:center;font-size:12px;opacity:.85}
.echs-pop-peer-ver{font-weight:400;font-size:10px;margin-left:8px;color:#8a93b8}
.echs-pop-state{font-weight:400;font-size:11px;margin-left:8px;padding:0 6px;border-radius:8px;background:#26335c;color:#ffd58a}
.echs-pop-body{overflow-y:auto;padding:6px 8px;border-top:1px solid #3b4f86;flex:1;min-height:0}
.echs-pop-group{display:block;width:100%;text-align:left;background:#18213b;border:1px solid #2a3866;border-radius:4px;
 padding:5px 8px;margin:4px 0;cursor:pointer;font-weight:600}
.echs-pop-group:hover{background:#22305a}
.echs-pop-list{margin:0 0 4px 8px}
.echs-pop-item{display:block;width:100%;text-align:left;background:none;border:none;border-bottom:1px solid #1d2747;
 padding:4px 6px;cursor:pointer}
.echs-pop-item:hover{background:#1b2648}
.echs-pop-cmd{font-family:Consolas,monospace;color:#9fd0ff}
.echs-pop-desc{font-size:12px;opacity:.75}
.echs-pop-status{padding:5px 8px;border-top:1px solid #2a3866;font-size:12px;color:#9fe0b8;min-height:16px}
.echs-pop-foot{padding:6px 8px;border-top:1px solid #2a3866}
.echs-pop-safeword{width:100%;padding:6px;background:#6b1022;border:1px solid #c0354f;border-radius:4px;cursor:pointer;font-weight:700}
.echs-pop-safeword:hover{background:#8a1630}
`;

export function installPopup(): void {
	if (timer) return;
	timer = setInterval(() => {
		try {
			popupTick();
		} catch (e) {
			log(`popup: ${e}`);
		}
	}, TICK_MS);
	popupTick();
}
