// Every setting that is picked from a list (or is a number), described once.
//
// TO ADD ONE: an entry in SETTINGS below, plus a field in storage.ts's HypnoAddonSettings. From the entry come its row
// on the settings screen, the keyholder's copy of it, the check on load, its default, and what the setup
// wizard puts it back to. Read it with getChoice("key") and change it with setChoice("key", value), both in
// storage.ts. Then say what it does in the wiki's Settings-Reference.
//
// Pure data, importing nothing, so storage.ts can read it. A setting whose change does something at once
// (her eyes redone mid-trance) has that in menu-choices.ts ON_SCREEN. Tick boxes, and the depth each
// needs, are in permissions.ts.

export type Option<K extends string = string> = { key: K; label: string };

export interface Setting {
	/** Its name, here and to a keyholder's ECHS. Never rename one: older builds know it by this. */
	key: string;
	/** Where the choice is saved. NEVER rename one. Without it, storage.ts OWN_WAY reads and saves it. */
	field?: string;
	/** Saved as a number, not a word. */
	number?: true;
	/** Nothing is saved while it is at its standard. Otherwise whatever was picked is. */
	sparse?: true;
	/** Always in the save, from the first load on. These are from before v0.61.0: not for new settings. */
	always?: true;
	/** What it is until she picks. */
	standard: string;
	options: Option[];
	/** Options still honoured in a save but no longer (or not yet) offered. */
	alsoValid?: string[];
	/** A number from min to max instead of a list; a keyholder gets step buttons. */
	range?: { min: number; max: number; steps: number[] };

	/** The settings screen's tab. Within a tab, the order here is the order on the screen. */
	tab: "Inductions" | "Trance Defaults" | "Triggers" | "General" | "Stats" | "Depth";
	/** Its control's id on the page. */
	id: string;
	label: string;
	/** What the choice MEANS, under it. Absent: menu-choices.ts has it, or the tab draws this one itself. */
	caption?: (value: string) => string;
	/** False for what SHE sees, not what may be done to her: the settings lock does not hold it. */
	lockable?: false;

	/** A keyholder can change it, with full keys. `off`: the option lesser keys may also pick, as it
	 * switches the thing off. `moderate`: moderate keys may pick any. `since`: REQUIRED on a new one, the
	 * version it came in; a keyholder's list is in that order, so an older ECHS's list does not change.
	 * `label`, `options` and `read` where theirs differ from hers. False: not for keyholders. */
	keyholder: false | { off?: string; moderate?: true; since?: string; label?: string; options?: Option[]; read?: (value: string) => string };
	/** A setup (a template, or the wizard's questions) puts it back to standard unless it says otherwise.
	 * "leave": a taste of her own that no setup touches. */
	setup: "standard" | "leave";
}

// --- The lists ----------------------------------------------------------------------------------------

export type DecayRate = "never" | "veryslow" | "slow" | "typical" | "fast" | "veryfast";
export const DECAY_RATES: Option<DecayRate>[] = [
	{ key: "never", label: "Never" },
	{ key: "veryslow", label: "Very slowly" },
	{ key: "slow", label: "Slowly" },
	{ key: "typical", label: "Typical" },
	{ key: "fast", label: "Fast" },
	{ key: "veryfast", label: "Very fast" },
];

/** How many times one hypnotist may try an induction before the cooldown shuts them out.
 *
 * Two values, not a range. design.md records the decision as *"default 2, with 3 available
 * as a player setting"*, so this offers exactly what was decided and nothing more — a 1 or a
 * 5 would be re-deciding it in code rather than implementing it. Stored as the NUMBER rather
 * than as a name, unlike the decay rates, because unlike "Slowly" the number is the whole
 * meaning: what a player picks here is literally how many tries someone gets, and there is
 * nothing behind it left to retune.
 *
 * It is the SUBJECT's setting and nobody else's. A hypnotist is shown the subject's limit
 * only because the subject's own client sends it; see session.ts's push. */
export const ATTEMPT_LIMITS = [2, 3];

/** How much of a hypnotist's CLAIMED skill the subject's client lets reach the roll. A ladder,
 * not a switch — the subject decides in advance how much to believe a number that arrives from
 * someone else's machine, which is the whole of what makes "declared and visible" skill obey
 * the subject-authoritative rule (declared-skill-proposal.md §1). The LAST rung ("full") is
 * defined here so the honour function and the test sweep are complete, but it is NOT offered by
 * the settings cycle: it is the CNC rung, and the proposal gates OFFERING it on dual fatigue
 * existing (§4). SKILL_HONOUR_OFFERED is what the button walks, and is every rung but that one.
 *
 * Ordered by how much they let through, so the button's cycle reads as a ladder. "floored" is
 * `max(trusted, capped)` and therefore sits above both — see DEFAULT_SKILL_HONOUR below. */
