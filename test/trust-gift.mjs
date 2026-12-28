// "I trust you, Pia", v0.94.0 (DW, 2026-09-26).
//
// The subject gives a hypnotist her trust. Their next induction within 5 minutes skips the
// Agree / Ignore / Fight box and goes ahead as Agree, and for that one induction (and the trance
// it leads to) her trust in them counts as at least 65. DW's choices: the name is required; it
// reaches session and arousal only (so the EARNED depth, which gates triggers, carry-forward and
// the illusion, must not move); a floor of 65; used up by one induction. Every block states what
// failure looks like.
const HYP = 246108, IVY = 999;

globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: { Active: "Hybrid", Progress: 0 } };
globalThis.ChatRoomCharacter = [Player, { MemberNumber: HYP, Name: "Pia" }, { MemberNumber: IVY, Name: "Ivy", Nickname: "Ivyanne" }];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ServerSend = () => {};
let said = [];
globalThis.ChatRoomSendLocal = (m) => said.push(String(m));
globalThis.CharacterSetActivePose = () => {};

let clock = 1_000_000;
Date.now = () => clock;
// Timers are held, never run on their own. The induction roll is the last one opened.
const pending = [];
globalThis.setTimeout = (fn, ms) => pending.push({ fn, ms });
globalThis.clearTimeout = (id) => { if (typeof id === "number" && pending[id - 1]) pending[id - 1].fn = null; };
globalThis.setInterval = () => 0;
globalThis.clearInterval = () => {};
const runRoll = () => {
	for (let i = pending.length - 1; i >= 0; i--) {
		if (pending[i].fn && pending[i].ms === 60_000) { const fn = pending[i].fn; pending[i].fn = null; fn(); return; }
	}
	throw new Error("no induction window open");
};

// Just enough page for the yes/no box (ask.ts).
const node = (tag) => ({ tag, style: {}, kids: [], on: {}, appendChild(k) { this.kids.push(k); k.parent = this; return k; }, insertBefore(k) { return this.appendChild(k); }, addEventListener(e, f) { this.on[e] = f; }, remove() { if (this.parent) this.parent.kids = this.parent.kids.filter((x) => x !== this); } });
const body = node("body");
globalThis.document = { createElement: node, body, getElementById: (id) => (id === "TextAreaChatLog" ? {} : null) };
const askBox = () => body.kids.find((k) => k.id === "echs-ask") ?? null;
const boxButton = (word) => { const all = (n) => [n, ...n.kids.flatMap(all)]; return all(askBox()).find((n) => n.tag === "button" && n.textContent === word); };
/** Say it, and click Yes if the box comes up. What she was told, at once or after. */
const say = async (line, whisper) => {
	const told = session.noticeTrustLine(line, whisper);
	if (!askBox()) return told;
	const n = said.length;
	boxButton("Yes").on.click();
	await Promise.resolve();
	return said.slice(n).join(" ");
};

const { session, messaging, storage } = await import("./harness-bundle.mjs");
session.installSession();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

storage.setLastingFor("everyone"); // who may use lasting effects: test/lasting.mjs
storage.setFeature("hypnoEnabled", true);
const incoming = (from, message) =>
	messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: from, Dictionary: [{ message }] });
const attempt = (from = HYP) => incoming(from, { type: "session-attempt", hypnotistName: from === HYP ? "Pia" : "Ivy" });
const phase = () => (session.describeSession().match(/session: (\w+)/) ?? [])[1];
const choice = () => (session.describeSession().match(/choice=(\w+)/) ?? [])[1] ?? null;
const boxUp = () => session.getPendingPrompt() !== null;
const floor = (who = HYP) => session.trustGiftFloor(who);
const reset = () => { session.safeword(); clock += 10 * 60_000; said = []; };
const fresh = () => { reset(); Math.random = () => 0.99; };

