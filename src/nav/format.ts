import { METERS_PER_NM } from './geo';

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  const nm = m / METERS_PER_NM;
  return `${nm.toFixed(nm < 10 ? 2 : 1)} NM`;
}

export function formatDuration(sec: number | null): string {
  if (sec === null || !isFinite(sec)) return '--:--';
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

export const formatDeg = (d: number) => `${String(Math.round(d) % 360).padStart(3, '0')}°`;
