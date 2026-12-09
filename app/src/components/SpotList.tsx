import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Spot } from '../services/DetectionService';
import type { SpotSince } from '../hooks/useSpotTimers';
import { colors, rounded, spacing, type } from '../theme';
import { LEVEL_COLOR, levelOfCounts } from '../utils/level';
import { Card } from './Card';
import { Icon } from './Icon';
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

/** A card with the free count per zone, then a card with every spot (free first) and how long it has been in its status. */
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
    <>
      {zones.size > 0 && (
        <Card>
          <SectionLabel icon="layers">By zone</SectionLabel>
          <View style={styles.zones}>
            {[...zones.entries()]
              .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
              .map(([name, z]) => {
                const level = levelOfCounts(z.free, z.total);
                return (
                  <View
                    key={name}
                    style={[styles.zone, level === 'full' && styles.zoneFull]}
                    accessibilityLabel={`Zone ${name}: ${z.free} of ${z.total} free`}
                  >
                    <View style={styles.zoneTop}>
                      <Text style={styles.zoneName}>{name}</Text>
                      <Text style={styles.zoneCount}>
                        <Text style={[styles.zoneFree, { color: LEVEL_COLOR[level] }]}>{z.free}</Text>/{z.total}
                      </Text>
                    </View>
                    <View style={styles.zoneTrack}>
                      <View
                        style={[styles.zoneFill, { width: `${z.total > 0 ? (z.free / z.total) * 100 : 0}%`, backgroundColor: LEVEL_COLOR[level] }]}
                      />
                    </View>
                    <Text style={styles.zoneCaption}>free</Text>
                  </View>
                );
              })}
          </View>
        </Card>
      )}

      <Card style={styles.spotsCard}>
        <SectionLabel icon="list">Spots</SectionLabel>
        <View>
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
                style={({ pressed }) => [styles.row, selected && styles.rowSelected, pressed && styles.pressed]}
              >
                <View style={[styles.bay, selected && styles.baySelected]}>
                  <Text style={[styles.bayText, selected && styles.bayTextSelected]}>{s.id}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: free ? colors.freeSoft : colors.occupiedSoft }]}>
                  <Icon name={free ? 'check' : 'x'} size={12} color={free ? colors.free : colors.occupied} />
                  <Text style={[styles.pillText, { color: free ? colors.free : colors.occupied }]}>{free ? 'Free' : 'Occupied'}</Text>
                </View>
                <View style={styles.spacer} />
                <Text style={styles.time}>{t ? duration(now - t) : ''}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  zones: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  zone: {
    flexGrow: 1,
    flexBasis: '45%',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
    borderRadius: rounded.md,
    padding: spacing.md,
  },
  zoneFull: { backgroundColor: colors.occupiedSoft },
  zoneTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  zoneName: { ...type.stat, fontSize: 22, lineHeight: 26, color: colors.text },
  zoneCount: { ...type.data, color: colors.textMuted },
  zoneFree: { ...type.stat, fontSize: 18, lineHeight: 22 },
  zoneTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surface, overflow: 'hidden' },
  zoneFill: { height: '100%', borderRadius: 3 },
  zoneCaption: { ...type.label, fontSize: 12, lineHeight: 16, color: colors.textMuted },
  spotsCard: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: rounded.sm,
  },
  rowSelected: { backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  bay: { minWidth: 48, paddingVertical: 4, paddingHorizontal: 6, backgroundColor: colors.surfaceMuted, borderRadius: rounded.sm, alignItems: 'center' },
  baySelected: { backgroundColor: colors.primary },
  bayText: { ...type.data, color: colors.text },
  bayTextSelected: { color: colors.onPrimary },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: rounded.pill, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { ...type.label, fontSize: 12, lineHeight: 16 },
  spacer: { flex: 1 },
  time: { ...type.data, color: colors.textMuted },
});
