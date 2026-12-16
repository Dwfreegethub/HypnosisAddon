import { FeatureToggles, getDepthOverride, getChemicalScope, getChemicalStrength, type Chemical, type ChemicalStrength } from "./storage";

// Trance depth as the feature gate — the design doc's ⚠ DESIGN CHANGE section, Phase 1.
//
// THE SHAPE OF THE CHANGE. Access used to be answered per feature by a trust percentage.
// Now trust decides how DEEP a hypnotist can take someone, and each feature asks one
// question instead: are you at least this deep? Trust is still the primary driver — what
// moved is where it is read, not how much it matters.
//
// Depth is set when an induction lands (session-odds.ts depthBase, not the roll), and moves after that only
// by deepening, fighting back up, or waking gently.

export type DepthTier = "drifting" | "yielding" | "entranced" | "deep" | "blank";

/** The five named levels, in order. `min` is the lowest depth that counts as that tier. */
export const DEPTH_TIERS: { key: DepthTier; label: string; min: number; blurb: string }[] = [
	{ key: "drifting", label: "Drifting", min: 0, blurb: "barely under, still mostly present" },
	{ key: "yielding", label: "Yielding", min: 20, blurb: "noticeably affected, starting to respond" },
	{ key: "entranced", label: "Entranced", min: 40, blurb: "clearly hypnotized, suggestions land" },
	{ key: "deep", label: "Deep", min: 60, blurb: "will faded, limited self-direction" },
	{ key: "blank", label: "Blank", min: 80, blurb: "fully gone, complete receptivity" },
];

export function tierOf(depth: number): DepthTier {
	let found: DepthTier = "drifting";
	for (const t of DEPTH_TIERS) if (depth >= t.min) found = t.key;
	return found;
}

export function tierMinimum(tier: DepthTier): number {
	return DEPTH_TIERS.find((t) => t.key === tier)?.min ?? 0;
}

export function tierLabel(tier: DepthTier): string {
	return DEPTH_TIERS.find((t) => t.key === tier)?.label ?? String(tier);
}

/** The highest depth a gate may ask for (v0.98.0). 99 is the last point inside Blank, so every
 * gate stays reachable by someone taken all the way down. */
export const MAX_GATE_DEPTH = 99;

/** A depth as the player reads it: the number, with the tier it falls in — "45 [Entranced]". */
export function depthLabel(depth: number): string {
	return `${depth} [${tierLabel(tierOf(depth))}]`;
}

/** A gate threshold made whole and in range, or null when there is nothing numeric to keep. */
export function clampGateDepth(value: unknown): number | null {
	const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
	if (!Number.isFinite(n)) return null;
	return Math.min(MAX_GATE_DEPTH, Math.max(0, Math.round(n)));
}

/** How strongly arousal, and drugs, affect her (v1.56.0, Part A: one choice each on the Inductions tab,
 * where "Chemicals count" was one choice for both). Stored as names, so what sits behind them can be
 * retuned. Medium is what each always did. */
export const CHEMICAL_STRENGTHS: { key: ChemicalStrength; label: string; factor: number }[] = [
	{ key: "off", label: "Off", factor: 0 },
	{ key: "low", label: "Low", factor: 0.5 },
	{ key: "medium", label: "Medium", factor: 1 },
	{ key: "high", label: "High", factor: 1.5 },
];

export function chemicalFactor(which: Chemical): number {
	try {
		const strength = getChemicalStrength(which);
		return CHEMICAL_STRENGTHS.find((s) => s.key === strength)?.factor ?? 1;
	} catch {
		// Unreadable settings read as the default: arousal counts, drugs do not.
		return which === "arousal" ? 1 : 0;
	}
}

/** Do crafted drugs count right now (drugs.ts, v0.101.0)? Off by default, so a drug does nothing until the player opts in — and says so when it doesn't. */
export function drugsCount(): boolean {
	try {
		const scope = getChemicalScope();
		return scope === "both" || scope === "drugs";
	} catch {
		return false;
	}
}

