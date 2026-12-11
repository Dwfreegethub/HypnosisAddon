// Pet speech (v1.40.0, DW 2026-12-11): "you can only meow". Three levels, picked by wording:
//
//   - translated: "your words come out as meows". Each word she says becomes a sound, punctuation
//     kept: "Please let me go!" -> "Mew mrrp meow mew!".
//   - mixed:      "you meow when you speak", "you can't speak without meowing". She talks normally,
//     but a line with no sound of that animal in it is held back.
//   - only:       "you can only meow", "meowing is all you can do". Anything but the sounds is held.
//
// Room speech and whispers (DW); emotes, anything OOC in brackets and /echs commands are untouched.
// Under "Speech Restriction". Ends on waking, "you can speak normally again", a trigger's time or the
// safeword; carried and planted like any suggestion. A held-back line stays in her input box (BC
// keeps the text when the send returns false), and she is told why, privately (rule 5).
//
// The sends, in live R134 (ChatRoom.js ChatRoomSendChat): a typed line goes to ChatRoomSendWhisper
// first; a false return there means "not a whisper" and BC tries ChatRoomSendChatMessage with the
// same text, so a held whisper is held again by the chat hook and nothing goes out either way.

import { log } from "./log";
import { tellPlayer } from "./notify";
import { isForcedSpeech } from "./effects";

export type PetLevel = "translated" | "mixed" | "only";
export const PET_LEVELS: PetLevel[] = ["translated", "mixed", "only"];

interface Animal {
	key: string;
	/** What she is told she sounds like: "meows". */
	plural: string;
	/** Verbs a hypnotist uses: "meow", "purr". */
	verbs: string[];
	/** Nouns for "you can only make kitten noises". */
	nouns: string[];
	/** What her words become, and what counts as one of its sounds. */
	sounds: string[];
}

export const ANIMALS: Animal[] = [
	{ key: "cat", plural: "meows", verbs: ["meow", "mew", "purr", "nya"], nouns: ["cat", "kitty", "kitten"], sounds: ["meow", "mew", "mrrp", "purr", "nya"] },
	{ key: "dog", plural: "barks", verbs: ["bark", "woof", "arf", "whine"], nouns: ["dog", "puppy", "pup", "doggy"], sounds: ["woof", "arf", "ruff", "bark", "whine"] },
	{ key: "cow", plural: "moos", verbs: ["moo"], nouns: ["cow"], sounds: ["moo"] },
	{ key: "pig", plural: "oinks", verbs: ["oink"], nouns: ["pig", "piggy"], sounds: ["oink"] },
	{ key: "bunny", plural: "squeaks", verbs: [], nouns: ["bunny", "rabbit"], sounds: ["squeak"] },
	{ key: "pony", plural: "neighs", verbs: ["neigh", "whinny", "nicker"], nouns: ["pony", "horse"], sounds: ["neigh", "whinny", "nicker"] },
	{ key: "mouse", plural: "squeaks", verbs: ["squeak"], nouns: ["mouse"], sounds: ["squeak", "squee"] },
	{ key: "fox", plural: "yips", verbs: ["yip", "yap"], nouns: ["fox", "vixen"], sounds: ["yip", "yap"] },
];
/** "Animal noises": any animal's sound counts; translated picks cat or dog. */
const ANY: Animal = {
	key: "animal",
	plural: "animal noises",
	verbs: [],
	nouns: ["animal", "pet"],
	sounds: [...new Set(ANIMALS.flatMap((a) => a.sounds))],
};

export function animalOf(key: string): Animal | null {
	return key === ANY.key ? ANY : ANIMALS.find((a) => a.key === key) ?? null;
}

// --- Wording ------------------------------------------------------------------------------------

const alt = (xs: string[]) => xs.join("|");
const verbForms = (v: string) => [v, `${v}s`, `${v}es`, `${v.replace(/e$/, "")}ing`, `${v}ing`];
/** Every verb, in every form, mapped back to its animal. */
const VERB_OF = new Map<string, Animal>();
for (const a of ANIMALS) for (const v of a.verbs) for (const f of verbForms(v)) VERB_OF.set(f, a);
const NOUN_OF = new Map<string, Animal>();
for (const a of [...ANIMALS, ANY]) for (const n of a.nouns) NOUN_OF.set(n, a);

const VERB = `(${alt([...VERB_OF.keys()].sort((x, y) => y.length - x.length))})`;
const NOUN_NOISE = `(?:like )?(?:an? )?(${alt([...NOUN_OF.keys()])}) (?:sounds|noises)`;
/** A verb ("meow", "meows", "meowing") or a noun phrase ("kitten noises"). */
const SOUND = `(?:${VERB}|${NOUN_NOISE})`;

