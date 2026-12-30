// node test-playbot.mjs            the room lock, then the real game offline (needs the internet for BC's page)
// node test-playbot.mjs --lock     the room lock only
import { Guard, SSS_ROOM } from "./guard.mjs";

let pass = 0, fail = 0;
const check = (name, ok, got) => {
	if (ok) pass++;
	else {
		fail++;
		console.log(`  FAIL ${name}${got === undefined ? "" : `: ${JSON.stringify(got)}`}`);
	}
};
const f = (...a) => `42${JSON.stringify(a)}`;

// --- the lock. Failure: anything reaching anyone outside "Hypno testing" -----------------------------
{
	const g = new Guard();
	const ok = (...a) => g.refuse(f(...a)) === null;
	check("protocol frames pass", ["2", "3", "40", "41"].every((x) => g.refuse(x) === null));
	check("login and own settings pass", ok("AccountLogin", {}) && ok("AccountUpdate", {}));
	check("chat before entering is blocked", !ok("ChatRoomChat", { Content: "hi", Type: "Chat" }));
	check("joining another room is blocked", !ok("ChatRoomJoin", { Name: "Erotic Chat Hypnosis" }) && !ok("ChatRoomCreate", { Name: "x" }) && !ok("ChatRoomJoin", {}));
	check("joining the testing room passes", ok("ChatRoomJoin", { Name: "Hypno testing" }));
	check("  asking is not being there", !ok("ChatRoomChat", {}));
	g.hear(f("ChatRoomSync", { Name: "Hypno testing" }));
	check("in it: chat passes", ok("ChatRoomChat", { Content: "hi" }) && ok("ChatRoomCharacterItemUpdate", {}));
	check("  an acknowledged frame is read too", g.refuse(`427${JSON.stringify(["AccountBeep", {}])}`) !== null);
	check("never: beeps, ownership, lovers, email, admin, unknown", ["AccountBeep", "AccountOwnership", "AccountLovership", "AccountUpdateEmail", "ChatRoomAdmin", "Whatever"].every((e) => !ok(e, {})));
	check("unreadable is blocked", g.refuse("42[oops") !== null && g.refuse("451-[]") !== null && g.refuse(Buffer.from("x")) !== null);
	g.hear(f("ChatRoomSyncRoomProperties", { Name: "Renamed" }));
	check("the room renamed under us: chat stops", !ok("ChatRoomChat", {}));
	for (const [why, out] of [["kicked", () => g.hear(f("ChatRoomSearchResponse", "RoomKicked"))], ["left", () => g.refuse(f("ChatRoomLeave", ""))], ["disconnected", () => g.hear(f("ForceDisconnect", "x"))], ["in another room", () => g.hear(f("ChatRoomSync", { Name: "Elsewhere" }))]]) {
		g.hear(f("ChatRoomSync", { Name: "Hypno testing" }));
		out();
		check(`${why}: chat stops`, !ok("ChatRoomChat", {}));
	}
}

{
	const g = new Guard(SSS_ROOM);
	const ok = (...a) => g.refuse(f(...a)) === null;
	check("--sss: only that room, not the other one", ok("ChatRoomJoin", { Name: "SSS testing" }) && !ok("ChatRoomJoin", { Name: "Hypno testing" }) && !ok("ChatRoomJoin", { Name: "Slave Storage&Sales" }));
	g.hear(f("ChatRoomSync", { Name: "Hypno testing" }));
	check("  in the other one: chat is blocked", !ok("ChatRoomChat", {}));
	g.hear(f("ChatRoomSync", { Name: "SSS testing" }));
	check("  in it: chat passes, beeps don't", ok("ChatRoomChat", {}) && !ok("AccountBeep", {}));
	let made = false;
	try { new Guard("Slave Storage&Sales"); made = true; } catch {}
	check("no other room can be asked for", !made);
}

// --- the real game, no login -------------------------------------------------------------------------
if (!process.argv.includes("--lock")) {
	const { Playbot } = await import("./playbot.mjs");
	const bot = new Playbot({ offline: true, act: true, headless: true, quiet: true });
	try {
		await bot.start();
		await bot.login();
		await bot.enter();
		check("in the testing room", (await bot.command("status")).room === "Hypno testing");
		check("ECHS is running", !!(await bot.wait(/ECHS\) · v[\d.]+ D/, 20, 0)));
		await bot.command("say", ["hello", "there"]);
		check("her line goes out and comes back on screen", !!(await bot.wait(/^(?=.*Missy).*hello there/, 10)));
		await bot.command("say", ["/echs", "chance", "Helper"]);
		check("a command is answered privately", !!(await bot.wait(/agree .*%/i, 10)), bot.events.slice(-5));
		check("  and never said", !bot.server.received.some(([e, d]) => e === "ChatRoomChat" && /chance/.test(d.Content)));
		const before = bot.server.received.length;
		await bot.command("eval", ['ServerSend("AccountBeep",{MemberNumber:5,BeepType:""}); ServerSend("ChatRoomJoin",{Name:"Elsewhere"})']);
		await bot.wait(/another room/, 10);
		check("even the page's own code can't get out", !bot.server.received.slice(before).some(([e]) => e === "AccountBeep" || e === "ChatRoomJoin"));
		bot.server.from({ number: 4242 }, { Type: "Chat", Content: "a stranger's words" });
		await new Promise((r) => setTimeout(r, 1500));
		check("someone not on the list: their words are not kept", !bot.events.some((e) => /stranger's words/.test(e.text)), bot.events.filter((e) => /stranger's words/.test(e.text)));
		bot.act = false;
		check("watching: say is refused", /needs --act/.test(await bot.command("say", ["no"])));
	} catch (err) {
		check("the offline run finished", false, String(err?.message ?? err));
	}
	await bot.stop();
}
console.log(`playbot: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
