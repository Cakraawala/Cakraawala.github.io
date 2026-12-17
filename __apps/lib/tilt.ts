/**
 * Forehead tilt for Tebak Gaya. Uses the z part of accelerationIncludingGravity (m/s^2):
 * held upright against the forehead z is near 0; screen tipped toward the floor ("benar") or the ceiling ("lewat") pushes it past the threshold.
 * Android reports z about -9.8 when the screen faces the floor; iOS reports the opposite sign, so iOS is inverted.
 */
export const TILT_TRIGGER = 6;
export const TILT_REARM = 3;

export type TiltAction = "benar" | "lewat" | null;

/** One reading. `armed` must be true for a tilt to count; it re-arms once the phone is back upright. */
export function readTilt(z: number, armed: boolean, invert: boolean): { action: TiltAction; armed: boolean } {
  const v = invert ? -z : z;
  if (!armed) return { action: null, armed: Math.abs(v) < TILT_REARM };
  if (v <= -TILT_TRIGGER) return { action: "benar", armed: false };
  if (v >= TILT_TRIGGER) return { action: "lewat", armed: false };
  return { action: null, armed: true };
}

/** iPhone and iPad ask for motion permission through DeviceMotionEvent.requestPermission. */
export const isIOSMotion = () => typeof window !== "undefined" && typeof (window.DeviceMotionEvent as unknown as { requestPermission?: unknown })?.requestPermission === "function";