/** Does arousal count toward depth right now? */
export function arousalCounts(): boolean {
	try {
		const scope = getChemicalScope();
		return scope === "both" || scope === "arousal";
	} catch {
		// Unreadable settings mean the default, which is that arousal counts — matching the
		// behaviour that has shipped since v0.18.0 rather than silently switching it off.
		return true;
	}
}

// --- where the current depth lives ---------------------------------------------------------
//
// HERE, not in session.ts, and that is a cycle-avoidance decision rather than a taste one.
// session.ts imports carry.ts and triggers.ts; both of those need to know how deep the
// subject is; so having them import session.ts back would close a loop — the exact trap
// timers.ts was created to avoid, and the same fix: put the shared state in a module that
// imports nothing but storage, and let the owner push into it.
//
// session.ts is still the authority. It resolves the roll and calls setCurrentDepth(); this
// module only remembers the answer so everyone else can ask without reaching for the session.
let depthNow = 0;

export function setCurrentDepth(depth: number): void {
	depthNow = depth;
}

export function clearCurrentDepth(): void {
	depthNow = 0;
}

/** How deep they are. One number since v1.60.0 (Part D): the second, "earned" depth went, and who may
 * use the effects it guarded is asked in lasting.ts. Zero outside a trance, which is the right
 * answer: every gated feature here needs one. */
export function currentDepth(): number {
	return depthNow;
}

/** One gated feature: the permission that must be granted, and how deep they must be. */
export interface DepthGate {
	key: keyof FeatureToggles;
	label: string;
	/** The default threshold, 0-99. Written as a tier's floor so the defaults still read as tiers. */
	depth: number;
}

/** Defaults, from the doc's Feature Depth Requirements table. Overrides live in storage and
 * only the differences are stored, so retuning these moves everyone who has not chosen —
 * the same principle as the decay rates and the trigger scope. */
export const DEPTH_GATES: DepthGate[] = [
	// Mood: noticing less is the shallowest thing hypnosis does.
	{ key: "suppressClothing", label: "Not noticing clothing changes", depth: 0 },
	{ key: "suppressBondage", label: "Not noticing bondage changes", depth: 0 },
	{ key: "suppressActivities", label: "Not noticing touches", depth: 0 },
	// Behavioural, session-only.
	{ key: "movementRestriction", label: "Movement Restriction", depth: 20 },
	{ key: "speechRestriction", label: "Speech Restriction", depth: 20 },
	{ key: "postureControl", label: "Posture Control", depth: 20 },
	{ key: "clothingRestriction", label: "Clothing Restriction", depth: 20 },
	{ key: "selfTouchControl", label: "Self-Touch Control", depth: 20 },
	{ key: "compelActivity", label: "Made to Act", depth: 20 },
	// Deeper, still session-only.
	{ key: "followControl", label: "Follow / Leash", depth: 40 },
	{ key: "stayControl", label: "Stay in the Room", depth: 40 },
	// Words in the subject's mouth, said to the room: past a behavioural block, so a tier deeper.
	{ key: "forcedSpeech", label: "Made to Speak", depth: 40 },
	{ key: "hearingControl", label: "Hearing", depth: 40 },
	{ key: "sightControl", label: "Sight", depth: 40 },
	{ key: "anonymousControl", label: "Anonymous", depth: 40 },
	{ key: "forgetControl", label: "Forgetting", depth: 40 },
	{ key: "undressControl", label: "Undressing", depth: 40 },
	{ key: "arousalControl", label: "Arousal & Orgasm", depth: 40 },
	// The lasting effects (lasting.ts): two outlive the session, one lies to the subject.
	{ key: "illusionControl", label: "Illusions", depth: 60 },
	{ key: "triggerControl", label: "Planting triggers", depth: 60 },
	{ key: "carryForward", label: "Suggestions that outlive the trance", depth: 60 },
];

