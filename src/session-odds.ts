// The odds: the chance an induction lands, how deep, the chance of sinking deeper and of fighting back
// up, and /echs chance, which reports them. Split from session.ts (v1.57.0), words and numbers unchanged.
//
// It only works things out: it reads the session and her settings, rolls her dice for the depth, and
// changes nothing. session.ts makes the rolls that decide something and acts on them.
import { trustWith, experienceValue, rawExperience, getMaxAttempts, getSkillHonour, getDeepestTier } from "./storage";
import { accessFor, relationshipWith, describeRelationship } from "./trust";
import { fractionLandBonus, fractionFightPenalty } from "./fractionation";
import { countedDrugLevel } from "./drugs";
import { tierOf, DepthTier, tierMinimum, arousalCounts, chemicalFactor } from "./depth";
import { session, SessionChoice } from "./session-state";
import { TRUST_GIFT_FLOOR, trustGiftFloor, trustGiftSpent } from "./trust-gift";
import { describeStanceSettings } from "./session-answers";

// --- Tuning constants. All guesses, meant to be played with. -------------------------
/** Floor and ceiling on the induction chance, so neither outcome is ever certain. The
 * floor is what an actively resisting stranger still leaves open: 5% a try, about 10% over the usual
 * two. DW's settled call; meant to become a player setting. */
const RESISTANCE_FLOOR = 5;
export const CHANCE_CEILING = 95;
/** What the landing chance starts from (Part A, v1.56.0, job14.md). Fight has no start of its own: it is
 * Ignore's chance less FIGHT_BELOW_IGNORE and her experience, so it can never be the better one. */
const CHANCE_START = { agree: 65, ignore: 35 };
const FIGHT_BELOW_IGNORE = 30;
/** What her trust in them adds, from this trust up. A BC relationship counts as at least the trust
 * beside it in RELATION_TRUST. */
const TRUST_STEPS: [number, number][] = [[75, 55], [50, 35], [25, 15]];
const RELATION_TRUST: Record<string, number> = { friend: 25, lover: 50, owner: 75 };
/** What her own practice is worth, by inductions been through: added on Agree, taken off Fight. */
const EXPERIENCE_STEPS: [number, number][] = [[60, 20], [50, 15], [30, 10], [15, 5], [5, 3]];
/** The first step reached in a table ordered from the top down, or 0. */
const stepFor = (steps: [number, number][], value: number): number => steps.find(([from]) => value >= from)?.[1] ?? 0;
/** The most of a claimed skill a stranger is believed on the capped and floored rungs. Until
 * v0.97.0 this was also the cap on the arousal floor; arousal now adds a quarter of itself to
 * access instead (AROUSAL_ACCESS_WEIGHT). */
const STRANGER_CEILING = 30;
/** Arousal's share of access: a quarter of the BC meter, so +25 at the top (v0.97.0). */
const AROUSAL_ACCESS_WEIGHT = 0.25;
/** A group call (v1.52.0, DW 2026-12-11): a little harder to go along with, and fighting it is much
 * stronger. Off the one-on-one chance for the same answer. */
export const GROUP_OFFSET: Record<SessionChoice, number> = { agree: -5, ignore: -10, fight: -25 };

/** Depth a relationship guarantees on a successful, unfought induction.
 *
 * SETTLED 2026-08-31: "a lover always reaches arousal" cannot be said with a trust floor alone.
 * Since v0.97.0 half of it is also in the depth itself (DEPTH_RELATION_WEIGHT), fought or not.
 *
 * Fight forfeits the floor entirely, which is what keeps Fight worth choosing. */
const RELATION_DEPTH_FLOOR: Record<string, number> = {
	friend: 0,
	lover: 40, // Entranced — arousal, always
	owner: 60, // Deep — the illusion and triggers, always; Blank still has to be earned
};

