import { Text, StyleSheet } from 'react-native';
import { installedVersionLabel, type UpdateState } from '../hooks/useUpdater';
import type { ReleaseInfo } from '../update/release';
import { colors } from '../theme';
import { Button, Card } from './ui';

export function UpdateCard({ state, onCheck, onInstall }: {
  state: UpdateState; onCheck: () => void; onInstall: (r: ReleaseInfo) => void;
}) {
  const status =
    state.kind === 'checking' ? 'Vérification…'
    : state.kind === 'uptodate' ? 'Vous avez la dernière version.'
    : state.kind === 'available' ? `Nouvelle version disponible : build ${state.release.build}`
    : state.kind === 'downloading' ? 'Téléchargement de la mise à jour…'
    : state.kind === 'error' ? `Erreur : ${state.message}`
    : '';
  return (
    <Card>
      <Text style={s.h}>Mise à jour de l'appli</Text>
      <Text style={s.hint}>Version installée : {installedVersionLabel}</Text>
      {status ? <Text style={[s.hint, state.kind === 'error' && { color: colors.danger }]}>{status}</Text> : null}
      {state.kind === 'available' ? (
        <Button title={`Installer le build ${state.release.build}`} onPress={() => onInstall(state.release)} />
      ) : (
        <Button title="Vérifier les mises à jour" kind="ghost" disabled={state.kind === 'checking' || state.kind === 'downloading'} onPress={onCheck} />
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  h: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  hint: { color: colors.muted, fontSize: 13, marginBottom: 8 },
});
