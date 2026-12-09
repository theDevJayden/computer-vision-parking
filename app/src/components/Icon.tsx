import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Feather>['name'];

/** Line icon from the Feather set (DESIGN.md: Icons). Decorative: the text next to it carries the meaning. */
export function Icon({ name, size = 16, color }: { name: IconName; size?: number; color: string }) {
  return <Feather name={name} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no" />;
}