export const SKILL_HONOUR_RUNGS: { key: string; label: string }[] = [
	{ key: "ignore", label: "Ignore it" },
	{ key: "trusted", label: "Only from people I trust" },
	{ key: "capped", label: "Honour, capped" },
	{ key: "floored", label: "Full from people I trust, capped otherwise" },
	{ key: "full", label: "Skill can beat my resistance" },
];
export const SKILL_HONOUR_OFFERED = SKILL_HONOUR_RUNGS.slice(0, 4);
/** Rung 3b, and the default since v0.75.0 — `max(trusted, capped)`.
 *
 * Rung 2 was the default before, and it is worth EXACTLY ZERO to a stranger by construction:
 * it scales the claim by existing trust, and a new pair has none. So the whole skill ladder
 * was invisible on a first meeting, which is the one meeting where a practised hypnotist most
 * needs to read as practised. DW, 2026-09-17: make skill count, and make sure little or no
 * skill never LOWERS the chance.
 *
 * `max()` is what buys the second half. Rung 2 alone under-serves a stranger; rung 3 alone
 * under-serves an established pair (`min(v, 30)` is BELOW `v * trust/100` for any trust above
 * the ceiling, so defaulting everyone to rung 3 would have cut a trusted expert from +35 to
 * +10.5). Taking the larger of the two can only ever raise the honoured value relative to
 * either rung, and at a claim of zero both are zero, so the floor is free.
 *
 * This is deliberately the same shape as `effectiveAccess()`: a FLOOR, not a multiplier, for
 * the same settled reason — a multiplier on zero trust is still zero, and the stranger is the
 * case the mechanic exists to serve.
 *
 * Rung 2 is KEPT and still offered. Someone who chose "only from people I trust" meant
 * strangers get nothing, and quietly loosening a consent setting they picked on purpose is not
 * ours to do; only the default moves, and the setting is stored SPARSELY — written only when
 * the player changes it — so an existing explicit choice is untouched. See §2. */
export const DEFAULT_SKILL_HONOUR = "floored";

/** The decided default. Read by anyone who has to name a limit without one to read —
 * notably the hypnotist's view of a subject who has not told us theirs. */
export const DEFAULT_MAX_ATTEMPTS = 2;

/** The induction lengths she can pick (v1.6.0, DW 2026-11-08): 60 is the default and the most,
 * 10 the least, so even toy mode always shows an induction rather than landing at once. */
export const INDUCTION_TIMES: readonly number[] = [60, 45, 30, 20, 10];
export const DEFAULT_INDUCTION_SECONDS = 60;
export const MIN_INDUCTION_SECONDS = 10;

export type TriggerScope =
	| "hypnotist"
	| "owner"
	| "lovers"
	| "friends"
	| "whitelist"
	| "dominants"
	| "notblack"
	| "everyone";

/** Every scope, tightest first, as TRIGGER_SCOPES below, which carries the labels. "Narrower" means earlier
 * in this list. */
export const TRIGGER_SCOPE_KEYS: TriggerScope[] = [
	"hypnotist",
	"owner",
	"lovers",
	"friends",
	"whitelist",
	"dominants",
	"notblack",
	"everyone",
];

/** The scope options, in the order the dropdown shows them: tightest first.
 *
 * Deliberately mirrors BC's own item-permission ladder (AllowedInteractions in
 * Character.js) so it reads familiar and behaves the way players already expect — the
 * relationship checks (ladder.ts) use BC's own helper methods rather than reimplementing what
 * "owner" or "lover" means. The one addition is that the INSTALLER always counts,
 * whatever the level: they're the one who put it there. */
export const TRIGGER_SCOPES: { key: TriggerScope; label: string }[] = [
	{ key: "hypnotist", label: "Hypnotist only" },
	{ key: "owner", label: "Hypnotist and Owner" },
	{ key: "lovers", label: "Hypnotist, Owner and Lovers" },
	{ key: "friends", label: "Hypnotist, Owner, Lovers and friends" },
	{ key: "whitelist", label: "Hypnotist, Owner, Lovers, friends and whitelist" },
	{ key: "dominants", label: "Hypnotist, Owner, Lovers, friends, whitelist & Dominants" },
	{ key: "notblack", label: "Hypnotist and everyone, except blacklist" },
	{ key: "everyone", label: "Hypnotist and everyone, no exceptions" },
];

export const DEEPEST_TIERS: { key: string; label: string }[] = [
	{ key: "never", label: "Never deeper" },
	{ key: "yielding", label: "Yielding" },
	{ key: "entranced", label: "Entranced" },
	{ key: "deep", label: "Deep" },
	{ key: "blank", label: "Blank" },
];

export const DEFAULT_STANCES: { key: string; label: string }[] = [
	{ key: "prompt", label: "Ask me" },
	{ key: "agree", label: "Agree" },
	{ key: "ignore", label: "Ignore" },
	{ key: "fight", label: "Fight" },
];

export const AWAY_STANCES: { key: string; label: string }[] = [
	{ key: "refuse", label: "Refuse" },
	{ key: "ignore", label: "Ignore" },
	{ key: "keep", label: "Keep my answer" },
];

/** Who toy mode is for (v0.97.3): the Triggers tab's ladder, tightest first, without its
 * "Hypnotist only" rung, which means nothing here. Keys are TriggerScope keys, decided by
 * allowedByLadder() in ladder.ts, so BC's whitelist, blacklist and Dominant reputation count here
 * exactly as they do for triggers (DW: "use the same format as the one used on the triggers tab"). */
