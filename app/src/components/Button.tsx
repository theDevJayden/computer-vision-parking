import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { colors, fonts, hardShadow, rounded, spacing } from '../theme';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'accent' | 'secondary';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  icon: IconName;
  variant?: Variant;
  /** 'dark' when the button sits on the photo card or the sign screen. */
  tone?: 'light' | 'dark';
  size?: 'md' | 'sm';
}

const FILL: Record<Variant, string> = { primary: colors.primary, accent: colors.accent, secondary: colors.surface };
const TEXT: Record<Variant, string> = { primary: colors.onPrimary, accent: colors.onAccent, secondary: colors.text };
// The round icon badge inside the button.
const BADGE: Record<Variant, string> = { primary: colors.surface, accent: colors.text, secondary: colors.primarySoft };
const BADGE_ICON: Record<Variant, string> = { primary: colors.primary, accent: colors.accent, secondary: colors.primary };

/**
 * Funky pill button (DESIGN.md: Buttons): a bold outline, a hard offset shadow that the button
 * "presses into", and the icon in a round badge.
 */
export function Button({ label, icon, variant = 'primary', tone = 'light', size = 'md', ...rest }: Props) {
  const ink = tone === 'dark' ? colors.onMedia : colors.text;
  const sm = size === 'sm';
  const depth = sm ? 3 : 4;
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [
        styles.button,
        sm && styles.buttonSm,
        { backgroundColor: FILL[variant], borderColor: ink },
        hardShadow(ink, pressed ? 1 : depth),
        pressed && { transform: [{ translateY: depth - 1 }] },
      ]}
    >
      <View style={[styles.badge, sm && styles.badgeSm, { backgroundColor: BADGE[variant] }]}>
        <Icon name={icon} size={sm ? 13 : 16} color={BADGE_ICON[variant]} />
      </View>
      <Text style={[styles.label, sm && styles.labelSm, { color: TEXT[variant] }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderRadius: rounded.pill,
    paddingLeft: 6,
    paddingRight: spacing.lg + 2,
    paddingVertical: 6,
  },
  buttonSm: { paddingLeft: 4, paddingRight: spacing.md, paddingVertical: 4, gap: 6 },
  badge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  badgeSm: { width: 24, height: 24, borderRadius: 12 },
  label: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  labelSm: { fontSize: 13, lineHeight: 18 },
});
