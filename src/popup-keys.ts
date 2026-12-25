// The popup's Access tab: who holds your keys, who may hypnotize you, and the settings you hold keys to.
// Split from popup.ts (v1.57.0).
import { roomCharacter } from "./names";
import { remoteRows, REMOTE_TABS, type RemoteRow } from "./menu";
import { countOn } from "./menu-groups";
import { remoteChoices, remoteChoiceLabel, MODERATE_TABS, FULL_ONLY_TABS } from "./menu-choices";
import { settingsLocked, ownLocked } from "./menu-parts";
import { keyLockHolder, keysLockHolder } from "./keylock";
import { heldKeys, settingsOf, lastResult, askState, requestSettings, requestSetting, requestSettingGroup, requestChoice, requestEndExtreme, requestRemoveTrigger, requestLock, requestUnlock, requestLockKeys, requestUnlockKeys, requestExtreme, requestRemoveKeyholder, requestSafewordOff, requestSafewordOn, keyLevelAllows, canRequestKeys } from "./keyholder";
import { extremeLocked } from "./extreme";
import { getOwnerKeyMode, listKeyholders, listRemoteChanges, KeyMode, KEY_LEVELS, listAccess, accessLevelOf, ACCESS_LEVELS, AccessLevel } from "./storage";
import { peerFor } from "./badge";
import { safewordIsOff, safewordOffShort } from "./safeword-off";
import { accessLockRefusal, accessList, ACCESS_LABELS, ACCESS_WORDS } from "./access";
import { el, chip, setStatus, typeIt, foldHead, foldGroup, redraw } from "./popup-parts";
import { roomOthers, shownName, induceTarget, popupPeople } from "./popup-people";

// --- Keys (v1.14.0, job5.md) --------------------------------------------------------------------
// Two parts. YOUR KEYHOLDERS: who may change your settings, typed as /echs keyholder commands like
// everything else here (read-only under your own locks: the command refuses and says why). SETTINGS
// YOU HOLD KEYS TO: the other person's tick boxes. A click there ACTS rather than types (there is no
// chat line for it, the same exception as the Safeword button): it sends a request their ECHS
// decides on, and the answer shows in the status line.

const keysOpen = new Set<string>(["mine", "held", "ask", "access"]);
/** Which of a held person's tabs are folded shut (v1.16.2). Depth and Stats start shut: Depth alone
 * is some twenty rows, and full keys are the only ones that can use them. */
const heldTabsShut = new Set<string>(["Depth", "Stats", "Planted"]);
/** Which of a tab's groups are open (v1.59.0). They start folded, as on the settings screen. */
const heldGroupsOpen = new Set<string>();
let chosenHolder: number | null = null;
/** When we last asked each person for their settings from here: at most every KEYS_REASK_MS. */
const keysAskedAt = new Map<number, number>();
const KEYS_REASK_MS = 30_000;
/** A two-click button needs its second click within this long. */
const END_EXTREME_ARM_MS = 5_000;
/** The two-click button clicked once (v1.16.2-v1.27.0; one slot since v1.55.1): which, for whom, and
 * when. One at a time: arming another disarms it, and each is armed for one person. */
let armed = { key: "", at: 0 };
function isArmed(key: string): boolean {
	return armed.key === key && Date.now() - armed.at < END_EXTREME_ARM_MS;
}
/** A two-click button's click: the second within the time acts; the first arms, says so, and redraws. */
function twoClick(status: any, key: string, armHint: string, act: () => void): void {
	if (isArmed(key)) {
		armed = { key: "", at: 0 };
		act();
		return;
	}
	armed = { key, at: Date.now() };
	setStatus(status, armHint);
	redraw();
}
/** A request from the held-keys list waiting for its answer (v1.16.36, review F6): whose, and when.
 * The status line said "Asked…" and stayed that way; now the answer replaces it. */
let awaiting: { id: number; at: number } | null = null;
function askedStatus(status: any, member: number, text: string): void {
	awaiting = { id: member, at: Date.now() };
	setStatus(status, text);
}

