import { type ReactNode, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card } from '../components/ui';
import { type CoordFormat, formatLatLon, parseCoordinate } from '../nav/coords';
import { colors } from '../theme';
import type { GpsFix, Waypoint } from '../types';

const FORMATS: CoordFormat[] = ['DDM', 'DD', 'DMS'];
const HINT: Record<CoordFormat, string> = {
  DDM: `43°17.790'N   5°22.188'E`,
  DD: '43.2965   5.3698',
  DMS: `43°17'47.4"N   5°22'11.3"E`,
};

export function WaypointsScreen({ waypoints, fix, format, setFormat, onAdd, onDelete, onGo, updateCard }: {
  updateCard?: ReactNode;
  waypoints: Waypoint[]; fix: GpsFix | null; format: CoordFormat; setFormat: (f: CoordFormat) => void;
  onAdd: (w: Omit<Waypoint, 'id'>) => void; onDelete: (id: string) => void; onGo: (w: Waypoint) => void;
}) {
  const [name, setName] = useState('');
  const [latTxt, setLatTxt] = useState('');
  const [lonTxt, setLonTxt] = useState('');

  const lat = parseCoordinate(latTxt, 'lat');
  const lon = parseCoordinate(lonTxt, 'lon');
  const valid = lat !== null && lon !== null;

  const add = () => {
    if (!valid) return;
    onAdd({ name: name.trim() || 'Point', lat, lon });
    setName(''); setLatTxt(''); setLonTxt('');
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 12 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={s.h}>Format d'affichage</Text>
        <View style={s.row}>
          {FORMATS.map((f) => (
            <Button key={f} title={f} kind={f === format ? 'primary' : 'ghost'} onPress={() => setFormat(f)} style={{ flex: 1 }} />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={s.h}>Nouveau point</Text>
        <TextInput style={s.input} placeholder="Nom (mouillage, épave, spot…)" placeholderTextColor={colors.muted} value={name} onChangeText={setName} />
        <TextInput style={[s.input, latTxt && lat === null ? s.bad : null]} placeholder="Latitude  ex. 43°17.790'N" placeholderTextColor={colors.muted}
          value={latTxt} onChangeText={setLatTxt} autoCapitalize="characters" autoCorrect={false} />
        <TextInput style={[s.input, lonTxt && lon === null ? s.bad : null]} placeholder="Longitude  ex. 5°22.188'E" placeholderTextColor={colors.muted}
          value={lonTxt} onChangeText={setLonTxt} autoCapitalize="characters" autoCorrect={false} />
        <Text style={s.hint}>Exemple {format} : {HINT[format]}. Vérifiez N/S et E/W (O = ouest) : une inversion vous envoie au mauvais endroit.</Text>
        {valid && <Text style={s.ok}>→ {formatLatLon({ lat, lon }, format)}</Text>}
        <View style={s.row}>
          <Button title="Enregistrer" onPress={add} disabled={!valid} style={{ flex: 1 }} />
          <Button
            title="Ma position"
            kind="ghost"
            disabled={!fix}
            style={{ flex: 1 }}
            onPress={() => fix && onAdd({ name: name.trim() || `Position ${new Date().toLocaleTimeString()}`, lat: fix.lat, lon: fix.lon })}
          />
        </View>
      </Card>

      <Text style={s.h}>Points enregistrés</Text>
      {waypoints.length === 0 && <Text style={s.hint}>Aucun point pour l'instant.</Text>}
      {waypoints.map((w) => (
        <Card key={w.id}>
          <Text style={s.name}>{w.name}</Text>
          <Text style={s.hint}>{formatLatLon(w, format)}</Text>
          <View style={s.row}>
            <Button title="Aller" onPress={() => onGo(w)} style={{ flex: 1 }} />
            <Button
              title="Suppr."
              kind="ghost"
              style={{ flex: 1 }}
              onPress={() => Alert.alert('Supprimer ?', w.name, [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Supprimer', style: 'destructive', onPress: () => onDelete(w.id) },
              ])}
            />
          </View>
        </Card>
      ))}
      {updateCard}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  h: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  input: { backgroundColor: colors.bg, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 8 },
  bad: { borderColor: colors.danger },
  hint: { color: colors.muted, fontSize: 12, marginBottom: 6 },
  ok: { color: colors.ok, marginBottom: 6, fontWeight: '600' },
  name: { color: colors.text, fontSize: 18, fontWeight: '700' },
});
