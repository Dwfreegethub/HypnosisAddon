// A word trigger that works only in certain moments (v1.87.0; DW job17 item 9): "this trigger only works while
// you kneel", "… only works at night", "… only works while you wear your collar". Said at any other time it does
// nothing to her, and its planter is told why (DW 2026-12-19), so a quiet trigger isn't taken for a broken one.
//
// Three kinds of moment, each from what ECHS already reads: a POSE (pose-states.ts), something she HAS ON
// (worn-states.ts, the words of the "worn" compulsions), and the TIME OF DAY on her own clock.
//
// Compulsions too since v1.109.0, silently (voice.ts atItsMoment). One waiting for a time or a state she is in
// waits for its moment as well; something that just happens (a kiss, an arrival) is let go by.
//
// A leaf but for other leaves: trigger-options.ts and voice.ts import it.

import { currentPoseStates } from "./pose-states";
import { describeWorn, isWornKey, wornNow, wornPatterns } from "./worn-states";

export type TimeOfDay = "night" | "day" | "morning" | "afternoon" | "evening";
/** What a trigger waits for. */
export type TriggerMoment = { pose: string } | { worn: string; off?: true } | { time: TimeOfDay };

/** The hours of each, on her clock: from, to (to not included). Night runs past midnight (DW: 10pm to 6am). */
const HOURS: Record<TimeOfDay, [number, number]> = { night: [22, 6], day: [6, 22], morning: [6, 12], afternoon: [12, 18], evening: [18, 22] };
const TIME_WORDS: Record<TimeOfDay, string> = { night: "at night", day: "during the day", morning: "in the morning", afternoon: "in the afternoon", evening: "in the evening" };

/** A pose she can be in, as pose-states.ts names it, with the words that ask for it (after "while") and the
 * words that say it. `{s}` is "you" or "they", `{p}` "your" or "their". */
const POSES: { state: string; lines: string; says: string }[] = [
	{ state: "kneel", lines: String.raw`you (?:are |stay |remain |keep )?(?:kneel(?:ing)?|knelt|knelt down|kneeling down|on your knees)`, says: "{s} kneel" },
	{ state: "allfours", lines: String.raw`you (?:are |stay |remain )?(?:on all fours|on your hands and knees|crawl(?:ing)?)`, says: "{s} are on all fours" },
	{ state: "stand", lines: String.raw`you (?:are |stay |remain )?(?:stand(?:ing)?(?: up)?|on your feet)`, says: "{s} stand" },
	{ state: "hogtied", lines: String.raw`you (?:are |stay |remain )?hogtied`, says: "{s} are hogtied" },
	{ state: "arms-back", lines: String.raw`(?:your (?:arms|hands) are|you (?:keep|hold|have) your (?:arms|hands)) behind your back`, says: "{p} arms are behind {p} back" },
	{ state: "arms-up", lines: String.raw`(?:your (?:arms|hands) are|you (?:keep|hold|have) your (?:arms|hands)) (?:up|raised|over your head|above your head)`, says: "{p} arms are up" },
	{ state: "legs-spread", lines: String.raw`(?:your legs are|you (?:keep|hold|have) your legs) (?:spread|open|apart)`, says: "{p} legs are spread" },
	{ state: "legs-closed", lines: String.raw`(?:your legs are|you (?:keep|hold|have) your legs) (?:closed|together|crossed)`, says: "{p} legs are closed" },
];
const TIMES: { time: TimeOfDay; lines: string }[] = [
	{ time: "night", lines: String.raw`(?:at night(?:time)?|during the night|in the night|after dark|by night)` },
	{ time: "day", lines: String.raw`(?:during the day(?:time)?|in the daytime|by day|in daylight)` },
	{ time: "morning", lines: String.raw`(?:in the mornings?|during the morning)` },
	{ time: "afternoon", lines: String.raw`(?:in the afternoons?|during the afternoon)` },
	{ time: "evening", lines: String.raw`(?:in the evenings?|during the evening)` },
];

/** "while" and its kin, between the lead and a pose or worn clause. */
const WHILE = String.raw`(?:while|when|whenever|if|as long as)`;
/** What follows an item's name: the end, or the next thing said. */
const ITEM_REST = String.raw`(?= and | but | so |$)`;

/** The option table's `says` for a moment, after `lead` ("this trigger only works"). The lead has no capture
 * groups, since a named item is read from group 1. */
export function momentSays(lead: string): { value: (m: RegExpExecArray) => TriggerMoment | null; lines: string[] }[] {
	const poses = POSES.map((p) => ({ value: () => ({ pose: p.state }), lines: [String.raw`${lead} ${WHILE} ${p.lines}\b`] }));
	const times = TIMES.map((t) => ({ value: () => ({ time: t.time }), lines: [String.raw`${lead} ${t.lines}\b`] }));
	// worn-states.ts puts a \b before its lead; the lead given here may start with a lookbehind, which a \b in
	// front of does no harm.
	const worn = wornPatterns(`${lead} ${WHILE}`, ITEM_REST).map((p) => ({
		value: (m: RegExpExecArray): TriggerMoment | null => {
			const w = p.worn(m);
			return w ? { worn: w, ...(p.off ? { off: true as const } : {}) } : null;
		},
		// An option line keeps "can't" as "can t", where a compulsion's has "cannot" (v1.109.0).
		lines: [p.src.replace(/\bcannot\b/g, "(?:cannot|can t|can not|cant)")],
	}));
	return [...poses, ...times, ...worn];
}

/** A kept moment that is any good. */
export function isMoment(v: unknown): v is TriggerMoment {
	if (!v || typeof v !== "object") return false;
	const m = v as Record<string, unknown>;
	if (typeof m.pose === "string") return POSES.some((p) => p.state === m.pose);
	if (typeof m.time === "string") return m.time in HOURS;
	return isWornKey(m.worn) && (m.off === undefined || m.off === true);
}

/** Is she in that moment now? */
export function momentNow(m: TriggerMoment, now: number = Date.now()): boolean {
	if ("pose" in m) return currentPoseStates().has(m.pose);
	if ("time" in m) {
		const h = new Date(now).getHours();
		const [from, to] = HOURS[m.time];
		return from < to ? h >= from && h < to : h >= from || h < to;
	}
	return wornNow(m.worn) !== !!m.off;
}

/** "while you kneel", "at night (10pm to 6am)", "while they wear a collar". */
export function describeMoment(m: TriggerMoment, subject: "you" | "they"): string {
	const p = subject === "you" ? "your" : "their";
	if ("pose" in m) return `while ${(POSES.find((x) => x.state === m.pose)?.says ?? m.pose).replace(/\{s\}/g, subject).replace(/\{p\}/g, p)}`;
	if ("time" in m) {
		const [from, to] = HOURS[m.time];
		const clock = (h: number) => (h === 0 ? "midnight" : h === 12 ? "noon" : h < 12 ? `${h}am` : `${h - 12}pm`);
		return `${TIME_WORDS[m.time]} (${clock(from)} to ${clock(to)}, on ${p} clock)`;
	}
	return `while ${describeWorn(m.worn, !!m.off, subject)
		// "when your gag comes off" said as a moment: while it is off.
		.replace(/^(.*) comes off(?: (?:you|them))?$/, (_all, what) => `${what} is off`)}`;
}