const LEVEL_PATTERNS: [PetLevel, RegExp[]][] = [
	[
		"translated",
		[
			new RegExp(String.raw`\byour words (?:come out|turn into|become|change into) (?:as )?(?:only )?(?:little |soft )?${SOUND}\b`),
			new RegExp(String.raw`\beverything you say (?:comes out as|turns into|becomes) (?:little |soft )?${SOUND}\b`),
		],
	],
	[
		"mixed",
		[
			new RegExp(String.raw`\byou (?:will |ll |must |have to )?${SOUND} when(?:ever)? you (?:speak|talk)\b`),
			new RegExp(String.raw`\byou (?:can t|cannot|can not|are not able to|won t be able to) (?:speak|talk) without ${SOUND}\b`),
			new RegExp(String.raw`\bevery (?:time you speak|sentence|line) (?:has|needs|must have) (?:a |an )?${SOUND}\b`),
		],
	],
	[
		"only",
		[
			new RegExp(String.raw`\byou (?:can|may|will) only (?:make )?${SOUND}\b`),
			new RegExp(String.raw`\b${VERB} is all you can (?:do|say)\b`),
			new RegExp(String.raw`\ball you can (?:do|say) is ${SOUND}\b`),
			new RegExp(String.raw`\b${NOUN_NOISE} are all you can (?:make|say)\b`),
		],
	],
];

const RELEASE_PATTERNS: RegExp[] = [
	/\byou (?:can|may) (?:speak|talk) (?:normally|properly|like a person|like yourself)(?: again)?\b/,
	/\byour words are your own again\b/,
	/\byou (?:can|may) use (?:your )?words again\b/,
	/\bno more (?:meowing|barking|mooing|oinking|squeaking|neighing|yipping|animal (?:noises|sounds))\b/,
];

/** The animal and level a (normalised) line asks for, or null. */
export function matchPet(text: string): { animal: string; level: PetLevel } | null {
	for (const [level, patterns] of LEVEL_PATTERNS) {
		for (const p of patterns) {
			const m = p.exec(text);
			if (!m) continue;
			const word = m.slice(1).find((g) => g);
			const animal = (word && (VERB_OF.get(word) ?? NOUN_OF.get(word))) || null;
			if (animal) return { animal: animal.key, level };
		}
	}
	return null;
}

export function isPetRelease(text: string): boolean {
	return RELEASE_PATTERNS.some((p) => p.test(text));
}

// --- The action id: "pet:<animal>:<level>" --------------------------------------------------------

export const PET_PREFIX = "pet:";
export function petActionId(animal: string, level: PetLevel): string {
	return `${PET_PREFIX}${animal}:${level}`;
}
export function parsePetId(id: string): { animal: string; level: PetLevel } | null {
	if (!id.startsWith(PET_PREFIX)) return null;
	const [animal, level] = id.slice(PET_PREFIX.length).split(":");
	if (!animalOf(animal) || !PET_LEVELS.includes(level as PetLevel)) return null;
	return { animal, level: level as PetLevel };
}

const LEVEL_WORDS: Record<PetLevel, string> = {
	translated: "your words come out as",
	mixed: "you can't speak without",
	only: "you can only make",
};
export function describePet(p: { animal: string; level: PetLevel }): string {
	const a = animalOf(p.animal);
	return `${LEVEL_WORDS[p.level]} ${a?.plural ?? p.animal}`;
}

/** Her own line when it lands. */
export function petLine(p: { animal: string; level: PetLevel }): string {
	const a = animalOf(p.animal);
	const s = a?.plural ?? "animal noises";
	if (p.level === "translated") return `Your words tangle on the way out. Whatever you mean to say, it comes out as ${s}.`;
	if (p.level === "mixed") return `Words still come, but they won't leave you without ${s} tangled in among them.`;
	return `Words slip away from you. Only ${s} will come out now.`;
}

// --- State ----------------------------------------------------------------------------------------

let current: { animal: string; level: PetLevel } | null = null;

export function applyPet(animal: string, level: PetLevel): boolean {
	if (!animalOf(animal)) return false;
	current = { animal, level };
	log(`pet speech: ${animal}, ${level}`);
	return true;
}
export function releasePet(): boolean {
	const had = current != null;
	current = null;
	if (had) log("pet speech released");
	return had;
}
export function currentPet(): { animal: string; level: PetLevel } | null {
	return current ? { ...current } : null;
}

// --- What goes out ---------------------------------------------------------------------------------

