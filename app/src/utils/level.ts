import type { DetectionResult } from '../services/DetectionService';
import { colors } from '../theme';

export type Level = 'plenty' | 'low' | 'full';

export const LEVEL_COLOR: Record<Level, string> = { plenty: colors.free, low: colors.low, full: colors.occupied };
export const LEVEL_TEXT: Record<Level, string> = { plenty: 'Plenty free', low: 'Almost full', full: 'Full' };

/** Green: >= 20% free. Orange: some free but < 20%. Red: none free (DECISIONS 5). */
export function levelOf(r: DetectionResult): Level {
  if (r.available <= 0) return 'full';
  if (r.total > 0 && r.available / r.total < 0.2) return 'low';
  return 'plenty';
}
