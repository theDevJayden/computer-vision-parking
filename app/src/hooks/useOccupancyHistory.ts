import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { DetectionResult } from '../services/DetectionService';

/** Average free spots for one clock hour of today. */
export interface HourStat {
  hour: number; // 0-23, local time
  avgAvailable: number;
  avgTotal: number;
  samples: number;
}

interface Bucket {
  sumAvailable: number;
  sumTotal: number;
  samples: number;
}

type Day = { date: string; buckets: Record<number, Bucket> };

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

const KEY = 'parking-monitor.history';

// Persisted only on web (localStorage); on native the history lasts while the app is open.
/** Plausible earlier hours for the mock, so the chart has something to show in a demo. */
function demoDay(): Day {
  const now = new Date().getHours();
  const buckets: Record<number, Bucket> = {};
  for (let h = Math.max(0, now - 11); h < now; h++) {
    // Busy around 10:00 and 17:00, quieter at night.
    const busy = Math.max(Math.exp(-((h - 10) ** 2) / 6), Math.exp(-((h - 17) ** 2) / 5));
    const occupied = Math.round(40 * (0.3 + 0.65 * busy));
    buckets[h] = { sumAvailable: (40 - occupied) * 60, sumTotal: 40 * 60, samples: 60 };
  }
  return { date: today(), buckets };
}

function load(seedDemo: boolean): Day {
  if (Platform.OS === 'web') {
    try {
      const raw = window.localStorage.getItem(KEY);
      const day = raw ? (JSON.parse(raw) as Day) : null;
      if (day && day.date === today() && day.buckets) return day;
    } catch {
      // Storage blocked or corrupt: start fresh.
    }
  }
  return seedDemo ? demoDay() : { date: today(), buckets: {} };
}

function save(day: Day): void {
  if (Platform.OS !== 'web') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(day));
  } catch {
    // Ignore: history is a convenience.
  }
}

/**
 * Keeps hourly averages of free spots for today, from each successful detection.
 * Resets at midnight.
 */
export function useOccupancyHistory(
  result: DetectionResult | null,
  receivedAt: number | null,
  /** Mock mode: pre-fill earlier hours with demo numbers (never saved). */
  seedDemo = false,
) {
  const dayRef = useRef<Day>(load(seedDemo));
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!result || receivedAt === null) return;
    let day = dayRef.current;
    if (day.date !== today()) day = dayRef.current = { date: today(), buckets: {} };
    const hour = new Date(receivedAt).getHours();
    const b = (day.buckets[hour] ??= { sumAvailable: 0, sumTotal: 0, samples: 0 });
    b.sumAvailable += result.available;
    b.sumTotal += result.total;
    b.samples += 1;
    // Save at most every 10 samples to avoid writing storage every second.
    if (!seedDemo && b.samples % 10 === 1) save(day);
    setVersion((v) => v + 1);
  }, [result, receivedAt, seedDemo]);

  useEffect(() => () => {
    if (!seedDemo) save(dayRef.current);
  }, [seedDemo]);

  return useMemo<HourStat[]>(() => {
    const day = dayRef.current;
    return Object.entries(day.buckets)
      .map(([h, b]) => ({
        hour: Number(h),
        avgAvailable: b.sumAvailable / b.samples,
        avgTotal: b.sumTotal / b.samples,
        samples: b.samples,
      }))
      .sort((a, b) => a.hour - b.hour);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
}
