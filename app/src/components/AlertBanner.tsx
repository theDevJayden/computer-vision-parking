import { StyleSheet, Text, View } from 'react-native';
import type { LotAlert } from '../hooks/useLotAlerts';

/** Short banner over the top of the screen for "lot full" / "spot opened" events. */
export function AlertBanner({ alert }: { alert: LotAlert | null }) {
  if (!alert) return null;
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View
        style={[styles.banner, alert.kind === 'full' ? styles.full : styles.opened]}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
      >
        <Text style={styles.text}>
          {alert.kind === 'full' ? '⛔ ' : '✓ '}
          {alert.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 56, left: 0, right: 0, alignItems: 'center', zIndex: 5 },
  banner: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, maxWidth: '90%' },
  full: { backgroundColor: '#b91c1c' },
  opened: { backgroundColor: '#15803d' },
  text: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
