import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors } from '../theme';

export function Stat({ label, value, unit, color, big }: { label: string; value: string; unit?: string; color?: string; big?: boolean }) {
  return (
    <View style={s.stat}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, big && { fontSize: 44 }, color ? { color } : null]} adjustsFontSizeToFit numberOfLines={1}>
        {value}
        {unit ? <Text style={s.statUnit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

export function Button({ title, onPress, kind = 'primary', disabled, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? colors.accent : kind === 'danger' ? colors.danger : 'transparent';
  const fg = kind === 'ghost' ? colors.accent : colors.bg;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: colors.accent, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }, style]}
    >
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Banner({ text, kind }: { text: string; kind: 'warn' | 'danger' | 'ok' }) {
  return (
    <View style={[s.banner, { backgroundColor: colors[kind] }]}>
      <Text style={s.bannerText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  stat: { flex: 1, minWidth: 130, padding: 10 },
  statLabel: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
  statValue: { color: colors.text, fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statUnit: { fontSize: 14, color: colors.muted, fontWeight: '400' },
  btn: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', minHeight: 48 },
  btnText: { fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 10, marginBottom: 12 },
  banner: { borderRadius: 12, padding: 14, marginBottom: 12 },
  bannerText: { color: colors.bg, fontWeight: '800', fontSize: 16, textAlign: 'center' },
});