export const TOY_SCOPES: { key: TriggerScope; label: string }[] = [
	{ key: "owner", label: "Owner only" },
	{ key: "lovers", label: "Owner and Lovers" },
	{ key: "friends", label: "Owner, Lovers and friends" },
	{ key: "whitelist", label: "Owner, Lovers, friends and whitelist" },
	{ key: "dominants", label: "Owner, Lovers, friends, whitelist & Dominants" },
	{ key: "notblack", label: "Everyone, except blacklist" },
	{ key: "everyone", label: "Everyone, no exceptions" },
];

export const PULSE_COLORS: { key: string; label: string; rgb: string }[] = [
	{ key: "pink", label: "Pink", rgb: "255, 105, 180" },
	{ key: "purple", label: "Purple", rgb: "170, 90, 255" },
	{ key: "blue", label: "Blue", rgb: "80, 160, 255" },
	{ key: "white", label: "White", rgb: "255, 255, 255" },
	/** Whatever hex code she typed: see getPulseCustom. */
	{ key: "custom", label: "Custom", rgb: "" },
];

/** Her eyes while under (v1.10.0). Keys are BC's own eye expression names (R133 Female3DCG, Eyes
 * AllowExpression); "" leaves them as they are. */
export const TRANCE_EYES: { key: string; label: string }[] = [
	{ key: "", label: "Unchanged" },
	{ key: "Dazed", label: "Dazed" },
	{ key: "Dizzy", label: "Spirals" },
	{ key: "Heart", label: "Hearts" },
];

/** Her eye colour while under. Grey is the dulled look LSCG uses by default. "" leaves it as it is. */
export const TRANCE_EYE_COLORS: { key: string; label: string }[] = [
	{ key: "", label: "Unchanged" },
	{ key: "#A2A2A2", label: "Grey" },
	{ key: "#FF69B4", label: "Pink" },
	{ key: "#AA5AFF", label: "Purple" },
	{ key: "#50A0FF", label: "Blue" },
];

/** What the screen does in a trance (v1.9.1, DW: "a selector box that has none, fade, and the 3
 * spiral options"). One choice over two stored values: the fade switch, and the spiral strength. */
export const SCREEN_EFFECTS: { key: string; label: string }[] = [
	{ key: "none", label: "None" },
	{ key: "fade", label: "Grey fade" },
	{ key: "light", label: "Spiral, light" },
	{ key: "medium", label: "Spiral, medium" },
	{ key: "heavy", label: "Spiral, heavy" },
];

/** Where the ECHS icon goes over other players (v1.7.0). The viewer's choice, because a clash
 * depends on which add-ons the VIEWER runs (docs/addon-icon-survey.md). */
export const ECHS_ICON_SPOTS: { key: string; label: string }[] = [
	{ key: "top", label: "Top row" },
	{ key: "left", label: "Below, on the left" },
	{ key: "off", label: "Off" },
];

/** Telling her BC owner and/or full keyholders that she played without ECHS (v1.20.0, DW 2026-11-26:
 * "leave everything off by default"). Read-only under the settings locks like her other settings;
 * full keyholders can change it. See without-echs.ts. */
export type ReportWithout = "off" | "owner" | "full" | "both";
export const REPORT_WITHOUT: { key: ReportWithout; label: string }[] = [
	{ key: "off", label: "Nobody (off)" },
	{ key: "owner", label: "My BC owner" },
	{ key: "full", label: "My full keyholders" },
	{ key: "both", label: "Owner and full keyholders" },
];

/** The lifespan ceiling's choices. Named by minutes, stored by minutes; 0 is "no ceiling" and
 * the default, so nobody who leaves it alone sees any change. */
export const TRIGGER_LIFESPANS: { minutes: number; label: string }[] = [
	{ minutes: 0, label: "No limit" },
	{ minutes: 15, label: "15 minutes" },
	{ minutes: 30, label: "30 minutes" },
	{ minutes: 60, label: "1 hour" },
	{ minutes: 120, label: "2 hours" },
	{ minutes: 360, label: "6 hours" },
	{ minutes: 1440, label: "1 day" },
];

/** Whether a trigger may drop the subject straight into trance (v0.90.0, design.md "Trigger
 * Overhaul", decision 10). The subject's ceiling on what an installer asks for. */
export type DropMode = "off" | "once" | "unlimited";
export const DROP_MODES: { key: DropMode; label: string }[] = [
	{ key: "off", label: "Off" },
	{ key: "once", label: "One time" },
	{ key: "unlimited", label: "Unlimited" },
];

/** How much of her own triggers the subject sees (v1.16.30, DW 2026-11-24: "let people choose if
 * they want to make it harder to see what triggers you have. Even to the point of turning off that
 * tab"). full: who, what sets it off and what it does. who: who planted each and how strong, the
 * rest one step away in the detail view (the v0.88.0 list). hidden: a count only, no Planted tab,
 * no detail. Her own choice; read-only under the Extreme lock like every setting (DW), where her
 * keyholders can still change it. The safeword and forgettrigger work in every mode. */
export type TriggerView = "full" | "who" | "hidden";
export const TRIGGER_VIEWS: { key: TriggerView; label: string }[] = [
	{ key: "full", label: "Full" },
	{ key: "who", label: "Who only" },
	{ key: "hidden", label: "Hidden" },
];

