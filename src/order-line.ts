// Is a line an order to HER? (v1.65.0.) Found in the review of touches and undressing: "I kiss your neck"
// made her kiss her own neck, "let me undress you" and "do not strip" took her clothes off, and "feel your
// arms getting heavy" was a caress the whole room saw. Each reader looked for its verb and "your <part>"
// and never asked who was doing it.
//
// Every verb she can be told to do goes through orderIndex: a touch on herself or someone else
// (voice-activities.ts), and undressing (voice-suggestions.ts, `order: true`). It answers three things:
//   - who does it: "I", "my hands", "let me", "Rei will" are not her;
//   - is it "don't": "do not strip", but not "and don't stop";
//   - is it only felt: "you feel nails scratch your back", "feel your arms getting heavy".
//
// Text in, answer out. It reads the room's names, to know "let Rei spank you".

import { normalize, playerOwnNames, withoutQuestions } from "./voice-common";
import { escapeRegExp } from "./names";

/** "… and don't stop", "don't be shy, …", "… until I say stop": a negation that is not "don't do it". */
const CHEERING = [
	/\b(?:and |but |so |please )?(?:do not|never|will not|not) (?:you )?(?:(?:ever|even|dare) )?(?:stop|quit|hesitate|worry|think|hold back|be (?:shy|afraid|scared|nervous|embarrassed))\b(?! (?:me|him|her|them|us)\b)/g,
	/\buntil (?:i|you are) (?:say|tell you|told|let you)(?: to)?(?: stop)?\b/g,
	/\bcannot help but\b/g,
];

/** Words on a body part that say nothing about which part it is: "your left breast", "your own thighs". */
const PART_WORD =
	"breasts?|chest|nipples?|tits?|boobs?|pussy|vulva|cunt|clit|clitoris|cock|penis|dick|tip|crotch|butt|ass|bum|booty|bottom|mouth|lips?|face|head|hair|ears?|nose|neck|throat|legs?|thighs?|feet|foot|toes?|hands?|fingers?|arms?|shoulders?|belly|stomach|tummy|waist|ribs|hips?|back|lap|cheeks?|skin|collar";
const ADJECTIVE =
	"own|left|right|inner|outer|upper|lower|bare|naked|exposed|wet|dripping|soaked|soft|smooth|silky|pretty|beautiful|lovely|gorgeous|perfect|cute|sweet|sexy|little|small|tiny|big|huge|full|heavy|round|plump|juicy|tight|firm|hard|stiff|erect|warm|hot|cold|tender|sensitive|swollen|aching|throbbing|needy|slutty|greedy|empty|poor|delicate|slender|long";
const ADJECTIVES = new RegExp(String.raw`\b(your|my|s|her|his|their) (?:(?:${ADJECTIVE}) )+(?=(?:${PART_WORD})\b)`, "g");

/** "your pretty little ass" as "your ass". On normalised text. */
export function plainParts(text: string): string {
	return text.replace(ADJECTIVES, "$1 ");
}

/** A normalised line made ready to look for an order in: the cheering out, the parts plain. */
export function orderText(content: string): string {
	let text = normalize(withoutQuestions(content));
	for (const re of CHEERING) text = text.replace(re, " ");
	return plainParts(text.replace(/\s+/g, " ").trim());
}

/** Between who does it and the verb: "I will slowly", "I am going to", "let me gently". */
const AUX = String.raw`(?: (?:m|ll|d|ve|am|is|are|will|would|can|could|may|might|shall|must|going to|gonna|about to|want to|wanna|like to|love to|need to|get to|gets to|have to|begin to|start to|just|now|then|also|always|soon|reach out and|reach down and|lean in and|lean over and|[a-z]+ly))*`;
/** What of the speaker's can touch her: "my fingers stroke your hair". Not "my pet, touch your hair". */
const MY = "my (?:own )?(?:hands?|fingers?|fingertips?|palms?|lips|mouth|tongue|teeth|nails|voice|words|breath|cock|dick|strap ?on|foot|feet)";

/** Someone else's: "Rei's hands", "her fingers", "someone's lips". */
const PART_THAT_TOUCHES = "(?:hands?|fingers?|fingertips?|palms?|lips|mouth|tongue|teeth|nails|cock|dick|foot|feet)";
/** "Hands stroke your hair", "soft fingers rub your thighs": nobody's named, so not hers. */
const NOBODYS = new RegExp(String.raw`^(?:(?:soft|warm|cold|gentle|strong|unseen|invisible|strange|unknown|many) )*${PART_THAT_TOUCHES}${AUX}$`);

/** Her names as they read in a line. The pure tests have no Player. */
const ownNames = (): string[] => (typeof Player === "undefined" ? [] : playerOwnNames().map(normalize).filter(Boolean));

