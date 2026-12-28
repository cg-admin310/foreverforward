// How a jet pack flies. The Outpost and the Center's plaza both use it.
//
// It can't go much higher than the rooftops, it can't land on one, and letting
// go of everything just hovers. There's no fuel and no way to get hurt.

export interface FlightKeys {
  /** The pack is on. */
  fly: boolean;
  /** 1 up, -1 down, 0 hold. */
  lift: number;
}
export interface Flight {
  /** How far off the ground your feet are. */
  up: number;
  v: number;
  /** Climbing to a comfortable height after takeoff. */
  boost: boolean;
  was: boolean;
}
export const newFlight = (): Flight => ({ up: 0, v: 0, boost: false, was: false });
/** Where a takeoff levels out. */
export const HOVER = 3.2;

/**
 * One slice of time. `roof` is how high the roof under you is, or 0.
 * `clear` is false when you're coming down over a roof: drift off it first.
 */
export function fly(f: Flight, keys: FlightKeys, roof: number, ceiling: number, dt: number, frozen = false): { landed: boolean; clear: boolean } {
  if (keys.fly && !f.was) f.boost = f.up < HOVER;
  f.was = keys.fly;
  const lift = frozen ? 0 : keys.lift;
  if (lift) f.boost = false;
  const want = !keys.fly ? -8 : f.boost ? 5 : lift * 7;
  f.v += (want - f.v) * Math.min(1, dt * (keys.fly ? 6 : 3));
  f.up += f.v * dt;
  if (f.boost && f.up >= HOVER) [f.boost, f.v] = [false, 0.6];
  const low = roof ? roof + 0.25 : 0;
  let clear = true;
  if (f.up <= low) {
    clear = !roof || (keys.fly && lift >= 0);
    f.up = low;
    f.v = Math.max(0, f.v);
    if (!roof && keys.fly && lift < 0) return { landed: true, clear };
  }
  if (f.up >= ceiling) {
    f.up = ceiling;
    f.v = Math.min(0, f.v);
  }
  return { landed: false, clear };
}
