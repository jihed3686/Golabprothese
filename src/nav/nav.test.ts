import { describe, expect, it } from 'vitest';
import {
  bearingDeg, courseToSteer, crossTrackM, deadReckon, destination, distanceM, etaSeconds, norm180, relativeBearing,
} from './geo';
import { formatCoordinate, parseCoordinate } from './coords';

const marseille = { lat: 43.2965, lon: 5.3698 };
const ajaccio = { lat: 41.9192, lon: 8.7386 };

describe('geo', () => {
  it('distance Marseille–Ajaccio ≈ 170 NM-ish (about 315 km)', () => {
    const km = distanceM(marseille, ajaccio) / 1000;
    expect(km).toBeGreaterThan(300);
    expect(km).toBeLessThan(330);
  });
  it('1 minute of latitude = 1 NM', () => {
    expect(distanceM({ lat: 40, lon: 5 }, { lat: 40 + 1 / 60, lon: 5 })).toBeCloseTo(1852, -1);
  });
  it('bearings: due east / north / south-west', () => {
    expect(bearingDeg({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(90, 5);
    expect(bearingDeg({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(0, 5);
    expect(bearingDeg({ lat: 10, lon: 10 }, { lat: 9, lon: 9 })).toBeGreaterThan(180);
  });
  it('destination is the inverse of distance/bearing', () => {
    const p = destination(marseille, 123, 5000);
    expect(distanceM(marseille, p)).toBeCloseTo(5000, 0);
    expect(bearingDeg(marseille, p)).toBeCloseTo(123, 1);
  });
  it('dead reckoning: 6 kn for 10 min = 1 NM', () => {
    const p = deadReckon({ lat: 43, lon: 5 }, 0, 6, 10);
    expect(distanceM({ lat: 43, lon: 5 }, p)).toBeCloseTo(1852, 0);
  });
  it('cross-track sign: right is positive', () => {
    const a = { lat: 0, lon: 0 };
    const b = { lat: 1, lon: 0 }; // heading north
    expect(crossTrackM(a, b, { lat: 0.5, lon: 0.01 })).toBeGreaterThan(0); // east = right
    expect(crossTrackM(a, b, { lat: 0.5, lon: -0.01 })).toBeLessThan(0);
    expect(Math.abs(crossTrackM(a, b, { lat: 0.5, lon: 0 }))).toBeLessThan(1);
  });
  it('ETA', () => {
    expect(etaSeconds(1852, 1)).toBeCloseTo(3600, 5);
    expect(etaSeconds(1000, 0)).toBeNull();
  });
  it('relative bearing wraps', () => {
    expect(relativeBearing(350, 10)).toBe(20);
    expect(relativeBearing(10, 350)).toBe(-20);
    expect(norm180(540)).toBe(180);
  });
  it('course to steer: crossing current is compensated into the current', () => {
    const r = courseToSteer(0, 10, 90, 2)!; // track north, current flows east → steer west of north
    expect(r.headingDeg).toBeGreaterThan(340);
    expect(r.headingDeg).toBeLessThan(360);
    expect(r.sogKn).toBeCloseTo(Math.sqrt(100 - 4), 5);
    expect(courseToSteer(0, 2, 90, 3)).toBeNull();
    // following current adds speed
    expect(courseToSteer(0, 6, 0, 2)!.sogKn).toBeCloseTo(8, 5);
  });
});

describe('coordinates', () => {
  it('parses DD, DDM, DMS and hemispheres', () => {
    expect(parseCoordinate('43.2965', 'lat')).toBeCloseTo(43.2965, 6);
    expect(parseCoordinate("43°17.790'N", 'lat')).toBeCloseTo(43.2965, 5);
    expect(parseCoordinate('43 17 47.4 N', 'lat')).toBeCloseTo(43.2965, 5);
    expect(parseCoordinate("5°22.188'E", 'lon')).toBeCloseTo(5.3698, 5);
    expect(parseCoordinate("5°22.188'W", 'lon')).toBeCloseTo(-5.3698, 5);
    expect(parseCoordinate("5°22.188'O", 'lon')).toBeCloseTo(-5.3698, 5);
    expect(parseCoordinate('-5,3698', 'lon')).toBeCloseTo(-5.3698, 6);
  });
  it('rejects wrong axis, range, minutes and mixed sign/hemisphere', () => {
    expect(parseCoordinate('43.2 E', 'lat')).toBeNull();
    expect(parseCoordinate('5.3 N', 'lon')).toBeNull();
    expect(parseCoordinate('91', 'lat')).toBeNull();
    expect(parseCoordinate('181', 'lon')).toBeNull();
    expect(parseCoordinate("43°75'N", 'lat')).toBeNull();
    expect(parseCoordinate('-43 N', 'lat')).toBeNull();
    expect(parseCoordinate('', 'lat')).toBeNull();
    expect(parseCoordinate('abc', 'lat')).toBeNull();
  });
  it('formats and round-trips', () => {
    expect(formatCoordinate(43.2965, 'lat', 'DDM')).toBe("43°17.790'N");
    expect(formatCoordinate(-5.3698, 'lon', 'DDM')).toBe("005°22.188'W");
    expect(formatCoordinate(43.2965, 'lat', 'DMS')).toBe('43°17\'47.4"N');
    expect(formatCoordinate(43.2965, 'lat', 'DD')).toBe('43.29650° N');
    for (const v of [43.2965, -5.3698, 0.0001, 89.9999]) {
      const axis = Math.abs(v) > 89 ? 'lat' : 'lon';
      expect(parseCoordinate(formatCoordinate(v, axis, 'DDM'), axis)).toBeCloseTo(v, 4);
    }
  });
});