/** Hers (DW 2026-11-28): "Trigger sets: Ask me each time / Accept them / Refuse them". Extreme sets
 * Accept and its lock holds it there; her keyholders can change it. */
export type TriggerSetMode = "ask" | "accept" | "refuse";
export const TRIGGER_SET_MODES: { key: TriggerSetMode; label: string }[] = [
	{ key: "ask", label: "Ask me each time" },
	{ key: "accept", label: "Accept them" },
	{ key: "refuse", label: "Refuse them" },
];

export const CHAIN_STEP_LIMITS: { key: string; label: string }[] = [
	{ key: "max", label: "No limit of my own" },
	{ key: "10", label: "10" },
	{ key: "5", label: "5" },
	{ key: "3", label: "3" },
	{ key: "1", label: "1" },
	{ key: "0", label: "None (no later steps)" },
];

export const CHAIN_WAIT_LIMITS: { key: string; label: string }[] = [
	{ key: "max", label: "No limit of my own" },
	{ key: "240", label: "4 hours" },
	{ key: "60", label: "1 hour" },
	{ key: "30", label: "30 minutes" },
	{ key: "10", label: "10 minutes" },
];

/** DW 2026-11-28: Legacy (it is removed, as before; the default) / Struggle (one of four things
 * happens) / Can't (only its planter or a full keyholder can). Extreme sets Can't. */
export type TriggerRemoval = "legacy" | "struggle" | "cant";
export const TRIGGER_REMOVALS: { key: TriggerRemoval; label: string }[] = [
	{ key: "legacy", label: "It is removed" },
	{ key: "struggle", label: "Struggle (it may not go)" },
	{ key: "cant", label: "I can't remove them" },
];

/** DW 2026-11-30: "Hypnotists can find my triggers", Yes by default; Extreme sets Yes and its lock
 * holds it there; her keyholders can change it. */
export type TriggerProbe = "yes" | "no";
export const TRIGGER_PROBES: { key: TriggerProbe; label: string }[] = [
	{ key: "yes", label: "Yes" },
	{ key: "no", label: "No" },
];

/** DW 2026-12-01: "Others can command me when my hypnotist allows", No by default (it lets strangers
 * in); her keyholders can change it. Three ways since v1.33.1 (DW, after a review note that a
 * hand-over goes far past "suggestions only"): No, suggestions only ("yes", the v1.32.0 key, so a
 * saved Yes keeps meaning what it meant), or suggestions and hand-over. Extreme sets the last. */
export type OpenToOthers = "no" | "yes" | "handover";
export const OPEN_TO_OTHERS: { key: OpenToOthers; label: string }[] = [
	{ key: "no", label: "No" },
	{ key: "yes", label: "Suggestions only" },
	{ key: "handover", label: "Suggestions and hand-over" },
];

/** DW 2026-12-11 (job13.md): fractionation, on by default; Extreme holds it on (the lock), keyholders
 * can change it. */
/** The boop wake-up (v1.80.0, boop.ts; DW 2026-12-18). */
export type BoopWake = "off" | "ask" | "wake";
export const BOOP_WAKES: { key: BoopWake; label: string }[] = [
	{ key: "off", label: "Off" },
	{ key: "ask", label: "Ask me" },
	{ key: "wake", label: "Wake me and let go" },
];

export type OnOff = "on" | "off";
export const ON_OFF: { key: OnOff; label: string }[] = [
	{ key: "on", label: "On" },
	{ key: "off", label: "Off" },
];

/** "Lasting effects are for" (v1.60.0, Part D, lasting.ts): the same ladder. Friends by default (DW). */
export const LASTING_SCOPES = TOY_SCOPES;

export type ChemicalStrength = "off" | "low" | "medium" | "high";
/** How strongly arousal, and drugs, affect her (v1.56.0, Part A: one choice each on the Inductions tab,
 * where "Chemicals count" was one choice for both). Stored as names, so what sits behind them can be
 * retuned. Medium is what each always did. */
export const CHEMICAL_STRENGTHS: { key: ChemicalStrength; label: string; factor: number }[] = [
	{ key: "off", label: "Off", factor: 0 },
	{ key: "low", label: "Low", factor: 0.5 },
	{ key: "medium", label: "Medium", factor: 1 },
	{ key: "high", label: "High", factor: 1.5 },
];

const ON_OR_OFF: Option[] = [{ key: "off", label: "Off" }, { key: "on", label: "On" }];
const numbers = (list: readonly number[], unit = ""): Option[] => list.map((n) => ({ key: String(n), label: `${n}${unit}` }));

// --- The settings -------------------------------------------------------------------------------------
const setting = <K extends string>(s: Setting & { key: K }) => s;

