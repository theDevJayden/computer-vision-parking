import { ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ConnectionStatus } from '../hooks/useDetectionLoop';
import type { HourStat } from '../hooks/useOccupancyHistory';
import type { SpotSince } from '../hooks/useSpotTimers';
import type { DetectionResult } from '../services/DetectionService';
import { LEVEL_COLOR, LEVEL_SOFT, LEVEL_TEXT, levelOf } from '../utils/level';
import { colors, rounded, spacing, type } from '../theme';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { HourlyChart } from './HourlyChart';
import { RingGauge } from './RingGauge';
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
  /** Padding around the cards; the layout decides it. */
  contentStyle?: StyleProp<ViewStyle>;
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
  const occupiedShare = result && result.total > 0 ? result.occupied / result.total : null;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.panel, props.contentStyle]}>
      <View style={styles.header}>
        <Logo size={36} />
        <View style={styles.headerText}>
          <Text style={styles.brandName} accessibilityRole="header">
            ReadyToPark
          </Text>
          <View style={styles.connection} accessibilityLabel={`Connection: ${CONNECTION_TEXT[connection]}`}>
            <View style={[styles.dot, { backgroundColor: CONNECTION_COLOR[connection] }]} />
            <Text style={[styles.connectionText, { color: CONNECTION_COLOR[connection] }]}>{CONNECTION_TEXT[connection]}</Text>
            <Text style={[styles.updated, isStale && styles.staleText]} numberOfLines={1}>
              {isStale ? 'Stale data · ' : ''}
              {lastUpdated ? `updated ${ago(now, lastUpdated)}` : 'no data yet'}
            </Text>
          </View>
        </View>
        <Button label="Sign" icon="maximize" variant="accent" size="sm" accessibilityLabel="Open full-screen sign mode" onPress={props.onOpenSign} />
      </View>

      <Card>
        <View style={styles.heroRow}>
          <View style={[styles.heroMain, isStale && styles.dim]}>
            <Text style={styles.heroLabel}>Spots free</Text>
            <Text
              style={[styles.available, { color }]}
              accessibilityLiveRegion="polite"
              accessibilityLabel={result ? `${result.available} parking spots available` : 'Waiting for data'}
            >
              {result ? result.available : '--'}
            </Text>
            <View style={[styles.statusPill, { backgroundColor: level ? LEVEL_SOFT[level] : colors.surfaceMuted }]}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={[styles.statusText, { color: level ? color : colors.textMuted }]}>
                {level ? LEVEL_TEXT[level] : 'Waiting for data'}
              </Text>
            </View>
          </View>
          <View style={isStale && styles.dim}>
            <RingGauge value={occupiedShare} color={color} />
          </View>
        </View>
        <Text style={styles.stat}>
          {result ? `${result.occupied} of ${result.total} spots occupied` : 'Waiting for the first photo'}
        </Text>
        {connection !== 'live' && error ? (
          <View style={styles.errorBox}>
            <Text style={styles.error} numberOfLines={3}>
              {error}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={[styles.statRow, isStale && styles.dim]}>
        <Card style={styles.statCard}>
          <View style={styles.statLabel}>
            <Icon name="x-circle" size={14} color={colors.occupied} />
            <Text style={styles.heroLabel}>Occupied</Text>
          </View>
          <Text style={[styles.statNumber, { color: colors.occupied }]}>{result ? result.occupied : '--'}</Text>
        </Card>
        <Card style={styles.statCard}>
          <View style={styles.statLabel}>
            <Icon name="grid" size={14} color={colors.primary} />
            <Text style={styles.heroLabel}>Total spots</Text>
          </View>
          <Text style={styles.statNumber}>{result ? result.total : '--'}</Text>
        </Card>
      </View>

      <Card>
        <HourlyChart stats={props.history} demo={props.historyIsDemo} />
      </Card>

      {result?.spots && result.spots.length > 0 ? (
        <View style={[styles.cards, isStale && styles.dim]}>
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
  scroll: { flex: 1, backgroundColor: colors.canvas },
  panel: { gap: spacing.md, flexGrow: 1 },
  cards: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  headerText: { flex: 1, gap: 2 },
  brandName: { ...type.title, color: colors.text },
  connection: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  connectionText: { ...type.label },
  updated: { ...type.label, color: colors.textMuted, flexShrink: 1 },
  staleText: { color: colors.low },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  heroMain: { gap: spacing.xs, flexShrink: 1 },
  heroLabel: { ...type.label, color: colors.textMuted },
  available: { ...type.display },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: rounded.pill,
    paddingHorizontal: 10,
    paddingVertical: spacing.xs,
  },
  statusText: { ...type.label },
  stat: { ...type.body, color: colors.textMuted },
  errorBox: { backgroundColor: colors.occupiedSoft, borderRadius: rounded.md, padding: spacing.md },
  error: { ...type.body, color: colors.occupied },
  statRow: { flexDirection: 'row', gap: spacing.md },
  statCard: { flex: 1, gap: spacing.xs },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statNumber: { ...type.stat, color: colors.text },
  dim: { opacity: 0.4 },
});
