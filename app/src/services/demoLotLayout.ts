import type { Spot } from './DetectionService';

/**
 * Hand-labeled bays for assets/demo-lot.jpg (Binus outdoor lot, photo taken from the 3rd floor).
 * Pixel boxes are in the 1280 x 720 photo; `occupied` is what the photo shows.
 * Bays hidden behind trees or without visible lines are left out.
 *
 * Zones follow the rows: A and B are the upper block (back, front), C and D the lower block.
 */
const W = 1280;
const H = 720;

type Row = { zone: string; top: number; bottom: number; bays: [left: number, right: number, occupied: boolean][] };

const ROWS: Row[] = [
  {
    zone: 'A',
    top: 220,
    bottom: 278,
    bays: [
      [237, 285, true],
      [287, 335, true],
      [337, 385, true],
      [522, 570, true],
      [572, 615, true],
      [617, 660, false],
      [662, 705, false],
      [707, 750, true],
      [752, 800, false],
      [802, 845, true],
      [847, 895, true],
    ],
  },
  {
    zone: 'B',
    top: 282,
    bottom: 348,
    bays: [
      [214, 270, true],
      [272, 322, true],
      [324, 378, true],
      [380, 428, true],
      [430, 479, true],
      [481, 529, true],
      [531, 580, true],
      [582, 634, true],
      [636, 685, true],
      [687, 735, true],
      [737, 787, true],
      [789, 843, true],
      [849, 897, true],
    ],
  },
  {
    zone: 'C',
    top: 425,
    bottom: 505,
    bays: [
      [130, 193, true],
      [195, 263, true],
      [265, 330, true],
      [338, 398, true],
      [400, 458, true],
      [460, 523, true],
      [525, 585, true],
      [589, 648, true],
      [652, 708, true],
      [712, 770, true],
      [774, 835, true],
      [839, 910, true],
      [914, 978, true],
    ],
  },
  {
    zone: 'D',
    top: 535,
    bottom: 665,
    bays: [
      [100, 173, true],
      [177, 248, true],
      [252, 328, true],
      [332, 398, true],
      [402, 483, true],
      [487, 553, true],
      [557, 623, true],
      [627, 695, true],
      [699, 768, true],
      [772, 845, true],
      [849, 918, true],
      [922, 1003, true],
    ],
  },
];

export interface LayoutSpot extends Omit<Spot, 'status'> {
  /** Status in the photo. */
  occupied: boolean;
}

export const DEMO_LOT_LAYOUT: LayoutSpot[] = ROWS.flatMap((row) =>
  row.bays.map(([left, right, occupied], i) => ({
    id: `${row.zone}${i + 1}`,
    zone: row.zone,
    bbox: [left / W, row.top / H, (right - left) / W, (row.bottom - row.top) / H] as Spot['bbox'],
    occupied,
  })),
);
