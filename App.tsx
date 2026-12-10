import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banner } from './src/components/ui';
import { UpdateCard } from './src/components/UpdateCard';
import { useGps } from './src/hooks/useGps';
import { useUpdater } from './src/hooks/useUpdater';
import type { CoordFormat } from './src/nav/coords';
import { BackupScreen } from './src/screens/BackupScreen';
import { MapScreen } from './src/screens/MapScreen';
import { NavigateScreen } from './src/screens/NavigateScreen';
import { WaypointsScreen } from './src/screens/WaypointsScreen';
import { loadWaypoints, saveWaypoints } from './src/storage';
import { colors } from './src/theme';
import type { Waypoint } from './src/types';

type Tab = 'nav' | 'map' | 'points' | 'backup';
const TABS: { id: Tab; label: string }[] = [
  { id: 'nav', label: 'Naviguer' },
  { id: 'map', label: 'Carte' },
  { id: 'points', label: 'Points' },
  { id: 'backup', label: 'Secours' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets(); // Android edge-to-edge: keep UI clear of status/navigation bars
  useKeepAwake(); // the screen must stay on while navigating
  const gps = useGps();
  const updater = useUpdater();
  const [tab, setTab] = useState<Tab>('nav');
  const [format, setFormat] = useState<CoordFormat>('DDM');
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [target, setTarget] = useState<Waypoint | null>(null);
  const [now, setNow] = useState(Date.now());
  const [lastFix, setLastFix] = useState(gps.fix);

  useEffect(() => { loadWaypoints().then(setWaypoints); }, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (gps.fix) setLastFix(gps.fix); }, [gps.fix]);

  const persist = useCallback((list: Waypoint[]) => { setWaypoints(list); saveWaypoints(list).catch(() => {}); }, []);

  return (
    <View style={[s.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <StatusBar style="light" />
      {updater.state.kind === 'available' && (
        <Pressable onPress={() => setTab('points')} style={{ paddingHorizontal: 12, paddingTop: 8 }}>
          <Banner kind="ok" text={`Mise à jour disponible (build ${updater.state.release.build}) — touchez pour installer`} />
        </Pressable>
      )}
      <View style={s.body}>
        {tab === 'nav' && <NavigateScreen gps={gps} target={target} format={format} now={now} onStop={() => setTarget(null)} />}
        {tab === 'map' && <MapScreen gps={gps} target={target} waypoints={waypoints} format={format} onGo={(w) => { setTarget(w); setTab('nav'); }} />}
        {tab === 'points' && (
          <WaypointsScreen
            waypoints={waypoints}
            fix={gps.fix}
            format={format}
            setFormat={setFormat}
            updateCard={<UpdateCard state={updater.state} onCheck={updater.check} onInstall={updater.install} />}
            onAdd={(w) => persist([...waypoints, { ...w, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }])}
            onDelete={(id) => { persist(waypoints.filter((w) => w.id !== id)); if (target?.id === id) setTarget(null); }}
            onGo={(w) => { setTarget(w); setTab('nav'); }}
          />
        )}
        {tab === 'backup' && <BackupScreen lastFix={lastFix} headingDeg={gps.headingDeg} format={format} now={now} />}
      </View>
      <View style={[s.tabs, { paddingBottom: insets.bottom }]}>
        {TABS.map((t) => (
          <Pressable key={t.id} style={s.tab} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }}>
            <Text style={[s.tabText, tab === t.id && { color: colors.accent }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1 },
  tabs: { flexDirection: 'row', borderTopColor: colors.border, borderTopWidth: 1, backgroundColor: colors.card },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  tabText: { color: colors.muted, fontWeight: '700', fontSize: 15 },
});
