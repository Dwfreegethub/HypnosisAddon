// Sees what other people do, for "whenever Rei kneels, …" (v1.102.0; the words are in their-doings.ts).
//
//   - Activities and orgasms come from the chat messages the game sends the whole room.
//   - Poses, clothes and what they have on: a look once a second at the people a compulsion of hers is about, and at
//     nobody while there is none. The first look at someone (they came in, she came in, it was just planted) is taken
//     as it is. So however it came about counts, their own hands or anyone's.
// Read only.

import { listTriggers } from "./storage";
import { triggerCanFire } from "./trigger-strength";
import { watchedBy } from "./trigger-conditions";
import { poseMappingOf, poseStatesOf } from "./pose-states";
import { outfitChanges, outfitOf, type Outfit } from "./outfit-watch";
import { isIgnoredItem } from "./ignored-items";
import { wornNow } from "./worn-states";
import { noteTheirDoing } from "./voice";
import { log, warn } from "./log";

const LOOK_MS = 1000;
const WORN = ["gagged", "blind", "hands", "leashed", "caged", "chaste", "plugged", "collar"];
type Look = { poses: Set<string>; outfit: Outfit; worn: Set<string> };
const seen = new Map<number, Look>();
let room = "";

function lookAt(C: any): Look {
	const items = (Array.isArray(C?.Appearance) ? C.Appearance : []).filter((i: any) => i?.Asset && !isIgnoredItem(String(i.Asset.Group?.Name ?? ""), i.Asset));
	return { poses: poseStatesOf(poseMappingOf(C)), outfit: outfitOf(C?.Appearance), worn: new Set(WORN.filter((w) => wornNow(w, items))) };
}

/** What changed between two looks, as events. */
export function changesBetween(was: Look, is: Look): string[] {
	return [
		...[...is.poses].filter((p) => !was.poses.has(p)).map((p) => `pose:${p}`),
		...WORN.filter((w) => is.worn.has(w) !== was.worn.has(w)).map((w) => `${is.worn.has(w) ? "worn" : "unworn"}:${w}`),
		...outfitChanges(was.outfit, is.outfit),
	];
}

/** One look round the room. Exported for the tests. */
export function lookRound(): void {
	const mine = listTriggers().filter((t) => t.fireOn === "theirs" && triggerCanFire(t) && !/^(?:does|done|orgasm)/.test(t.seen ?? ""));
	const here = typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom() ? String((globalThis as any).ChatRoomData?.Name ?? "") : "";
	if (!mine.length || !here || here !== room) seen.clear();
	room = here;
	if (!mine.length || !here) return;
	const people = ChatRoomCharacter.filter((C: any) => typeof C?.MemberNumber === "number" && C.MemberNumber !== Player?.MemberNumber && mine.some((t) => watchedBy(t, C.MemberNumber)));
	for (const id of [...seen.keys()]) if (!people.some((C: any) => C.MemberNumber === id)) seen.delete(id);
	for (const C of people) {
		const was = seen.get(C.MemberNumber);
		const is = lookAt(C);
		seen.set(C.MemberNumber, is);
		if (!was) continue;
		const events = changesBetween(was, is);
		if (events.length) log(`${C.MemberNumber}: ${events.join(", ")}`);
		for (const e of events) noteTheirDoing(C.MemberNumber, e);
	}
}

/** A message to the room: an activity between two others (or on her), or an orgasm. Exported for the tests. */
export function theirMessage(data: any, by: number | undefined, metadata: any): void {
	if (data?.Type !== "Activity" || typeof by !== "number" || by === Player?.MemberNumber) return;
	// A real one is "Orgasm3"; "OrgasmFail…" and "OrgasmResist…" are not.
	if (/^Orgasm\d+$/.test(String(data.Content ?? ""))) return noteTheirDoing(by, "orgasm");
	const activity = metadata?.ActivityName;
	const to = metadata?.TargetMemberNumber;
	if (!activity || typeof to !== "number") return;
	const group = metadata.FocusGroup?.Name;
	noteTheirDoing(by, `does:${activity}`, group, to);
	if (to !== Player?.MemberNumber && to !== by) noteTheirDoing(to, `done:${activity}`, group, by);
}

export function installTheirWatch(): void {
	if (typeof ChatRoomRegisterMessageHandler === "function") {
		ChatRoomRegisterMessageHandler({
			Description: "HypnosisAddon: what others do, for compulsions",
			Priority: 200,
			Callback: (data: any, sender: any, _msg: string, metadata: any) => {
				try {
					theirMessage(data, sender?.MemberNumber, metadata);
				} catch (err) {
					warn("their doing failed:", err);
				}
				return false;
			},
		});
	}
	// Its own interval, not timers.ts: every trance end calls clearAllTimers().
	setInterval(() => {
		try {
			lookRound();
		} catch (err) {
			warn("looking round failed:", err);
		}
	}, LOOK_MS);
}