// --- How deep a landed induction goes (v0.97.0, trust.md §12, DW 2026-09-27) ---------------
//
// DW: "Right now I think the Roll makes to much of a difference." Depth used to be `chance - roll`,
// spread evenly from 0 to the chance, so one roll decided both whether it landed and how deep. Now
// the roll only decides whether it lands; depth is worked out from trust, the relationship, skill,
// arousal and her stance, with a small 2d10 spread (-9 to +9, mostly within 4).
//
// Earned depth is the same sum and the SAME 2d10 without skill and arousal (rule 4), and never
// more than full. Her trust gift adds nothing here: it counts as Agree, and Agree's bonus is hers.
/** Her stance's part of the depth. Agree +20 is what lets long trust reach earned Deep without a
 * relationship (trust.md §11c); Fight -20 is the price of resisting and still going under. */
const STANCE_DEPTH: Record<SessionChoice, number> = { agree: 20, ignore: 0, fight: -20 };
const DEPTH_TRUST_WEIGHT = 0.5;
const DEPTH_RELATION_WEIGHT = 0.5;
const DEPTH_SKILL_WEIGHT = 0.2;
/** Up to +15 at a full meter. Full depth only. */
const DEPTH_AROUSAL_WEIGHT = 0.15;
/** The shallowest a landed induction leaves her (Part A, v1.56.0), so one that takes never slips away to
 * nothing. Full depth only: earned depth keeps the floors trust and the relationship give it. */
const LANDED_DEPTH_MIN: Record<SessionChoice, number> = { agree: 25, ignore: 15, fight: 5 };
/** Trust holds her at least half its value deep, unless she fights. */
const TRUST_DEPTH_FLOOR_WEIGHT = 0.5;
/** The deepest an induction lands. Deepening can still go further, to her ceiling. */
export const LANDED_DEPTH_MAX = 95;

// --- The RP reward -------------------------------------------------------------------
//
// The design doc has always asked for this — "hypnotist is rewarded for engaging during the
// induction window (messages sent, time invested, actual RP effort)" — and the roll formula
// has always had a slot for it. It was never built, which left the induction ACCELERATOR
// looking like the RP reward when it is nothing of the kind: that pays out for completing an
// induction, identically whether you roleplayed one or waited out the window in silence.
//
// This is the one that actually reads effort. Deliberately session-only, exactly like the
// arousal floor: it moves this roll and is then gone, so it can never be farmed into stored
// trust or into anything persistent.
//
// Until v0.97.0 it also made the trance deeper, since depth was `chance - roll`. Depth no longer
// comes from the roll (see STANCE_DEPTH), so roleplay now helps it land and nothing more.
/** Per line that counts. */
const RP_BONUS_PER_LINE = 5;
/** Ceiling: about what one step of trust is worth. */
const RP_BONUS_CAP = 15;

// --- Subject side: the roll ----------------------------------------------------------

/** Her arousal, 0-100, as one of the two inputs to chemicalLevel() below.
 *
 * Read off `Player.ArousalSettings.Progress` — OUR OWN arousal, on our own client. That's
 * both correct and convenient: it's the subject's lowered guard that matters, the roll
 * already runs here, and nothing has to be synced or trusted from anyone else.
 *
 * Verified against Activity.js: Progress is documented and clamped 0-100, and BC itself
 * treats arousal as active only when `Active` is "Hybrid" or "Automatic" (the check in its
 * own arousal handler). A player who turned the meter off gets no floor at all — their
 * setting, respected.
 *
 * IMPORTANT, per the doc: arousal is for SESSION-ONLY effects. It must never reach
 * persistent triggers or anything that writes lasting state. Its consumers are the landing
 * chance, full depth (never earned), deepening and surfacing — check this comment before
 * wiring it anywhere else.
 *
 * v0.97.0: the level itself, 0-100, rather than a floor capped at 30. Each consumer takes its
 * own share of it (trust.md §12). */
export function arousalLevel(): number {
	// The player's chemical scope decides whether arousal counts at all.
	if (!arousalCounts()) return 0;
	const settings = Player?.ArousalSettings;
	const active = settings?.Active === "Hybrid" || settings?.Active === "Automatic";
	if (!active) return 0;
	const progress = typeof settings?.Progress === "number" ? settings.Progress : 0;
	return Math.max(0, Math.min(100, progress));
}

