import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ConnectionStatus } from '../hooks/useDetectionLoop';
import type { HourStat } from '../hooks/useOccupancyHistory';
import type { SpotSince } from '../hooks/useSpotTimers';
import type { DetectionResult } from '../services/DetectionService';
import { LEVEL_COLOR, LEVEL_TEXT, levelOf } from '../utils/level';
import { colors, rounded, spacing, type } from '../theme';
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
  live: colors.free,
  reconnecting: colors.low,
  offline: colors.occupied,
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
  const color = level ? LEVEL_COLOR[level] : colors.textFaint;
  const pctOccupied = result && result.total > 0 ? Math.round((result.occupied / result.total) * 100) : null;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.panel}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <View style={styles.brandMark} accessibilityElementsHidden importantForAccessibility="no">
            <Text style={styles.brandP}>P</Text>
          </View>
          <Text style={styles.brandName} accessibilityRole="header">
            Parking Monitor
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open full-screen sign mode"
          onPress={props.onOpenSign}
          style={({ pressed }) => [styles.signButton, pressed && styles.pressed]}
        >
          <Text style={styles.signButtonText}>⛶ Sign</Text>
        </Pressable>
      </View>

      <View style={styles.connection} accessibilityLabel={`Connection: ${CONNECTION_TEXT[connection]}`}>
        <View style={[styles.dot, { backgroundColor: CONNECTION_COLOR[connection] }]} />
        <Text style={styles.connectionText}>{CONNECTION_TEXT[connection]}</Text>
        <Text style={[styles.updated, isStale && styles.staleText]}>
          {isStale ? 'Stale data · ' : ''}
          {lastUpdated ? `updated ${ago(now, lastUpdated)}` : 'no data yet'}
        </Text>
      </View>

      {connection !== 'live' && error ? (
        <Text style={styles.error} numberOfLines={2}>
          {error}
        </Text>
      ) : null}

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>Spots free</Text>
        <Text
          style={[styles.available, { color }, isStale && styles.dim]}
          accessibilityLiveRegion="polite"
          accessibilityLabel={result ? `${result.available} parking spots available` : 'Waiting for data'}
        >
          {result ? result.available : '--'}
        </Text>
        <View style={[styles.statusTag, { backgroundColor: color }, isStale && styles.dim]}>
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
  scroll: { flex: 1, backgroundColor: colors.surface },
  panel: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: rounded.sm,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandP: { ...type.title, fontSize: 20, lineHeight: 22, letterSpacing: 0, color: colors.onPrimary },
  brandName: { ...type.title, color: colors.text },
  signButton: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: rounded.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  pressed: { backgroundColor: colors.surfaceRaised },
  signButtonText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  connection: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dot: { width: 8, height: 8 },
  connectionText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  updated: { color: colors.textMuted, fontSize: 12 },
  staleText: { color: colors.low, fontWeight: '700' },
  error: { color: colors.occupied, fontSize: 13 },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    backgroundColor: colors.asphalt,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderColor: colors.marking,
  },
  heroLabel: { ...type.label, color: colors.textMuted },
  available: { ...type.display },
  statusTag: { paddingHorizontal: spacing.md, paddingVertical: 6 },
  statusText: { ...type.label, fontSize: 15, color: colors.onMarking },
  occupancy: { gap: 6 },
  barTrack: { height: 6, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.textMuted },
  stat: { color: colors.text, fontSize: 14, textAlign: 'center' },
  dim: { opacity: 0.4 },
  section: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: spacing.md },
});
