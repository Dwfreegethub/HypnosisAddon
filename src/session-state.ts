// The subject's side of a session: what it holds, and the one copy of it. Split from session.ts
// (v1.57.0) so the odds can read it without importing the state machine. A leaf: no imports.
//
// ONLY session.ts changes it. Everything else here reads (session-odds.ts, session-answers.ts,
// trust-gift.ts); test/session-split.mjs holds them to that.

export type SessionPhase =
	| "Idle"
	| "AttemptMade" // prompt shown to subject, waiting on their answer
	| "InductionInProgress" // answered; RP window running before the roll
	| "AttemptFailed" // roll missed; hypnotist may Continue Trying
	| "Hypnotized"
	| "CooldownRequired";

export type SessionChoice = "agree" | "ignore" | "fight";

export interface SubjectSession {
	phase: SessionPhase;
	hypnotistId: number | null;
	/** Never transmitted. The whole point of the private prompt. */
	choice: SessionChoice | null;
	attempts: number;
	/** Score of the last failed roll, drives the vague progress band. */
	progress: number;
	/** Set when an induction lands, and moved since by deepening, fighting back up and waking gently
	 * (moveTo). */
	depth: number;
	/** The same roll, resolved WITHOUT the chemical contribution.
	 *
	 * Two numbers rather than one because the structural rule — drugs and arousal may never
	 * write anything permanent nor reach a feature that lies to the subject — is about where
	 * the depth came from, not how much of it there is. A single number cannot carry that:
	 * if arousal feeds depth and depth gates everything, an aroused stranger reaches
	 * persistent triggers by construction. Never higher than `depth`. */
	depthEarned: number;
	cooldownUntil: number;
	hypnotizedAt: number;
	/** In-session deepening (v0.95.0): when the last deepening was tried, and whether a suggestion
	 * from the hypnotist has landed since. DW: 60 seconds AND at least one command between them. */
	lastDeepenAt: number;
	landedSinceDeepen: boolean;
	/** When she last struggled, fighting (v0.97.0): at most one struggle roll a minute, whether a
	 * missed deepening or her own /echs fight set it off. */
	lastStruggleAt: number;
	/** Who the pending prompt names, and when it lapses. Held here rather than in the
	 * prompt box so the on-screen panel and the chat fallback read one source of truth —
	 * the box is a second way to answer the same prompt, not a second prompt. */
	promptName: string;
	promptExpiresAt: number;
	/** Lines the hypnotist actually roleplayed during the induction window. Counted, not
	 * scored — see noteInductionLine. Never leaves this client and never reaches storage. */
	rpLines: number;
	/** The last line counted, so the same one pasted repeatedly cannot farm the bonus. */
	lastRpLine: string;
	/** When the running induction window ends, so the hypnotist's countdown starts from what is
	 * really left (her induction time, v1.6.0) rather than from a fixed minute. */
	windowEndsAt: number;
	/** This induction is toy mode's (v1.6.0): it runs the same window, then lands with no roll. */
	toy: boolean;
	/** The fractionation cycle this attempt would be (v1.42.0, fractionation.ts), 0 for none. Read
	 * when its window opens. */
	fraction: number;
	/** The hypnotist's skill AS THIS SUBJECT'S CLIENT CHOSE TO HONOUR IT — claimed value run
	 * through the honour rung, 0-100, fixed when the attempt arrives. Zero means "no read on
	 * them" (rung Ignore, or a stranger on rung Trusted). Drives the roll and the prompt
	 * descriptor; never transmitted, never shown as a number. */
	honouredSkill: number;
	/** Trigger discovery (v1.30.0, discovery.ts): when this hypnotist last probed her, whether a probe
	 * has turned anything up yet, and how many probes have run since it did. A new session starts
	 * fresh, which is the point: searching her costs this trance, not the next one. */
	lastProbeAt: number;
	probeFound: boolean;
	probesSinceFind: number;
	/** Her triggers whose word a probe let slip to this hypnotist in this trance (discovery.ts ids):
	 * removing or taking one of those is a little likelier (v1.31.0). */
	revealedIds: string[];
	/** When this hypnotist last tried to remove or take one of someone else's triggers (v1.31.0). */
	lastClaimAt: number;
	/** Who else her hypnotist has opened her to this trance (v1.32.0, others.ts): everyone in the
	 * room, or these people. Suggestions only; it ends with the trance. */
	openToEveryone: boolean;
	openTo: number[];
	/** Shut out by name while she is open to everyone ("Rei no longer commands you"). */
	openExcept: number[];
	/** Her hypnotist has offered her to someone (v1.33.0, others.ts): who, and when. They have
	 * HAND_OFFER_MS to accept; until then nothing changes. */
	handOffer: { to: number; at: number } | null;
	/** This induction is a GROUP call (v1.52.0, job9.md): everyone in the room at once. Group odds, and
	 * a miss uses up nothing and has no retry. */
	groupCall: boolean;
	/** She went under in her hypnotist's group (v1.52.0). Ends with the trance. */
	inGroup: boolean;
	/** What the group answers to (v1.53.0), "" while it has no name and "everyone" reaches it. */
	groupName: string;
}

function freshSession(): SubjectSession {
	return {
		phase: "Idle",
		hypnotistId: null,
		choice: null,
		attempts: 0,
		progress: 0,
		depth: 0,
		depthEarned: 0,
		cooldownUntil: 0,
		hypnotizedAt: 0,
		lastDeepenAt: 0,
		landedSinceDeepen: true,
		lastStruggleAt: 0,
		promptName: "",
		promptExpiresAt: 0,
		rpLines: 0,
		lastRpLine: "",
		windowEndsAt: 0,
		toy: false,
		fraction: 0,
		honouredSkill: 0,
		lastProbeAt: 0,
		probeFound: false,
		probesSinceFind: 0,
		revealedIds: [],
		lastClaimAt: 0,
		openToEveryone: false,
		openTo: [],
		openExcept: [],
		handOffer: null,
		groupCall: false,
		inGroup: false,
		groupName: "",
	};
}

export let session: SubjectSession = freshSession();

/** A new session in place of the old one, which ends that encounter for good: the trust gift knows
 * its own by which object this is. */
export function newSession(): void {
	session = freshSession();
}
