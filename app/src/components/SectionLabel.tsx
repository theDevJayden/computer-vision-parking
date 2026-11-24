import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type } from '../theme';

/** Uppercase section label with a short marking-yellow tick before it (DESIGN.md: Section label). */
export function SectionLabel({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.tick} />
      <Text style={styles.text}>{children}</Text>
      <View style={styles.spacer} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tick: { width: 12, height: 3, backgroundColor: colors.marking },
  text: { ...type.label, color: colors.textMuted },
  spacer: { flex: 1 },
});
