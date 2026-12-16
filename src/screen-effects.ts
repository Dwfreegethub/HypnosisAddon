// What she sees laid over the room: the trance veil, its spiral, and the glow when a command lands.
// Split from effects.ts (v1.63.1). All of it is hers alone: nothing here syncs, and nobody else sees it.
// Drawn from the ChatRoomRun hook in main.ts.
import { warn } from "./log";
/** Opacity of the trance veil, 0 = off. */
let screenFade = 0;

/** The design doc asks for "a soft white or grey veil at ~30% opacity — dreamlike without
 * cutting off visual context". Player-adjustable later. */
export const TRANCE_FADE_OPACITY = 0.3;
/** Walking trance: the same veil dropped to near-nothing. Still under, still parsing
 * suggestions, but ambulatory — so the fade thins to a hint rather than lifting, and the
 * movement lock comes off. The doc's "~5-10% opacity (near-invisible)". */
export const WALKING_FADE_OPACITY = 0.08;

export function setScreenFade(opacity: number): void {
	screenFade = Math.max(0, Math.min(1, opacity));
}

export function getScreenFade(): number {
	return screenFade;
}

/** The part of the canvas the trance veil covers: the chat room's character half, x 0-1003
 * by the full height. That is the rect BC's own ChatRoomDrawArousalOverlay fills (verified
 * for prompt.ts against Screens/Online/ChatRoom/ChatRoom.js), so the veil lies over the
 * bodies and nothing else — the room's menu buttons, the chat log and any dialog on the
 * right half stay clear. */
export const VEIL_WIDTH = 1003;

/** Paints the veil, if there is one. Called from the ChatRoomRun hook in main.ts after the
 * room has drawn, so it is only ever painted on the chat room screen.
 *
 * It used to paint after DrawProcess across the whole canvas, which put a white wash over
 * every menu, the settings screens, the wardrobe and BC's own dialogs — whatever was on
 * screen. The design asked for a veil over the scene, not over the game.
 *
 * It steps aside while BC is darkening her screen for blindness (v0.93.1, DW: "the black and white
 * make the screen look gray"). A white wash over BC's dark lifts it towards grey, so "you cannot
 * see" looked like fog, not black. Asked of BC's own CharacterGetDarkFactor (R132 Character.js),
 * so it covers our sight suggestions and a real blindfold alike, and follows BC's own exceptions
 * (photo mode, VR avatars): wherever BC does not darken, the veil stays. It returns by itself the
 * frame her sight comes back. */
export function drawTranceVeil(opts: { spiral?: number; rgb?: string; now?: number } = {}): boolean {
	if (screenFade <= 0) return false;
	if (typeof CharacterGetDarkFactor === "function" && CharacterGetDarkFactor(Player) < 1) return false;
	if (opts.spiral && opts.spiral > 0 && opts.rgb) {
		const sprite = spiralSprite(opts.rgb);
		if (sprite) {
			drawSpiral(sprite, opts.spiral, opts.now ?? Date.now());
			return true;
		}
		// No canvas to build it on: the grey veil instead, and said once (rule 5).
		if (!spiralFailNoted) {
			spiralFailNoted = true;
			warn("trance spiral: could not build the spiral image, showing the plain fade instead");
		}
	}
	MainCanvas.save();
	MainCanvas.fillStyle = `rgba(255, 255, 255, ${screenFade})`;
	MainCanvas.fillRect(0, 0, VEIL_WIDTH, MainCanvasHeight);
	MainCanvas.restore();
	return false;
}

// --- The trance spiral (v1.9.0, JAX 2026-11-02, DW 2026-11-08) ---------------------------------
// Her choice, off by default: while the fade is on, a slowly turning spiral in her pulse colour
// takes the grey veil's place, and a landed command flashes the spiral instead of glowing at the
// edge. Technique reference only (rule 7): LSCG's hypno spiral overlay, a turning spiral drawn
// over the screen with a strength that follows a level. Nothing of its code; drawn here from
// scratch. Same rect as the veil, and the same step-aside while BC darkens her screen.
//
// v1.9.1, DW after seeing it: v1.9.0's one strength (0.36) was "a little too dark", so three to
// choose from, and the command's swell became a flash: "more sudden, more of a flash and less of a
// fade in and out". One sharp flash per command, never repeating on its own.
/** One turn, in ms. Slow, so it drifts rather than spins. */
export const SPIRAL_TURN_MS = 12_000;
/** The spiral's opacity in a full trance, per strength; a walking trance thins it in proportion,
 * as it thins the veil. Heavy is v1.9.0's only strength. */
