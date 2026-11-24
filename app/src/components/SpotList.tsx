import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Spot } from '../services/DetectionService';
import type { SpotSince } from '../hooks/useSpotTimers';
import { colors, rounded, spacing, type } from '../theme';
import { SectionLabel } from './SectionLabel';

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
          <SectionLabel>By zone</SectionLabel>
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

      <View style={styles.gap} />
      <SectionLabel>Spots</SectionLabel>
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
            <View style={styles.bay}>
              <Text style={styles.bayText}>{s.id}</Text>
            </View>
            <Text style={[styles.icon, free ? styles.free : styles.occupied]}>{free ? '✓' : '✕'}</Text>
            <Text style={[styles.status, free ? styles.free : styles.occupied]}>{free ? 'Free' : 'Occupied'}</Text>
            <Text style={styles.time}>{t ? duration(now - t) : ''}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: spacing.xs },
  gap: { height: spacing.sm },
  zones: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.xs },
  zone: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    backgroundColor: colors.surfaceRaised,
    borderRadius: rounded.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  zoneFull: { backgroundColor: colors.occupiedFill },
  zoneName: { ...type.title, fontSize: 18, color: colors.text },
  zoneFree: { ...type.title, fontSize: 22, color: colors.free },
  zoneFreeFull: { color: colors.occupied },
  zoneTotal: { color: colors.textFaint, fontSize: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
    paddingHorizontal: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  rowSelected: { borderLeftColor: colors.marking, backgroundColor: colors.surfaceRaised },
  bay: { width: 44, paddingVertical: 2, backgroundColor: colors.asphalt, borderWidth: 1, borderColor: colors.line, alignItems: 'center' },
  bayText: { ...type.data, color: colors.marking },
  icon: { width: 14, textAlign: 'center', fontWeight: '800' },
  status: { flex: 1, fontSize: 14 },
  free: { color: colors.free },
  occupied: { color: colors.occupied },
  time: { ...type.data, fontWeight: '400', color: colors.textMuted },
});