/** The chemical half of every roll that arousal used to feed alone: arousal and crafted drugs
 * (drugs.ts, v0.101.0), each at the strength she set (v1.56.0: Off, Low, Medium, High). -40 to 140
 * at Medium, the default.
 *
 * The two ADD (DW, 2026-10-28, reversing the design doc's earlier max() rule): a relaxant boosts
 * whatever arousal is already doing, and a stimulant takes away from it, down to below zero when
 * there is no arousal to absorb it. The drug's own ±40 cap is what bounds the sum. Same consumers,
 * same session-only rule as arousal (rule 4): nothing here is ever stored. */
export function chemicalLevel(): number {
	return arousalLevel() * chemicalFactor("arousal") + countedDrugLevel() * chemicalFactor("drugs");
}

/** What her trust in this person adds to the landing chance: the best of the trust built, what the BC
 * relationship counts as, and a trust gift, as one step. */
function trustStep(memberId: number): number {
	const trust = Math.max(trustWith(memberId), RELATION_TRUST[relationshipWith(memberId)] ?? 0, trustGiftFloor(memberId));
	return stepFor(TRUST_STEPS, trust);
}

/** The two depth sums before the 2d10, and the floor under each. Exported for /echs chance and
 * the tests. */
export function depthBases(hypnotistId: number, choice: SessionChoice): { full: number; earned: number; floor: number; earnedFloor: number } {
	const trust = trustWith(hypnotistId);
	const relation = RELATION_DEPTH_FLOOR[relationshipWith(hypnotistId)] ?? 0;
	const earned = trust * DEPTH_TRUST_WEIGHT + relation * DEPTH_RELATION_WEIGHT + STANCE_DEPTH[choice];
	const full = earned + session.honouredSkill * DEPTH_SKILL_WEIGHT + chemicalLevel() * DEPTH_AROUSAL_WEIGHT;
	// Rounded: trust is rarely a whole number, and an unrounded floor became the depth itself
	// ("Depth 31.34328358208955", DW 2026-09-27, v0.97.1).
	const earnedFloor = choice === "fight" ? 0 : Math.round(Math.max(relation, trust * TRUST_DEPTH_FLOOR_WEIGHT));
	return { full, earned, floor: Math.max(earnedFloor, LANDED_DEPTH_MIN[choice]), earnedFloor };
}

/** 2d10 - 11: -9 to +9, piled up in the middle. */
function depthSpread(): number {
	const d10 = () => 1 + Math.floor(Math.random() * 10);
	return d10() + d10() - 11;
}

/** Where a landed induction puts her, full and earned, from ONE spread so earned never passes
 * full. */
export function resolveDepths(hypnotistId: number, choice: SessionChoice): { full: number; earned: number } {
	const b = depthBases(hypnotistId, choice);
	const spread = depthSpread();
	const at = (base: number, floor: number) => Math.min(LANDED_DEPTH_MAX, Math.max(floor, Math.round(base + spread)));
	const full = at(b.full, b.floor);
	return { full, earned: Math.max(0, Math.min(full, at(b.earned, b.earnedFloor))) };
}

/** What each point of honoured skill adds to the landing chance. Part A (v1.56.0) kept skill as it was
 * (DW 2026-12-15); the named levels of Part B replace it. */
const SKILL_WEIGHT = 0.35;

/** Hypnotist skill's part of the chance: the claim came in on the attempt, and honourSkill() on this
 * client decided how much of it to believe. Depth has its own share (DEPTH_SKILL_WEIGHT), full only. */
function skillBonus(): number {
	return Math.max(0, session.honouredSkill) * SKILL_WEIGHT;
}