export const SPIRAL_ALPHAS: Record<string, number> = { light: 0.15, medium: 0.25, heavy: 0.36 };
/** How much brighter the spiral gets at the peak of a command's flash. */
export const SPIRAL_FLASH_BOOST = 0.35;
/** The flash: up in this long... */
export const SPIRAL_FLASH_RISE_MS = 60;
/** ...and gone again in this long, falling fastest at first. */
export const SPIRAL_FLASH_FALL_MS = 450;
/** When the last command landed, for the flash. Unlike the glow, a second command re-flashes. */
let spiralFlashAt = 0;
const SPIRAL_SPRITE_SIZE = 1024;
const SPIRAL_ARMS = 3;
const SPIRAL_TURNS = 3.5;
/** Half the drawn size: past the corners of the 1003 x 1000 view from its centre (about 707). */
export const SPIRAL_RADIUS = 720;
let spiralCache: { rgb: string; canvas: any } | null = null;
let spiralFailNoted = false;

/** The spiral in this colour, built once per colour. Null if there is no canvas to build it on. */
function spiralSprite(rgb: string): any {
	if (spiralCache?.rgb === rgb) return spiralCache.canvas;
	if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
	const canvas: any = document.createElement("canvas");
	canvas.width = canvas.height = SPIRAL_SPRITE_SIZE;
	const ctx = canvas.getContext?.("2d");
	if (!ctx) return null;
	const c = SPIRAL_SPRITE_SIZE / 2;
	const end = SPIRAL_TURNS * 2 * Math.PI;
	const grow = c / end;
	ctx.strokeStyle = `rgb(${rgb})`;
	ctx.lineCap = "round";
	for (let arm = 0; arm < SPIRAL_ARMS; arm++) {
		const offset = (arm * 2 * Math.PI) / SPIRAL_ARMS;
		let px = c;
		let py = c;
		for (let t = 0.3; t <= end; t += 0.04) {
			const r = grow * t;
			const x = c + r * Math.cos(t + offset);
			const y = c + r * Math.sin(t + offset);
			// Thicker further out, so the arms read as bands, not threads.
			ctx.lineWidth = 2 + r * 0.16;
			ctx.beginPath();
			ctx.moveTo(px, py);
			ctx.lineTo(x, y);
			ctx.stroke();
			px = x;
			py = y;
		}
	}
	spiralCache = { rgb, canvas };
	return canvas;
}

/** 0 to 1: how much of the flash is showing. 0 when none, at once to 1, then quickly back to 0. */
function spiralFlash(now: number): number {
	if (!spiralFlashAt) return 0;
	const dt = now - spiralFlashAt;
	if (dt < 0 || dt >= SPIRAL_FLASH_RISE_MS + SPIRAL_FLASH_FALL_MS) return 0;
	if (dt < SPIRAL_FLASH_RISE_MS) return dt / SPIRAL_FLASH_RISE_MS;
	const left = 1 - (dt - SPIRAL_FLASH_RISE_MS) / SPIRAL_FLASH_FALL_MS;
	return left * left;
}

function spiralAlpha(strength: number, now: number): number {
	const base = strength * (screenFade / TRANCE_FADE_OPACITY);
	return Math.min(1, base + spiralFlash(now) * SPIRAL_FLASH_BOOST);
}

function drawSpiral(sprite: any, strength: number, now: number): void {
	const angle = ((now % SPIRAL_TURN_MS) / SPIRAL_TURN_MS) * 2 * Math.PI;
	MainCanvas.save();
	MainCanvas.beginPath();
	MainCanvas.rect(0, 0, VEIL_WIDTH, MainCanvasHeight);
	MainCanvas.clip();
	MainCanvas.globalAlpha = spiralAlpha(strength, now);
	MainCanvas.translate(VEIL_WIDTH / 2, MainCanvasHeight / 2);
	MainCanvas.rotate(angle);
	MainCanvas.drawImage(sprite, -SPIRAL_RADIUS, -SPIRAL_RADIUS, SPIRAL_RADIUS * 2, SPIRAL_RADIUS * 2);
	MainCanvas.restore();
}