// --- the wordings -----------------------------------------------------------------------------------
// Failure: a gift from a line that is not one, or none from a line that is.
for (const [line, want, whisper] of [
	["I trust you, Pia", HYP],
	["Pia, I trust you", HYP],
	["I really trust you Pia", HYP],
	["i trust you, Ivyanne", IVY], // the nickname
	["I trust you", HYP, HYP], // whispered to Pia, which names her
	["Do I trust you, Pia?", null],
	["I don't trust you, Pia", null],
	["I trust you, Pia and Ivy", null], // two people: nobody
	["I trust you", null], // said to the room, no name
	["I trusted you, Pia", null],
	["Piana, I trust you", null], // a name that only starts with hers
	// v1.106.0: denials, conditions and half-sure lines.
	["I never said I trust you, Pia", null],
	["I don’t think I trust you, Pia", null],
	["Pia, if I trust you, will you stop", null],
	["I think I trust you, Pia", null],
	["Maybe I trust you, Pia", null],
	["I trust you, Pia... I guess", null],
	["I trust you, Pia, not!", null],
	["I never do this, but I trust you, Pia", HYP],
	["Don't worry, Pia. I trust you", HYP],
	["I'm not scared and I trust you, Pia", HYP],
	["I trust you, Pia, don't stop", HYP],
]) {
	fresh();
	await say(line, whisper);
	check(`"${line}"${whisper ? " (whispered)" : ""}`, floor(HYP) ? HYP : floor(IVY) ? IVY : null, want);
}
// Rule 5: a trust line that named no one says why nothing happened; ordinary chat says nothing.
fresh();
check("no name: she is told how", /say their name with it/.test(session.noticeTrustLine("I trust you") ?? ""), true);
check("two names: she is told why", /more than one person/.test(session.noticeTrustLine("I trust you, Pia and Ivy") ?? ""), true);
check("a question: nothing said", session.noticeTrustLine("Do I trust you, Pia?"), null);
check("ordinary chat: nothing said", session.noticeTrustLine("hello Pia"), null);

// --- given, then an induction: no box, Agree, and the floor ------------------------------------------
// Failure: the box still comes up, the choice is not Agree, or trust does not move.
fresh();
const before = session.inductionChance(HYP, "agree");
const depthBefore = session.depthBase(HYP, "agree").base;
check("before: no floor", floor(), 0);
await say("I trust you, Pia");
check("given: the floor is lent while it waits", floor(), 65);
attempt();
check("the induction: no box", boxUp(), false);
check("  it goes straight ahead", phase(), "InductionInProgress");
check("  as Agree", choice(), "agree");
check("  she is told why", said.some((s) => /you let them/.test(s)), true);
check("the chance rises", session.inductionChance(HYP, "agree") > before, true);
// The line DW drew: session and arousal only. Failure: a 5-minute gift makes the landing
// itself deeper, or opens the lasting effects (test/lasting.mjs).
check("how deep it lands does not move", session.depthBase(HYP, "agree").base, depthBefore);
check("/hypno chance shows it", session.describeChances(HYP).some((l) => /your trust, given/.test(l)), true);

// --- it lasts the trance it led to, then it is used up ----------------------------------------------
// Failure: gone mid-trance, or still there for the next induction.
Math.random = () => 0;
runRoll();
check("under", phase(), "Hypnotized");
clock += 20 * 60_000; // long past the 5 minutes: the trance keeps it
check("still lent, deep into the trance", floor(), 65);
// Said again while under: nothing left to change, and she is not told she sank further.
// Failure: a lie about her own state, or a fresh gift that outlives this trance.
check("said again under: told plainly", /already under/.test((await say("I trust you, Pia")) ?? ""), true);
incoming(HYP, { type: "session-wake" });
check("woken: used up", floor(), 0);
said = [];
attempt();
check("the next induction asks again", boxUp(), true);

// --- a miss, then a retry: the same induction --------------------------------------------------------
fresh();
await say("I trust you, Pia");
attempt();
runRoll(); // misses (random 0.99)
check("missed: still this induction's", [phase(), floor()], ["AttemptFailed", 65]);
incoming(HYP, { type: "session-continue" });
check("  the retry goes ahead as Agree, no box", [phase(), choice(), boxUp()], ["InductionInProgress", "agree", false]);

