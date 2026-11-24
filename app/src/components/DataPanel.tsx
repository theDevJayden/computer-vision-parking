import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ConnectionStatus } from '../hooks/useDetectionLoop';
import type { HourStat } from '../hooks/useOccupancyHistory';
import type { SpotSince } from '../hooks/useSpotTimers';
import type { DetectionResult } from '../services/DetectionService';
import { LEVEL_COLOR, LEVEL_TEXT, levelOf } from '../utils/level';
import { HourlyChart } from './HourlyChart';
import { SpotList } from './SpotList';

interface Props {
  result: DetectionResult | null;
  connection: ConnectionStatus;
  lastUpdated: number | null;
  now: number;
  isStale: boolean;
  /** Why the last capture/detect failed, shown while not live. */
  error?: string | null;
  history: HourStat[];
  historyIsDemo: boolean;
  since: SpotSince;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onOpenSign: () => void;
}

const CONNECTION_COLOR: Record<ConnectionStatus, string> = {
  live: '#16a34a',
  reconnecting: '#f59e0b',
  offline: '#dc2626',
};
const CONNECTION_TEXT: Record<ConnectionStatus, string> = {
  live: 'Live',
  reconnecting: 'Reconnecting',
  offline: 'Offline',
};

function ago(now: number, then: number): string {
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

export function DataPanel(props: Props) {
  const { result, connection, lastUpdated, now, isStale, error } = props;
  const level = result ? levelOf(result) : null;
  const color = level ? LEVEL_COLOR[level] : '#94a3b8';
  const pctOccupied = result && result.total > 0 ? Math.round((result.occupied / result.total) * 100) : null;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.panel}>
      <View style={styles.topRow}>
        <View style={styles.connection} accessibilityLabel={`Connection: ${CONNECTION_TEXT[connection]}`}>
          <View style={[styles.dot, { backgroundColor: CONNECTION_COLOR[connection] }]} />
          <Text style={styles.connectionText}>{CONNECTION_TEXT[connection]}</Text>
          <Text style={[styles.updated, isStale && styles.staleText]}>
            {isStale ? 'Stale data · ' : ''}
            {lastUpdated ? `updated ${ago(now, lastUpdated)}` : 'no data yet'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open full-screen sign mode"
          onPress={props.onOpenSign}
          style={styles.signButton}
        >
          <Text style={styles.signButtonText}>⛶ Sign</Text>
        </Pressable>
      </View>

      {connection !== 'live' && error ? (
        <Text style={styles.error} numberOfLines={2}>
          {error}
        </Text>
      ) : null}

      <View style={styles.hero}>
        <Text style={styles.label}>Available spots</Text>
        <Text
          style={[styles.available, { color }, isStale && styles.dim]}
          accessibilityLiveRegion="polite"
          accessibilityLabel={result ? `${result.available} parking spots available` : 'Waiting for data'}
        >
          {result ? result.available : '--'}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: color }, isStale && styles.dim]}>
          <Text style={styles.statusText}>{level ? LEVEL_TEXT[level] : 'Waiting for data'}</Text>
        </View>
      </View>

      <View style={[styles.occupancy, isStale && styles.dim]}>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pctOccupied ?? 0}%` }]} />
        </View>
        <Text style={styles.stat}>
          {result ? `${result.occupied} of ${result.total} occupied` : '-- of -- occupied'}
          {pctOccupied !== null ? ` · ${pctOccupied}% full` : ''}
        </Text>
      </View>

      <View style={styles.section}>
        <HourlyChart stats={props.history} demo={props.historyIsDemo} />
      </View>

      {result?.spots && result.spots.length > 0 ? (
        <View style={[styles.section, isStale && styles.dim]}>
          <SpotList
            spots={result.spots}
            since={props.since}
            now={now}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#0f172a' },
  panel: { padding: 16, gap: 12, flexGrow: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  connection: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, flexWrap: 'wrap' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  connectionText: { color: '#e2e8f0', fontSize: 14, fontWeight: '600' },
  updated: { color: '#94a3b8', fontSize: 12 },
  staleText: { color: '#fbbf24', fontWeight: '700' },
  signButton: { backgroundColor: '#1e293b', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  signButtonText: { color: '#e2e8f0', fontSize: 13, fontWeight: '600' },
  error: { color: '#fca5a5', fontSize: 13 },
  hero: { alignItems: 'center', gap: 6, marginTop: 4 },
  label: { color: '#94a3b8', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 },
  available: { fontSize: 88, fontWeight: '800', lineHeight: 96 },
  statusPill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  statusText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  occupancy: { gap: 6 },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: '#1e293b', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: '#94a3b8' },
  stat: { color: '#e2e8f0', fontSize: 15, textAlign: 'center' },
  dim: { opacity: 0.4 },
  section: { borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 12 },
});
