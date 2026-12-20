// Reconnecting in a page that was left open (v1.66.5).
//
// BC keeps the Player it had when the connection drops: LoginResponse hands over to ServerHandleRelog, which
// returns before LoginSetupPlayer, so Player.ExtensionSettings is never read again (R135 Login.js, Server.js).
// If she played on another device in between, this page still had the old settings, and its next save put them
// over the newer ones: trust, triggers and choices made there were lost.
import { log, warn } from "./log";
import { releaseSwitchedOff } from "./menu-toggle";
import { getFeatures, takeAccountSave } from "./storage";

declare const RelogData: unknown;

export function installRelog(modApi: any): void {
	modApi.hookFunction("LoginResponse", 0, (args: any[], next: (a: any[]) => any) => {
		// A first login fills Player itself, and storage.ts reads it from there.
		const reconnecting = typeof RelogData !== "undefined" && !!RelogData;
		const out = next(args);
		try {
			const account = args[0];
			// A refused login (a wrong password) is a string.
			if (reconnecting && account && typeof account === "object" && account.MemberNumber === Player?.MemberNumber) {
				const before = { ...getFeatures() };
				if (takeAccountSave(account.ExtensionSettings?.HypnosisAddon)) {
					log("reconnected: took over newer settings saved somewhere else");
					releaseSwitchedOff(before);
				}
			}
		} catch (err) {
			warn("could not check the account's settings on reconnecting:", err);
		}
		return out;
	});
}
