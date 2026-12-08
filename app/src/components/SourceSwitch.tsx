import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, rounded, spacing } from '../theme';

interface Props {
  mode: 'camera' | 'photo';
  onModeChange: (mode: 'camera' | 'photo') => void;
  /** Shown in photo mode once a photo is chosen. */
  canChangePhoto: boolean;
  onChoosePhoto: () => void;
}

/** Bottom-left control on the feed: Live camera or a chosen Photo (and a way to pick another). */
export function SourceSwitch({ mode, onModeChange, canChangePhoto, onChoosePhoto }: Props) {
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.bar} accessibilityRole="tablist">
        {(['camera', 'photo'] as const).map((m) => {
          const selected = m === mode;
          return (
            <Pressable
              key={m}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={m === 'camera' ? 'Use live camera' : 'Use a photo'}
              onPress={() => onModeChange(m)}
              style={[styles.segment, selected && styles.segmentOn]}
            >
              <Text style={[styles.text, selected && styles.textOn]}>{m === 'camera' ? 'Live camera' : 'Photo'}</Text>
            </Pressable>
          );
        })}
      </View>
      {mode === 'photo' && canChangePhoto && (
        <Pressable accessibilityRole="button" onPress={onChoosePhoto} style={styles.bar}>
          <Text style={[styles.text, styles.change]}>Change photo</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.md, bottom: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  bar: { flexDirection: 'row', backgroundColor: colors.overlayScrim, borderRadius: rounded.sm, overflow: 'hidden' },
  segment: { paddingHorizontal: 12, paddingVertical: 8 },
  segmentOn: { backgroundColor: colors.marking },
  text: { color: colors.text, fontSize: 13, fontWeight: '600' },
  textOn: { color: colors.onMarking },
  change: { paddingHorizontal: 12, paddingVertical: 8 },
});
