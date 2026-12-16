// Lines said on the way into a room (v1.56.5). BC says she is in the room before its chat log exists, and
// drops anything printed in between: the welcome lines were lost that way, and already marked as seen.
let shown = [], inRoom = true, chatLog = null;
globalThis.Player = { MemberNumber: 1, Name: "Missy", ExtensionSettings: {}, ArousalSettings: {} };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => inRoom;
globalThis.document = { getElementById: (id) => (id === "TextAreaChatLog" ? chatLog : null) };
// As BC does it: no chat log, no line, no error.
globalThis.ChatRoomSendLocal = (m) => { if (chatLog) shown.push(m); };
let polls = new Map(), next = 1, clock = 1_000_000;
globalThis.setInterval = (fn) => (polls.set(next, fn), next++);
globalThis.clearInterval = (id) => polls.delete(id);
Date.now = () => clock;
const tick = () => { for (const fn of [...polls.values()]) fn(); };

const { welcome, storage } = await import("./harness-bundle.mjs");
polls.clear();

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// In the room, no chat log yet: a new player's welcome waits instead of vanishing.
welcome.startStartupBanner();
tick();
check("nothing can be shown yet", shown.length, 0);
check("the first-run notice counts as shown", storage.wasWelcomeShown(), true);
chatLog = {};
tick();
check("once the chat log is there, all three lines appear", shown.length, 3);
check("  the version line first", /\/echs help/.test(shown[0]), true);
check("  then the notice", /nothing is switched on yet/.test(shown[1]), true);
tick();
check("  once only", shown.length, 3);
check("  and the waiting stops", polls.size, 0);

// A chat log that never comes: given up on, and nothing is left running or printed late.
shown = [];
chatLog = null;
storage.setLastSeenVersion("1.0.0");
const { notify } = await import("./harness-bundle.mjs");
notify.tellPlayer("lost");
clock += 61_000;
tick();
check("given up after a minute", polls.size, 0);
chatLog = {};
notify.tellPlayer("now");
check("a later line goes straight out, without the old one", shown, ["[now]"]);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