/** How much of a claimed 0-100 skill a rung lets through. The subject's client runs this on
 * every attempt; the far side never learns the answer. See declared-skill-proposal.md §1.
 *   ignore  — none, ever
 *   trusted — in proportion to how well she already knows him (relationship trust)
 *   capped  — anyone, but no further than the stranger ceiling
 *   floored — the larger of those two: full weight once she knows him, the stranger ceiling
 *             as a floor under it before she does. THE DEFAULT since v0.75.0; the reasoning,
 *             and why it can never lower a chance, is on DEFAULT_SKILL_HONOUR in storage.ts
 *   full    — whole (the CNC rung; not offered by the settings cycle yet)
 *
 * Every rung returns a value in 0..claimed, and never a negative one, so an unskilled or
 * barely-skilled hypnotist can only ever be worth zero here — never a penalty. The roll adds
 * this term (`skill.additive`), so zero in means the formula is byte-identical to a build with
 * no ladder at all. That is DW's second requirement, held by construction rather than by a
 * clamp further down. */
export function honourSkill(rung: string, claimed: number, trust: number): number {
	const v = Math.max(0, Math.min(100, claimed));
	const byTrust = (v * Math.max(0, Math.min(100, trust))) / 100;
	switch (rung) {
		case "trusted": return byTrust;
		case "capped": return Math.min(v, STRANGER_CEILING);
		case "floored": return Math.max(byTrust, Math.min(v, STRANGER_CEILING));
		case "full": return v;
		default: return 0; // "ignore", and any unknown rung, honour nothing
	}
}

/** The private clause appended to the induction prompt — a read on HER OWN instinct, never a
 * claim about him, and never a number (§3, the joined decision A3/A3a). Reads the HONOURED
 * value, so two subjects meeting the same hypnotist see him differently — incoherent as a fact
 * about him, exactly right as a fact about her. Null below 20: she has no read on this person.
 *
 * Placeholder prose — the register is settled (her instinct, behavioural, never evaluative),
 * the exact words are cosmetic and open (§3, §10 B1). Gender-neutral: the hypnotist's pronouns
 * are not ours to assume. */
export function skillDescriptor(honoured: number): string | null {
	if (honoured < 20) return null;
	if (honoured < 50) return "Something about the way they say your name makes you want to listen.";
	if (honoured < 80) return "Something in their voice puts you faintly off balance, and you are not sure why.";
	return "Something in how they speak to you makes you want to sit down before they ask.";
}

/** The chance this attempt lands, 5 to 95. Read the number literally: 35 means a 35% chance.
 *
 * Part A (v1.56.0, job14.md, DW 2026-12-14). A start for her answer, plus her trust in them, her
 * arousal and drugs, their roleplay and their skill. Her own practice helps on Agree and resists on
 * Fight. Easier for strangers than before, and about the same for people who know each other.
 *
 * FIGHTING MUST NEVER GIVE THE HYPNOTIST A BETTER CHANCE THAN NOT FIGHTING (DW 2026-09-10). Held by
 * construction now: Fight is worked out from Ignore's capped chance, less 30, so it tops out at 65.
 * `test/odds.mjs` sweeps it. `skill` is the tests' way to try the whole skill range. */
export function inductionChance(hypnotistId: number, choice: SessionChoice, skill: number = skillBonus()): number {
	const added = trustStep(hypnotistId) + chemicalLevel() * AROUSAL_ACCESS_WEIGHT + rpBonusFor(hypnotistId) + skill;
	const experience = stepFor(EXPERIENCE_STEPS, rawExperience());
	const ignore = Math.min(CHANCE_CEILING, CHANCE_START.ignore + added);
	const oneOnOne =
		choice === "agree" ? CHANCE_START.agree + added + experience : choice === "fight" ? ignore - FIGHT_BELOW_IGNORE - experience : ignore;
	const group = session.groupCall && session.hypnotistId === hypnotistId ? GROUP_OFFSET[choice] : 0;
	return Math.max(RESISTANCE_FLOOR, Math.min(CHANCE_CEILING, oneOnOne + group));
}

