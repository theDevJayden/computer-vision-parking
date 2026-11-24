import type { DetectionResult, DetectionService, Frame, Spot } from './DetectionService';

const COLS = 10;
const ROWS = 4;
const TOTAL = COLS * ROWS;
const ZONES = ['A', 'B', 'C', 'D']; // one zone per row of the fake grid

function abortError(): Error {
  const e = new Error('Aborted');
  e.name = 'AbortError';
  return e;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(abortError());
      },
      { once: true },
    );
  });
}

/** Fake grid of spots over the lower part of the frame, so the overlay can be demoed without a model. */
function spotBox(i: number): Spot['bbox'] {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const left = 0.04;
  const top = 0.4;
  const w = (1 - 2 * left) / COLS;
  const h = (0.96 - top) / ROWS;
  return [left + col * w + w * 0.08, top + row * h + h * 0.1, w * 0.84, h * 0.8];
}

/** Fake service: ignores the frame and slowly flips one spot at a time. */
export class MockDetectionService implements DetectionService {
  private occupiedFlags: boolean[];

  constructor() {
    // Start around 70% full.
    this.occupiedFlags = Array.from({ length: TOTAL }, () => Math.random() < 0.7);
  }

  async detect(_frame: Frame, signal?: AbortSignal): Promise<DetectionResult> {
    await delay(150 + Math.random() * 250, signal); // simulate network + inference

    if (Math.random() < 0.5) {
      const i = Math.floor(Math.random() * TOTAL);
      this.occupiedFlags[i] = !this.occupiedFlags[i];
    }
    const occupied = this.occupiedFlags.filter(Boolean).length;
    return {
      timestamp: Date.now(),
      total: TOTAL,
      occupied,
      available: TOTAL - occupied,
      spots: this.occupiedFlags.map((o, i) => ({
        id: `${ZONES[Math.floor(i / COLS)]}${(i % COLS) + 1}`,
        zone: ZONES[Math.floor(i / COLS)],
        bbox: spotBox(i),
        status: o ? 'occupied' : 'free',
      })),
    };
  }
}
