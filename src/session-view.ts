// The hypnotist's side of a session: what each subject's client last reported, the lines that report
// puts in the hypnotist's chat, and the requests sent back. Split from session.ts (v1.57.0).
//
// A view, never the truth (rule 1): the subject's client decides everything, in session.ts. Nothing
// here may read session-state.ts, which is about US as the subject.
import { log } from "./log";
import { hypnotistGagged, announceGaggedTry, GAGGED_REPLY } from "./gagged";
import { displayNameOf, memberInRoom, roomName } from "./names";
import { tellPlayer } from "./notify";
import { hypnotistMissFlavor, hypnotistExpiryFlavor } from "./flavor";
import { sendHiddenMessage, registerHiddenHandler } from "./messaging";
import { DEFAULT_MAX_ATTEMPTS, skillValue, addSkill } from "./storage";
import type { GateReport } from "./depth";
import type { SessionPhase } from "./session-state";
import { readOnNow } from "./on-now";

/** Skill the local player earns as a hypnotist, per roll and per success. Deliberately the same
 * numbers as the subject's own experience pool (ATTEMPT_EXPERIENCE / INDUCTION_EXPERIENCE in
 * trust.ts): practice is one skill whichever chair you are in. */
const SKILL_ATTEMPT_CREDIT = 0.25;
const SKILL_SUCCESS_CREDIT = 1;

// --- Hypnotist side: the replica -----------------------------------------------------

export interface SessionView {
	phase: SessionPhase;
	attempts: number;
	maxAttempts: number;
	progressBand: string | null;
	depthBand: string | null;
	cooldownRemaining: number;
	windowRemaining: number;
	refusedReason: string | null;
	/** What the subject says would land right now (depth.ts gateReport), for greying the popup.
	 * Null from an older subject, or when not under: then nothing is greyed. A hint only (rule 1). */
	gates: GateReport | null;
	/** What is on them now (v1.96.0, on-now.ts): ids, or null from an older ECHS. */
	onNow?: string[] | null;
	/** Local receipt time, so countdowns tick without trusting the other client's clock. */
	receivedAt: number;
}

const views = new Map<number, SessionView>();
/** The last view each subject sent, kept when querySession() drops the one on show (v1.55.2). What
 * is NEW in an update is judged against this: judged against `views`, every reopening of the panel
 * looked like a fresh success, paid hypnotist skill again and repeated the miss line. */
const lastReported = new Map<number, SessionView>();

/** The subject's gate report, checked: it comes from another client, so anything malformed is
 * treated as no report (nothing greyed) rather than trusted. Strings only, at most a few dozen. */
function readGates(raw: any): GateReport | null {
	const list = (v: any): string[] | null =>
		Array.isArray(v) && v.length <= 64 && v.every((x) => typeof x === "string" && x.length <= 40) ? v : null;
	if (!raw || typeof raw !== "object") return null;
	const ok = list(raw.ok);
	const deeper = list(raw.deeper);
	// Absent from a subject older than v1.60.0, and when it holds nobody back.
	const who = list(raw.who);
	return ok && deeper ? { ok, deeper, ...(who ? { who } : {}) } : null;
}

export function getSessionView(memberNumber: number): SessionView | undefined {
	return views.get(memberNumber);
}

/** Remaining ms on a countdown the subject reported, adjusted for time since it arrived. */
export function countdownRemaining(view: SessionView, field: "cooldownRemaining" | "windowRemaining"): number {
	return Math.max(0, view[field] - (Date.now() - view.receivedAt));
}

