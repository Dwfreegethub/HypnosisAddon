// The Hard limits window (v1.50.0, DW 2026-12-13: "a hard limits setting button that opens a new
// window, and also prompted when going through the original setup"). A box over the game, in the
// ask.ts style, with a tick box for each act in hard-limits.ts, grouped. A tick saves at once; Done
// closes it. Opened from the Permissions tab's button, /echs limits, and the end of the setup.
//
// Never held by any settings lock: the limits are hers alone (DW), and adding one mid-trance is
// exactly when she may need it.

import { HARD_LIMITS, getHardLimits, setHardLimit } from "./hard-limits";
import { tellPlayer } from "./notify";
import { warn } from "./log";

export const HARD_LIMITS_ID = "echs-hard-limits";
let open: any = null;

export function hardLimitsOpen(): boolean {
	return open !== null;
}

export function closeHardLimits(): void {
	if (!open) return;
	try {
		open.remove();
	} catch (err) {
		warn("could not close the hard limits window:", err);
	}
	open = null;
	const n = getHardLimits().length;
	tellPlayer(n ? `Your hard limits: ${n}. Nobody can make you do those, whatever else is set.` : "You have no hard limits set.");
}

function el(tag: string, text?: string, style?: Record<string, string>): any {
	const e: any = document.createElement(tag);
	if (text !== undefined) e.textContent = text;
	if (style) Object.assign(e.style, style);
	return e;
}

/** Open the window. `fromSetup`: says it is part of the setup, and that it can be skipped. */
export function openHardLimits(opts: { fromSetup?: boolean } = {}): boolean {
	if (open || typeof document === "undefined" || !document.body) return false;
	const box = el("div", undefined, {
		position: "fixed",
		top: "6%",
		left: "50%",
		transform: "translateX(-50%)",
		zIndex: "10002",
		width: "min(760px, 94vw)",
		maxHeight: "86vh",
		display: "flex",
		flexDirection: "column",
		padding: "14px 18px",
		background: "#1e1428",
		color: "#fff",
		border: "2px solid #c08cff",
		borderRadius: "10px",
		fontFamily: "Arial, sans-serif",
		fontSize: "15px",
		boxShadow: "0 6px 24px rgba(0,0,0,0.5)",
	});
	box.id = HARD_LIMITS_ID;
	box.appendChild(el("div", "Your hard limits", { fontWeight: "bold", fontSize: "19px", marginBottom: "6px" }));
	const intro = opts.fromSetup
		? "One more step: tick anything you never want done, whatever else you allow. You can skip this and come back any time (Permissions tab, Hard limits, or /echs limits)."
		: "Tick anything you never want done. It is refused whatever else is set: your depth, toy mode, Extreme, keyholders and your BC owner. Only you can change this list.";
	box.appendChild(el("div", intro, { marginBottom: "4px", lineHeight: "1.3" }));
	box.appendChild(el("div", "A hypnotist is only told \"they won't do that\". A trigger that has one in it still works, without that part.", { color: "#ccc", fontSize: "13px", marginBottom: "10px" }));
	const list = el("div", undefined, { overflowY: "auto", flex: "1 1 auto", columns: "2 300px", columnGap: "24px", paddingRight: "4px" });
	const on = new Set(getHardLimits());
	let group = "";
	// One box per group, so a column never starts in the middle of one.
	let part: any = list;
	for (const limit of HARD_LIMITS) {
		if (limit.group !== group) {
			group = limit.group;
			part = el("div", undefined, { breakInside: "avoid" });
			part.appendChild(el("div", group, { fontWeight: "bold", color: "#d9b8ff", padding: "8px 0 4px" }));
			list.appendChild(part);
		}
		const label = el("label", undefined, { display: "flex", alignItems: "center", gap: "8px", margin: "3px 0", cursor: "pointer", breakInside: "avoid" });
		const tick = el("input");
		tick.type = "checkbox";
		tick.checked = on.has(limit.key);
		tick.dataset.limit = limit.key;
		tick.addEventListener("change", () => setHardLimit(limit.key, !!tick.checked));
		label.appendChild(tick);
		label.appendChild(el("span", limit.label));
		part.appendChild(label);
	}
	box.appendChild(list);
	const row = el("div", undefined, { display: "flex", justifyContent: "flex-end", marginTop: "12px" });
	const done = el("button", opts.fromSetup ? "Done (or skip)" : "Done", { padding: "6px 18px", fontSize: "15px", cursor: "pointer", background: "#7a3fc4", color: "#fff", border: "none", borderRadius: "6px" });
	done.type = "button";
	done.addEventListener("click", () => closeHardLimits());
	row.appendChild(done);
	box.appendChild(row);
	document.body.appendChild(box);
	open = box;
	return true;
}
