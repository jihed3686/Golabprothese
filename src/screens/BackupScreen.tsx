import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card } from '../components/ui';
import { type CoordFormat, formatLatLon } from '../nav/coords';
import { formatDeg, formatDistance } from '../nav/format';
import { deadReckon, distanceM, type LatLon } from '../nav/geo';
import { colors } from '../theme';
import type { GpsFix } from '../types';

/**
 * Fallback when GPS/electronics fail: dead reckoning from the last known fix
 * (distance = speed × time; 1 NM = 1852 m) and a VHF distress reminder.
 */
export function BackupScreen({ lastFix, headingDeg, format, now }: {
  lastFix: GpsFix | null; headingDeg: number | null; format: CoordFormat; now: number;
}) {
  const [hdg, setHdg] = useState('');
  const [spd, setSpd] = useState('');
  const [min, setMin] = useState('');

  const h = hdg === '' ? headingDeg : Number(hdg);
  const v = Number(spd);
  const t = Number(min);
  const ok = lastFix && h != null && isFinite(h) && v >= 0 && t >= 0 && spd !== '' && min !== '';
  const est: LatLon | null = ok ? deadReckon(lastFix, h!, v, t) : null;
  const ageMin = lastFix ? Math.round((now - lastFix.timestamp) / 60000) : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 12 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={s.h}>Dernière position connue</Text>
        <Text style={s.val}>{lastFix ? formatLatLon(lastFix, format) : 'Aucune'}</Text>
        {ageMin != null && <Text style={s.hint}>il y a {ageMin} min</Text>}
      </Card>

      <Card>
        <Text style={s.h}>Navigation à l'estime</Text>
        <Text style={s.hint}>Cap compas (vide = compas du téléphone : {headingDeg != null ? formatDeg(headingDeg) : 'indisponible'})</Text>
        <TextInput style={s.input} keyboardType="numeric" placeholder="Cap (°)" placeholderTextColor={colors.muted} value={hdg} onChangeText={setHdg} />
        <TextInput style={s.input} keyboardType="decimal-pad" placeholder="Vitesse (nœuds)" placeholderTextColor={colors.muted} value={spd} onChangeText={setSpd} />
        <TextInput style={s.input} keyboardType="numeric" placeholder="Temps écoulé depuis la dernière position (min)" placeholderTextColor={colors.muted} value={min} onChangeText={setMin} />
        {est && lastFix ? (
          <>
            <Text style={s.hint}>Position estimée (dérive due au courant/vent non comprise) :</Text>
            <Text style={s.val}>{formatLatLon(est, format)}</Text>
            <Text style={s.hint}>Distance parcourue : {formatDistance(distanceM(lastFix, est))}</Text>
          </>
        ) : (
          <Text style={s.hint}>Renseignez vitesse et temps pour obtenir la position estimée.</Text>
        )}
      </Card>

      <Card style={{ borderColor: colors.danger }}>
        <Text style={[s.h, { color: colors.danger }]}>Secours</Text>
        <View>
          <Text style={s.hint}>• VHF canal 16 : « MAYDAY » ×3 en cas de détresse, puis nom du bateau, position, nature du danger, personnes à bord.</Text>
          <Text style={s.hint}>• Dans les eaux françaises, CROSS : VHF 16 ou 196 depuis un mobile.</Text>
          <Text style={s.hint}>• Si le positionnement devient incertain : rejoignez un point sûr, restez loin des hauts-fonds, ne comptez pas que sur l'écran du téléphone.</Text>
        </View>
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  h: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  val: { color: colors.text, fontSize: 18, fontWeight: '700', marginVertical: 4 },
  hint: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: colors.bg, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 8 },
});
