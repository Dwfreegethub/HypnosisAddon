// The restraints a trance put on her (v1.51.0, DW 2026-12-13), so the hypnotist's safeword can take
// them off again: "Something they can maybe do if they have to leave suddenly. Removing the effects
// and maybe any bondage if any added during the session". DW chose: only what the hypnotist put on
// her, plus what she put on herself while under (compulsions only fire while she is awake, so in a
// trance her own hand is following the hypnotist). Her owner's or anyone else's items stay on.
//
// How a change is heard is outfit-watch.ts's way, checked against R134 there:
//   - someone else's item change arrives as ChatRoomSyncItem (`Source` is who did it);
//   - someone else's wardrobe change arrives as ChatRoomSyncSingle / ChatRoomSyncCharacter
//     (`SourceMemberNumber`);
//   - her own goes out through ChatRoomCharacterUpdate / ChatRoomCharacterItemUpdate (Player).
// Her restraint slots are read just before and just after each, and compared.
//
// The record belongs to ONE trance: it is keyed by the hypnotist and the moment the trance began, so
// a new trance, a hand-over or a wake starts it afresh. Memory only: a reload loses it, and then the
// safeword releases the trance and effects but leaves the restraints (said, not silent).

import { log, warn } from "./log";

/** Restraint slots (BC "Item" groups) and the asset in each. ItemHidden is add-on plumbing, not
 * something anybody put on her. */
type Worn = Record<string, string>;

function restraintsOf(appearance: unknown): Worn {
	const out: Worn = {};
	if (!Array.isArray(appearance)) return out;
	for (const item of appearance) {
		const group: unknown = item?.Asset?.Group?.Name;
		if (typeof group !== "string" || !group.startsWith("Item") || group === "ItemHidden") continue;
		out[group] = String(item?.Asset?.Name ?? "");
	}
	return out;
}

/** Who the trance belongs to right now, and when it began; null when she is not under. Supplied by
 * session.ts, which this module must not import (it imports this). */
let trance: () => { hypnotist: number; since: number } | null = () => null;
export function registerTranceSource(fn: () => { hypnotist: number; since: number } | null): void {
	trance = fn;
}

let seen: Worn | null = null;
let key = "";
/** Slot -> the asset this trance put there. */
const added = new Map<string, string>();

function currentKey(): { key: string; hypnotist: number } | null {
	const t = trance();
	return t ? { key: `${t.hypnotist}:${t.since}`, hypnotist: t.hypnotist } : null;
}

/** Compare her restraints now with what was last seen, the change done by `by` (null: taken as it
 * is). Exported for the tests. */
export function settleRestraints(by: number | null): void {
	const now = restraintsOf(Player?.Appearance);
	const before = seen;
	seen = now;
	const t = currentKey();
	if (!t) {
		if (added.size) added.clear();
		key = "";
		return;
	}
	if (t.key !== key) {
		added.clear();
		key = t.key;
	}
	if (before == null || by == null) return;
	const me = Player?.MemberNumber;
	for (const group of Object.keys(before)) if (!(group in now)) added.delete(group);
	for (const group of Object.keys(now)) {
		if (before[group] === now[group]) continue;
		if (by === t.hypnotist || by === me) {
			added.set(group, now[group]);
			log(`session items: ${now[group]} on ${group} by ${by}`);
		} else added.delete(group);
	}
}

/** What this trance put on her that is still on, slot -> asset. For the tests and the release. */
export function sessionRestraints(): Record<string, string> {
	const t = currentKey();
	if (!t || t.key !== key) return {};
	const worn = restraintsOf(Player?.Appearance);
	const out: Record<string, string> = {};
	for (const [group, asset] of added) if (worn[group] === asset) out[group] = asset;
	return out;
}

/** Take off what this trance put on her, and send it. Returns how many came off. Called BEFORE the
 * trance is torn down, since the record belongs to the trance. */
export function releaseSessionRestraints(): number {
	const list = Object.keys(sessionRestraints());
	added.clear();
	if (!list.length) return 0;
	if (typeof InventoryRemove !== "function") {
		warn("session items: no InventoryRemove, restraints left on");
		return 0;
	}
	let n = 0;
	for (const group of list) {
		try {
			InventoryRemove(Player, group, false);
			n++;
		} catch (err) {
			warn(`session items: could not remove ${group}:`, err);
		}
	}
	try {
		if (typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
		else if (typeof CharacterRefresh === "function") CharacterRefresh(Player);
	} catch (err) {
		warn("session items: could not send the change:", err);
	}
	log(`session items: released ${n} (${list.join(", ")})`);
	return n;
}

const isMe = (n: unknown) => typeof n === "number" && n === Player?.MemberNumber;

function around(source: unknown, apply: () => any): any {
	try {
		settleRestraints(Player?.MemberNumber ?? null);
	} catch (err) {
		warn("session items watch failed:", err);
	}
	const result = apply();
	try {
		settleRestraints(typeof source === "number" ? source : null);
	} catch (err) {
		warn("session items watch failed:", err);
	}
	return result;
}

export function installSessionItems(modApi: any): void {
	seen = Array.isArray(Player?.Appearance) && Player.Appearance.length ? restraintsOf(Player.Appearance) : null;
	const onSync = (args: any[], next: (a: any[]) => any) => {
		const data = args[0];
		if (!isMe(data?.Character?.MemberNumber)) return next(args);
		return around(data?.SourceMemberNumber, () => next(args));
	};
	modApi.hookFunction("ChatRoomSyncSingle", 0, onSync);
	modApi.hookFunction("ChatRoomSyncCharacter", 0, onSync);
	modApi.hookFunction("ChatRoomSyncItem", 0, (args: any[], next: (a: any[]) => any) => {
		const data = args[0];
		if (!isMe(data?.Item?.Target)) return next(args);
		return around(data?.Source, () => next(args));
	});
	const own = (args: any[], next: (a: any[]) => any) => {
		const C = args[0];
		if (C === Player || C?.IsPlayer?.()) {
			try {
				settleRestraints(Player?.MemberNumber ?? null);
			} catch (err) {
				warn("session items watch failed:", err);
			}
		}
		return next(args);
	};
	modApi.hookFunction("ChatRoomCharacterUpdate", 0, own);
	modApi.hookFunction("ChatRoomCharacterItemUpdate", 0, own);
	modApi.hookFunction("ChatRoomSync", 0, (args: any[], next: (a: any[]) => any) => {
		const result = next(args);
		Promise.resolve(result)
			.then(() => settleRestraints(null))
			.catch(() => {});
		return result;
	});
}
