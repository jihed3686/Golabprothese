/** Navigation maths on a spherical Earth. Distances in metres, angles in degrees. */

export type LatLon = { lat: number; lon: number };

export const EARTH_RADIUS_M = 6_371_008.8;
export const METERS_PER_NM = 1852;
export const MS_TO_KNOTS = 3600 / METERS_PER_NM;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Normalise an angle to [0, 360). */
export const norm360 = (a: number) => ((a % 360) + 360) % 360;
/** Normalise an angle to (-180, 180]. */
export const norm180 = (a: number) => {
  const n = norm360(a);
  return n > 180 ? n - 360 : n;
};

export const metersToNm = (m: number) => m / METERS_PER_NM;
export const msToKnots = (ms: number) => ms * MS_TO_KNOTS;

/** Great-circle distance (haversine). */
export function distanceM(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial true bearing from a to b, 0..360. */
export function bearingDeg(a: LatLon, b: LatLon): number {
  const φ1 = rad(a.lat);
  const φ2 = rad(b.lat);
  const Δλ = rad(b.lon - a.lon);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return norm360(deg(Math.atan2(y, x)));
}

/** Point reached from `from` after `distM` on a true bearing (dead reckoning). */
export function destination(from: LatLon, bearing: number, distM: number): LatLon {
  const δ = distM / EARTH_RADIUS_M;
  const θ = rad(bearing);
  const φ1 = rad(from.lat);
  const λ1 = rad(from.lon);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 =
    λ1 +
    Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
  return { lat: deg(φ2), lon: norm180(deg(λ2)) };
}

/** Estimated position after sailing `minutes` at `speedKn` on `headingDeg` (no current). */
export function deadReckon(from: LatLon, headingDeg: number, speedKn: number, minutes: number): LatLon {
  const distM = speedKn * METERS_PER_NM * (minutes / 60);
  return destination(from, headingDeg, distM);
}

/**
 * Signed cross-track error: distance of `pos` from the leg start→end.
 * Positive = right of track, negative = left (looking toward `end`).
 */
export function crossTrackM(start: LatLon, end: LatLon, pos: LatLon): number {
  const d13 = distanceM(start, pos) / EARTH_RADIUS_M;
  const θ13 = rad(bearingDeg(start, pos));
  const θ12 = rad(bearingDeg(start, end));
  return Math.asin(Math.sin(d13) * Math.sin(θ13 - θ12)) * EARTH_RADIUS_M;
}

/** Time to go in seconds at the given speed over ground; null if not moving. */
export function etaSeconds(distM: number, sogKn: number): number | null {
  if (!(sogKn > 0.3)) return null;
  return distM / (sogKn / MS_TO_KNOTS);
}

/**
 * Heading to steer to make good `trackDeg` through water moving with a current.
 * `currentSetDeg` is the direction the current flows TOWARD.
 * Returns null when the boat cannot hold the track (current stronger than boat speed across track).
 */
export function courseToSteer(
  trackDeg: number,
  boatSpeedKn: number,
  currentSetDeg: number,
  currentKn: number,
): { headingDeg: number; sogKn: number } | null {
  if (boatSpeedKn <= 0) return null;
  const rel = rad(currentSetDeg - trackDeg);
  const across = currentKn * Math.sin(rel);
  if (Math.abs(across) >= boatSpeedKn) return null;
  const correction = Math.asin(-across / boatSpeedKn);
  const sog = boatSpeedKn * Math.cos(correction) + currentKn * Math.cos(rel);
  if (sog <= 0) return null;
  return { headingDeg: norm360(trackDeg + deg(correction)), sogKn: sog };
}

/** Relative bearing to the target, -180..180 (negative = target to port). */
export const relativeBearing = (headingDeg: number, bearingToTarget: number) =>
  norm180(bearingToTarget - headingDeg);

/** Magnetic → true: add easterly variation, subtract westerly. */
export const magneticToTrue = (mag: number, variationEastDeg: number) => norm360(mag + variationEastDeg);
export const trueToMagnetic = (tr: number, variationEastDeg: number) => norm360(tr - variationEastDeg);
