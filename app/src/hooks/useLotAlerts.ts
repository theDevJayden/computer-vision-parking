import { useEffect, useRef, useState } from 'react';
import type { DetectionResult } from '../services/DetectionService';

export interface LotAlert {
  id: number;
  kind: 'full' | 'opened';
  text: string;
}

const SHOW_MS = 6000;

/**
 * Raises a short alert when the lot becomes full, and when a spot opens up again after being full
 * (naming the spot when the model returns spots).
 */
export function useLotAlerts(result: DetectionResult | null): LotAlert | null {
  const prevRef = useRef<DetectionResult | null>(null);
  const [alert, setAlert] = useState<LotAlert | null>(null);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = result;
    if (!result || !prev) return;
    let next: LotAlert | null = null;
    if (prev.available > 0 && result.available === 0) {
      next = { id: Date.now(), kind: 'full', text: 'Parking is now full' };
    } else if (prev.available === 0 && result.available > 0) {
      const wasFree = new Set(prev.spots?.filter((s) => s.status === 'free').map((s) => s.id));
      const opened = result.spots?.filter((s) => s.status === 'free' && !wasFree.has(s.id)).map((s) => s.id) ?? [];
      next = {
        id: Date.now(),
        kind: 'opened',
        text: opened.length ? `Spot ${opened.slice(0, 3).join(', ')} just opened up` : `${result.available} spot just opened up`,
      };
    }
    if (next) setAlert(next);
  }, [result]);

  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => setAlert((a) => (a?.id === alert.id ? null : a)), SHOW_MS);
    return () => clearTimeout(t);
  }, [alert]);

  return alert;
}
