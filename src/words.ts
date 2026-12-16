// Small wording helpers shared by any module. A leaf: no imports.

/** "1 trigger", "3 triggers". */
export function plural(n: number, word: string): string {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** A wait still to go, in whole minutes, rounded up so it is never promised too soon: "9 minutes". */
export function minutesLeft(ms: number): string {
	return plural(Math.max(1, Math.ceil(ms / 60_000)), "minute");
}