export const SETTINGS = [
	// Inductions
	setting({
		key: "maxAttempts", field: "maxAttempts", number: true, always: true,
		standard: String(DEFAULT_MAX_ATTEMPTS), options: numbers(ATTEMPT_LIMITS),
		tab: "Inductions", id: "HypnosisAddonAttempts", label: "Attempts before they must wait",
		// What the setting COSTS: a count on its own does not say what happens when it runs out.
		caption: () => "When they run out, they cannot try you again for ten minutes.",
		keyholder: { moderate: true }, setup: "leave",
	}),
	setting({
		// v1.6.0 (DW, 2026-11-08). Before the answers, since they answer or skip part of it. Renamed
		// v1.16.42 (review F11, DW): it starts after you answer, or after the minute to answer.
		key: "inductionSeconds",
		standard: String(DEFAULT_INDUCTION_SECONDS), options: numbers(INDUCTION_TIMES, " seconds"),
		tab: "Inductions", id: "HypnosisAddonInductionTime", label: "Time to go under (after you answer)",
		caption: (v) =>
			Number(v) >= 60
				? "Starts once you answer: how long they have before it lands or misses. Toy mode waits it too."
				: "Shorter than the usual minute: less time for their roleplay to count. Toy mode waits it too.",
		keyholder: { moderate: true }, setup: "leave",
	}),
	setting({
		key: "defaultStance", field: "defaultStance", standard: "prompt", options: DEFAULT_STANCES,
		tab: "Inductions", id: "HypnosisAddonDefaultStance", label: "When someone tries to hypnotize me",
		caption: (v) =>
			v === "prompt"
				? "You choose Agree, Ignore or Fight each time."
				: `No box: you ${v === "agree" ? "go along with it" : v === "fight" ? "fight it" : "neither help nor resist"}. They are not told which.`,
		keyholder: { off: "prompt" }, setup: "standard",
	}),
	setting({
		key: "awayStance", field: "awayStance", standard: "refuse", options: AWAY_STANCES,
		tab: "Inductions", id: "HypnosisAddonAwayStance", label: "When I'm away",
		caption: (v) =>
			v === "refuse"
				? "After 10 minutes with no input, the answer above and toy mode turn them away."
				: v === "ignore"
					? "After 10 minutes with no input, you are treated as Ignore, and toy mode is off."
					: "Being away changes nothing: the answer above and toy mode still apply.",
		keyholder: { off: "refuse" }, setup: "standard",
	}),
	setting({
		key: "toyMode", standard: "off", options: ON_OR_OFF,
		tab: "Inductions", id: "HypnosisAddonToyMode", label: "Toy mode",
		caption: (v) =>
			v === "on"
				? "No roll: when your time to go under is up, you go under to your \"sink deeper\" limit, triggers too."
				: "Every induction rolls as usual.",
		keyholder: { off: "off" }, setup: "standard",
	}),
	setting({
		// v0.97.3: the Triggers tab's choices (DW: "use the same format as the one used on the triggers tab").
		key: "toyScope", field: "toyScope", standard: "lovers", options: TOY_SCOPES,
		tab: "Inductions", id: "HypnosisAddonToyScope", label: "Toy mode is for",
		caption: (v) =>
			v === "everyone" || v === "notblack"
				? "Anyone in the room, strangers too. Read from your BC relationships and lists."
				: "Read from your BC relationships and lists, the same as for triggers.",
		keyholder: {}, setup: "standard",
	}),
	setting({
		// Moved from the Depth tab (job3.md).
		key: "deepestTier", field: "deepestTier", standard: "entranced", options: DEEPEST_TIERS,
		tab: "Inductions", id: "HypnosisAddonDeepest", label: '"Sink deeper" stops at',
		caption: (v) =>
			v === "never"
				? "A hypnotist cannot talk you deeper once you are under."
				: "How far a hypnotist can talk you down mid-trance. Toy mode puts you straight here.",
		keyholder: { off: "never", moderate: true }, setup: "standard",
	}),
	setting({
		// Open to others (v1.32.0, DW; others.ts). No by default; Extreme sets hand-over.
		key: "openToOthers", field: "openToOthers", standard: "no", options: OPEN_TO_OTHERS,
		tab: "Inductions", id: "HypnosisAddonOpenToOthers", label: "Others can command me when my hypnotist allows",
		caption: (v) =>
			v === "handover"
				? "Others can give you suggestions, and you can be handed to someone who then has full control."
				: v === "yes"
					? "Your hypnotist can let others give you suggestions, never more. Never anyone you blocked."
					: "Only whoever has you under can command you.",
		keyholder: { since: "1.32.0" }, setup: "standard",
	}),
	setting({
		// Fractionation (v1.42.0, DW; fractionation.ts, job13.md). On by default; Extreme holds it.
		key: "fractionation", field: "fractionation", standard: "on", options: ON_OFF,
		tab: "Inductions", id: "HypnosisAddonFractionation", label: "Fractionation (each quick re-drop takes hold harder)",
		caption: (v) =>
			v === "off"
				? "Going back under soon after waking is like any other time."
				: "Woken and dropped again within 5 minutes, it takes you faster, deeper and harder to fight.",
		keyholder: { since: "1.42.0", label: "Fractionation" }, setup: "standard",
	}),
	setting({
		// Part A (v1.56.0, job14.md A4): "Chemicals count" was one choice for both, on the Depth tab.
		key: "arousalStrength", standard: "medium", options: CHEMICAL_STRENGTHS,
		tab: "Inductions", id: "HypnosisAddonArousalStrength", label: "Arousal makes me easier to hypnotize",
		caption: (v) =>
			v === "off"
				? "How aroused you are makes no difference to going under."
				: "The more aroused you are, the easier you go under and the deeper you sink.",
		keyholder: { since: "1.56.0" }, setup: "standard",
	}),
	setting({
		key: "drugStrength", standard: "off", options: CHEMICAL_STRENGTHS,
		tab: "Inductions", id: "HypnosisAddonDrugStrength", label: "Drugs affect my trance",
		caption: (v) =>
			v === "off"
				? "Drinks and cigarettes tagged for ECHS do nothing to you."
				: "Drinks and cigarettes tagged for ECHS make you easier, or harder, to put under.",
		keyholder: { since: "1.56.0" }, setup: "standard",
	}),

	// Trance Defaults
	setting({
		key: "screenEffect", standard: "fade", options: SCREEN_EFFECTS,
		tab: "Trance Defaults", id: "HypnosisAddonScreenEffect", label: "Screen effect",
		caption: (v) =>
			v === "none"
				? "Nothing over your screen while you are under."
				: v === "fade"
					? "A soft grey veil over the room while you are under. Only you see it."
					: "A spiral in your pulse colour turns over the room while you are under. Only you see it.",
		keyholder: { off: "none", moderate: true }, setup: "leave",
	}),
	setting({
		key: "tranceEyes", field: "tranceEyes", sparse: true, standard: "", options: TRANCE_EYES,
		tab: "Trance Defaults", id: "HypnosisAddonTranceEyes", label: "Eyes while under",
		caption: (v) =>
			v === "Dizzy"
				? "Spiral eyes while you are under, with your eye shadow hidden; both back when you wake. The room sees it."
				: v
					? "Your eyes change while you are under, and back when you wake. Everyone in the room sees it."
					: "Your eyes stay as they are while you are under.",
		keyholder: { off: "", moderate: true }, setup: "leave",
	}),
	setting({
		key: "tranceEyeColor", field: "tranceEyeColor", sparse: true, standard: "", options: TRANCE_EYE_COLORS,
		tab: "Trance Defaults", id: "HypnosisAddonTranceEyeColor", label: "Eye colour while under",
		caption: (v) =>
			v
				? "Your real eye colour is saved first and put back when you wake, even after a crash. The room sees it."
				: "Your eye colour stays as it is while you are under.",
		keyholder: { off: "", moderate: true }, setup: "leave",
	}),
	setting({
		// Drawn last, with the hex box under it (menu-choices.ts drawPulseControls). Custom is not for a
		// keyholder: it needs a code typed on her screen.
		key: "pulseColor", field: "pulseColor", standard: "pink", options: PULSE_COLORS.map(({ key, label }) => ({ key, label })),
		tab: "Trance Defaults", id: "HypnosisAddonPulseColor", label: "Pulse colour",
		keyholder: { moderate: true, options: PULSE_COLORS.filter((c) => c.key !== "custom").map(({ key, label }) => ({ key, label })) }, setup: "leave",
	}),

	// Triggers
	setting({
		// Part D (v1.60.0, lasting.ts). First: the rest only matter once someone may plant at all.
		key: "lastingFor", field: "lastingFor", standard: "friends", options: LASTING_SCOPES,
		tab: "Triggers", id: "HypnosisAddonLastingFor", label: "Lasting effects are for",
		caption: () => "Illusions, triggers, and suggestions that stay. Keyholders and trust of 65+ always count.",
		keyholder: { since: "1.60.0" }, setup: "standard",
	}),
	setting({
		key: "triggerScope", field: "triggerScope", always: true, standard: "hypnotist", options: TRIGGER_SCOPES,
		tab: "Triggers", id: "HypnosisAddonTriggerScope", label: "Who else can fire your triggers",
		caption: () => "Whoever planted a trigger can always fire it. This is who else can.",
		keyholder: { label: "Who else can fire triggers planted in you" }, setup: "standard",
	}),
	setting({
		// Applies at planting: a hypnotist asking for longer is clamped to it and told so.
		key: "triggerLifespan", field: "triggerLifespanMinutes", number: true, always: true,
		standard: "0", options: TRIGGER_LIFESPANS.map((l) => ({ key: String(l.minutes), label: l.label })),
		tab: "Triggers", id: "HypnosisAddonTriggerLifespan", label: "Longest a new trigger lasts",
		caption: () => "Someone asking for longer gets this. Lowering it doesn't shorten triggers already planted.",
		keyholder: {}, setup: "standard",
	}),
	setting({
		// A box to type in (menu-choices.ts drawDurationControl).
		key: "triggerDuration", standard: "5", options: [], range: { min: 0, max: 1440, steps: [-60, -5, 5, 60] },
		tab: "Triggers", id: "HypnosisAddonTriggerDuration", label: "Minutes a fired trigger lasts",
		keyholder: { label: "Minutes a fired trigger lasts (0 = until released)", read: (v) => (v === "0" ? "until released" : `${v} min`) }, setup: "leave",
	}),
	setting({
		// Its own setting, apart from trust fading on Stats: trust is what someone built with you, a trigger
		// is a thing they left inside you. OFF by default, as trust fading is: every stored trigger carries a
		// reinforcedAt from when it was planted, so switching it on would fade what was planted under a
		// promise it would not.
		key: "triggerDecay", field: "triggerDecayRate", always: true, standard: "never", options: DECAY_RATES,
		tab: "Triggers", id: "HypnosisAddonTriggerDecay", label: "Triggers fade without reinforcement",
		keyholder: {}, setup: "standard",
	}),
	setting({
		// v0.90.0, design.md "Trigger Overhaul", decision 10.
		key: "dropTriggers", field: "dropTriggers", always: true, standard: "off", options: DROP_MODES,
		tab: "Triggers", id: "HypnosisAddonDropMode", label: "Drop triggers",
		caption: (v) =>
			v === "off"
				? "A trigger cannot drop you straight into trance."
				: v === "once"
					? "A trigger may drop you into trance once, then it is gone."
					: "A trigger may drop you into trance each time, until it fades — if its hypnotist asked.",
		keyholder: {}, setup: "standard",
	}),
	setting({
		// How much of her own triggers she sees (v1.16.30, DW). Under the lock it is read-only like the rest.
		key: "triggerView", field: "triggerView", standard: "full", options: TRIGGER_VIEWS,
		tab: "Triggers", id: "HypnosisAddonTriggerView", label: "My triggers list",
		caption: (v) =>
			v === "full"
				? "Lists show who planted each trigger, what sets it off and what it does."
				: v === "who"
					? "Lists show only who planted each and how strong it is. Details shows the rest."
					: "Only how many. No Planted tab and no details. The safeword still clears everything.",
		keyholder: {}, setup: "leave",
	}),
	setting({
		// Her own delay chain limits (v1.47.0, job7 decision 9). They only tighten ECHS's, for everyone.
		key: "chainSteps", field: "chainStepLimit", number: true, sparse: true, standard: "max", options: CHAIN_STEP_LIMITS,
		tab: "Triggers", id: "HypnosisAddonChainSteps", label: "Later steps in a chain",
		caption: (v) =>
			v === "max"
				? "Up to 10 later steps from anyone; 25 from your owner or a full keyholder."
				: v === "0"
					? "Nobody can add later steps, your owner included. Chains in you keep going."
					: `At most ${v} later step${v === "1" ? "" : "s"} in a new chain, from anyone, your owner too.`,
		keyholder: { since: "1.47.0" }, setup: "standard",
	}),
	setting({
		key: "chainWait", field: "chainWaitLimitMinutes", number: true, sparse: true, standard: "max", options: CHAIN_WAIT_LIMITS,
		tab: "Triggers", id: "HypnosisAddonChainWait", label: "Longest wait between steps",
		caption: (v) =>
			v === "max"
				? "Up to 4 hours between steps; longer from your owner or a full keyholder."
				: `At most ${CHAIN_WAIT_LIMITS.find((m) => m.key === v)?.label} between steps of a new chain, from anyone.`,
		keyholder: { since: "1.47.0" }, setup: "standard",
	}),
	setting({
		// Trigger sets (v1.26.0, DW): a hypnotist planting a saved set in one go. Extreme holds it at Accept.
		key: "triggerSetMode", field: "triggerSetMode", standard: "ask", options: TRIGGER_SET_MODES,
		tab: "Triggers", id: "HypnosisAddonTriggerSets", label: "Trigger sets",
		caption: (v) =>
			v === "ask"
				? "A hypnotist planting a saved set of triggers asks you first. Each trigger still needs your settings."
				: v === "accept"
					? "A saved set of triggers goes in without asking. Each trigger still needs your settings."
					: "Saved sets are refused. Triggers planted one at a time are not affected.",
		keyholder: { since: "1.26.0" }, setup: "standard",
	}),
	setting({
		// Routines (v1.78.0, DW 2026-12-18): a saved stretch of a session, run while she is under. Its own
		// setting, apart from trigger sets.
		key: "routineMode", field: "routineMode", standard: "ask", options: TRIGGER_SET_MODES,
		tab: "Triggers", id: "HypnosisAddonRoutines", label: "Routines",
		caption: (v) =>
			v === "ask"
				? "A hypnotist running a saved routine on you asks you first. Each line still needs your settings."
				: v === "accept"
					? "A saved routine runs without asking. Each line still needs your settings."
					: "Saved routines are refused. Lines said one at a time are not affected.",
		keyholder: { since: "1.78.0" }, setup: "standard",
	}),
	setting({
		// Removing her own triggers (v1.29.0, DW; removal.ts). Extreme sets Can't.
		key: "triggerRemoval", field: "triggerRemoval", standard: "legacy", options: TRIGGER_REMOVALS,
		tab: "Triggers", id: "HypnosisAddonTriggerRemoval", label: "When I try to remove a trigger",
		caption: (v) =>
			v === "legacy"
				? "Forget removes it. Not while it holds you, or under Extreme."
				: v === "struggle"
					? "A try may remove it, weaken it, set it off or make it stronger. One try every 30 minutes; strong ones fight back."
					: "You can't remove them. Whoever planted one can, by saying so, and so can a full keyholder.",
		keyholder: { since: "1.29.0" }, setup: "standard",
	}),
	setting({
		// Trigger discovery (v1.30.0, DW; discovery.ts). Extreme sets Yes.
		key: "triggerProbe", field: "triggerProbe", standard: "yes", options: TRIGGER_PROBES,
		tab: "Triggers", id: "HypnosisAddonTriggerProbe", label: "Hypnotists can find my triggers",
		caption: (v) =>
			v === "yes"
				? "Whoever has you under can ask what others planted. The deeper you are, the more slips out."
				: "Nobody can search you for what others planted.",
		keyholder: { since: "1.30.0" }, setup: "standard",
	}),
	setting({
		// Removing or taking over someone else's trigger (v1.31.0, DW; discovery.ts). Extreme sets Yes.
		key: "triggerClaim", field: "triggerClaim", standard: "yes", options: TRIGGER_PROBES,
		tab: "Triggers", id: "HypnosisAddonTriggerClaim", label: "Other hypnotists can remove or take my triggers",
		caption: (v) =>
			v === "yes"
				? "Whoever has you deep enough can try, by its word. A miss may set it off."
				: "Only whoever planted a trigger, or a full keyholder, can remove it.",
		keyholder: { since: "1.31.0" }, setup: "standard",
	}),

	// General
	setting({
		// The boop wake-up (v1.80.0, boop.ts; DW 2026-12-18): a way out beside the safeword. Ask to start; she, a full
		// keyholder or her BC owner can change it, and Off goes through ways-out.ts's warning.
		key: "boopWake", field: "boopWake", sparse: true, standard: "ask", options: BOOP_WAKES,
		tab: "General", id: "HypnosisAddonBoopWake", label: "A boop on the nose wakes me",
		caption: (v) =>
			v === "off"
				? "A boop on the nose does nothing. Your safeword and the ordinary ways are what is left."
				: v === "ask"
					? "Anyone you haven't blocked can boop your nose; you choose whether to wake and let go."
					: "Anyone you haven't blocked can boop your nose to wake you and let go. Triggers stay planted.",
		keyholder: { since: "1.80.0" }, setup: "standard",
	}),
	setting({
		// Playing without ECHS (v1.20.0, DW): off by default. Held by the settings locks, unlike the two below.
		key: "reportWithout", field: "reportWithout", sparse: true, standard: "off", options: REPORT_WITHOUT,
		tab: "General", id: "HypnosisAddonReportWithout", label: "Played without ECHS, tell",
		caption: (v) =>
			v === "off"
				? "Nobody is told and nothing is kept. Pick someone and ECHS beeps them if you play without it."
				: "If BC shows something changed while ECHS was off, they get a beep. They need you as a friend.",
		keyholder: {}, setup: "leave",
	}),
	setting({
		// Where other players' ECHS icons are drawn (v1.7.0).
		key: "echsIconSpot", field: "echsIconSpot", sparse: true, standard: "top", options: ECHS_ICON_SPOTS,
		tab: "General", id: "HypnosisAddonIconSpot", label: "ECHS icons over others", lockable: false,
		caption: (v) =>
			v === "off"
				? "You see no spiral over anyone. Others still see yours, if the box above is ticked."
				: "A spiral over each player who runs ECHS. If another add-on's icon covers it, move it here.",
		keyholder: false, setup: "leave",
	}),
	setting({
		// The floating ECHS window in chat rooms (job4.md). On by default.
		key: "popup", standard: "on", options: ON_OFF,
		tab: "General", id: "HypnosisAddonPopupEnabled", label: "ECHS popup in rooms", lockable: false,
		caption: (v) =>
			v === "on"
				? "A spiral button in chat rooms opens a window listing the commands. Drag either to move it."
				: "No spiral button in rooms. The /echs commands still work as typed.",
		keyholder: false, setup: "leave",
	}),

	// Stats (drawn by menu-stats.ts). OFF by default, deliberately: every entry carries a date from whenever it
	// was last touched, so switched on it would have eaten months of stored trust on the first load.
	setting({
		key: "trustDecay", field: "decayRate", always: true, standard: "never", options: DECAY_RATES,
		tab: "Stats", id: "HypnosisAddonDecayRate", label: "Trust fades when you don't see someone",
		keyholder: {}, setup: "leave",
	}),

	// Depth
	setting({
		// The last rung ("skill can beat my resistance") is not offered: see SKILL_HONOUR_RUNGS.
		key: "skillHonour", field: "skillHonour", sparse: true, standard: DEFAULT_SKILL_HONOUR, options: SKILL_HONOUR_OFFERED, alsoValid: ["full"],
		tab: "Depth", id: "HypnosisAddonSkillHonour", label: "A hypnotist's skill",
		caption: () => "How much their own practice helps them put you under, and how deep.",
		keyholder: {}, setup: "standard",
	}),
];

export type SettingKey = (typeof SETTINGS)[number]["key"];

const byKey = new Map<string, Setting>(SETTINGS.map((s) => [s.key, s]));
export function settingOf(key: SettingKey): Setting {
	return byKey.get(key)!;
}

/** Is this a value the setting can hold? */
export function settingAllows(s: Setting, value: string): boolean {
	return s.options.some((o) => o.key === value) || !!s.alsoValid?.includes(value);
}
