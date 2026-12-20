// The ECHS popup's Triggers tab (job4.md stage 5): the wordings a hypnotist uses to plant, shape,
// keep up, release and remove a trigger, and the subject's own commands for theirs.
//
// The wordings are the ones the in-game help teaches (help.ts, "Planting a trigger"), and
// test/popup.mjs runs every one, name in front, through voice.ts's own parsers, so a reworded
// pattern fails the build instead of the player. Lines that need finishing (the trigger word, what a
// compulsion does) end where the player types on; the suite checks them with a sample ending.
//
// Pure: no DOM, no BC globals. popup.ts draws it.

import { COMPULSION_ACTS } from "./compulsion-acts";
import { COMPULSION_STARTS } from "./compulsion-kinds";
import { ORDINALS } from "./planted";
import { optionLines } from "./trigger-options";

export type TriggerLine = {
	id: string;
	label: string;
	/** Typed after "Name, ". */
	phrase: string;
	/** Set when the player has to finish the line; said in the status after the click. */
	finish?: string;
	/** For the suite only: what a finished line looks like. */
	sample?: string;
	/** Undoes or cancels rather than adds. */
	release?: boolean;
	/** A line that opens a list to pick from instead of typing at once (v1.16.9, DW: "can I also get
	 * this list to help build it"). Each choice types its own phrase, to be finished as `finish`. */
	choices?: { label: string; phrase: string }[];
};
export type TriggerGroup = { key: string; title: string; hint?: string; lines: TriggerLine[] };

/** For someone under you now: everything about planting. */
export const PLANT_GROUPS: TriggerGroup[] = [
	{
		key: "plant",
		title: "Plant a trigger",
		hint: "1. the word · 2. what it does: anything from Suggestions, each one added · 3. remember trigger",
		lines: [
			{ id: "start", label: "your trigger word is …", phrase: "your trigger word is ", finish: "the word or phrase", sample: "your trigger word is sleepy time" },
			{ id: "commit", label: "remember trigger", phrase: "remember trigger" },
			{ id: "cancel", label: "cancel the trigger (start again)", phrase: "cancel the trigger", release: true },
		],
	},
	{
		key: "shape",
		title: "Shape it (before remember trigger)",
		hint: "Their own settings still cap how long it lasts and who may fire it.",
		lines: [
			...optionLines("word"),
			{ id: "drop", label: "you will drop into trance (needs Drop triggers on)", phrase: "you will drop into trance" },
			{
				id: "react",
				label: "whenever anyone … you, … (a reaction while it holds them)",
				phrase: "whenever anyone gropes you, ",
				finish: "what they will do, on this line. It works only while this trigger holds them",
				sample: "whenever anyone gropes you, you will kneel",
				choices: COMPULSION_ACTS.map((a) => ({ label: a.label, phrase: `whenever anyone ${a.label}, ` })),
			},
			{ id: "say", label: "you will say '…' three times (needs Made to Speak)", phrase: "you will say '", finish: "the words, then ' three times", sample: "you will say 'I obey' three times" },
		],
	},
	// Delay chains (v1.47.0, job7 decision 2: "add a later step" in the popup). Each choice types
	// "Name, 30 minutes later, " and goes to Suggestions to finish it, the same as a compulsion's start.
	{
		key: "later",
		title: "Later steps (before remember trigger)",
		hint: 'A trigger can do more later, each step a set wait after the one before. Add "for 10 minutes" to say how long a step holds, and "even after you wake" to keep the chain going once they wake. Up to 10 steps, 4 hours apart (their owner or a full keyholder: 25, any wait); their own settings may allow fewer.',
		lines: [
			{
				id: "later",
				label: "… later, … (add a later step: pick the wait)",
				phrase: "30 minutes later, ",
				finish: "what they will do then",
				sample: "30 minutes later, you will kneel",
				choices: ["30 seconds", "1 minute", "5 minutes", "10 minutes", "30 minutes", "an hour", "2 hours", "4 hours"].map((w) => ({ label: `${w} later`, phrase: `${w} later, ` })),
			},
		],
	},
	{
		key: "compel",
		title: "Compulsions (waiting for something, not a word)",
		hint: COMPULSION_STARTS.hint,
		lines: [
			...COMPULSION_STARTS.lines,
			...optionLines("compulsion"),
		],
	},
	{
		key: "keep",
		title: "Keep one strong",
		hint: "While they are under with you, the one who planted it. Resets the fade.",
		lines: [{ id: "holds", label: "that trigger holds", phrase: "that trigger holds" }],
	},
	// A release word (v1.81.0, release-word.ts; job17 item 12).
	{
		key: "release-word",
		title: "Release word (a way out)",
		hint: "While they are under with you. Anyone who says it later wakes them from your trance and lets go of what your triggers hold; your triggers stay. One each: a new one replaces it.",
		lines: [
			{ id: "release-word", label: "your release word is …", phrase: "your release word is ", finish: "the word (up to three words)", sample: "your release word is pineapple" },
			{ id: "forget-release-word", label: "forget your release word", phrase: "forget your release word" },
		],
	},
];

/** For one trigger you planted, by its word. No trance needed for any of these. */
export function plantedLines(word: string): TriggerLine[] {
	return [
		{ id: "fire", label: "say it", phrase: word },
		{ id: "release", label: "release", phrase: `you are released from ${word}`, release: true },
		{ id: "forget", label: "forget", phrase: `forget the trigger ${word}`, release: true },
	];
}

/** For one compulsion you planted, by its number among yours (v1.19.6). */
export function compulsionLines(n: number): TriggerLine[] {
	const which = `the ${ORDINALS[n - 1]} compulsion`;
	return [
		{ id: "release-compulsion", label: "release", phrase: `you are released from ${which}`, release: true },
		{ id: "forget-compulsion", label: "forget", phrase: `forget ${which}`, release: true },
	];
}

/** For the compulsions you planted in them (v1.16.10): no word, so these act on all of yours. */
export const COMPULSION_LINES: TriggerLine[] = [
	{ id: "release-compulsions", label: "release all", phrase: "you are released from the compulsion", release: true },
	{ id: "forget-compulsions", label: "forget all", phrase: "forget your compulsions", release: true },
];

/** Every trigger you planted in them at once, compulsions included. */
export const FORGET_ALL: TriggerLine = { id: "forget-all", label: "forget everything I planted", phrase: "forget every trigger I gave you", release: true };
