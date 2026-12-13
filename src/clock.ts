// Clock-time compulsions (v1.49.0, DW 2026-12-13): "Missy, at 9pm you will kneel". A compulsion whose
// condition is a time of day on HER clock (DW: hers, not the hypnotist's; players live in different
// time zones and her own computer is always right for her).
//
// DW's answers:
//   - Missed: if she isn't in a room at that time, it still fires if she comes in within an hour
//     after; later than that it is skipped for that day. A one-time one is then used up; an every-day
//     one waits for tomorrow.
//   - Once by default, like every compulsion. "Every day at 9pm" (or "this trigger works every
//     time") makes it daily.
//
// Pure: parsing and the time sums. voice.ts plants and fires; the 5 s compulsion poll checks it.

/** How late a slot may still fire (DW: up to an hour). */
export const CLOCK_LATE_MS = 3_600_000;

const WORD_HOURS: Record<string, number> = {
	one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
const HOUR = String.raw`(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)`;
const EVERY = String.raw`(?:every|each) (?:day|night|evening|morning|afternoon)|daily|nightly`;

// On normalized text (punctuation gone): "at 9pm", "at 9 pm", "at 9 30pm", "at 21 00", "at nine
// thirty pm", "at 9 o clock", "at noon", "at midnight", with "every day" / "tonight" before or
// "every day" after.
const CLOCK = new RegExp(
	String.raw`\b(?:(${EVERY}) )?(?:(?:tonight|today|tomorrow|this (?:evening|morning|afternoon)) )?at (?:` +
		String.raw`(noon|midday|midnight)` +
		String.raw`|${HOUR}(?: ?(\d{2}|thirty|fifteen|forty five|o clock))? ?(am|pm|a m|p m)?` +
		String.raw`)(?= |$)(?: (${EVERY})(?= |$))?`,
);

export interface ClockClause {
	/** Minutes after her midnight, 0..1439. */
	minute: number;
	every: boolean;
	/** Where the clause sits in the text, for what follows it. */
	index: number;
	length: number;
}

/** Read a time-of-day clause. `now` decides an hour said without am/pm ("at 9"): whichever of 9am
 * and 9pm comes first. Null when there is none, or it is not a real time. */
export function parseClock(text: string, now: number = Date.now()): ClockClause | null {
	const m = CLOCK.exec(text);
	if (!m) return null;
	const every = !!(m[1] || m[6]);
	let minute: number;
	if (m[2]) minute = m[2] === "midnight" ? 0 : 12 * 60;
	else {
		let h = /^\d+$/.test(m[3]) ? Number(m[3]) : WORD_HOURS[m[3]];
		const minWord = m[4];
		const mins = !minWord || minWord === "o clock" ? 0 : /^\d+$/.test(minWord) ? Number(minWord) : minWord === "thirty" ? 30 : minWord === "fifteen" ? 15 : 45;
		const ampm = m[5]?.replace(" ", "");
		if (!ampm && !minWord) {
			// "at 9" alone is not a time ("at 3 you will" could be anything), unless words around it
			// mark it one: "tonight at 9", "every day at 9". "at 9 o clock" has its minutes word.
			if (!/\b(?:tonight|today|tomorrow|this (?:evening|morning|afternoon))\b|\b(?:every|each) |\bdaily\b|\bnightly\b/.test(m[0])) return null;
		}
		if (h === undefined || h > 23 || mins > 59) return null;
		if (ampm) {
			if (h < 1 || h > 12) return null;
			h = (h % 12) + (ampm === "pm" ? 12 : 0);
		} else if (h <= 12 && !(minWord && /^\d+$/.test(minWord) && m[3].length === 2 && m[3].startsWith("0"))) {
			// No am/pm and not written 24-hour: the next of the two.
			const am = h % 12, pm = am + 12;
			const a = nextSlot(am * 60 + mins, now), p = nextSlot(pm * 60 + mins, now);
			h = a <= p ? am : pm;
		}
		minute = h * 60 + mins;
	}
	return { minute, every, index: m.index, length: m[0].length };
}

/** The first time of day `minute` (her local clock) strictly after `after`. */
export function nextSlot(minute: number, after: number): number {
	const d = new Date(after);
	d.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
	let t = d.getTime();
	if (t <= after) {
		d.setDate(d.getDate() + 1);
		d.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
		t = d.getTime();
	}
	return t;
}

/** What a clock compulsion should do now. `from`: the moment after which its next slot counts
 * (its planting, or the last slot it used). */
export function clockState(minute: number, from: number, now: number): { kind: "wait" | "fire" | "missed"; slot: number } {
	const slot = nextSlot(minute, from);
	if (now < slot) return { kind: "wait", slot };
	return { kind: now - slot <= CLOCK_LATE_MS ? "fire" : "missed", slot };
}

/** "9:00 pm", "12:30 am". */
export function describeClock(minute: number): string {
	const h = Math.floor(minute / 60), m = minute % 60;
	const h12 = h % 12 === 0 ? 12 : h % 12;
	return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
