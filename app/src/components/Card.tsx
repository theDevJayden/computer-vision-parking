import { StyleSheet, View, type ViewProps } from 'react-native';
import { cardShadow, colors, rounded, spacing } from '../theme';

/** White rounded card on the canvas (DESIGN.md: card). */
export function Card({ style, ...rest }: ViewProps) {
  return <View style={[styles.card, style]} {...rest} />;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: rounded.lg, padding: spacing.lg, gap: spacing.md, ...cardShadow },
});
