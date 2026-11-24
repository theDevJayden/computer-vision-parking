import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Spot } from '../services/DetectionService';
import type { SpotSince } from '../hooks/useSpotTimers';

interface Props {
  spots: Spot[];
  since: SpotSince;
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

function duration(ms: number): string {
  const m = Math.floor(ms / 60000);
  if (m < 1) return '<1m';
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Free count per zone, then every spot (free first) with how long it has been in its status. */
export function SpotList({ spots, since, now, selectedId, onSelect }: Props) {
  const zones = new Map<string, { free: number; total: number }>();
  for (const s of spots) {
    if (!s.zone) continue;
    const z = zones.get(s.zone) ?? { free: 0, total: 0 };
    z.total += 1;
    if (s.status === 'free') z.free += 1;
    zones.set(s.zone, z);
  }
  const sorted = [...spots].sort(
    (a, b) =>
      (a.status === 'free' ? 0 : 1) - (b.status === 'free' ? 0 : 1) ||
      a.id.localeCompare(b.id, undefined, { numeric: true }),
  );

  return (
    <View style={styles.wrap}>
      {zones.size > 0 && (
        <>
          <Text style={styles.title}>By zone</Text>
          <View style={styles.zones}>
            {[...zones.entries()]
              .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
              .map(([name, z]) => (
                <View
                  key={name}
                  style={[styles.zone, z.free === 0 && styles.zoneFull]}
                  accessibilityLabel={`Zone ${name}: ${z.free} of ${z.total} free`}
                >
                  <Text style={styles.zoneName}>{name}</Text>
                  <Text style={[styles.zoneFree, z.free === 0 && styles.zoneFreeFull]}>{z.free}</Text>
                  <Text style={styles.zoneTotal}>/{z.total}</Text>
                </View>
              ))}
          </View>
        </>
      )}

      <Text style={styles.title}>Spots</Text>
      {sorted.map((s) => {
        const free = s.status === 'free';
        const selected = s.id === selectedId;
        const t = since[s.id];
        return (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`Spot ${s.id}, ${free ? 'free' : 'occupied'}${t ? ` for ${duration(now - t)}` : ''}`}
            onPress={() => onSelect(selected ? null : s.id)}
            style={[styles.row, selected && styles.rowSelected]}
          >
            <Text style={[styles.icon, free ? styles.free : styles.occupied]}>{free ? '✓' : '✕'}</Text>
            <Text style={styles.id}>{s.id}</Text>
            <Text style={[styles.status, free ? styles.free : styles.occupied]}>{free ? 'Free' : 'Occupied'}</Text>
            <Text style={styles.time}>{t ? duration(now - t) : ''}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 4 },
  title: { color: '#94a3b8', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '600', marginTop: 8 },
  zones: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  zone: { flexDirection: 'row', alignItems: 'baseline', gap: 4, backgroundColor: '#1e293b', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  zoneFull: { backgroundColor: '#3f1d1d' },
  zoneName: { color: '#cbd5e1', fontWeight: '700', fontSize: 13 },
  zoneFree: { color: '#4ade80', fontWeight: '800', fontSize: 18 },
  zoneFreeFull: { color: '#f87171' },
  zoneTotal: { color: '#64748b', fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 6 },
  rowSelected: { backgroundColor: '#1e3a8a' },
  icon: { width: 16, textAlign: 'center', fontWeight: '800' },
  id: { color: '#e2e8f0', fontWeight: '700', width: 40 },
  status: { flex: 1, fontSize: 14 },
  free: { color: '#4ade80' },
  occupied: { color: '#f87171' },
  time: { color: '#94a3b8', fontSize: 13, fontVariant: ['tabular-nums'] },
});
