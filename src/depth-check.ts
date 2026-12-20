// "How deep are you?" (v1.88.0, DW 2026-12-20, job17 item 15). Her hypnotist asks; her ECHS answers
// for her, aloud in the room and in character, from her band (DW: "She says it in the room"). The
// hypnotist is also told the band in plain words. Bands only, never the number: the existing rule.
// Pure: the matcher and the lines. voice.ts does the asking and the telling.

const ASK = [
	/\bhow (?:deep|far down|far under|deeply under|far gone) (?:are you|do you feel|have you gone|did you go|did you sink|have you sunk|is your trance)\b/,
	/\bhow deep (?:is your trance|are you now|are you right now|in trance are you)\b/,
	/\btell me how deep you are\b/,
];

/** "Missy, how deep are you?" (normalized). */
export function isDepthQuestion(text: string): boolean {
	return ASK.some((p) => p.test(text));
}

/** What she says, by band ("lightly under", "deeply under", "very deep"). {name} and {their} are
 * filled from her own character. */
const ANSWERS: Record<string, string[]> = {
	"lightly under": [
		"{name} murmurs, \"Under... just a little... still drifting...\"",
		"{name} answers softly, \"Not so deep yet... floating...\"",
		"{name} says slowly, \"A little way down... it's nice...\"",
	],
	"deeply under": [
		"{name} answers, slow and far away, \"Deep... so deep...\"",
		"{name} murmurs, \"Deep... everything is quiet...\"",
		"{name}'s answer comes slowly, \"Deep down... sinking...\"",
	],
	"very deep": [
		"{name} barely stirs, and breathes, \"So... very... deep...\"",
		"{name}'s voice is almost nothing, \"Deeper than... anything...\"",
		"{name} answers from very far away, \"All the way... down...\"",
	],
};

/** One answer for this band, still with its tokens. */
export function depthAnswer(band: string): string {
	const lines = ANSWERS[band] ?? ANSWERS["deeply under"];
	return lines[Math.floor(Math.random() * lines.length)];
}
