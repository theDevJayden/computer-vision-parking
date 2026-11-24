import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DetectionResult } from '../services/DetectionService';
import { colors, rounded, type } from '../theme';
import { LEVEL_COLOR, levelOf } from '../utils/level';

interface Props {
  result: DetectionResult | null;
  stale: boolean;
  onClose: () => void;
}

/** Full-screen sign for a screen at the entrance: one huge number, or FULL. Tap anywhere to close. */
export function SignMode({ result, stale, onClose }: Props) {
  const level = result ? levelOf(result) : null;
  const color = level ? LEVEL_COLOR[level] : colors.textFaint;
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
          FULL
        </Text>
      ) : (
        <>
          <Text style={[styles.number, { color }, stale && styles.dim]} adjustsFontSizeToFit numberOfLines={1}>
            {result ? result.available : '--'}
          </Text>
          <Text style={styles.label}>SPOTS FREE</Text>
        </>
      )}
      {stale && <Text style={styles.stale}>Data may be out of date</Text>}
      <Text style={styles.hint}>Tap to close</Text>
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
    backgroundColor: colors.asphalt,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 10,
  },
  plate: {
    width: 96,
    height: 96,
    borderRadius: rounded.md,
    backgroundColor: colors.primary,
    borderWidth: 5,
    borderColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  plateP: { ...type.display, fontSize: 76, lineHeight: 80, color: colors.onPrimary },
  label: { ...type.label, fontSize: 40, letterSpacing: 8, color: colors.text },
  number: { ...type.sign },
  full: { ...type.sign, fontSize: 220, lineHeight: 220 },
  dim: { opacity: 0.4 },
  stale: { color: colors.low, fontSize: 20, fontWeight: '700', marginTop: 12 },
  hint: { position: 'absolute', bottom: 20, color: colors.textFaint, fontSize: 14 },
});
