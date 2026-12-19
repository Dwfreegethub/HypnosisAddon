// A trigger that builds each time (v1.85.0; DW 2026-12-18, job17 item 28 B). Two things, either or both:
//
//   "it grows each time"                   each firing in a run holds longer and lands deeper: half as long
//                                          again per firing, up to 3 times its hold; 10 deeper per firing,
//                                          never past her "deepest I go" setting.
//   "the third time you will also go quiet" an action that joins in from that firing on (item 24's counting,
//                                          so a compulsion can count too).
//
// The count starts over after an hour with no firing, unless the planter says otherwise: "… until you wake"
// (it starts over each time she comes out of a trance) or "… forever" (never). DW chose growth in hold and
// depth with those caps, actions on a count, and the reset by the planter's words; the numbers (half again,
// 10 deeper, the hour) are mine, recorded in job17.md.
//
// The count is kept on the trigger and advanced only when it fires; a reset is applied then, so what a
// firing applied is still what its release takes off.
import type { Trigger } from "./storage";
import { ORDINALS } from "./planted";

export const MAX_GROW = 3;
export const GROW_STEP = 0.5;
export const DEEPER_STEP = 10;
export const QUIET_RESET_MS = 60 * 60_000;
/** "the second time" .. "the twentieth time". */
export const MAX_COUNT_AT = 20;
/** Count steps on one trigger. */
export const MAX_COUNT_STEPS = 5;
const MAX_KEPT_COUNT = 99;

export type BuildReset = "wake" | "forever";
export type CountStep = { n: number; actions: string[] };

/** Does the trigger keep a count at all? */
export function keepsCount(t: Pick<Trigger, "grows" | "atCount">): boolean {
	return !!t.grows || !!t.atCount?.length;
}

/** A firing: reset if due, then one more. Returns this firing's number (1 for a trigger that keeps none). */
export function advanceCount(t: Trigger, now: number): number {
	if (!keepsCount(t)) return 1;
	const quiet = !t.buildReset && !!t.buildAt && now - t.buildAt > QUIET_RESET_MS;
	if (quiet || t.buildWoke) t.buildCount = 0;
	delete t.buildWoke;
	t.buildCount = Math.min(MAX_KEPT_COUNT, (t.buildCount ?? 0) + 1);
	t.buildAt = now;
	return t.buildCount;
}

/** She came out of a trance: "until you wake" counts start over at their next firing. True if any did. */
export function markWoke(triggers: Trigger[]): boolean {
	let any = false;
	for (const t of triggers) {
		if (t.buildReset === "wake" && (t.buildCount ?? 0) > 0 && !t.buildWoke) {
			t.buildWoke = true;
			any = true;
		}
	}
	return any;
}

/** How many times its hold is stretched at this count. */
export function growFactor(t: Pick<Trigger, "grows" | "buildCount">): number {
	if (!t.grows) return 1;
	return Math.min(MAX_GROW, 1 + GROW_STEP * Math.max(0, (t.buildCount ?? 1) - 1));
}

/** The depth it lands at: its strength, deeper by the count, never past `ceiling` (her "deepest I go";
 * null = never deeper) and never shallower than it was. */
export function grownStrength(t: Pick<Trigger, "grows" | "buildCount">, strength: number, ceiling: number | null): number {
	if (!t.grows || ceiling === null) return strength;
	const deeper = Math.min(100, strength + DEEPER_STEP * Math.max(0, (t.buildCount ?? 1) - 1));
	return Math.max(strength, Math.min(deeper, ceiling));
}

/** The count actions that have joined in at its current count. */
export function countActions(t: Pick<Trigger, "atCount" | "buildCount">): string[] {
	const n = t.buildCount ?? 0;
	return (t.atCount ?? []).filter((c) => c.n <= n).flatMap((c) => c.actions);
}

/** "the third time …": the number and the rest, or null. Text normalised, her names already out. */
export function readCountLine(text: string): { n: number; rest: string } | null {
	const m = /^(?:and )?(?:on |from )?the ([a-z]+(?: [a-z]+)?|\d+(?:st|nd|rd|th)?) time(?: (?:it fires|it happens|you hear it|i say it|it is said))?(?: and (?:after|every time after))?(?: on)? (?:you will |you ll |it will )?(?:also |too )?(.+)$/.exec(text);
	if (!m) return null;
	const d = /^(\d+)/.exec(m[1]);
	const n = d ? Number(d[1]) : ORDINALS.indexOf(m[1]) + 1;
	if (!n) return null;
	const rest = m[2].replace(/ (?:too|as well)$/, "").trim();
	return rest ? { n, rest } : null;
}

/** "1st", "2nd", "3rd", "4th". */
export function nth(n: number): string {
	const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
	return `${n}${s}`;
}

/** Its count steps in words: "from the 3rd time also: go quiet". */
export function countWords(t: Pick<Trigger, "atCount">, describe: (id: string) => string): string[] {
	return (t.atCount ?? []).map((c) => `from the ${nth(c.n)} time also: ${c.actions.map(describe).join(" and ")}`);
}

/** On load: malformed steps go; counts and flags that make no sense go. */
export function cleanBuilds(t: Trigger): void {
	if (t.grows !== undefined && t.grows !== true) delete t.grows;
	if (t.buildReset !== undefined && t.buildReset !== "wake" && t.buildReset !== "forever") delete t.buildReset;
	if (t.atCount !== undefined) {
		const ok = Array.isArray(t.atCount)
			? t.atCount
					.filter((c: any) => c && Number.isInteger(c.n) && c.n >= 2 && c.n <= MAX_COUNT_AT && Array.isArray(c.actions) && c.actions.length && c.actions.every((a: any) => typeof a === "string"))
					.slice(0, MAX_COUNT_STEPS)
			: [];
		if (ok.length) t.atCount = ok.sort((a, b) => a.n - b.n);
		else delete t.atCount;
	}
	if (!keepsCount(t)) {
		delete t.buildReset;
		delete t.buildCount;
		delete t.buildAt;
		delete t.buildWoke;
		return;
	}
	if (t.buildCount !== undefined && !(Number.isInteger(t.buildCount) && t.buildCount >= 0 && t.buildCount <= MAX_KEPT_COUNT)) delete t.buildCount;
	if (t.buildAt !== undefined && !(typeof t.buildAt === "number" && t.buildAt > 0)) delete t.buildAt;
	if (t.buildWoke !== undefined && t.buildWoke !== true) delete t.buildWoke;
}
