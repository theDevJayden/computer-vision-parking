import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, rounded, spacing, type } from '../theme';
import { Glass } from './Glass';
import { Icon } from './Icon';

interface Props {
  mode: 'camera' | 'photo';
  onModeChange: (mode: 'camera' | 'photo') => void;
  /** Shown in photo mode once a photo is chosen. */
  canChangePhoto: boolean;
  onChoosePhoto: () => void;
}

/** Glass control at the bottom of the feed: Live camera or a chosen Photo (and a way to pick another). */
export function SourceSwitch({ mode, onModeChange, canChangePhoto, onChoosePhoto }: Props) {
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <Glass style={styles.bar} accessibilityRole="tablist">
        {(['camera', 'photo'] as const).map((m) => {
          const selected = m === mode;
          return (
            <Pressable
              key={m}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={m === 'camera' ? 'Use live camera' : 'Use a photo'}
              onPress={() => onModeChange(m)}
              style={({ pressed }) => [styles.segment, selected && styles.segmentOn, pressed && styles.pressed]}
            >
              <Icon name={m === 'camera' ? 'video' : 'image'} size={15} color={selected ? colors.onAccent : colors.onMedia} />
              <Text style={[styles.text, selected && styles.textOn]}>{m === 'camera' ? 'Live camera' : 'Photo'}</Text>
            </Pressable>
          );
        })}
      </Glass>
      {mode === 'photo' && canChangePhoto && (
        <Glass style={styles.bar}>
          <Pressable
            accessibilityRole="button"
            onPress={onChoosePhoto}
            style={({ pressed }) => [styles.segment, pressed && styles.pressed]}
          >
            <Icon name="refresh-cw" size={14} color={colors.onMedia} />
            <Text style={styles.text}>Change photo</Text>
          </Pressable>
        </Glass>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  bar: { flexDirection: 'row', padding: 3, gap: 2 },
  segment: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: rounded.pill },
  segmentOn: { backgroundColor: colors.accent },
  pressed: { opacity: 0.7 },
  text: { ...type.label, color: colors.onMedia },
  textOn: { color: colors.onAccent },
});
