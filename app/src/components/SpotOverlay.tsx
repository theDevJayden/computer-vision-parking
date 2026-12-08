import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { Spot } from '../services/DetectionService';
import { colors } from '../theme';

interface Props {
  spots: Spot[];
  /** Size of the frame the boxes were computed on. */
  frameSize: { width: number; height: number };
  dimmed: boolean;
  /** How the picture fills its area: camera and demo crop to fill ("cover"), picked photos are shown whole ("contain"). */
  fit?: 'cover' | 'contain';
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

/**
 * Draws a box per spot over the feed. Free spots are filled green with a check so they stand out
 * (and do not rely on colour alone); occupied spots are a thin red outline; the selected spot gets
 * a thick marking-yellow border (DESIGN.md: Overlay box).
 * Box coordinates are normalized to the uploaded frame, and the preview fills its area like
 * CSS `object-fit: cover`, so the same cover crop is applied here.
 */
export function SpotOverlay({ spots, frameSize, dimmed, fit = 'cover', selectedId, onSelect }: Props) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setView({ width, height });
  };

  const ready = view.width > 0 && frameSize.width > 0 && frameSize.height > 0;
  const fitScale = fit === 'contain' ? Math.min : Math.max;
  const scale = ready ? fitScale(view.width / frameSize.width, view.height / frameSize.height) : 0;
  const shownW = frameSize.width * scale;
  const shownH = frameSize.height * scale;
  const offsetX = (view.width - shownW) / 2;
  const offsetY = (view.height - shownH) / 2;

  return (
    <View
      style={[StyleSheet.absoluteFill, dimmed && styles.dim]}
      onLayout={onLayout}
      pointerEvents="box-none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ready &&
        spots.map((s) => {
          const [x, y, w, h] = s.bbox;
          const free = s.status === 'free';
          const selected = s.id === selectedId;
          const boxW = w * shownW;
          return (
            <Pressable
              key={s.id}
              onPress={() => onSelect(selected ? null : s.id)}
              style={[
                styles.box,
                free ? styles.free : styles.occupied,
                selected && styles.selected,
                { left: offsetX + x * shownW, top: offsetY + y * shownH, width: boxW, height: h * shownH },
              ]}
            >
              {boxW >= 28 && (
                <Text style={styles.label} numberOfLines={1}>
                  {free ? '✓ ' : ''}
                  {s.id}
                </Text>
              )}
            </Pressable>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute' },
  free: { borderWidth: 2, borderColor: colors.free, backgroundColor: colors.freeFill },
  occupied: { borderWidth: 1, borderColor: colors.occupied },
  selected: { borderWidth: 3, borderColor: colors.marking },
  label: { color: colors.text, fontSize: 10, fontWeight: '700', padding: 2, textShadowColor: '#000', textShadowRadius: 2 },
  dim: { opacity: 0.35 },
});
