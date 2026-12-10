import * as Application from 'expo-application';
import { File, Directory, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { isNewer, LATEST_URL, parseRelease, type ReleaseInfo } from '../update/release';

export type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'uptodate' }
  | { kind: 'available'; release: ReleaseInfo }
  | { kind: 'downloading'; release: ReleaseInfo }
  | { kind: 'error'; message: string };

const installedBuild = Application.nativeBuildVersion ? Number(Application.nativeBuildVersion) : null;
export const installedVersionLabel = `${Application.nativeApplicationVersion ?? '?'} (build ${installedBuild ?? '?'})`;

/** In-app updater (Android): checks the latest GitHub Release, downloads the APK, opens the system installer. */
export function useUpdater() {
  const [state, setState] = useState<UpdateState>({ kind: 'idle' });

  const check = useCallback(async () => {
    if (Platform.OS !== 'android') return setState({ kind: 'idle' });
    setState({ kind: 'checking' });
    try {
      const res = await fetch(LATEST_URL, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(`GitHub a répondu ${res.status}`);
      const release = parseRelease(await res.json());
      if (!release) throw new Error('Aucune version installable trouvée');
      setState(isNewer(release.build, installedBuild) ? { kind: 'available', release } : { kind: 'uptodate' });
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error ? e.message : 'Vérification impossible (réseau ?)' });
    }
  }, []);

  const install = useCallback(async (release: ReleaseInfo) => {
    setState({ kind: 'downloading', release });
    try {
      const dir = new Directory(Paths.cache, 'updates');
      if (!dir.exists) dir.create();
      const file = await File.downloadFileAsync(release.apkUrl, new File(dir, `cap-mer-${release.build}.apk`), { idempotent: true });
      const contentUri = await getContentUriAsync(file.uri);
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        type: 'application/vnd.android.package-archive',
        flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
      });
      setState({ kind: 'available', release });
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error ? e.message : 'Téléchargement impossible' });
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  return { state, check, install };
}
