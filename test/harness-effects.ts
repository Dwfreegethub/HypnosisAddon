// effects.ts and what was split out of it (v1.63.1), as the one `effects` the suites use.
import { installEffectHooks as ownEffects } from "../src/effects";
import { installPoseHold } from "../src/poses";
export * from "../src/effects";
export * from "../src/poses";
export * from "../src/screen-effects";
/** Both halves, as main.ts installs them. */
export function installEffectHooks(modApi: any): void {
	ownEffects(modApi);
	installPoseHold(modApi);
}
