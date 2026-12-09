import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { msToKnots } from '../nav/geo';
import type { GpsFix } from '../types';

export type GpsState = {
  permission: 'unknown' | 'granted' | 'denied';
  fix: GpsFix | null;
  /** Compass heading (true if available, else magnetic), degrees. */
  headingDeg: number | null;
  /** Last ~500 fixes, oldest first (breadcrumb trail). */
  track: GpsFix[];
};

const MAX_TRACK = 500;
/** Below this speed the GPS course is noise: fall back to the compass. */
export const MIN_COG_SPEED_KN = 1;

export function useGps(): GpsState {
  const [permission, setPermission] = useState<GpsState['permission']>('unknown');
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [headingDeg, setHeading] = useState<number | null>(null);
  const trackRef = useRef<GpsFix[]>([]);
  const [track, setTrack] = useState<GpsFix[]>([]);

  useEffect(() => {
    let posSub: Location.LocationSubscription | undefined;
    let headSub: Location.LocationSubscription | undefined;
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') return setPermission('denied');
      setPermission('granted');

      posSub = await Location.watchPositionAsync(
        { accuracy: Location.LocationAccuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
        (loc) => {
          const c = loc.coords;
          const next: GpsFix = {
            lat: c.latitude,
            lon: c.longitude,
            sogKn: c.speed != null && c.speed >= 0 ? msToKnots(c.speed) : null,
            cogDeg: c.heading != null && c.heading >= 0 ? c.heading : null,
            accuracyM: c.accuracy,
            timestamp: loc.timestamp,
          };
          setFix(next);
          trackRef.current = [...trackRef.current, next].slice(-MAX_TRACK);
          setTrack(trackRef.current);
        },
      );
      headSub = await Location.watchHeadingAsync((h) => {
        setHeading(h.trueHeading >= 0 ? h.trueHeading : h.magHeading);
      });
      if (cancelled) {
        posSub.remove();
        headSub.remove();
      }
    })().catch(() => setPermission('denied'));

    return () => {
      cancelled = true;
      posSub?.remove();
      headSub?.remove();
    };
  }, []);

  return { permission, fix, headingDeg, track };
}
