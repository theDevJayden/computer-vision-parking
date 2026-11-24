import { StyleSheet, Text, View } from 'react-native';
import type { LotAlert } from '../hooks/useLotAlerts';
import { colors } from '../theme';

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
        <Text style={[styles.text, alert.kind === 'full' ? styles.textOnFull : styles.textOnOpened]}>
          {alert.kind === 'full' ? '⛔ ' : '✓ '}
          {alert.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 56, left: 0, right: 0, alignItems: 'center', zIndex: 5 },
  banner: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '90%',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  full: { backgroundColor: colors.occupied },
  opened: { backgroundColor: colors.free },
  text: { fontWeight: '700', fontSize: 15 },
  textOnFull: { color: colors.onPrimary },
  textOnOpened: { color: colors.asphalt },
});
