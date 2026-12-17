// Small wording helpers shared by any module. A leaf: no imports.

/** "1 trigger", "3 triggers". */
export function plural(n: number, word: string): string {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** A wait still to go, in whole minutes, rounded up so it is never promised too soon: "9 minutes". */
export function minutesLeft(ms: number): string {
	return plural(Math.max(1, Math.ceil(ms / 60_000)), "minute");
}

/** "45 minutes", "2 hours", "3 days" — for a known, exact span. */
export function describeSpan(ms: number): string {
	const minutes = Math.max(1, Math.round(ms / 60_000));
	if (minutes < 120) return plural(minutes, "minute");
	const hours = Math.round(minutes / 60);
	if (hours < 48) return `${hours} hours`;
	return `${Math.round(hours / 24)} days`;
}