// --- unused, it lapses after 5 minutes ---------------------------------------------------------------
fresh();
await say("I trust you, Pia");
clock += 5 * 60_000 + 1;
check("5 minutes on: gone", floor(), 0);
attempt();
check("  and the box asks", boxUp(), true);

// --- only for the one she named ------------------------------------------------------------------------
fresh();
await say("I trust you, Pia");
attempt(IVY);
check("Ivy's induction: the box asks", boxUp(), true);
check("  and Ivy gets no floor", floor(IVY), 0);

// --- said while the box is already up: that is the answer -------------------------------------------
fresh();
attempt();
check("box up", boxUp(), true);
await say("I trust you, Pia");
check("  answered as Agree", [boxUp(), phase(), choice()], [false, "InductionInProgress", "agree"]);

// --- the safeword, and hypnosis off --------------------------------------------------------------------
// Failure: the gift outlives the safeword (rule 2), or is given while hypnosis is off.
fresh();
await say("I trust you, Pia");
session.safeword();
check("the safeword clears it", floor(), 0);
fresh();
storage.setFeature("hypnoEnabled", false);
check("hypnosis off: refused, and said", /switched off/.test(session.giveTrust(HYP, "Pia")), true);
check("  no gift", floor(), 0);
storage.setFeature("hypnoEnabled", true);

// --- the command -----------------------------------------------------------------------------------------
fresh();
session.giveTrust(HYP, "Pia");
check("/hypno trust: the same gift", floor(), 65);

// --- the box, v1.106.0 --------------------------------------------------------------------------------------
// Failure: her words alone give it; No, silence, or the safeword still gives it; a second box or a late click.
fresh();
check("said: nothing given yet, and the box is up", [session.noticeTrustLine("I trust you, Pia"), floor(), !!askBox()], [null, 0, true]);
check("  said again: no second box, nothing said", [session.noticeTrustLine("I trust you, Pia"), body.kids.length], [null, 1]);
attempt();
check("  an induction meanwhile is asked about as always", [boxUp(), phase()], [true, "AttemptMade"]);
const yes = boxButton("Yes");
boxButton("No").on.click();
await Promise.resolve();
check("No: no trust, told so, and the induction still waits for her", [floor(), /didn.{1,6}t give Pia/.test(said.join(" ")), boxUp()], [0, true, true]);
yes.on.click();
await Promise.resolve();
check("  a late Yes does nothing", [floor(), boxUp()], [0, true]);
fresh();
session.noticeTrustLine("I trust you, Pia");
const late = boxButton("Yes");
session.safeword();
await Promise.resolve();
check("the safeword closes the box as a No", [!!askBox(), floor()], [false, 0]);
late.on.click();
await Promise.resolve();
check("  and a late Yes gives nothing", floor(), 0);
fresh();
storage.setFeature("hypnoEnabled", false);
check("hypnosis off: told why, no box", [/switched off/.test(session.noticeTrustLine("I trust you, Pia") ?? ""), !!askBox()], [true, false]);
storage.setFeature("hypnoEnabled", true);

// --- odd data from outside (v1.106.0) ------------------------------------------------------------------------
// Failure: NaN reaches her odds, or a person's trust.
fresh();
storage.setSkillHonour("full");
incoming(HYP, { type: "session-attempt", hypnotistName: "Pia", skill: "lots" });
check("a skill that isn't a number: her odds are still a number", Number.isFinite(session.inductionChance(HYP, "agree")), true);
session.safeword();
const lz = (await import("lz-string")).default;
const blob = lz.compressToBase64(JSON.stringify({ version: "1.4.0", experience: 0, features: { hypnoEnabled: true }, trust: [{ memberId: 77, memberName: "Undated", interactions: 500 }] }));
check("an undated entry imports", storage.importSettings(blob).ok, true);
const undated = storage.listTrustRaw().find((t) => t.memberId === 77);
check("  dated today, trust kept", [undated?.lastUpdated === clock, undated?.interactions], [true, 500]);
check("  and its trust is a number a month on", (clock += 30 * 86_400_000, Number.isFinite(storage.trustWith(77))), true);

console.log(`trust-gift: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
