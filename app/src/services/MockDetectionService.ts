import type { DetectionResult, DetectionService, Frame, Spot } from './DetectionService';
import { DEMO_LOT_LAYOUT } from './demoLotLayout';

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

interface MockOptions {
  /** Use the hand-labeled bays of the demo photo instead of the fake grid. */
  realLayout?: boolean;
}

/**
 * Fake service: ignores the frame and slowly flips one spot at a time.
 * With the real layout it starts from what the photo shows, and flips a spot back before
 * changing another one, so at most one box disagrees with the (static) photo.
 */
export class MockDetectionService implements DetectionService {
  private readonly layout: Omit<Spot, 'status'>[];
  private readonly baseline: boolean[];
  private occupiedFlags: boolean[];
  private readonly realLayout: boolean;
  private changed: number | null = null;

  constructor({ realLayout = false }: MockOptions = {}) {
    this.realLayout = realLayout;
    if (realLayout) {
      this.layout = DEMO_LOT_LAYOUT.map(({ occupied: _o, ...spot }) => spot);
      this.baseline = DEMO_LOT_LAYOUT.map((s) => s.occupied);
    } else {
      this.layout = Array.from({ length: TOTAL }, (_, i) => ({
        id: `${ZONES[Math.floor(i / COLS)]}${(i % COLS) + 1}`,
        zone: ZONES[Math.floor(i / COLS)],
        bbox: spotBox(i),
      }));
      // Start around 70% full.
      this.baseline = this.layout.map(() => Math.random() < 0.7);
    }
    this.occupiedFlags = [...this.baseline];
  }

  private step(): void {
    if (Math.random() >= (this.realLayout ? 0.25 : 0.5)) return;
    if (this.realLayout && this.changed !== null) {
      this.occupiedFlags[this.changed] = this.baseline[this.changed];
      this.changed = null;
      return;
    }
    const i = Math.floor(Math.random() * this.layout.length);
    this.occupiedFlags[i] = !this.occupiedFlags[i];
    if (this.realLayout) this.changed = i;
  }

  async detect(_frame: Frame, signal?: AbortSignal): Promise<DetectionResult> {
    await delay(150 + Math.random() * 250, signal); // simulate network + inference

    this.step();
    const total = this.layout.length;
    const occupied = this.occupiedFlags.filter(Boolean).length;
    return {
      timestamp: Date.now(),
      total,
      occupied,
      available: total - occupied,
      spots: this.layout.map((spot, i) => ({ ...spot, status: this.occupiedFlags[i] ? 'occupied' : 'free' })),
    };
  }
}