/** Letters-only key of a word: "Meeeow!" -> "meeeow". */
const letters = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "");
/** Does this word sound like one of the animal's sounds? Stretched letters count ("meeeow", "mrrrp"). */
function isSound(word: string, a: Animal): boolean {
	const w = letters(word);
	if (!w) return false;
	return a.sounds.some((s) => new RegExp(`^${[...s].map((c) => `${c}+`).join("")}$`).test(w));
}

/** The message split into in-character text and OOC (bracketed) parts, in order. */
function segments(msg: string): { ooc: boolean; text: string }[] {
	const out: { ooc: boolean; text: string }[] = [];
	const re = /\([^)]*\)?/g;
	let last = 0;
	let m: RegExpExecArray | null;
	while ((m = re.exec(msg))) {
		if (m.index > last) out.push({ ooc: false, text: msg.slice(last, m.index) });
		out.push({ ooc: true, text: m[0] });
		last = m.index + m[0].length;
	}
	if (last < msg.length) out.push({ ooc: false, text: msg.slice(last) });
	return out;
}

/** Words with letters in the in-character parts. */
function icWords(msg: string): string[] {
	return segments(msg)
		.filter((s) => !s.ooc)
		.flatMap((s) => s.text.split(/[^A-Za-z']+/))
		.filter((w) => /[A-Za-z]/.test(w));
}

let pickIndex = 0;
/** The next sound for a translated word: cycles through the animal's sounds, a little varied. */
function nextSound(a: Animal): string {
	const pool = a.key === ANY.key ? ["meow", "woof", "mew", "arf"] : a.sounds;
	pickIndex = (pickIndex + 1 + Math.floor(Math.random() * 2)) % pool.length;
	return pool[pickIndex];
}

/** Keep the word's shape: "HELLO" -> "MEOW", "Hello" -> "Meow". */
function shaped(sound: string, like: string): string {
	if (like.length > 1 && like === like.toUpperCase() && /[A-Z]/.test(like)) return sound.toUpperCase();
	if (/^[A-Z]/.test(like)) return sound[0].toUpperCase() + sound.slice(1);
	return sound;
}

/** Each in-character word becomes a sound; punctuation, spacing and OOC are kept. */
export function translate(msg: string, a: Animal): string {
	return segments(msg)
		.map((s) => (s.ooc ? s.text : s.text.replace(/[A-Za-z][A-Za-z']*/g, (w) => (isSound(w, a) ? w : shaped(nextSound(a), w)))))
		.join("");
}

/** What happens to a line she sends: sent as it is, sent changed, or held back with a reason. */
export type PetOutcome = { send: string } | { hold: string };
export function petOutcome(msg: string, pet: { animal: string; level: PetLevel } | null = current): PetOutcome {
	if (!pet) return { send: msg };
	const a = animalOf(pet.animal);
	if (!a) return { send: msg };
	const words = icWords(msg);
	// Entirely out of character, or nothing said in character at all: untouched (her lifeline).
	if (!words.length) return { send: msg };
	if (pet.level === "translated") return { send: translate(msg, a) };
	if (pet.level === "mixed") {
		return words.some((w) => isSound(w, a)) ? { send: msg } : { hold: `The words won't leave you without ${a.plural} among them.` };
	}
	return words.every((w) => isSound(w, a)) ? { send: msg } : { hold: `Only ${a.plural} will come out.` };
}

type ModApi = {
	hookFunction: (name: any, priority: number, fn: (args: any[], next: (args: any[]) => any) => any) => any;
};

let lastHeld: { text: string; at: number } = { text: "", at: 0 };

/** Run a send through pet speech: change the text in place, or hold it back. */
function gate(args: any[], index: number, next: (args: any[]) => any): any {
	if (!current || isForcedSpeech() || typeof args[index] !== "string") return next(args);
	const r = petOutcome(args[index]);
	if ("hold" in r) {
		// A held whisper comes straight back through the chat send (BC reads false as "not a
		// whisper"): told once, not twice.
		const repeat = lastHeld.text === args[index] && Date.now() - lastHeld.at < 1000;
		lastHeld = { text: args[index], at: Date.now() };
		if (!repeat) tellPlayer(r.hold);
		log("pet speech held:", args[index]);
		return false;
	}
	const copy = [...args];
	copy[index] = r.send;
	return next(copy);
}

export function installPetSpeech(modApi: ModApi): void {
	modApi.hookFunction("ChatRoomSendChatMessage", 9, (args, next) => gate(args, 0, next));
	modApi.hookFunction("ChatRoomSendWhisper", 9, (args, next) => {
		// A whisper to nobody (BC's -1) is "not a whisper": leave it to the chat hook.
		if (typeof args[0] !== "number" || args[0] < 0) return next(args);
		return gate(args, 1, next);
	});
}
