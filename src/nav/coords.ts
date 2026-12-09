/** Parsing and formatting of marine coordinates: DD, DDM (deg + decimal minutes), DMS. */

export type CoordFormat = 'DD' | 'DDM' | 'DMS';
export type Axis = 'lat' | 'lon';

const HEMI = { N: 1, S: -1, E: 1, W: -1, O: -1 } as const; // O = Ouest (French)

/**
 * Parse a single coordinate such as `43.2965`, `43°17.790'N`, `43 17 47.4 N`, `-5.3698`, `5°22'11"E`.
 * Returns null if the text is invalid or out of range for the axis.
 */
export function parseCoordinate(input: string, axis: Axis): number | null {
  let s = input.trim().toUpperCase().replace(/,/g, '.');
  if (!s) return null;

  let sign = 1;
  const hemi = s.match(/[NSEWO]/g);
  if (hemi) {
    if (hemi.length > 1) return null;
    const h = hemi[0] as keyof typeof HEMI;
    if ((axis === 'lat') !== (h === 'N' || h === 'S')) return null; // N/S only for lat, E/W/O only for lon
    sign = HEMI[h];
    s = s.replace(/[NSEWO]/g, '');
  }
  if (s.includes('-')) {
    if (hemi) return null; // ambiguous: sign + hemisphere
    if (!/^\s*-/.test(s) || s.indexOf('-') !== s.lastIndexOf('-')) return null;
    sign = -1;
    s = s.replace('-', '');
  }

  const nums = s.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length > 3) return null;
  // reject stray characters other than separators
  if (/[^\d.\s°'′"″:]/.test(s)) return null;

  const [d, m = '0', sec = '0'] = nums;
  const D = Number(d);
  const M = Number(m);
  const S = Number(sec);
  if (nums.length >= 2 && (M >= 60 || !Number.isInteger(D))) return null;
  if (nums.length === 3 && (S >= 60 || !Number.isInteger(M))) return null;

  const value = sign * (D + M / 60 + S / 3600);
  const max = axis === 'lat' ? 90 : 180;
  return Math.abs(value) <= max ? value : null;
}

const pad = (n: number, w: number) => String(n).padStart(w, '0');

/** Format a coordinate. DDM is the usual marine format: `43°17.790'N`. */
export function formatCoordinate(value: number, axis: Axis, format: CoordFormat = 'DDM'): string {
  const hemi = axis === 'lat' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W';
  const abs = Math.abs(value);
  const dw = axis === 'lat' ? 2 : 3;
  if (format === 'DD') return `${abs.toFixed(5)}° ${hemi}`;
  if (format === 'DDM') {
    let d = Math.floor(abs);
    let m = Number(((abs - d) * 60).toFixed(3));
    if (m >= 60) { d += 1; m = 0; }
    return `${pad(d, dw)}°${m.toFixed(3).padStart(6, '0')}'${hemi}`;
  }
  let d = Math.floor(abs);
  let m = Math.floor((abs - d) * 60);
  let sec = Number((((abs - d) * 60 - m) * 60).toFixed(1));
  if (sec >= 60) { sec = 0; m += 1; }
  if (m >= 60) { m = 0; d += 1; }
  return `${pad(d, dw)}°${pad(m, 2)}'${sec.toFixed(1).padStart(4, '0')}"${hemi}`;
}

export const formatLatLon = (p: { lat: number; lon: number }, f: CoordFormat = 'DDM') =>
  `${formatCoordinate(p.lat, 'lat', f)}  ${formatCoordinate(p.lon, 'lon', f)}`;
