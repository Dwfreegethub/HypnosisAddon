// The Hard limits button on the Permissions tab (v1.66.1, DW: people will see it easier there; at the
// bottom of General before). It sits at the right of the Find row, which does not scroll, so it is
// always in view. Hers alone: no lock holds it and no keyholder reaches it.
import { getHardLimits } from "./hard-limits";
import { openHardLimits } from "./hard-limits-window";
import { PANEL_LEFT, PANEL_WIDTH, tipButton } from "./panel";

const LIMITS_WIDTH = 340;
/** The Find row's own words stop short of this. */
export const LIMITS_LEFT = PANEL_LEFT + PANEL_WIDTH - 20 - LIMITS_WIDTH;
const LIMITS_HEIGHT = 48;

/** `top` is the Find band's. */
export function drawLimitsButton(top: number): void {
	const n = getHardLimits().length;
	tipButton(LIMITS_LEFT, top - 2, LIMITS_WIDTH, LIMITS_HEIGHT, `Hard limits: ${n || "none"}…`, "#e8dcff", "", "Acts nobody can make you do, whatever else is set. Only you change them.");
}

export function clickLimitsButton(top: number): boolean {
	if (!MouseIn(LIMITS_LEFT, top - 2, LIMITS_WIDTH, LIMITS_HEIGHT)) return false;
	openHardLimits();
	return true;
}
