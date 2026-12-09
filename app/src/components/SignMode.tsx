import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DetectionResult } from '../services/DetectionService';
import { colors, rounded, type } from '../theme';
import { LEVEL_BRIGHT, levelOf } from '../utils/level';
import { Icon } from './Icon';

interface Props {
  result: DetectionResult | null;
  stale: boolean;
  onClose: () => void;
}

/** Full-screen sign for a screen at the entrance: one huge number, or FULL. Tap anywhere to close. */
export function SignMode({ result, stale, onClose }: Props) {
  const level = result ? levelOf(result) : null;
  const color = level ? LEVEL_BRIGHT[level] : colors.onMediaMuted;
  const full = level === 'full';

  return (
    <Pressable
      style={styles.root}
      onPress={onClose}
      accessibilityRole="button"
      accessibilityLabel={
        result ? (full ? 'Parking full. Tap to close sign mode' : `${result.available} spots free. Tap to close sign mode`) : 'Waiting for data. Tap to close sign mode'
      }
    >
      <View style={styles.plate}>
        <Text style={styles.plateP}>P</Text>
      </View>
      {full ? (
        <Text style={[styles.full, { color }]} adjustsFontSizeToFit numberOfLines={1}>
          Full
        </Text>
      ) : (
        <>
          <Text style={[styles.number, { color }, stale && styles.dim]} adjustsFontSizeToFit numberOfLines={1}>
            {result ? result.available : '--'}
          </Text>
          <Text style={styles.label}>spots free</Text>
        </>
      )}
      {stale && <Text style={styles.stale}>Data may be out of date</Text>}
      <View style={styles.hint}>
        <Icon name="x" size={16} color={colors.onMediaMuted} />
        <Text style={styles.hintText}>Tap to close</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.media,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 10,
  },
  plate: {
    width: 104,
    height: 104,
    borderRadius: rounded.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  plateP: { ...type.display, fontSize: 72, lineHeight: 80, letterSpacing: 0, color: colors.onPrimary },
  label: { ...type.title, fontSize: 40, lineHeight: 48, color: colors.onMedia },
  number: { ...type.sign },
  full: { ...type.sign, fontSize: 200, lineHeight: 210 },
  dim: { opacity: 0.4 },
  stale: { ...type.title, fontSize: 20, color: colors.lowBright, marginTop: 12 },
  hint: { position: 'absolute', bottom: 20, flexDirection: 'row', alignItems: 'center', gap: 6 },
  hintText: { ...type.label, color: colors.onMediaMuted },
});
