import { useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import {
  bearingDeg, crossTrackM, distanceM, etaSeconds, METERS_PER_NM, relativeBearing, type LatLon,
} from '../nav/geo';
import { MIN_COG_SPEED_KN } from './useGps';
import type { GpsFix, Waypoint } from '../types';

export const ARRIVAL_RADIUS_M = 30;
/** Slow down warning distance. */
export const APPROACH_M = 0.25 * METERS_PER_NM;
/** A fix older than this is considered lost. */
export const STALE_MS = 10_000;

export type GotoData = {
  distanceM: number;
  bearingDeg: number;
  /** Where the arrow should point, relative to the bow/direction of travel (-180..180). */
  arrowDeg: number | null;
  xteM: number | null;
  etaSec: number | null;
  /** Speed of approach along the line to the target, knots (VMG). Negative = moving away. */
  vmgKn: number | null;
  phase: 'far' | 'approach' | 'arrived';
};

export function useGoto(target: Waypoint | null, fix: GpsFix | null, headingDeg: number | null) {
  const [start, setStart] = useState<LatLon | null>(null);
  const announced = useRef<string | null>(null);

  // The leg starts from where we were when the target was selected.
  useEffect(() => {
    setStart(target && fix ? { lat: fix.lat, lon: fix.lon } : null);
    announced.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id]);

  const data = useMemo<GotoData | null>(() => {
    if (!target || !fix) return null;
    const dist = distanceM(fix, target);
    const brg = bearingDeg(fix, target);
    const moving = fix.sogKn != null && fix.sogKn >= MIN_COG_SPEED_KN && fix.cogDeg != null;
    const ref = moving ? fix.cogDeg! : headingDeg;
    const vmg =
      moving && fix.sogKn != null ? fix.sogKn * Math.cos(((brg - fix.cogDeg!) * Math.PI) / 180) : null;
    return {
      distanceM: dist,
      bearingDeg: brg,
      arrowDeg: ref != null ? relativeBearing(ref, brg) : null,
      xteM: start && distanceM(start, target) > 50 ? crossTrackM(start, target, fix) : null,
      etaSec: vmg != null ? etaSeconds(dist, vmg) : null,
      vmgKn: vmg,
      phase: dist <= ARRIVAL_RADIUS_M ? 'arrived' : dist <= APPROACH_M ? 'approach' : 'far',
    };
  }, [target, fix, headingDeg, start]);

  // Haptic cue once per phase change.
  useEffect(() => {
    if (!target || !data || data.phase === 'far') return;
    const tag = `${target.id}:${data.phase}`;
    if (announced.current === tag) return;
    announced.current = tag;
    Haptics.notificationAsync(
      data.phase === 'arrived' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    ).catch(() => {});
  }, [data, target]);

  return data;
}