/** What the roleplay in this induction window is currently worth, 0-15.
 *
 * Zero for anyone who is not the hypnotist of the live attempt, so the `/echs chance`
 * diagnostic reports a clean number for people you are not mid-induction with. */
export function rpBonusFor(hypnotistId: number): number {
	if (hypnotistId !== session.hypnotistId) return 0;
	return Math.min(session.rpLines * RP_BONUS_PER_LINE, RP_BONUS_CAP);
}

/** What the roll would be against this person right now, for each choice. The single most
 * useful thing to see while tuning: it exposes the inputs and the resulting chance without
 * needing to run an induction and infer them from the outcome. */
export function describeChances(memberId: number): string[] {
	const trust = trustWith(memberId);
	const arousal = arousalLevel();
	const drug = countedDrugLevel();
	const chemical = chemicalLevel();
	const exp = experienceValue();
	const perSession = (c: number) => 100 * (1 - Math.pow(1 - c / 100, getMaxAttempts()));
	/** Where a landing would put her, lowest to highest spread, full and earned. */
	const landsAt = (choice: SessionChoice): string => {
		const b = depthBases(memberId, choice);
		const at = (base: number, spread: number, floor: number) => Math.min(LANDED_DEPTH_MAX, Math.max(floor, Math.round(base + spread)));
		const lo = at(b.full, -9, b.floor), hi = at(b.full, 9, b.floor);
		const elo = Math.min(lo, at(b.earned, -9, b.earnedFloor)), ehi = Math.min(hi, at(b.earned, 9, b.earnedFloor));
		return `lands ${lo}–${hi} (earned ${Math.max(0, elo)}–${Math.max(0, ehi)})`;
	};
	return [
		`vs [${memberId}] — trust ${trust.toFixed(1)}, arousal ${arousal.toFixed(0)}, drugs ${drug.toFixed(0)} ` +
			`(chemical ${chemical.toFixed(0)}: ${chemical >= 0 ? "+" : ""}${(chemical * AROUSAL_ACCESS_WEIGHT).toFixed(1)}) ` +
			`→ trust adds +${trustStep(memberId)}, experience ${exp.toFixed(1)} (±${stepFor(EXPERIENCE_STEPS, rawExperience())})`,
		`  ${describeRelationship(memberId)}`,
		...(session.phase === "Hypnotized" && session.hypnotistId === memberId
			? (() => {
					const stance = session.choice ?? "ignore";
					const ceiling = ceilingDepth();
					const room = ceiling != null && session.depth < ceiling;
					const [, lo, hi] = deepenStep(session.depth);
					const bonus = deepenBonus(memberId);
					return [
						`  deepening now (you are ${stance === "fight" ? "fighting" : stance === "agree" ? "going along" : "neither helping nor resisting"}): ` +
							(room
								? `${deepenChance(memberId).toFixed(0)}%, ${lo + bonus}–${hi + bonus} deeper if it takes`
								: "you are as deep as you let yourself go"),
						...(stance === "fight"
							? [
									`  fighting back up: ${surfaceChance(memberId).toFixed(0)}%, ${surfaceDrop(session.depth).join("–")} up if you win` +
										(session.depth <= surfaceDrop(session.depth)[1] ? " (that could wake you)" : ""),
								]
							: []),
					];
				})()
			: []),
		...describeStanceSettings(memberId),
		...(trustGiftFloor(memberId) > 0
			? [`  your trust, given: counts as at least ${TRUST_GIFT_FLOOR} for ${trustGiftSpent(memberId) ? "this induction" : "their next induction"}`]
			: []),
		// Skill only shows when this client honoured some — zero outside an attempt, zero on
		// rung Ignore, zero for a stranger on rung Trusted. It is the HONOURED value, the same
		// one the descriptor reads, not the claim.
		...(session.honouredSkill > 0
			? [`  honoured skill +${(skillBonus()).toFixed(1)} (they read as ${session.honouredSkill.toFixed(0)}/100 to you)`]
			// Skill is zero here for three different reasons, and saying nothing makes all three
			// look like "skill does nothing". The common one is simply that no attempt is in
			// flight: the claim rides IN on the attempt, so until someone actually tries, this
			// client has no number to honour and the odds below genuinely exclude it. The note
			// only fires when idle, so it never contradicts a live Ignore-rung zero.
			: session.phase === "Idle"
				? getSkillHonour() === "ignore"
					? ["  skill: ignored by your setting — it never counts against you"]
					: ["  skill: not counted until someone attempts (your client learns their claim from the attempt itself)"]
				: []),
		// Only worth a line when there is one, since it is zero outside an induction window —
		// but silence about a live bonus would make the percentages below look wrong.
		...(rpBonusFor(memberId) > 0
			? [`  roleplay bonus +${rpBonusFor(memberId)} (${session.rpLines} line(s) this window)`]
			: []),
		...(["agree", "ignore", "fight"] as SessionChoice[]).map((choice) => {
			const c = inductionChance(memberId, choice);
			return `  ${choice.padEnd(6)} ${c.toFixed(1)}% per attempt, ${perSession(c).toFixed(0)}% across ${getMaxAttempts()}; ${landsAt(choice)}`;
		}),
	];
}

