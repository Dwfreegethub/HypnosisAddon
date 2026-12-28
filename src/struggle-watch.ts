// "Whenever you struggle, …" (v1.100.0, DW job18 item 14): one cue for every way she can struggle.
//
//   1. The activities, Struggle and Thrash in Bondage: selftouch.ts tells voice.ts noteOwnAct. Not here.
//   2. The struggle mini-game on her own item (R134 Struggle.js), lock picking and loosening too. It counts once
//      she really pulls at it, as the game's own shock items have it (Futuristic.js ItemModulePunishCheck: struggled
//      at least once, and past 3%, or a pick tried), so opening and closing the window is nothing.
//   3. "Struggle in chat room" (StruggleChatRoomStart), which the room is told of as it starts.
//
// Read only: nothing here stops or changes a struggle. DW: once when she really starts, then again about every 30
// seconds while she keeps at it. Not: what she can simply take off, putting something on, freeing someone else.

import { isAway } from "./away";
import { warn } from "./log";

const POLL_MS = 1000;
/** Told of her struggling: "start" once a try, "still" for as long as she keeps at it (voice.ts paces it). */
type Listener = (how: "start" | "still") => void;

/** The mini-game going on, on an item of hers she can't just take off. */
let game: { begun: boolean; seen: string } | null = null;
/** The struggle going on in the chat room. */
let inRoom = false;

/** The game's own test for an item that comes off by itself (R134 Dialog.js DialogStruggleStart, autoStruggle). */
export function comesOffFreely(item: any): boolean {
	if (InventoryItemHasEffect(item, "Lock", true) && !DialogCanUnlock(Player, item)) return false;
	if (Player.CanInteract() && !InventoryItemHasEffect(item, "Mounted", true)) return true;
	return StruggleStrengthGetDifficulty(Player, item, null).auto >= 0;
}

/** What she has done so far, to tell pulling from sitting there with the window open. */
function effort(): { real: boolean; mark: string } {
	const pins = StruggleLockPickSet?.filter?.(Boolean).length ?? 0;
	const picks = StruggleProgressCurrentMinigame === "LockPick" ? StruggleLockPickProgressCurrentTries + pins : 0;
	// With BC's "skip the struggle mini-game" on there is nothing to press: the bar moves by itself.
	const skipped = StruggleProgressAuto > 0;
	return {
		real: picks > 0 || (StruggleProgress > 3 && (StruggleProgressStruggleCount > 0 || skipped)),
		mark: `${StruggleProgressStruggleCount}/${picks}/${skipped ? Math.round(StruggleProgress) : ""}`,
	};
}

function look(tell: Listener): void {
	if (game) {
		const now = effort();
		if (now.real && !game.begun) {
			game.begun = true;
			game.seen = now.mark;
			tell("start");
		} else if (now.real && now.mark !== game.seen) {
			game.seen = now.mark;
			tell("still");
		}
	}
	if (inRoom) {
		if (ChatRoomStruggleData == null) inRoom = false;
		// The bar runs on without her, for ever on one that can't be done: not while she is away.
		else if (!isAway()) tell("still");
	}
}

export function installStruggleWatch(modApi: any, tell: Listener): void {
	const safely = (what: string, fn: () => void) => {
		try {
			fn();
		} catch (err) {
			warn(`struggle watch (${what}) failed:`, err);
		}
	};
	modApi.hookFunction("StruggleMinigameStart", 1, (args: any[], next: (a: any[]) => any) => {
		const [C, kind, item] = args;
		let hers = false;
		safely("start", () => {
			hers = !!C?.IsPlayer?.() && !!item && (kind === "LockPick" || !comesOffFreely(item));
		});
		const out = next(args);
		game = hers ? { begun: false, seen: "" } : null;
		return out;
	});
	// The last look before the numbers are cleared: a quick one can be over between two polls.
	modApi.hookFunction("StruggleMinigameStop", 1, (args: any[], next: (a: any[]) => any) => {
		let late = false;
		safely("stop", () => {
			late = !!game && !game.begun && effort().real;
		});
		game = null;
		const out = next(args);
		if (late) safely("stop", () => tell("start"));
		return out;
	});
	modApi.hookFunction("StruggleChatRoomStart", 1, (args: any[], next: (a: any[]) => any) => {
		let hers = false;
		safely("chat room", () => {
			hers = !!args[0] && !comesOffFreely(args[0]);
		});
		const out = next(args);
		inRoom = hers;
		if (hers) safely("chat room", () => tell("start"));
		return out;
	});
	// Its own interval, not timers.ts: every trance end calls clearAllTimers().
	setInterval(() => safely("look", () => look(tell)), POLL_MS);
}

/** For the tests: one look, as the poll does it. */
export function lookForStruggle(tell: Listener): void {
	look(tell);
}
