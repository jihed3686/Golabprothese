import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Waypoint } from './types';

const KEY = 'waypoints.v1';

export async function loadWaypoints(): Promise<Waypoint[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((w) => w && typeof w.lat === 'number' && typeof w.lon === 'number' && typeof w.name === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function saveWaypoints(list: Waypoint[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}
