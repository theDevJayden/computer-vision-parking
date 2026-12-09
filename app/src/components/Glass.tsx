import { createContext, useContext, type ComponentRef, type RefObject } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, rounded } from '../theme';

interface GlassTarget {
  /** The view that holds the photo. Android can only blur a view wrapped in expo-blur's BlurTargetView. */
  ref: RefObject<ComponentRef<typeof View> | null>;
  /** False while the live camera shows: a camera preview cannot be blurred on Android. */
  active: boolean;
}

export const GlassTargetContext = createContext<GlassTarget | null>(null);

/**
 * Frosted-glass surface for controls over the photo (DESIGN.md: Glass controls).
 * iOS uses the native blur, web uses CSS backdrop-filter, and Android 12+ blurs the photo through
 * BlurTargetView. Older Android and the live camera get the plain glass tint.
 */
export function Glass({ style, children, ...rest }: ViewProps) {
  const target = useContext(GlassTargetContext);
  const androidBlur = Platform.OS === 'android' && !!target?.active;
  return (
    <BlurView
      intensity={45}
      tint="dark"
      blurMethod={androidBlur ? 'dimezisBlurViewSdk31Plus' : 'none'}
      blurTarget={androidBlur ? target?.ref : undefined}
      style={[styles.glass, Platform.OS === 'android' && !androidBlur && styles.fallback, style]}
      {...rest}
    >
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  glass: { borderRadius: rounded.pill, borderWidth: 1, borderColor: colors.glassLine, overflow: 'hidden' },
  fallback: { backgroundColor: colors.glass },
});
