import Svg, { Path, Rect } from 'react-native-svg';
import { colors, rounded } from '../theme';

// Same drawing as assets/logo.svg (the app icon): a "P" with a hard ink shadow inside
// lime detection-box corners, on primary blue. Paths are in a 1024 x 1024 box.
const P = 'M360.7 717V307H518.1Q560.4 307 593.2 321.9Q625.9 336.7 644.6 365.9Q663.3 395.1 663.3 438Q663.3 479.8 644.4 509Q625.4 538.1 592.6 553.3Q559.9 568.4 518.1 568.4H446V717ZM446 494.1H518.6Q536.8 494.1 550 487Q563.2 479.8 570.6 467.1Q578 454.5 578 438Q578 420.9 570.6 408.3Q563.2 395.6 550 388.4Q536.8 381.3 518.6 381.3H446Z';
const P_SHADOW = 'M386.7 743V333H544.1Q586.4 333 619.2 347.9Q651.9 362.7 670.6 391.9Q689.3 421.1 689.3 464Q689.3 505.8 670.4 535Q651.4 564.1 618.6 579.3Q585.9 594.4 544.1 594.4H472V743ZM472 520.1H544.6Q562.8 520.1 576 513Q589.2 505.8 596.6 493.1Q604 480.5 604 464Q604 446.9 596.6 434.3Q589.2 421.6 576 414.4Q562.8 407.3 544.6 407.3H472Z';
const CORNERS = 'M362 212L212 212L212 362M362 812L212 812L212 662M662 212L812 212L812 362M662 812L812 812L812 662';

type Props = { size?: number };

export function Logo({ size = 36 }: Props) {
  // Keep the tile corners at rounded.sm whatever the size, like other small tiles.
  const rx = (rounded.sm / size) * 1024;
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityElementsHidden importantForAccessibility="no">
      <Rect width={1024} height={1024} rx={rx} fill={colors.primary} />
      <Path d={P_SHADOW} fill={colors.text} />
      <Path d={P} fill={colors.onPrimary} />
      <Path d={CORNERS} fill="none" stroke={colors.accent} strokeWidth={64} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