// "Give keys: minimal · moderate · full" (v1.16.43, review F6, DW): three buttons per person, each
// typing its own level. It was one button that cycled minimal → moderate → full, so a second click
// meant to repeat the first typed the next level instead. Still typed, never done on click: Enter
// applies it. The level they hold now is marked.
/** A "Give keys:" or "Request keys:" label and its three level buttons, onto `row`. */
function levelChips(row: any, title: string, held: KeyMode | null, tip: string, onPick: (level: KeyMode) => void, faded = false): void {
	row.appendChild(el("span", "echs-pop-keys-label", title));
	for (const level of KEY_LEVELS) {
		const c = chip(level, held === level ? `They hold ${level} keys now. ${tip}` : tip, () => onPick(level), faded);
		if (held === level) c.className += " echs-pop-chip-on";
		row.appendChild(c);
	}
}

const LEVEL_HINTS = ["minimal: only switch things off", "moderate: also shape your trance", "full: everything"];

function currentHolder(): { id: number; name: string; mode: KeyMode } | null {
	const held = heldKeys();
	return held.find((h) => h.id === chosenHolder) ?? held[0] ?? null;
}

/** Ask for the settings the tab is about to show, at most every KEYS_REASK_MS. */
export function askHeldSettings(now: number = Date.now()): void {
	const who = currentHolder();
	if (!who || now - (keysAskedAt.get(who.id) ?? 0) < KEYS_REASK_MS) return;
	keysAskedAt.set(who.id, now);
	requestSettings(who.id);
}

/** Everything the tab shows, as one string: it is drawn again when this changes. */
export function keysKey(): string {
	const h = currentHolder();
	const snap = h ? settingsOf(h.id) : null;
	const res = h ? lastResult(h.id) : null;
	return [
		heldKeys().map((k) => `${k.id}:${k.mode}`).join(","),
		// The Ask for keys group: who is here to ask, and their answers as they come.
		askable().map((p) => `${p.id}:${lastResult(p.id)?.at ?? 0}`).join(","),
		h?.id ?? "",
		JSON.stringify(snap),
		res?.at ?? 0,
		// The text too, and a request waiting for its answer: the status line follows them (review F6).
		res?.text ?? "",
		awaiting ? `${awaiting.id}@${awaiting.at}` : "",
		h ? askState(h.id) : "",
		JSON.stringify(listKeyholders()),
		getOwnerKeyMode() ?? "",
		listRemoteChanges().length,
		extremeLocked() ? "x" : "",
		settingsLocked() ? "l" : "",
		// The access group (v1.17.0): who has a level, and who is here to give one.
		JSON.stringify(listAccess()),
		accessCandidates().map((c) => c.MemberNumber).join(","),
	].join("|");
}

/** Are we this person's BC owner? BC's own check (R134 Character.js IsOwnedByPlayer). Only for the
 * words on a button: their ECHS decides whether we are. */
function isOwnerOf(member: number): boolean {
	try {
		return roomCharacter(member)?.IsOwnedByPlayer?.() === true;
	} catch {
		return false;
	}
}

/** Everyone here we could ask for keys (v1.16.1): runs a new enough ECHS, and we don't hold their full keys. */
function askable(): { id: number; name: string }[] {
	const held = new Map(heldKeys().map((h) => [h.id, h.mode]));
	return popupPeople().filter((p) => canRequestKeys(p.id) && held.get(p.id) !== "full");
}

function keysGroup(body: any, key: string, title: string, fill: (list: any) => void): void {
	foldGroup(body, keysOpen, key, title, fill);
}

