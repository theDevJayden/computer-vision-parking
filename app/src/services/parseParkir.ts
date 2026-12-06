import type { DetectionResult, Spot } from './DetectionService';

/**
 * Response of the parking model in `model/` (POST /deteksi):
 *   { lebar, tinggi, mobil, kosong, slot: [{ slot: "A6", label: "mobil" | "kosong", box: [x1, y1, x2, y2] }] }
 * `box` is in pixels of the uploaded image (`lebar` x `tinggi`); the app wants 0-1 fractions as [x, y, w, h].
 */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function parseSlot(v: unknown, index: number, width: number, height: number): Spot | null {
  if (!v || typeof v !== 'object') return null;
  const s = v as Record<string, unknown>;
  const box = s.box;
  if (!Array.isArray(box) || box.length !== 4 || !box.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return null;
  }
  if (s.label !== 'mobil' && s.label !== 'kosong') return null;

  const [x1, y1, x2, y2] = box as [number, number, number, number];
  const x = clamp01(Math.min(x1, x2) / width);
  const y = clamp01(Math.min(y1, y2) / height);
  const w = clamp01(Math.max(x1, x2) / width) - x;
  const h = clamp01(Math.max(y1, y2) / height) - y;
  if (w <= 0 || h <= 0) return null; // box lies entirely outside the photo

  const name = typeof s.slot === 'string' && s.slot.trim() ? s.slot.trim() : String(index + 1);
  const zone = /^[A-Za-z]/.test(name) ? name[0].toUpperCase() : undefined; // "A6" -> zone "A"
  return { id: name, bbox: [x, y, w, h], status: s.label === 'mobil' ? 'occupied' : 'free', zone };
}

export function parseParkir(json: unknown): DetectionResult {
  if (!json || typeof json !== 'object') throw new Error('Invalid response: not a JSON object');
  const r = json as Record<string, unknown>;
  const width = r.lebar;
  const height = r.tinggi;
  if (typeof width !== 'number' || typeof height !== 'number' || !(width > 0) || !(height > 0)) {
    throw new Error('Invalid response: "lebar" and "tinggi" must be positive numbers');
  }
  if (!Array.isArray(r.slot)) throw new Error('Invalid response: "slot" must be a list');

  const spots = r.slot.map((s, i) => parseSlot(s, i, width, height)).filter((s): s is Spot => s !== null);
  if (spots.length === 0) throw new Error('No parking slots found in this frame');

  // Count from the spots we actually draw, so the number and the boxes always agree.
  const occupied = spots.filter((s) => s.status === 'occupied').length;
  return { timestamp: Date.now(), total: spots.length, occupied, available: spots.length - occupied, spots };
}