/** Where a fractionation cycle lands her (v1.42.0): a little deeper, never past her "sink deeper"
 * limit, and never shallower than she would have landed anyway. Full depth only. */
export function fractionLanding(full: number, cycle: number): number {
	const bonus = fractionLandBonus(cycle);
	const ceiling = ceilingDepth();
	if (!bonus || ceiling == null) return full;
	return Math.max(full, Math.min(LANDED_DEPTH_MAX, ceiling, full + bonus));
}

// --- Sinking deeper and fighting back up -----------------------------------------------

export const TIER_ORDER: DepthTier[] = ["drifting", "yielding", "entranced", "deep", "blank"];

// --- The v0.97.0 overhaul of deepening and fighting (trust.md §12, DW 2026-09-27) ---------------
//
// The chance: 40 + her trust in them x0.3 + their skill x0.25 + arousal x0.15 + her stance (Agree
// +20, Fight -25) + time under + her experience x0.15 when she goes along, less a third of how deep
// she already is. A hit takes her 15-25 deeper below 40, 10-15 at 40-69 and 5-10 from 70, and 5
// more if she trusts them past 60 (DW: "diminishing returns near maximum"). No half steps now, in
// either direction: DW, "Do we still need half steps or can the random rolls cover that", and the
// base went from 30 to 40 to keep the pace.
//
// "Trust" here is accessFor(): what she has built with them, with the relationship's floor under it.
const DEEPEN_BASE = 40;
const DEEPEN_TRUST_WEIGHT = 0.3;
const DEEPEN_SKILL_WEIGHT = 0.25;
const DEEPEN_AROUSAL_WEIGHT = 0.15;
const DEEPEN_EXPERIENCE_WEIGHT = 0.15;
const DEEPEN_DEPTH_WEIGHT = 0.3;
const STANCE_DEEPEN: Record<SessionChoice, number> = { agree: 20, ignore: 0, fight: -25 };
/** [below this depth, least, most] for a hit. */
const DEEPEN_STEPS: [number, number, number][] = [
	[40, 15, 25],
	[70, 10, 15],
	[Infinity, 5, 10],
];
const DEEPEN_TRUST_SYNERGY_AT = 60;
const DEEPEN_TRUST_SYNERGY = 5;
const DEEPEN_TIME_PER_MINUTE = 2;
const DEEPEN_TIME_MAX = 20;
const DEEPEN_MIN = 10;
const DEEPEN_MAX = 95;

/** The chance a deepening succeeds right now, 10-95, or 100 on her spent trust gift. Exported for
 * the tests and for /echs chance. */
