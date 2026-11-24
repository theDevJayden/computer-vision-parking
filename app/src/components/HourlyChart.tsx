import { StyleSheet, Text, View } from 'react-native';
import type { HourStat } from '../hooks/useOccupancyHistory';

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
      <View style={styles.titleRow}>
        <Text style={styles.title}>Free spots today</Text>
        {demo && <Text style={styles.demo}>demo data</Text>}
      </View>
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
  wrap: { width: '100%', gap: 6 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#94a3b8', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '600' },
  demo: { color: '#64748b', fontSize: 11, fontStyle: 'italic' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 76, gap: 3 },
  col: { flex: 1, alignItems: 'center', gap: 2 },
  track: { width: '100%', height: 60, justifyContent: 'flex-end' },
  bar: { width: '100%', backgroundColor: '#22c55e', borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: 0.75 },
  barBusiest: { backgroundColor: '#f59e0b', opacity: 1 },
  barNow: { opacity: 1 },
  hour: { color: '#64748b', fontSize: 10, height: 12 },
  summary: { color: '#cbd5e1', fontSize: 13 },
});
