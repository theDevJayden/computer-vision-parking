import type { DetectionResult } from '../services/DetectionService';
import { colors } from '../theme';

export type Level = 'plenty' | 'low' | 'full';

export const LEVEL_COLOR: Record<Level, string> = { plenty: colors.free, low: colors.low, full: colors.occupied };
/** Tint behind a status pill or tile. */
export const LEVEL_SOFT: Record<Level, string> = { plenty: colors.freeSoft, low: colors.lowSoft, full: colors.occupiedSoft };
/** Status colours for dark backgrounds (the photo and sign mode). */
export const LEVEL_BRIGHT: Record<Level, string> = { plenty: colors.freeBright, low: colors.lowBright, full: colors.occupiedBright };
export const LEVEL_TEXT: Record<Level, string> = { plenty: 'Plenty free', low: 'Almost full', full: 'Full' };

/** Green: >= 20% free. Orange: some free but < 20%. Red: none free (DECISIONS 5). */
export function levelOf(r: DetectionResult): Level {
  return levelOfCounts(r.available, r.total);
}

/** Level for any free/total pair, such as one zone. */
export function levelOfCounts(free: number, total: number): Level {
  if (free <= 0) return 'full';
  if (total > 0 && free / total < 0.2) return 'low';
  return 'plenty';
}