/** Draws the tab. It sends nothing by itself: asking is askHeldSettings(). */
export function renderKeys(body: any, status: any): void {
	body.textContent = "";
	// Her own locks hold the list; the keyholder lock (v1.16.2) only keeps its keyholder's keys full.
	const keysLocker = keysLockHolder();
	const locked = ownLocked() || !!keysLocker;
	const why = extremeLocked()
		? "Your Extreme lock is on: who holds your keys can't change until it ends."
		: keysLocker
			? `${keysLocker.name} locked who holds your keys: you can't give or take back keys until a full keyholder unlocks it.`
			: "Your settings are locked while a session is on you.";
	const locker = keyLockHolder();
	const typed = (text: string) => typeIt(status, text, locked ? `Typed, but it will be refused. ${why}` : "Typed. Press Enter to do it.");
	const held = heldKeys();
	if (held.length) renderHeld(body, status, held);

	// 1. Your keyholders.
	keysGroup(body, "mine", "Your keyholders", (list) => {
		list.appendChild(el("div", "echs-pop-hint", "A keyholder can change your ECHS settings while you're in a room together, even under Extreme, and can end your Extreme lock."));
		const levels = el("div", "echs-pop-hint");
		for (const line of LEVEL_HINTS) levels.appendChild(el("div", "", line));
		list.appendChild(levels);
		if (locked) list.appendChild(el("div", "echs-pop-hint", why));
		if (locker) list.appendChild(el("div", "echs-pop-hint", `${locker.name} locked your settings: you can't change them, or take ${locker.name}'s keys back, until a full keyholder unlocks them. It ends on its own if ${locker.name} isn't in a room with you for 7 days.`));
		const give = (row: any, held: KeyMode | null, command: (level: KeyMode) => string) =>
			levelChips(row, "Give keys:", held, "Nothing happens until you press Enter.", (level) => typed(command(level)), locked);
		const owner = getOwnerKeyMode();
		list.appendChild(el("div", "echs-pop-person", owner ? `Your BC owner · ${owner}` : "Your BC owner · no keys"));
		const ownerRow = el("div", "echs-pop-buttons");
		give(ownerRow, owner, (level) => `/echs keyholder owner ${level}`);
		if (owner) ownerRow.appendChild(chip("Take keys back", "", () => typed("/echs keyholder owner off"), locked));
		list.appendChild(ownerRow);
		const named = listKeyholders();
		for (const k of named) {
			const row = el("div", "echs-pop-entry");
			row.appendChild(el("div", "echs-pop-person", `${k.name} · ${k.mode}`));
			const chips = el("div", "echs-pop-buttons");
			give(chips, k.mode, (level) => `/echs keyholder add ${k.id} ${level}`);
			chips.appendChild(chip("Take keys back", "", () => typed(`/echs keyholder remove ${k.id}`), locked));
			row.appendChild(chips);
			list.appendChild(row);
		}
		const candidates = popupPeople().filter((p) => !named.some((k) => k.id === p.id));
		if (candidates.length) {
			list.appendChild(el("div", "echs-pop-hint", "Give someone here your keys:"));
			for (const p of candidates) {
				const row = el("div", "echs-pop-entry");
				row.appendChild(el("div", "echs-pop-person", p.name));
				const chips = el("div", "echs-pop-buttons");
				const target = induceTarget(roomOthers().find((c) => c.MemberNumber === p.id), roomOthers());
				give(chips, null, (level) => `/echs keyholder add ${target} ${level}`);
				row.appendChild(chips);
				list.appendChild(row);
			}
		}
		const recent = listRemoteChanges().slice(-3).reverse();
		if (recent.length) {
			list.appendChild(el("div", "echs-pop-hint", "Last changes to your settings:"));
			for (const c of recent) list.appendChild(el("div", "echs-pop-desc", `${c.byName} ${c.what}`));
		}
	});

	// 2. Who can hypnotize you (v1.17.0, DW 2026-11-26): Blocked / Normal / Toy per person. Typed like
	// Give keys, so nothing changes until Enter. People not here are in their own folded group.
	keysGroup(body, "access", "Who can hypnotize you", (list) => renderAccess(list, status));

	// 3. Ask for someone's keys (v1.16.1, job6.md §3). Typed like Give keys, with the same three buttons;
	// their ECHS shows them a popup, and the answer comes back in chat and under their name here.
	const canAsk = askable();
	if (canAsk.length) {
		keysGroup(body, "ask", "Ask for keys", (list) => {
			list.appendChild(el("div", "echs-pop-hint", "Ask someone here for their keys. They get a popup to accept or decline; no answer in 30 seconds is a no."));
			const heldNow = new Map(heldKeys().map((h) => [h.id, h.mode]));
			for (const p of canAsk) {
				const row = el("div", "echs-pop-entry");
				const has = heldNow.get(p.id) ?? null;
				row.appendChild(el("div", "echs-pop-person", has ? `${p.name} · you hold ${has}` : p.name));
				const chips = el("div", "echs-pop-buttons");
				const target = induceTarget(roomOthers().find((c) => c.MemberNumber === p.id), roomOthers());
				levelChips(chips, "Request keys:", has, "Nothing is sent until you press Enter.", (level) =>
					typeIt(status, `/echs keyholder request ${target} ${level}`, "Typed. Press Enter to ask."),
				);
				row.appendChild(chips);
				list.appendChild(row);
				const res = lastResult(p.id);
				if (res && Date.now() - res.at < 30_000) list.appendChild(el("div", "echs-pop-desc", res.text));
			}
		});
	}
	// Your safeword (v1.28.2; only here since v1.102.3, no longer on Me). Typed, and two warnings follow before anything changes.
	keysGroup(body, "safeword", safewordIsOff() ? "Your safeword: off" : "Your safeword: on", (list) => {
		if (safewordIsOff()) {
			list.appendChild(el("div", "echs-pop-hint", safewordOffShort()));
			return;
		}
		list.appendChild(el("div", "echs-pop-hint", "/echs safeword ends a trance and every effect at once. You can turn it off; only your BC owner or a full keyholder can turn it back on."));
		list.appendChild(chip("turn my safeword off…", "Types /echs safewordoff. Two warnings follow.", () => typeIt(status, "/echs safewordoff", "Typed. Press Enter: two warnings follow before anything changes.")));
	});
}

