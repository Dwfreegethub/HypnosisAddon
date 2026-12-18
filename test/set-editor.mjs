// Writing a set by hand, and editing one (v1.70.0; DW 2026-12-18, job17 8b part 1): lines typed on the
// popup's Sets tab, grouped into triggers the way recording groups them.
//
// Failure looks like: a written set grouped differently from the same lines recorded; a line that is not
// planting kept, or a trigger with no "remember trigger" kept; your own name not kept as {me}; an edit
// that loses the set's teacher, keeps the old name beside the new one, or takes another set's name.
globalThis.Player = { MemberNumber: 1, Name: "Rei", ExtensionSettings: {}, IsPlayer: () => true, Appearance: [] };
globalThis.ChatRoomCharacter = [Player];
globalThis.ChatRoomData = { Name: "Somewhere" };
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } };
globalThis.ServerPlayerExtensionSettingsSync = () => {};
globalThis.ServerPlayerIsInChatRoom = () => true;
globalThis.ServerSend = () => {};
globalThis.ChatRoomSendLocal = () => {};
globalThis.setInterval = () => 0;

const { triggerSets: ts, storage } = await import("./harness-bundle.mjs");

let pass = 0, fail = 0;
const check = (label, got, want) => {
	const ok = JSON.stringify(got) === JSON.stringify(want);
	ok ? pass++ : fail++;
	if (!ok) console.log(`  FAIL ${label}\n    want ${JSON.stringify(want)}\n    got  ${JSON.stringify(got)}`);
};

// --- reading lines -------------------------------------------------------------------------------
const two = `your trigger word is sleepy
you cannot move
remember trigger

when anyone kisses your neck, kneel
remember trigger`;
let r = ts.readSetText(two);
check("two triggers", r.triggers.length, 2);
check("  the first", r.triggers[0], { label: '"sleepy"', lines: ["your trigger word is sleepy", "you cannot move", "remember trigger"] });
check("  the second is a compulsion", r.triggers[1].lines.length, 2);
check("  every line marked good", r.notes.every((n) => n.ok), true);

r = ts.readSetText("your trigger word is sleepy\nhello there\nyou cannot move\nremember trigger");
check("chat in the middle is left out", r.triggers[0].lines, ["your trigger word is sleepy", "you cannot move", "remember trigger"]);
check("  and marked", r.notes.some((n) => !n.ok && /hello there/.test(n.text)), true);

r = ts.readSetText("your trigger word is sleepy\nyou cannot move");
check("no remember trigger: nothing kept", r.triggers.length, 0);
check("  and said why", r.notes.some((n) => !n.ok && /remember trigger/.test(n.text)), true);

r = ts.readSetText("your trigger word is sleepy\nremember trigger");
check("a trigger that does nothing is not kept", r.triggers.length, 0);

r = ts.readSetText("you cannot move\nremember trigger");
check("an action before any word is left out", r.notes[0].ok, false);

r = ts.readSetText("your trigger word is bell\nwhen Rei speaks, kneel\nremember trigger");
check("your own name is kept as {me}", r.triggers[0].lines[1], "when {me} speaks, kneel");

// --- saving and editing ----------------------------------------------------------------------------
check("no name", ts.saveWrittenSet("", two).saved, false);
check("nothing to keep", ts.saveWrittenSet("Empty", "hello").saved, false);
check("saved", ts.saveWrittenSet("Doll", two), { saved: true, text: 'Saved the set "Doll": 2 triggers.' });
check("  it is there", storage.findTriggerSet("Doll").triggers.length, 2);
check("a second with the same name is refused", ts.saveWrittenSet("doll", two).saved, false);

const text = ts.setAsText(storage.findTriggerSet("Doll"));
check("as text: lines, a blank line between triggers", text, two);
check("as text: {me} as your own name", ts.setAsText({ name: "x", madeAt: 0, triggers: [{ label: "b", lines: ["when {me} speaks, kneel"] }] }), "when Rei speaks, kneel");

check("edited in place", ts.saveWrittenSet("Doll", "your trigger word is sleepy\nyou cannot move\nremember trigger", "Doll").saved, true);
check("  one trigger now", storage.findTriggerSet("Doll").triggers.length, 1);
check("  still one set", storage.listTriggerSets().length, 1);

check("renamed in the edit", ts.saveWrittenSet("Puppet", two, "Doll").saved, true);
check("  the old name is gone", !!storage.findTriggerSet("Doll"), false);
check("  the new one is there", storage.findTriggerSet("Puppet").triggers.length, 2);

storage.saveTriggerSet({ name: "Taught", triggers: [{ label: '"x"', lines: ["your trigger word is x", "kneel", "remember trigger"] }], madeAt: 1, from: "Kay" });
check("an edit cannot take another set's name", ts.saveWrittenSet("Taught", two, "Puppet").saved, false);
check("a learned set keeps who taught it", ts.saveWrittenSet("Taught", two, "Taught").saved && storage.findTriggerSet("Taught").from, "Kay");

// --- copy and import ------------------------------------------------------------------------------
const out = ts.exportSetText(storage.findTriggerSet("Puppet"));
check("copied: the name first", out.split("\n")[0], "ECHS set: Puppet");
const back = ts.splitImported(out);
check("  pasted back: the name", back.name, "Puppet");
check("  and the same lines", back.text, two);
check("  read as the same triggers", ts.readSetText(back.text).triggers, storage.findTriggerSet("Puppet").triggers);
check("pasted with blank lines and spaces first", ts.splitImported("\n  ECHS set:  Doll  \n\nkneel").name, "Doll");
check("plain lines: no name, text as it was", ts.splitImported("your trigger word is x"), { name: "", text: "your trigger word is x" });
check("an import with a taken name is refused", ts.saveWrittenSet(back.name, back.text).saved, false);
const broken = ts.readSetText("your trigger word is x\nfly to the moon\nkneel\nremember trigger");
check("a bad line in an import is marked, the rest kept", [broken.triggers.length, broken.notes.filter((n) => !n.ok).length], [1, 1]);

// --- building from clicks (v1.71.0) ----------------------------------------------------------------
let built = "";
for (const line of ["your trigger word is sleepy", "you cannot move", "remember trigger", "when anyone kisses you, ", "kneel", "remember trigger"]) built = ts.addToSetText(built, line);
check("clicks: lines, a blank line before a new trigger, a 'when' finished on its own line", built, "your trigger word is sleepy\nyou cannot move\nremember trigger\n\nwhen anyone kisses you, kneel\nremember trigger");
check("  read as two triggers", ts.readSetText(built).triggers.length, 2);
check("an empty box: the first line", ts.addToSetText("", "kneel"), "kneel");
check("trailing blank lines are not kept", ts.addToSetText("kneel\n\n\n", "smile"), "kneel\nsmile");

console.log(`set-editor: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
