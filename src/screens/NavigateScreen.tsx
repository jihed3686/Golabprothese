import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Banner, Button, Card, Stat } from '../components/ui';
import { STALE_MS, useGoto } from '../hooks/useGoto';
import type { GpsState } from '../hooks/useGps';
import { type CoordFormat, formatLatLon } from '../nav/coords';
import { formatDeg, formatDistance, formatDuration } from '../nav/format';
import { colors } from '../theme';
import type { Waypoint } from '../types';

export function NavigateScreen({ gps, target, format, now, onStop }: {
  gps: GpsState; target: Waypoint | null; format: CoordFormat; now: number; onStop: () => void;
}) {
  const { fix, headingDeg, permission } = gps;
  const nav = useGoto(target, fix, headingDeg);
  const stale = !fix || now - fix.timestamp > STALE_MS;

  return (
    <ScrollView contentContainerStyle={{ padding: 12 }}>
      {permission === 'denied' && <Banner kind="danger" text="Localisation refusée : activez-la dans les réglages du téléphone." />}
      {permission === 'granted' && stale && <Banner kind="warn" text="Signal GPS perdu : passez au mode Secours (compas + carte papier)." />}
      {nav?.phase === 'approach' && <Banner kind="warn" text="Approche : réduisez l'allure, veillez aux dangers." />}
      {nav?.phase === 'arrived' && <Banner kind="ok" text={`Arrivé sur « ${target?.name} »`} />}

      <Card>
        <Text style={s.small}>Position</Text>
        <Text style={s.pos}>{fix ? formatLatLon(fix, format) : '— en attente du GPS —'}</Text>
        <Text style={s.small}>Précision : {fix?.accuracyM != null ? `±${Math.round(fix.accuracyM)} m` : '—'}</Text>
      </Card>

      {target ? (
        <>
          <Card>
            <Text style={s.small}>Cap sur</Text>
            <Text style={s.target}>{target.name}</Text>
            <View style={s.arrowWrap}>
              {nav?.arrowDeg != null ? (
                <View style={[s.arrow, { transform: [{ rotate: `${nav.arrowDeg}deg` }] }]}>
                  <Text style={s.arrowText}>▲</Text>
                </View>
              ) : (
                <Text style={s.small}>Cap inconnu : déplacez-vous ou calibrez le compas</Text>
              )}
              <Text style={s.small}>La flèche indique où virer (haut = tout droit)</Text>
            </View>
          </Card>
          <Card style={s.grid}>
            <Stat big label="Distance" value={nav ? formatDistance(nav.distanceM) : '—'} />
            <Stat big label="Relèvement" value={nav ? formatDeg(nav.bearingDeg) : '—'} />
            <Stat label="COG (route fond)" value={fix?.cogDeg != null ? formatDeg(fix.cogDeg) : '—'} />
            <Stat label="SOG" value={fix?.sogKn != null ? fix.sogKn.toFixed(1) : '—'} unit="nd" />
            <Stat label="ETA" value={formatDuration(nav?.etaSec ?? null)} />
            <Stat
              label="Écart de route (côté)"
              value={nav?.xteM != null ? `${Math.abs(Math.round(nav.xteM))} m ${nav.xteM > 0 ? 'tribord' : 'bâbord'}` : '—'}
            />
          </Card>
          <Button title="Arrêter la navigation" kind="danger" onPress={onStop} />
        </>
      ) : (
        <Card>
          <Text style={s.target}>Aucune destination</Text>
          <Text style={s.small}>Allez dans « Points » pour saisir des coordonnées ou choisir un point enregistré.</Text>
        </Card>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  small: { color: colors.muted, fontSize: 13 },
  pos: { color: colors.text, fontSize: 20, fontWeight: '700', marginVertical: 4, fontVariant: ['tabular-nums'] },
  target: { color: colors.text, fontSize: 24, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  arrowWrap: { alignItems: 'center', paddingVertical: 8 },
  arrow: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: colors.accent, fontSize: 110, lineHeight: 120 },
});