/** Tell the hypnotist, in their own chat log, that an attempt of theirs just missed.
 *
 * The problem this solves: a miss was reported ONLY through the subject's Information Sheet
 * panel — the "Continue Trying (1/2)" button and its band. With that panel closed, which is
 * most of the time, an attempt produced no output anywhere on the hypnotist's screen, and a
 * userscript that produces nothing is indistinguishable from one that is broken. DW,
 * 2026-09-17: make it clear the add-on worked and the induction didn't. Rule 5, one screen
 * removed from where that rule is usually applied.
 *
 * Fires on the TRANSITION only. `pushUpdate` re-sends the same phase for several reasons —
 * a re-query, a permission change, a refusal aimed at us — so keying on the phase alone
 * would repeat the line every time one arrived. `prev` is the view this handler is about to
 * replace, which makes "did it just become a miss" answerable without any new state.
 *
 * A refusal is never a miss. `refuse()` carries our real phase when we are the hypnotist, so
 * a refusal arriving while already in AttemptFailed would otherwise read as a fresh failed
 * roll; `refusedReason` is what separates "your attempt missed" from "they said no".
 *
 * What it does NOT say: the band, the number, or the subject's choice. The band stays on the
 * panel where it already lives. The attempt count is structural rather than flavour, and it
 * is the half that actually answers "did the add-on do anything" — so it is spelled out
 * plainly here rather than left to the prose. */
