import { describe, expect, it } from 'vitest';
import { isNewer, parseRelease, REPO } from './release';

const ok = {
  tag_name: 'build-42',
  name: 'Cap Mer build 42',
  assets: [{ name: 'cap-mer-42.apk', browser_download_url: `https://github.com/${REPO}/releases/download/build-42/cap-mer-42.apk` }],
};

describe('release', () => {
  it('parses a valid release', () => {
    expect(parseRelease(ok)).toEqual({ build: 42, apkUrl: ok.assets[0].browser_download_url, name: 'Cap Mer build 42' });
  });
  it('rejects malformed, foreign or apk-less releases', () => {
    expect(parseRelease(null)).toBeNull();
    expect(parseRelease({ ...ok, tag_name: 'v1.0' })).toBeNull();
    expect(parseRelease({ ...ok, assets: [] })).toBeNull();
    expect(parseRelease({ ...ok, assets: [{ name: 'x.apk', browser_download_url: 'https://evil.example/x.apk' }] })).toBeNull();
  });
  it('compares builds', () => {
    expect(isNewer(43, 42)).toBe(true);
    expect(isNewer(42, 42)).toBe(false);
    expect(isNewer(42, null)).toBe(false);
  });
});
