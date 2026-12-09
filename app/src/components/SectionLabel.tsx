import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type } from '../theme';
import { Icon, type IconName } from './Icon';

/** Card heading with a round icon badge, and optional content on the right (DESIGN.md: Components). */
export function SectionLabel({ children, icon, right }: { children: string; icon?: IconName; right?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      {icon && (
        <View style={styles.badge}>
          <Icon name={icon} size={15} color={colors.primary} />
        </View>
      )}
      <Text style={styles.text} accessibilityRole="header">
        {children}
      </Text>
      <View style={styles.spacer} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  badge: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  text: { ...type.title, color: colors.text },
  spacer: { flex: 1 },
});