export function deepenChance(hypnotistId: number): number {
	if (trustGiftFloor(hypnotistId) > 0 && trustGiftSpent(hypnotistId)) return 100;
	const minutes = session.hypnotizedAt ? (Date.now() - session.hypnotizedAt) / 60_000 : 0;
	const stance = session.choice ?? "ignore";
	const raw =
		DEEPEN_BASE +
		accessFor(hypnotistId, "session") * DEEPEN_TRUST_WEIGHT +
		session.honouredSkill * DEEPEN_SKILL_WEIGHT +
		chemicalLevel() * DEEPEN_AROUSAL_WEIGHT +
		STANCE_DEEPEN[stance] +
		Math.min(DEEPEN_TIME_MAX, Math.floor(minutes) * DEEPEN_TIME_PER_MINUTE) +
		(stance === "agree" ? experienceValue() * DEEPEN_EXPERIENCE_WEIGHT : 0) -
		session.depth * DEEPEN_DEPTH_WEIGHT;
	return Math.max(DEEPEN_MIN, Math.min(DEEPEN_MAX, raw));
}

/** What a hit adds on top of its step when she trusts them this far. */
export function deepenBonus(hypnotistId: number): number {
	return accessFor(hypnotistId, "session") > DEEPEN_TRUST_SYNERGY_AT ? DEEPEN_TRUST_SYNERGY : 0;
}

/** The step band a hit uses at this depth. Exported for /echs chance. */
export function deepenStep(depth: number): [number, number, number] {
	return DEEPEN_STEPS.find(([below]) => depth < below) ?? DEEPEN_STEPS[DEEPEN_STEPS.length - 1];
}

// Fighting back up. Likelier the shallower she is and the more practised she is at it; less likely
// the more skilled the hypnotist, the more she trusts them, and the more aroused she is. DW chose the
// softened bases (55/40/28/18/10) so a fighting sub still stands a chance at Deep, and a middle band
// for 40-59 so there is no cliff at 40. It rolls when a deepening misses while she fights, or when
// she types /echs fight mid-trance; at most once a minute either way.
const SURFACE_BASE: Record<DepthTier, number> = { drifting: 55, yielding: 40, entranced: 28, deep: 18, blank: 10 };
const SURFACE_EXPERIENCE_WEIGHT = 0.35;
const SURFACE_SKILL_WEIGHT = 0.25;
const SURFACE_TRUST_WEIGHT = 0.15;
const SURFACE_AROUSAL_WEIGHT = 0.2;
const SURFACE_MIN = 3;
const SURFACE_MAX = 75;
/** [below this depth, least, most] she comes up on a win. */
const SURFACE_DROPS: [number, number, number][] = [
	[40, 20, 30],
	[60, 10, 15],
	[Infinity, 5, 10],
];

/** Her chance, fighting, of coming up. */
export function surfaceChance(hypnotistId: number): number {
	const raw =
		SURFACE_BASE[tierOf(session.depth)] +
		experienceValue() * SURFACE_EXPERIENCE_WEIGHT -
		session.honouredSkill * SURFACE_SKILL_WEIGHT -
		accessFor(hypnotistId, "session") * SURFACE_TRUST_WEIGHT -
		chemicalLevel() * SURFACE_AROUSAL_WEIGHT -
		fractionFightPenalty();
	return Math.max(SURFACE_MIN, Math.min(SURFACE_MAX, raw));
}

/** How far a win brings her up from this depth, [least, most]. Exported for /echs chance. */
export function surfaceDrop(depth: number): [number, number] {
	const [, lo, hi] = SURFACE_DROPS.find(([below]) => depth < below) ?? SURFACE_DROPS[SURFACE_DROPS.length - 1];
	return [lo, hi];
}

/** The deepest depth her "deepest I go" setting allows: the last point inside that tier. Null when
 * it is "Never deeper", which has no ceiling to reach. */
export function ceilingDepth(): number | null {
	const key = getDeepestTier();
	if (key === "never") return null;
	const next = TIER_ORDER[TIER_ORDER.indexOf(key as DepthTier) + 1];
	return next ? tierMinimum(next) - 1 : 100;
}
