import type { LatLon } from './nav/geo';

export type Waypoint = LatLon & { id: string; name: string };

export type GpsFix = LatLon & {
  /** Speed over ground, knots (null until the device reports one). */
  sogKn: number | null;
  /** Course over ground, degrees true (null when stationary / unknown). */
  cogDeg: number | null;
  accuracyM: number | null;
  timestamp: number;
};
