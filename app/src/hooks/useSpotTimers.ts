import { useEffect, useRef, useState } from 'react';
import type { Spot } from '../services/DetectionService';

/** When each spot last changed status (epoch ms, local clock). */
export type SpotSince = Record<string, number>;

/**
 * Tracks how long each spot has been in its current status. A spot seen for the first time
 * starts counting from that moment, so durations are "at least this long".
 */
export function useSpotTimers(spots: Spot[] | undefined, receivedAt: number | null): SpotSince {
  const statusRef = useRef<Record<string, Spot['status']>>({});
  const [since, setSince] = useState<SpotSince>({});

  useEffect(() => {
    if (!spots || receivedAt === null) return;
    const prev = statusRef.current;
    const next: Record<string, Spot['status']> = {};
    const changed: SpotSince = {};
    for (const s of spots) {
      next[s.id] = s.status;
      if (prev[s.id] !== s.status) changed[s.id] = receivedAt;
    }
    statusRef.current = next;
    setSince((old) => {
      const merged: SpotSince = {};
      for (const s of spots) merged[s.id] = changed[s.id] ?? old[s.id] ?? receivedAt;
      return merged;
    });
  }, [spots, receivedAt]);

  return since;
}