function othersHere(): string[] {
	if (typeof Player === "undefined") return [];
	const roster: any[] = typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) ? (ChatRoomCharacter as any[]) : [];
	const own = ownNames();
	return roster
		.filter((c) => c?.MemberNumber !== Player?.MemberNumber)
		.flatMap((c) => [c?.Name, c?.Nickname])
		.map((n) => normalize(String(n ?? "")))
		.filter((n) => n && !own.includes(n));
}

/** `before` is everything ahead of the verb. Does someone else do it? */
function otherDoes(before: string): boolean {
	const others = othersHere().map(escapeRegExp);
	const name = others.length ? `|${others.join("|")}` : "";
	const tail = (subject: string) => new RegExp(String.raw`(?:^|\s)(?:${subject})${AUX}$`).test(before);
	if (tail(`i|we|he|she|they|it|${MY}`)) return true;
	if (tail(`(?:let|watch|see|feel|hear|have|help|make) (?:me|us|him|her|them${name})`)) return true;
	if (others.length && new RegExp(String.raw`(?:^|\s)(?:${others.join("|")}) (?:will|is going to|gets to|can|may|is about to)${AUX}$`).test(before)) return true;
	if (tail(String.raw`(?:her|his|their|(?:someone|somebody|stranger|another${name})(?: else)? s) (?:[a-z]+ )?${PART_THAT_TOUCHES}`)) return true;
	let bare = ` ${before} `;
	for (const n of ownNames()) bare = bare.split(` ${n} `).join(" ");
	if (NOBODYS.test(bare.trim())) return true;
	// "I kiss your neck and stroke your hair": the same one does both.
	const and = new RegExp(String.raw`^(.*) (?:and|then)${AUX}$`).exec(before);
	if (!and) return false;
	let first = ` ${and[1]} `;
	for (const n of ownNames()) first = first.split(` ${n} `).join(" ");
	return new RegExp(String.raw`^ (?:i|we|${MY})${AUX} (?!want\b|need\b|order\b|command\b|tell\b|ask\b)[a-z]+ (?:on )?your\b`).test(first);
}

const NEGATION = /\b(?:not|never|cannot|no longer)(?: (?:you|to|be|ever|even|dare|want|need|have|going|allowed|able|start|begin|get|yet|just|[a-z]+ly))*$/;
/** Something is felt, not done: "you feel nails scratch your back". But "you feel the need to touch",
 * "feel free to touch", and whatever comes after "and" or "then", is doing. */
const FELT = /\bfeel(?:s|ing)?\b(?!.*\b(?:and|then|but|to|so)\b)/;
/** "Feel your breasts" is a touch when nothing more is said of them: "feel your arms getting heavy" isn't. */
const AFTER_FEEL = new RegExp(String.raw`^ your [a-z]+(?: (?:now|please|slowly|gently|softly|lightly|firmly|again|for me|up|all over|(?:one|two|three|four|five|\d+) times?|once|twice|thrice))*$`);

/** "My pet, touch your thighs", "a little nod": the word is a noun there. */
const NOUN_BEFORE = /\b(?:my|your|a|an|the|his|her|their|another)(?: (?:good|little|sweet|obedient|cute|pretty|dear|lovely))?$/;
const PET_BEFORE = /\b(?:good|little|sweet|obedient|cute|pretty|dear|be)$/;

/** Where in `text` (from orderText) she is told to do what `verb` matches, or -1. The match must start
 * at the verb. `onHerself`: not when someone else's name comes next ("undress Rei"). */
export function orderIndex(text: string, verb: RegExp, onHerself = false): number {
	for (const m of text.matchAll(new RegExp(verb.source, "g"))) {
		const before = text.slice(0, m.index).trimEnd();
		if (NEGATION.test(before) || otherDoes(before) || FELT.test(before)) continue;
		if (NOUN_BEFORE.test(before) || (/^pet\b/.test(m[0]) && PET_BEFORE.test(before))) continue;
		if (onHerself && othersHere().some((n) => text.slice(m.index + m[0].length).startsWith(` ${n}`))) continue;
		if (/^feel\b/.test(m[0])) {
			let rest = text.slice(m.index + 4);
			for (const n of ownNames()) if (rest.endsWith(` ${n}`)) rest = rest.slice(0, -n.length - 1);
			if (/\byou(?: (?:can|will|may|suddenly|slowly|begin to|start to|now|ll))*$/.test(before)) continue;
			if (!/^ yourself\b/.test(rest) && !AFTER_FEEL.test(rest)) continue;
		}
		return m.index;
	}
	return -1;
}