/** Everyone here running ECHS, icon hidden or not: someone who hides it can still hypnotize her. */
function accessCandidates(): any[] {
	return roomOthers().filter((c) => peerFor(c.MemberNumber) !== undefined);
}

function accessChips(row: any, level: AccessLevel, faded: boolean, onPick: (level: AccessLevel) => void): void {
	for (const l of ACCESS_LEVELS) {
		const c = chip(ACCESS_LABELS[l], `${ACCESS_LABELS[l]}: they ${l === "normal" ? "get what your usual settings allow" : ACCESS_WORDS[l]}. Nothing happens until you press Enter.`, () => onPick(l), faded);
		if (level === l) c.className += " echs-pop-chip-on";
		row.appendChild(c);
	}
}

/** The "Who can hypnotize you" group. */
function renderAccess(list: any, status: any): void {
	const refusal = accessLockRefusal();
	const typed = (text: string) => typeIt(status, text, refusal ? `Typed, but it will be refused. ${refusal}` : "Typed. Press Enter to do it.");
	list.appendChild(el("div", "echs-pop-hint", "Blocked: never hypnotizes, commands or plants in you, and sets nothing off · Normal: your usual settings · Toy: toy mode for them, even when it is off."));
	if (refusal) list.appendChild(el("div", "echs-pop-hint", refusal));
	const listed = accessList();
	const here = accessCandidates();
	for (const c of here) {
		const row = el("div", "echs-pop-entry");
		row.appendChild(el("div", "echs-pop-person", shownName(c)));
		const chips = el("div", "echs-pop-buttons");
		const target = induceTarget(c, roomOthers());
		accessChips(chips, accessLevelOf(c.MemberNumber), !!refusal, (l) => typed(`/echs access ${target} ${l}`));
		row.appendChild(chips);
		list.appendChild(row);
	}
	if (!here.length) list.appendChild(el("div", "echs-pop-desc", "Nobody else here is running ECHS."));
	const away = listed.filter((e) => !here.some((c) => c.MemberNumber === e.id));
	if (!away.length) return;
	if (!foldHead(list, keysOpen, "access-away", `Not here (${away.length})`)) return;
	for (const e of away) {
		const row = el("div", "echs-pop-entry");
		row.appendChild(el("div", "echs-pop-person", e.name === `#${e.id}` ? e.name : `${e.name} · #${e.id}`));
		const chips = el("div", "echs-pop-buttons");
		accessChips(chips, e.level, !!refusal, (l) => typed(`/echs access ${e.id} ${l}`));
		row.appendChild(chips);
		list.appendChild(row);
	}
}

/** "Settings you hold keys to". First on the tab when you hold anyone's keys (v1.16.36, review F6):
 * it is what a keyholder opens the tab for, and it sat under their own keyholders and Ask for keys. */
