// Her real orgasm, seen two ways (v1.95.7). DW, live 2026-12-20: "around the world" (on all fours until you
// orgasm, then lie down until you orgasm) stayed on all fours through two real orgasms. The room had BC's
// own "… getting a massive orgasm" line, so BC's ActivityOrgasmStart ran, but ECHS's hook on it (main.ts)
// never reported one; offline, with ECHS alone, it works. Another add-on hooking ActivityOrgasmStart ahead
// of ours without passing it on would do exactly that.
//
// So she is also seen by her own "Orgasm0".."Orgasm9" Activity line coming back from the server: BC sends
// it from ActivityOrgasmStart only for a real one (a ruined or resisted one sends OrgasmFail…), and an
// add-on can't stop it reaching her without stopping the room seeing it. One orgasm reaches here twice
// (hook, then the line); the second is ignored. Two real ones are never this close: BC's orgasm lasts
// 5 to 15 seconds before the next can begin.

import { log } from "./log";
import { noteEndOrgasm } from "./end-watch";
import { noteOwnOrgasm } from "./voice";

export const SAME_ORGASM_MS = 4_000;
let lastAt = 0;

/** A real orgasm of hers: ends "until you orgasm" holds and sets off "whenever you orgasm". */
export function noteRealOrgasm(source: "hook" | "chat", now: number = Date.now()): boolean {
	if (now - lastAt < SAME_ORGASM_MS) return false;
	lastAt = now;
	log(`orgasm seen (${source})`);
	noteEndOrgasm();
	noteOwnOrgasm();
	return true;
}

/** Her own room line for a real orgasm: Type Activity, Content "Orgasm" and a digit. */
export function isOwnOrgasmLine(data: any, me: number | undefined): boolean {
	return data?.Type === "Activity" && typeof me === "number" && data.Sender === me && /^Orgasm\d$/.test(String(data.Content ?? ""));
}

/** Tests only. */
export function resetOrgasmSeen(): void {
	lastAt = 0;
}
