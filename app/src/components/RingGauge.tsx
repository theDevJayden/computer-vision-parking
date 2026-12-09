import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, type } from '../theme';

interface Props {
  /** 0-1, or null while there is no data. */
  value: number | null;
  color: string;
  size?: number;
  stroke?: number;
}

/** Ring showing how full the lot is, with the percentage in the middle (DESIGN.md: ring-gauge). */
export function RingGauge({ value, color, size = 92, stroke = 10 }: Props) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const v = value === null ? 0 : Math.min(1, Math.max(0, value));
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityLabel={value === null ? 'Occupancy unknown' : `${Math.round(v * 100)} percent full`}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceMuted} strokeWidth={stroke} fill="none" />
        {v > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference * v} ${circumference}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={styles.pct}>{value === null ? '--' : `${Math.round(v * 100)}%`}</Text>
        <Text style={styles.caption}>full</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  pct: { ...type.stat, fontSize: 20, lineHeight: 24, color: colors.text },
  caption: { ...type.label, fontSize: 11, lineHeight: 14, color: colors.textMuted },
});