function renderHeld(body: any, status: any, held: { id: number; name: string; mode: KeyMode }[]): void {
	const who = currentHolder()!;
	const now = Date.now();
	keysGroup(body, "held", `Settings you hold keys to`, (list) => {
		if (held.length > 1) {
			const row = el("div", "echs-pop-buttons");
			for (const h of held) {
				const c = chip(h.name, "", () => {
					chosenHolder = h.id;
					redraw();
				});
				if (h.id === who.id) c.className += " echs-pop-chip-on";
				row.appendChild(c);
			}
			list.appendChild(row);
		}
		list.appendChild(
			el(
				"div",
				"echs-pop-hint",
				who.mode === "full"
					? `${who.name}'s settings. You hold full keys: you can switch them on and off, and set their Triggers choices, trust fading, Depth and General (open those below).`
					: who.mode === "moderate"
						? `${who.name}'s settings. You hold moderate keys: you can switch things off (not on General), and shape their trance (Trance Defaults, Awareness, how it looks and its pace).`
						: `${who.name}'s settings. You hold minimal keys: you can only switch things off (not on General).`,
			),
		);
		const snap = settingsOf(who.id);
		const asking = askState(who.id);
		if (!snap) {
			list.appendChild(el("div", "echs-pop-empty", asking === "silent" ? `${who.name}'s ECHS did not answer.` : "Asking them…"));
			return;
		}
		const res = lastResult(who.id);
		if (res && now - res.at < 15_000) list.appendChild(el("div", "echs-pop-hint", res.text));
		if (awaiting?.id === who.id) {
			if (res && res.at >= awaiting.at) {
				setStatus(status, res.ok ? res.text : `Refused: ${res.text}`);
				awaiting = null;
			} else if (asking === "silent") {
				setStatus(status, `${who.name}'s ECHS did not answer. Try again, or press refresh.`);
				awaiting = null;
			}
		}
		const on = new Map(snap.boxes.map((b) => [b.key, b.on]));
		// Tab by tab, in screen order: its tick boxes, then its choices (v1.14.1: Inductions and
		// Trance Defaults), one row of chips each with the current one lit. What the keys' level can't
		// set is faded (keyLevelAllows); her ECHS would refuse it anyway.
		const chosen = new Map(snap.choices.map((c) => [c.key, c.value]));
		for (const tab of REMOTE_TABS) {
			const rows = remoteRows().filter((r) => r.tab === tab && on.has(r.key));
			const choices = remoteChoices().filter((c) => c.tab === tab && chosen.has(c.key));
			if (!rows.length && !choices.length) continue;
			const shut = heldTabsShut.has(tab);
			const head = el("button", "echs-pop-item echs-pop-person", `${shut ? "+" : "−"} ${tab}`);
			head.type = "button";
			head.title = shut ? `Show ${tab}` : `Hide ${tab}`;
			head.addEventListener("click", () => {
				if (heldTabsShut.has(tab)) heldTabsShut.delete(tab);
				else heldTabsShut.add(tab);
				redraw();
			});
			list.appendChild(head);
			if (shut) continue;
			const drawRow = (r: RemoteRow) => {
				const isOn = on.get(r.key) === true;
				const fullOnly = FULL_ONLY_TABS.includes(r.tab);
				const blocked = !keyLevelAllows(who.mode, isOn, MODERATE_TABS.includes(r.tab), fullOnly);
				const b = el("button", `echs-pop-item echs-pop-say${blocked ? " echs-pop-off" : ""}`, `${isOn ? "☑" : "☐"} ${r.label}`);
				b.type = "button";
				b.title = blocked ? (fullOnly ? `Your ${who.mode} keys can't change the General tab: it needs full keys.` : `Your ${who.mode} keys can't switch this on.`) : `Switch ${isOn ? "off" : "on"}`;
				b.addEventListener("click", () => {
					// v1.16.36 (review F6): a faded box sent anyway and got no visible answer. Said here
					// instead, without sending: their ECHS would only refuse it.
					if (blocked) {
						setStatus(
							status,
							fullOnly
								? `Your ${who.mode} keys can't change "${r.label}": the General tab needs full keys.`
								: `Your ${who.mode} keys can't switch "${r.label}" on: that needs ${MODERATE_TABS.includes(r.tab) ? "moderate" : "full"} keys.`,
						);
						return;
					}
					requestSetting(who.id, r.key, !isOn);
					askedStatus(status, who.id, `Asked ${who.name}'s ECHS to switch ${isOn ? "off" : "on"} "${r.label}"…`);
				});
				list.appendChild(b);
			};
			rows.filter((r) => !r.heading).forEach(drawRow);
			for (const heading of new Set(rows.map((r) => r.heading).filter(Boolean))) {
				const group = rows.filter((r) => r.heading === heading);
				const count = countOn(group, (key) => on.get(key) === true);
				const open = heldGroupsOpen.has(heading);
				const groupHead = el("button", "echs-pop-item", `${open ? "−" : "+"} ${heading}: ${count} of ${group.length}`);
				groupHead.type = "button";
				groupHead.title = open ? `Hide ${heading}` : `Show ${heading}`;
				groupHead.addEventListener("click", () => {
					if (open) heldGroupsOpen.delete(heading);
					else heldGroupsOpen.add(heading);
					redraw();
				});
				list.appendChild(groupHead);
				if (!open) continue;
				const all = el("div", "echs-pop-buttons");
				for (const value of [false, true]) {
					const word = value ? "on" : "off";
					const left = group.filter((r) => (on.get(r.key) === true) !== value);
					if (!left.length) continue;
					const blocked = left.some((r) => !keyLevelAllows(who.mode, !value, MODERATE_TABS.includes(r.tab), FULL_ONLY_TABS.includes(r.tab)));
					const key = `group:${who.id}:${heading}:${word}`;
					all.appendChild(
						chip(isArmed(key) ? `click again: all ${word}` : `all ${word}`, blocked ? `Your ${who.mode} keys can't switch these ${word}.` : `Switch everything under ${heading} ${word}. Click twice.`, () => {
							if (blocked) {
								setStatus(status, `Your ${who.mode} keys can't switch these ${word}: that needs full keys.`);
								return;
							}
							twoClick(status, key, `Click again within 5 seconds to switch ${left.length} ${word}: ${left.map((r) => r.label).join(", ")}.`, () => {
								requestSettingGroup(who.id, left.map((r) => r.key), value);
								askedStatus(status, who.id, `Asked ${who.name}'s ECHS to switch everything under ${heading} ${word}…`);
							});
						}, blocked),
					);
				}
				list.appendChild(all);
				group.forEach(drawRow);
			}
			for (const c of choices) {
				const value = chosen.get(c.key)!;
				list.appendChild(el("div", "echs-pop-desc", `${c.label}: ${remoteChoiceLabel(c, value)}`));
				const row = el("div", "echs-pop-buttons");
				// A number (v1.16.2: a depth, the trigger duration): step buttons from where it is now.
				if (c.range) {
					const r = c.range;
					const blocked = !keyLevelAllows(who.mode, false, !!c.moderate);
					const at = Number(value);
					for (const step of r.steps) {
						const next = String(Math.min(r.max, Math.max(r.min, (Number.isFinite(at) ? at : r.min) + step)));
						const label = step > 0 ? `+${step}` : String(step);
						row.appendChild(
							chip(label, blocked ? `Your ${who.mode} keys can't change this.` : `Set ${c.label} to ${remoteChoiceLabel(c, next)}`, () => {
								if (next === value) return;
								requestChoice(who.id, c.key, next);
								askedStatus(status, who.id, `Asked ${who.name}'s ECHS to set ${c.label} to ${remoteChoiceLabel(c, next)}…`);
							}, blocked || next === value),
						);
					}
					list.appendChild(row);
					continue;
				}
				for (const o of c.options) {
					const blocked = !keyLevelAllows(who.mode, o.key === c.off, !!c.moderate);
					const ch = chip(o.label, blocked ? `Your ${who.mode} keys can't choose this.` : `Set ${c.label} to ${o.label}`, () => {
						if (o.key === value) return;
						requestChoice(who.id, c.key, o.key);
						askedStatus(status, who.id, `Asked ${who.name}'s ECHS to set ${c.label} to ${o.label}…`);
					}, blocked && o.key !== value);
					if (o.key === value) ch.className += " echs-pop-chip-on";
					row.appendChild(ch);
				}
				list.appendChild(row);
			}
		}
		// What is planted in them (v1.16.2, job6.md §4): full keys only, so only a full snapshot has it.
		if (who.mode === "full" && snap.planted) {
			const shut = heldTabsShut.has("Planted");
			const head = el("button", "echs-pop-item echs-pop-person", `${shut ? "+" : "−"} Planted in them (${snap.planted.length})`);
			head.type = "button";
			head.title = shut ? "Show what is planted in them" : "Hide it";
			head.addEventListener("click", () => {
				if (heldTabsShut.has("Planted")) heldTabsShut.delete("Planted");
				else heldTabsShut.add("Planted");
				redraw();
			});
			list.appendChild(head);
			if (!shut) {
				if (!snap.planted.length) list.appendChild(el("div", "echs-pop-desc", "Nothing is planted in them."));
				else
					list.appendChild(
						el("div", "echs-pop-hint", "You can make them forget one only if they trust you more than whoever planted it. Never one they planted in themselves, and never under their Extreme lock."),
					);
				for (const t of snap.planted) {
					const title = t.word ? `"${t.word}"` : t.when || "A trigger word you can't see";
					const state = [t.strength, t.once ? "works once" : "", t.holding ? "holding them now" : ""].filter(Boolean).join(", ");
					list.appendChild(el("div", "echs-pop-person", `${title} · planted by ${t.by}`));
					list.appendChild(el("div", "echs-pop-desc", [state, t.does.join("; ")].filter(Boolean).join(". ")));
					const forgetKey = `forget:${who.id}:${t.id}`;
					const row = el("div", "echs-pop-buttons");
					row.appendChild(
						chip(isArmed(forgetKey) ? "click again to forget it" : "forget", t.removable ? "Makes them forget this trigger. Click twice." : t.why, () => {
							if (!t.removable) {
								setStatus(status, t.why);
								return;
							}
							twoClick(status, forgetKey, "Click again within 5 seconds to forget it.", () => {
								requestRemoveTrigger(who.id, t.id);
								askedStatus(status, who.id, `Asked ${who.name}'s ECHS to forget that trigger…`);
							});
						}, !t.removable),
					);
					list.appendChild(row);
				}
			}
		}
		const refresh = chip("refresh", "Ask for their settings again", () => {
			keysAskedAt.set(who.id, Date.now());
			requestSettings(who.id);
			setStatus(status, `Asked ${who.name}'s ECHS for their settings.`);
		});
		const tail = el("div", "echs-pop-buttons");
		tail.appendChild(refresh);
		// The keyholder lock (v1.16.2, job6.md §5): full keys ask to lock (she must accept), and any
		// full keyholder may unlock.
		if (snap.keyLock) list.appendChild(el("div", "echs-pop-hint", `Their settings are locked by ${snap.keyLock}: only keyholders can change them.`));
		if (who.mode === "full") {
			if (snap.keyLock) {
				const key = `unlock:${who.id}`;
				tail.appendChild(
					chip(isArmed(key) ? "click again to unlock" : "unlock their settings", "Gives them back their own settings. Click twice.", () =>
						twoClick(status, key, "Click again within 5 seconds to unlock their settings.", () => {
							requestUnlock(who.id);
							askedStatus(status, who.id, `Asked ${who.name}'s ECHS to unlock their settings…`);
						}),
					),
				);
			} else {
				tail.appendChild(
					chip("lock their settings", "Asks them to let only their keyholders change their settings. They get a popup and must accept.", () => {
						requestLock(who.id);
						setStatus(status, `Asked ${who.name} to let you lock their settings. They have 30 seconds to accept.`);
					}),
				);
			}
			// The keys lock (v1.16.3): their BC owner sets it outright; anyone else, they must accept.
			const owner = isOwnerOf(who.id);
			if (snap.keysLock) {
				const key = `unlock-keys:${who.id}`;
				tail.appendChild(
					chip(isArmed(key) ? "click again to unlock their keys" : "unlock who holds their keys", "Lets them give and take back keys again. Click twice.", () =>
						twoClick(status, key, "Click again within 5 seconds to unlock who holds their keys.", () => {
							requestUnlockKeys(who.id);
							askedStatus(status, who.id, `Asked ${who.name}'s ECHS to unlock who holds their keys…`);
						}),
					),
				);
			} else {
				tail.appendChild(
					chip(
						"lock who holds their keys",
						owner ? "As their owner, this locks it at once: they can't give or take back keys." : "Asks them to stop giving and taking back keys. They get a popup and must accept.",
						() => {
							requestLockKeys(who.id);
							setStatus(status, owner ? `Locking who holds ${who.name}'s keys…` : `Asked ${who.name} to let you lock who holds their keys. They have 30 seconds to accept.`);
						},
					),
				);
			}
			// Their safeword (v1.27.0, DW): off by their owner at once (two clicks) or with their Accept; back on
			// by any full keyholder (two clicks).
			const swKey = `safeword:${who.id}`;
			const swArmed = isArmed(swKey);
			if (snap.safewordOff) {
				tail.appendChild(
					chip(swArmed ? "click again to turn it on" : "turn their safeword back on", "Their /echs safeword works again, at once. Click twice.", () =>
						twoClick(status, swKey, "Click again within 5 seconds to turn their safeword back on.", () => {
							requestSafewordOn(who.id);
							askedStatus(status, who.id, `Asked ${who.name}'s ECHS to turn their safeword back on…`);
						}),
					),
				);
			} else {
				tail.appendChild(
					chip(
						swArmed ? "click again to turn it off" : "turn their safeword off",
						owner ? "As their owner, this turns it off at once: /echs safeword stops working until a full keyholder turns it back on. Click twice." : "They get the full warning in a popup and must accept. Click twice.",
						() =>
							twoClick(status, swKey, "Click again within 5 seconds to turn their safeword off.", () => {
								requestSafewordOff(who.id);
								setStatus(status, owner ? `Turning ${who.name}'s safeword off…` : `Asked ${who.name} to let you turn their safeword off. They have 30 seconds to accept.`);
							}),
					),
				);
			}
			// Extreme (job6.md §6): start it, or extend it by 30 days; they see the full warning and must accept.
			tail.appendChild(
				chip(snap.extreme ? "extend their Extreme lock" : "start Extreme for them", "They get the Extreme warning in a popup and must accept.", () => {
					requestExtreme(who.id);
					setStatus(status, `Asked ${who.name} to ${snap.extreme ? "extend their Extreme lock" : "go under Extreme"}. They have 30 seconds to accept.`);
				}),
			);
		}
		if (snap.keysLock) list.appendChild(el("div", "echs-pop-hint", `Who holds their keys is locked by ${snap.keysLock}.`));
		if (snap.safewordOff) list.appendChild(el("div", "echs-pop-hint", "Their safeword is off."));
		// Who else holds their keys, each with "take their keys back" (v1.16.3 owner, v1.16.4 any full
		// keyholder): their owner's is at once (two clicks); anyone else's asks them (one click).
		if (snap.keyholders && who.mode === "full") {
			const owner = isOwnerOf(who.id);
			list.appendChild(el("div", "echs-pop-person", owner ? "Their other keyholders (you're their owner)" : "Their other keyholders"));
			if (!snap.keyholders.length) list.appendChild(el("div", "echs-pop-desc", "Nobody else holds their keys."));
			for (const k of snap.keyholders) {
				const takeKey = `take-keys:${who.id}:${k.id}`;
				const isLocker = snap.keyLock !== undefined && snap.keyLock === k.name;
				const row = el("div", "echs-pop-buttons");
				row.appendChild(el("div", "echs-pop-desc", `${k.name} · ${k.mode}`));
				row.appendChild(
					chip(isArmed(takeKey) ? "click again" : "take their keys back", isLocker ? `${k.name} locked their settings, so they keep their keys until it is unlocked.` : owner ? "As their owner, their keys are taken back at once. Click twice." : `Asks ${who.name} to take ${k.name}'s keys back. They must accept.`, () => {
						if (isLocker) {
							setStatus(status, `${k.name} locked their settings, so they keep their keys until it is unlocked.`);
							return;
						}
						if (!owner) {
							requestRemoveKeyholder(who.id, k.id);
							setStatus(status, `Asked ${who.name} to take ${k.name}'s keys back. They have 30 seconds to accept.`);
							return;
						}
						twoClick(status, takeKey, `Click again within 5 seconds to take ${k.name}'s keys back.`, () => {
							requestRemoveKeyholder(who.id, k.id);
							setStatus(status, `Taking ${k.name}'s keys to ${who.name}'s settings back…`);
						});
					}, isLocker),
				);
				list.appendChild(row);
			}
		}
		if (snap.extreme) {
			const key = `end-extreme:${who.id}`;
			tail.appendChild(
				chip(isArmed(key) ? "click again to end it" : "end their Extreme lock", "Ends their Extreme lock early; their settings stay as they are.", () =>
					twoClick(status, key, "Click again within 5 seconds to end their Extreme lock.", () => {
						requestEndExtreme(who.id);
						askedStatus(status, who.id, `Asked ${who.name}'s ECHS to end their Extreme lock…`);
					}),
				),
			);
		}
		list.appendChild(tail);
	});
}
