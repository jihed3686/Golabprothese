/** Pure helpers to read the latest GitHub Release published by the CI (tag `build-N`, asset `cap-mer-N.apk`). */

export const REPO = 'jihed3686/Golabprothese';
export const LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`;

export type ReleaseInfo = { build: number; apkUrl: string; name: string };

type GhRelease = { tag_name?: unknown; name?: unknown; assets?: unknown };

export function parseRelease(json: unknown): ReleaseInfo | null {
  const r = json as GhRelease | null;
  if (!r || typeof r.tag_name !== 'string') return null;
  const m = /^build-(\d+)$/.exec(r.tag_name);
  if (!m || !Array.isArray(r.assets)) return null;
  const apk = (r.assets as { name?: unknown; browser_download_url?: unknown }[]).find(
    (a) => typeof a?.name === 'string' && a.name.endsWith('.apk') && typeof a.browser_download_url === 'string',
  );
  if (!apk) return null;
  const url = apk.browser_download_url as string;
  // Only ever download from this repo's releases over HTTPS.
  if (!url.startsWith(`https://github.com/${REPO}/releases/download/`)) return null;
  return { build: Number(m[1]), apkUrl: url, name: typeof r.name === 'string' ? r.name : r.tag_name };
}

export const isNewer = (remoteBuild: number, installedBuild: number | null) =>
  installedBuild != null && Number.isFinite(installedBuild) && remoteBuild > installedBuild;
