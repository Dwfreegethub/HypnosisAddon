// Every line ECHS prints in the chat is plain text (v1.66.2). BC puts a LocalMessage on the page as
// HTML, and our lines carry names and words other people chose.
let printed = [];
globalThis.ChatRoomSendLocal = (m) => printed.push(String(m));
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: {}, GetPronouns: () => "SheHer" };
globalThis.ChatRoomCharacter = [Player];
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerSend = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.setInterval = () => 0;

const { messaging, notify, storage, session, triggerSets, badge } = await import("./harness-bundle.mjs");
let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};
const TAG = "<b>bold</b> & <i>";

// Failure: anything at all in her chat, let alone as HTML.
const handled = messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: 2, Dictionary: [{ message: { type: "no-such-kind", x: TAG } }] });
check("a hidden message of an unknown kind prints nothing", [handled, printed], [true, []]);

// Failure: the tag reaches the page as a tag.
notify.tellPlayer(`${TAG} is here`);
check("a line with tags in it is printed as it is", printed, ["[&lt;b&gt;bold&lt;/b&gt; &amp; &lt;i&gt; is here]"]);

printed = [];
notify.tellPlayerWithLink(TAG, 'https://example.org/?a=1&b="x', TAG);
check("a line with a link: only the link is HTML", printed, ['[&lt;b&gt;bold&lt;/b&gt; &amp; &lt;i&gt; <a href="https://example.org/?a=1&amp;b=&quot;x" target="_blank" rel="noopener">&lt;b&gt;bold&lt;/b&gt; &amp; &lt;i&gt;</a>]']);

// --- What another player's message says, in our lines ----------------------------------------------
const RAVEN = 2;
ChatRoomCharacter.push({ MemberNumber: RAVEN, Name: "Raven" });
storage.setFeature("hypnoEnabled", true);
session.installSession();
triggerSets.installTriggerSets({ hookFunction: () => {} });
badge.notePeer(RAVEN, { type: "state-response", version: "1.28.0" });
const from = (message) => messaging.handleIncomingHidden({ Type: "Hidden", Content: "HypnoMsg", Sender: RAVEN, Dictionary: [{ message }] });
// Failure: the name in the message is believed. She answers by it, so it could claim to be her owner.
printed = [];
from({ type: "session-attempt", skill: 0, hypnotistName: `Olga ${TAG}` });
check("an attempt is named from the room, not from the message", [printed.some((l) => /Raven is attempting to hypnotize/.test(l)), printed.some((l) => /Olga|<b>/.test(l)), session.getPendingPrompt()?.hypnotistName], [true, false, "Raven"]);
session.safeword();
storage.setAccessLevel(RAVEN, "Raven", "blocked");
printed = [];
from({ type: "session-attempt", skill: 0, hypnotistName: `Olga ${TAG}` });
check("  nor when she has them blocked", [printed.some((l) => /Raven tried to hypnotize you/.test(l)), printed.some((l) => /Olga|<b>/.test(l))], [true, false]);
storage.setAccessLevel(RAVEN, "Raven", "normal");
// A set she asked for, refused: its name and the reason are the other player's words.
triggerSets.requestSet(RAVEN, TAG);
printed = [];
from({ type: "set-give", name: TAG, refused: TAG });
check("a refused trigger set: both fields are plain text", [printed.length, printed.some((l) => /<[bi]>/.test(l)), printed.some((l) => l.includes("&lt;b&gt;"))], [1, false, true]);

// Nothing else in the source may put HTML on the page. Failure: a new call that goes round tellPlayer.
const fs = await import("node:fs");
const dir = new URL("../src/", import.meta.url);
const round = [];
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts")))
	fs.readFileSync(new URL(f, dir), "utf8").split(/\r?\n/).forEach((line, i) => {
		if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
		if (/\.(inner|outer)HTML\b|insertAdjacentHTML|createContextualFragment|document\.write/.test(line) || (/\bChatRoomSendLocal\(/.test(line) && f !== "notify.ts")) round.push(`${f}:${i + 1}`);
	});
check("nothing goes round it", round, []);

console.log(`plain-text: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