function reportMissToHypnotist(sender: number, message: Record<string, any>, prev?: SessionView): void {
	if (message.refusedReason) return;
	const phase = message.phase as SessionPhase;
	if (phase !== "AttemptFailed" && phase !== "CooldownRequired") return;
	if (prev?.phase === phase) return;
	// A cooldown we are seeing for the first time because we just walked up to someone who
	// was already in one is not an attempt of ours. Only a spent attempt carries a count.
	const attempts = Number(message.attempts ?? 0);
	if (phase === "CooldownRequired" && attempts <= 0) return;

	const name = roomName(sender);
	const max = Number(message.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
	const flavour = hypnotistMissFlavor(name);
	if (phase === "CooldownRequired") {
		tellPlayer(`${flavour} That was attempt ${attempts} of ${max} — they are out of reach for a while now.`);
	} else {
		tellPlayer(`${flavour} Attempt ${attempts} of ${max}. You can try again.`);
	}
}

/** Tell the hypnotist, in their own chat log, that the subject's client turned their request down.
 *
 * DW, 2026-09-27: "/echs induce is not recognizing when Missy is already in session or in a
 * cooldown period." It was: her client refused ("Already under.", "Not yet — try again later.")
 * and the refusal reached only the Information Sheet panel. The command had already said
 * "Attempting an induction on Missy", so with the panel closed the request looked like it had
 * gone through and then nothing happened. Rule 5.
 *
 * Every refusal answers something this hypnotist sent (an attempt, a retry, a test trance), so each
 * one is said. The empty reason is a status query's "nothing running with you", not a refusal. */
function reportRefusalToHypnotist(sender: number, message: Record<string, any>): void {
	const reason = typeof message.refusedReason === "string" ? message.refusedReason.trim() : "";
	if (!reason) return;
	const minutes = Math.ceil(Number(message.cooldownRemaining ?? 0) / 60_000);
	const wait = /^Not yet/.test(reason) && minutes > 0 ? ` (about ${minutes} more minute${minutes === 1 ? "" : "s"})` : "";
	// Lower case after the colon (v1.16.39, review F9: "right now: They aren't open to hypnosis.").
	const said = reason.charAt(0).toLowerCase() + reason.slice(1);
	tellPlayer(`${roomName(sender)} can't be hypnotized right now: ${said}${wait}`);
}

/** Tell the hypnotist, in their own chat log, that a trance of theirs ran out on its own.
 *
 * Same hole reportMissToHypnotist closes, at the other end of the session: the timeout was
 * visible to them only as the subject's panel flipping back to idle, and with the panel closed
 * a trance simply stopped. Keyed on the `ended` marker rather than on a Hypnotized-to-Idle
 * transition, because every ending makes that transition and most of them are not ours to
 * narrate — a self-wake is the subject's, and the safeword already says itself.
 *
 * Fires once: the subject's client sets the marker only on the update that ends the trance,
 * and every later update (a re-query, a refusal) carries none. A refusal never counts. */
function reportExpiryToHypnotist(sender: number, message: Record<string, any>): void {
	if (message.refusedReason) return;
	if (message.ended !== "timeout" || message.phase !== "Idle") return;
	const name = roomName(sender);
	// No number: this runs on the hypnotist's client, and the length is set by the subject's lock.
	tellPlayer(`${hypnotistExpiryFlavor(name)} The trance has run its course and ended.`);
}

// Practice only for people we really reached for (v1.95.2, security, DW 2026-12-20): a subject's client reports its
// attempt count, and it can say anything. One fake report gave +250001. Each reach (an attempt, a retry, a group
// call) opens a window; inside it a report may credit one roll at a time, and one "went under" for the reach.
const REACH_MS = 15 * 60_000;
const reachedFor = new Map<number, { at: number; under: boolean }>();
/** We sent them an attempt or a group call (fresh), or a retry after a miss (the same reach, whose "went under"
 * stays spent). */
export function noteReachedFor(memberNumber: number, fresh = true, now: number = Date.now()): void {
	const was = reachedFor.get(memberNumber);
	reachedFor.set(memberNumber, { at: now, under: !fresh && !!was && now - was.at < REACH_MS && was.under });
}
function reachOpen(memberNumber: number, now: number = Date.now()): { at: number; under: boolean } | null {
	const r = reachedFor.get(memberNumber);
	return r && now - r.at < REACH_MS ? r : null;
}

export function requestAttempt(memberNumber: number): void {
	noteReachedFor(memberNumber);
	// Name travels with the request so the subject's prompt can say who it is without
	// depending on them having that character loaded and resolvable at that moment.
	// The derived skill value rides along — how much the far side believes it is THEIR setting.
	// Declared and visible, not verified: he can edit his own number, which is why the subject
	// is shown a read on it before she answers and why her rung decides whether it counts at all.
	sendHiddenMessage(
		{ type: "session-attempt", hypnotistName: displayNameOf(Player) || "Someone", skill: skillValue() },
		memberNumber,
	);
	log(`sent session-attempt to ${memberNumber} (skill ${skillValue().toFixed(1)})`);
}

export function requestContinue(memberNumber: number): void {
	noteReachedFor(memberNumber, false);
	sendHiddenMessage({ type: "session-continue" }, memberNumber);
	log(`sent session-continue to ${memberNumber}`);
}

/** Who `/echs retry` means: the last person reached for, by the command or the panel's button. Not
 * saved: a convenience for the next thirty seconds, not state. */
let lastInduced: { id: number; name: string } | null = null;

export function lastInducedPerson(): { id: number; name: string } | null {
	return lastInduced;
}

/** Start or resume an induction against someone, picking the right message for where they
 * already are. A fresh attempt is `session-attempt`; one that follows a miss is
 * `session-continue`, and sending the wrong one desyncs the two sides.
 *
 * Exists so the panel button and the chat command cannot disagree about that. Both route
 * here; neither picks the message itself.
 *
 * Reads our LOCAL view of them, which may be stale or absent — an attempt is the safe
 * default, since the subject's client re-checks its own phase and refuses anything that does
 * not fit. Being wrong here costs a refusal, never a bypass. */
export function requestInduction(memberNumber: number): boolean {
	// Gagged (v1.95.9): nothing is sent, and the room sees the try (gagged.ts).
	if (hypnotistGagged()) {
		announceGaggedTry(roomName(memberNumber) || null);
		tellPlayer(GAGGED_REPLY);
		return false;
	}
	lastInduced = { id: memberNumber, name: roomName(memberNumber) };
	if (views.get(memberNumber)?.phase === "AttemptFailed") requestContinue(memberNumber);
	else requestAttempt(memberNumber);
	return true;
}

/** Someone is hypnotizing us while we are still inducing someone else (v1.16.6, DW 2026-11-22: "If
 * the hypnotist is still in the process of hypnotizing someone and a hypno request comes in for
 * them the 1st person should fail"). Every induction we have under way, by our view of it, is
 * ended on the subject's side with the wake message we already send, flagged so it can only end an
 * induction and never a trance (a stale view must not wake someone already under; DW: an existing
 * trance carries on). Only a request we take up counts, so a refused one (hypnosis off, away,
 * already under) changes nothing. */
export function dropOwnInductions(byName: string): void {
	for (const [member, view] of views) {
		if (view.phase !== "AttemptMade" && view.phase !== "InductionInProgress") continue;
		sendHiddenMessage({ type: "session-wake", inductionOnly: true }, member);
		tellPlayer(`${byName} is reaching for you, so your induction on ${roomName(member)} ends.`);
		log(`dropped our induction on ${member}: being hypnotized by ${byName}`);
	}
}

/** Who we have under right now, by our view of them, and still in the room: what the popup's
 * safeword button releases when we are the hypnotist (v1.51.0). */
export function subjectsUnderUs(): number[] {
	const out: number[] = [];
	for (const [member, view] of views) if (view.phase === "Hypnotized" && memberInRoom(member) !== false) out.push(member);
	return out;
}

/** Use the safeword for them (v1.51.0). */
export function requestSafewordFor(memberNumber: number): void {
	sendHiddenMessage({ type: "session-safeword" }, memberNumber);
	log(`sent session-safeword to ${memberNumber}`);
}

export function requestWake(memberNumber: number): void {
	sendHiddenMessage({ type: "session-wake" }, memberNumber);
	log(`sent session-wake to ${memberNumber}`);
}

export function querySession(memberNumber: number): void {
	views.delete(memberNumber);
	sendHiddenMessage({ type: "session-query" }, memberNumber);
}

/** Listen for what the subjects report. */
export function installSessionView(): void {
	registerHiddenHandler("session-update", (sender, message) => {
		// Practice accrues on the HYPNOTIST's client, read off what the subject reports rather
		// than guessed locally — only the hypnotist receives these, so only they credit. Mirrors
		// the subject's own experience (ATTEMPT_EXPERIENCE 0.25 / INDUCTION_EXPERIENCE 1): every
		// roll is +0.25, a success is +1 more. A refusal carries attempts=0 and credits nothing.
		// NOTE: no rolling-hour practice cap yet — that is the anti-grind half of §5 and its own
		// follow-up (it also owes DW a name). This is the progression, not the limiter.
		const prev = lastReported.get(sender);
		const newAttempts = Number(message.attempts ?? 0);
		const gained = Number.isFinite(newAttempts) ? newAttempts - (prev?.attempts ?? 0) : 0;
		// Only someone we reached for, one roll a report, one "went under" a reach (v1.95.2).
		const reach = reachOpen(sender);
		if (reach && gained > 0) addSkill(SKILL_ATTEMPT_CREDIT);
		// Handed someone (v1.33.0) is not putting them under: no credit for it.
		if (reach && !reach.under && message.phase === "Hypnotized" && prev?.phase !== "Hypnotized" && !message.handedOver) {
			reach.under = true;
			addSkill(SKILL_SUCCESS_CREDIT);
		}
		reportMissToHypnotist(sender, message, prev);
		reportExpiryToHypnotist(sender, message);
		reportRefusalToHypnotist(sender, message);
		const view: SessionView = {
			phase: (message.phase as SessionPhase) ?? "Idle",
			attempts: Number(message.attempts ?? 0),
			// The SUBJECT's limit, which they sent us — never our own setting. A hypnotist
			// whose own limit is 3 must not be shown 3 for a subject who allows 2, so the
			// fallback for a message that carries no limit is the decided default rather
			// than getMaxAttempts(). Only a pre-0.65.0 client sends one without it.
			maxAttempts: Number(message.maxAttempts ?? DEFAULT_MAX_ATTEMPTS),
			progressBand: (message.progressBand as string) ?? null,
			depthBand: (message.depthBand as string) ?? null,
			cooldownRemaining: Number(message.cooldownRemaining ?? 0),
			windowRemaining: Number(message.windowRemaining ?? 0),
			refusedReason: (message.refusedReason as string) || null,
			gates: readGates(message.gates),
			onNow: readOnNow(message.onNow),
			receivedAt: Date.now(),
		};
		views.set(sender, view);
		// A refusal from someone else's subject says Idle with no attempts, which is true of us and them.
		lastReported.set(sender, view);
	});
}