/** Tests only. */
export function resetSpiralForTests(): void {
	spiralCache = null;
	spiralFailNoted = false;
	spiralFlashAt = 0;
}

// --- The command pulse (v1.4.0, JAX 2026-11-02, DW 2026-11-05) -----------------------------------
// A glow around the edge of the room view and a light wash of colour across it, when a command lands
// or a trigger fires. A slow swell and fade with no hard edge in time, so it never flashes. Over the
// same rect as the veil, and for the same reason steps aside while BC is darkening her screen: she
// cannot see, so nothing shows.
//
// v1.4.1, DW: the first version (42px wide, peak 0.55, one second) ran and nobody could see it. It
// has to read through the 30% white veil and from across the screen, with her eyes on the chat.
// v1.4.2, DW: 1.4 seconds was still a little fast.
const PULSE_MS = 1800;
const PULSE_PEAK = 0.8;
/** The wash across the whole view at the pulse's peak. Light enough to see the characters through. */
const PULSE_TINT_PEAK = 0.18;
const PULSE_BANDS = 12;
const PULSE_BAND_WIDTH = 10;
let pulseStartedAt = 0;
let pulseRgb = "";

/** Start a pulse in this colour ("r, g, b"). One already showing is left to finish: restarting it
 * would drop it to nothing in a single frame, which is the flash this is built not to have. */
export function startCommandPulse(rgb: string, now: number = Date.now()): void {
	// The spiral's flash restarts on every command: it is a flash, so a new one is no drop.
	spiralFlashAt = now;
	if (pulseStartedAt && now - pulseStartedAt < PULSE_MS) return;
	pulseStartedAt = now;
	pulseRgb = rgb;
}

/** Called each frame from the ChatRoomRun hook in main.ts. Nothing at all once it has faded.
 * `spiralShowing`: the trance spiral drew this frame and carries the command itself as a flash, so
 * the edge glow and wash stay off (DW, 2026-11-08). */
export function drawCommandPulse(now: number = Date.now(), spiralShowing = false): void {
	if (!pulseStartedAt) return;
	const t = (now - pulseStartedAt) / PULSE_MS;
	if (t >= 1 || t < 0) {
		pulseStartedAt = 0;
		return;
	}
	if (spiralShowing) return;
	if (typeof CharacterGetDarkFactor === "function" && CharacterGetDarkFactor(Player) < 1) return;
	const swell = Math.sin(Math.PI * t);
	const strength = swell * PULSE_PEAK;
	MainCanvas.save();
	MainCanvas.fillStyle = `rgba(${pulseRgb}, ${swell * PULSE_TINT_PEAK})`;
	MainCanvas.fillRect(0, 0, VEIL_WIDTH, MainCanvasHeight);
	for (let band = 0; band < PULSE_BANDS; band++) {
		// Each band further in is fainter, and falls away faster, so the glow has no inner edge.
		const falloff = (PULSE_BANDS - band) / PULSE_BANDS;
		MainCanvas.fillStyle = `rgba(${pulseRgb}, ${strength * falloff * falloff})`;
		const inset = band * PULSE_BAND_WIDTH;
		const w = VEIL_WIDTH - 2 * inset;
		const h = MainCanvasHeight - 2 * inset;
		MainCanvas.fillRect(inset, inset, w, PULSE_BAND_WIDTH);
		MainCanvas.fillRect(inset, MainCanvasHeight - inset - PULSE_BAND_WIDTH, w, PULSE_BAND_WIDTH);
		MainCanvas.fillRect(inset, inset + PULSE_BAND_WIDTH, PULSE_BAND_WIDTH, h - 2 * PULSE_BAND_WIDTH);
		MainCanvas.fillRect(VEIL_WIDTH - inset - PULSE_BAND_WIDTH, inset + PULSE_BAND_WIDTH, PULSE_BAND_WIDTH, h - 2 * PULSE_BAND_WIDTH);
	}
	MainCanvas.restore();
}