export function gateFor(key: keyof FeatureToggles): DepthGate | undefined {
	return DEPTH_GATES.find((g) => g.key === key);
}

/** The depth this feature currently needs, 0-99 — the player's choice if they made one,
 * otherwise the default above. Numbers since v0.98.0; storage migrates the old tier names on load. */
export function requiredDepth(key: keyof FeatureToggles): number {
	// A preference we cannot read is a preference not set. Reading settings needs a logged-in
	// Player, and this is called from the help screen, which the pattern suite exercises with
	// no BC globals at all — `Player?.x` throws outright when Player was never declared, as
	// opposed to being undefined. Falling back to the default is both correct and what the
	// caller wants.
	try {
		const override = getDepthOverride(key);
		if (typeof override === "number") return clampGateDepth(override) ?? 0;
	} catch {
		/* not logged in, or no storage — use the default below */
	}
	return gateFor(key)?.depth ?? 0;
}

/** The tier the required depth falls in, for anything that talks in tiers. */
export function requiredTier(key: keyof FeatureToggles): DepthTier {
	return tierOf(requiredDepth(key));
}

/** Is this feature reachable at this depth? Depth only: for the lasting effects, whoever is giving
 * them must also be someone she chose (lastingRefusal in lasting.ts).
 *
 * Depth 0 with no session means nothing is reachable, which is the correct answer: every
 * gated feature here needs a trance. */
export function depthAllows(key: keyof FeatureToggles, depth: number = currentDepth()): boolean {
	if (!gateFor(key)) return true; // ungated feature — permission is the only check
	return depth >= requiredDepth(key);
}

// --- What a hypnotist's popup may show as landing (job4.md stage 4) -----------------------------
// The subject's client sends its own hypnotist, and only them, which suggestion permissions would
// land right now: granted and deep enough ("ok"), granted but too shallow ("deeper"). Everything else
// is not granted. It rides on the session-update the subject already sends (session.ts), so an older
// hypnotist build simply ignores the extra field. Rule 1: this is a HINT for greying the list; the
// subject's client still decides every line when it is spoken, by the same depthAllows above.
// Only these keys: what the popup's suggestions need, not every toggle (trance defaults and the like
// are nobody else's business). test/popup.mjs fails if a suggestion's permission is missing here.
export const SUGGESTION_GATE_KEYS: (keyof FeatureToggles)[] = [
	"postureControl",
	"movementRestriction",
	"followControl",
	"stayControl",
	"speechRestriction",
	"hearingControl",
	"sightControl",
	"anonymousControl",
	"forgetControl",
	"clothingRestriction",
	"undressControl",
	"illusionControl",
	"suppressClothing",
	"suppressBondage",
	"suppressActivities",
	"arousalControl",
	"selfTouchControl",
	"compelActivity",
];

/** `who` (v1.60.0): granted, but their hypnotist is not one of the people she lets use it. */
export type GateReport = { ok: string[]; deeper: string[]; who?: string[] };

/** `notTheirs` says which keys her hypnotist may not use however deep she is (lasting.ts). */
export function gateReport(features: FeatureToggles, notTheirs: (key: keyof FeatureToggles) => boolean = () => false): GateReport {
	const ok: string[] = [];
	const deeper: string[] = [];
	const who: string[] = [];
	for (const key of SUGGESTION_GATE_KEYS) {
		if (!features[key]) continue;
		if (notTheirs(key)) who.push(key);
		else if (depthAllows(key)) ok.push(key);
		else deeper.push(key);
	}
	return who.length ? { ok, deeper, who } : { ok, deeper };
}

/** Why a feature is out of reach, phrased for a log line or a hypnotist's panel. Null when
 * it is reachable. */
export function depthRefusal(key: keyof FeatureToggles, depth: number = currentDepth()): string | null {
	if (depthAllows(key, depth)) return null;
	return `needs ${depthLabel(requiredDepth(key))}, at ${depthLabel(Math.floor(depth))}`;
}
