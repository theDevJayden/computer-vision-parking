import { StyleSheet, Text, View } from 'react-native';
import type { LotAlert } from '../hooks/useLotAlerts';
import { colors, floatShadow, rounded, spacing, type } from '../theme';
import { Icon } from './Icon';

/** Short toast near the top of the screen for "lot full" / "spot opened" events (DESIGN.md: Alert toast). */
export function AlertBanner({ alert, top = 56 }: { alert: LotAlert | null; top?: number }) {
  if (!alert) return null;
  return (
    <View style={[styles.wrap, { top }]} pointerEvents="none">
      <View
        style={[styles.toast, { backgroundColor: alert.kind === 'full' ? colors.occupied : colors.free }]}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
      >
        <Icon name={alert.kind === 'full' ? 'alert-octagon' : 'check-circle'} size={18} color={colors.onPrimary} />
        <Text style={styles.text}>{alert.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 5 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg + 2,
    paddingVertical: 10,
    maxWidth: '90%',
    borderRadius: rounded.pill,
    ...floatShadow,
  },
  text: { ...type.label, fontSize: 15, lineHeight: 20, color: colors.onPrimary },
});
