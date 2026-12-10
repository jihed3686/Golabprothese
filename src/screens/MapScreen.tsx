import { Camera, type CameraRef, GeoJSONSource, Layer, Map as MapView, type StyleSpecification } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import type { GpsState } from '../hooks/useGps';
import { type CoordFormat, formatLatLon } from '../nav/coords';
import { colors } from '../theme';
import type { LatLon } from '../nav/geo';
import type { Waypoint } from '../types';

/**
 * Open-data basemap: OpenStreetMap (land, coast) + OpenSeaMap seamarks (buoys, lights, wrecks, rocks).
 * NOTE: tile.openstreetmap.org is fine for testing; for heavy/production use switch to a self-hosted
 * or third-party tile provider (see OSM tile usage policy).
 */
const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap contributors',
    },
    seamark: {
      type: 'raster',
      tiles: ['https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 18,
      attribution: '© OpenSeaMap contributors',
    },
  },
  layers: [
    { id: 'osm', type: 'raster', source: 'osm' },
    { id: 'seamark', type: 'raster', source: 'seamark' },
  ],
};

type FC = GeoJSON.FeatureCollection;
const empty: FC = { type: 'FeatureCollection', features: [] };
const line = (coords: [number, number][]): FC =>
  coords.length < 2 ? empty : { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }] };
const points = (pts: LatLon[]): FC => ({
  type: 'FeatureCollection',
  features: pts.map((p) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } })),
});

export function MapScreen({ gps, target, waypoints, format, onGo }: {
  gps: GpsState; target: Waypoint | null; waypoints: Waypoint[]; format: CoordFormat; onGo: (w: Waypoint) => void;
}) {
  const camera = useRef<CameraRef>(null);
  const centered = useRef(false);
  const [pending, setPending] = useState<LatLon | null>(null);
  const { fix, track } = gps;

  // Centre once on the first GPS fix.
  useEffect(() => {
    if (fix && !centered.current) {
      centered.current = true;
      camera.current?.flyTo({ center: [fix.lon, fix.lat], zoom: 14, duration: 800 });
    }
  }, [fix]);

  const trackData = useMemo(() => line(track.map((f) => [f.lon, f.lat])), [track]);
  const routeData = useMemo(
    () => (fix && target ? line([[fix.lon, fix.lat], [target.lon, target.lat]]) : empty),
    [fix, target],
  );
  const meData = useMemo(() => (fix ? points([fix]) : empty), [fix]);
  const wpData = useMemo(() => points(waypoints.filter((w) => w.id !== target?.id)), [waypoints, target]);
  const targetData = useMemo(() => (target ? points([target]) : empty), [target]);
  const pendingData = useMemo(() => (pending ? points([pending]) : empty), [pending]);

  return (
    <View style={s.root}>
      <MapView
        style={s.map}
        mapStyle={MAP_STYLE}
        onLongPress={(e) => {
          const [lon, lat] = e.nativeEvent.lngLat;
          setPending({ lat, lon });
        }}
      >
        <Camera ref={camera} initialViewState={{ center: [5.37, 43.3], zoom: 5 }} />
        <GeoJSONSource id="track" data={trackData}>
          <Layer id="track-line" type="line" paint={{ 'line-color': colors.accent, 'line-width': 3, 'line-opacity': 0.8 }} />
        </GeoJSONSource>
        <GeoJSONSource id="route" data={routeData}>
          <Layer id="route-line" type="line" paint={{ 'line-color': colors.warn, 'line-width': 3, 'line-dasharray': [2, 2] }} />
        </GeoJSONSource>
        <GeoJSONSource id="wps" data={wpData}>
          <Layer id="wps-dot" type="circle" paint={{ 'circle-radius': 6, 'circle-color': colors.muted, 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' }} />
        </GeoJSONSource>
        <GeoJSONSource id="target" data={targetData}>
          <Layer id="target-dot" type="circle" paint={{ 'circle-radius': 9, 'circle-color': colors.warn, 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' }} />
        </GeoJSONSource>
        <GeoJSONSource id="pending" data={pendingData}>
          <Layer id="pending-dot" type="circle" paint={{ 'circle-radius': 8, 'circle-color': colors.danger, 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' }} />
        </GeoJSONSource>
        <GeoJSONSource id="me" data={meData}>
          <Layer id="me-dot" type="circle" paint={{ 'circle-radius': 8, 'circle-color': colors.ok, 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' }} />
        </GeoJSONSource>
      </MapView>

      <View style={s.warn} pointerEvents="none">
        <Text style={s.warnText}>Carte indicative OpenStreetMap / OpenSeaMap — non officielle, incomplète pour les hauts-fonds.</Text>
      </View>

      <View style={s.controls}>
        {pending ? (
          <View style={s.sheet}>
            <Text style={s.sheetText}>{formatLatLon(pending, format)}</Text>
            <View style={s.row}>
              <Button
                title="Aller ici"
                style={{ flex: 1 }}
                onPress={() => {
                  onGo({ id: `map-${Date.now()}`, name: 'Point carte', ...pending });
                  setPending(null);
                }}
              />
              <Button title="Annuler" kind="ghost" style={{ flex: 1 }} onPress={() => setPending(null)} />
            </View>
          </View>
        ) : (
          <View style={s.row}>
            <Text style={s.hint}>Appui long sur la carte = choisir une destination</Text>
            <Button
              title="Ma position"
              disabled={!fix}
              onPress={() => fix && camera.current?.flyTo({ center: [fix.lon, fix.lat], zoom: 15, duration: 500 })}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  map: { flex: 1 },
  warn: { position: 'absolute', top: 8, left: 8, right: 8, backgroundColor: 'rgba(6,18,31,0.85)', borderRadius: 8, padding: 6 },
  warnText: { color: colors.warn, fontSize: 11, textAlign: 'center' },
  controls: { position: 'absolute', left: 8, right: 8, bottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(6,18,31,0.9)', borderRadius: 12, padding: 8 },
  hint: { flex: 1, color: colors.muted, fontSize: 12 },
  sheet: { backgroundColor: 'rgba(6,18,31,0.95)', borderRadius: 12, padding: 10, gap: 8 },
  sheetText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
