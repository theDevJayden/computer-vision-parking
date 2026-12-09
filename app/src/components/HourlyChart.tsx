import { StyleSheet, Text, View } from 'react-native';
import type { HourStat } from '../hooks/useOccupancyHistory';
import { colors, rounded, spacing, type } from '../theme';
import { SectionLabel } from './SectionLabel';

interface Props {
  stats: HourStat[];
  /** Shown next to the title when the numbers are not real. */
  demo?: boolean;
}

const HOURS = 12;

function pad(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

/** Bars of average % free per hour for the last 12 hours, busiest hour highlighted. */
export function HourlyChart({ stats, demo = false }: Props) {
  const now = new Date().getHours();
  const first = Math.max(0, now - HOURS + 1);
  const byHour = new Map(stats.map((s) => [s.hour, s]));
  const hours = Array.from({ length: now - first + 1 }, (_, i) => first + i);
  const withData = stats.filter((s) => s.hour >= first && s.avgTotal > 0);
  const busiest = withData.length
    ? withData.reduce((a, b) => (b.avgAvailable / b.avgTotal < a.avgAvailable / a.avgTotal ? b : a))
    : null;

  const summary = busiest
    ? `Busiest hour today ${pad(busiest.hour)}, about ${Math.round(busiest.avgAvailable)} free`
    : 'No history yet';

  return (
    <View style={styles.wrap} accessible accessibilityLabel={`Free spots per hour. ${summary}`}>
      <SectionLabel icon="bar-chart-2" right={demo ? <Text style={styles.demo}>demo data</Text> : undefined}>
        Free spots today
      </SectionLabel>
      <View style={styles.chart}>
        {hours.map((h) => {
          const s = byHour.get(h);
          const pct = s && s.avgTotal > 0 ? s.avgAvailable / s.avgTotal : 0;
          const isBusiest = busiest?.hour === h;
          return (
            <View key={h} style={styles.col}>
              <View style={styles.track}>
                {s ? (
                  <View
                    style={[
                      styles.bar,
                      { height: `${Math.max(4, pct * 100)}%` },
                      isBusiest && styles.barBusiest,
                      h === now && styles.barNow,
                    ]}
                  />
                ) : null}
              </View>
              <Text style={styles.hour}>{(h - first) % 3 === 0 || h === now ? String(h).padStart(2, '0') : ''}</Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.summary}>{summary}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: spacing.md },
  demo: { ...type.label, fontSize: 12, color: colors.textMuted, backgroundColor: colors.surfaceMuted, borderRadius: rounded.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 104, gap: 4 },
  col: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: { width: '100%', height: 84, justifyContent: 'flex-end', backgroundColor: colors.surfaceMuted, borderRadius: 6, overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: colors.primary, opacity: 0.35, borderRadius: 6 },
  barBusiest: { backgroundColor: colors.low, opacity: 1 },
  barNow: { opacity: 1 },
  hour: { ...type.data, fontSize: 11, lineHeight: 14, color: colors.textMuted, height: 14 },
  summary: { ...type.body, color: colors.textMuted },
});
