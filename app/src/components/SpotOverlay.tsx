import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { Spot } from '../services/DetectionService';

interface Props {
  spots: Spot[];
  /** Size of the frame the boxes were computed on. */
  frameSize: { width: number; height: number };
  dimmed: boolean;
}

/**
 * Draws green/red boxes over the feed. Box coordinates are normalized to the uploaded frame,
 * and the preview fills its area like CSS `object-fit: cover`, so the same cover crop is applied here.
 */
export function SpotOverlay({ spots, frameSize, dimmed }: Props) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setView({ width, height });
  };

  const ready = view.width > 0 && frameSize.width > 0 && frameSize.height > 0;
  const scale = ready ? Math.max(view.width / frameSize.width, view.height / frameSize.height) : 0;
  const shownW = frameSize.width * scale;
  const shownH = frameSize.height * scale;
  const offsetX = (view.width - shownW) / 2;
  const offsetY = (view.height - shownH) / 2;

  return (
    <View
      style={[StyleSheet.absoluteFill, dimmed && styles.dim]}
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ready &&
        spots.map((s) => {
          const [x, y, w, h] = s.bbox;
          const free = s.status === 'free';
          return (
            <View
              key={s.id}
              style={[
                styles.box,
                free ? styles.free : styles.occupied,
                { left: offsetX + x * shownW, top: offsetY + y * shownH, width: w * shownW, height: h * shownH },
              ]}
            >
              {w * shownW >= 28 && <Text style={styles.label}>{s.id}</Text>}
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', borderWidth: 2, borderRadius: 3 },
  free: { borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.18)' },
  occupied: { borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.18)' },
  label: { color: '#fff', fontSize: 10, fontWeight: '700', padding: 2, textShadowColor: '#000', textShadowRadius: 2 },
  dim: { opacity: 0.35 },
});
