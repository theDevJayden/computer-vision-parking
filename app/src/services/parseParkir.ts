import type { DetectionResult, Spot } from './DetectionService';

/**
 * Response of the parking model server in `model/` (POST /deteksi):
 *   { lebar, tinggi, roi, mobil, kosong, kotak: [{ kelas: "mobil" | "kosong", conf, x1, y1, x2, y2 }] }
 * The model only looks at the front row. Coordinates are in pixels of the uploaded image
 * (`lebar` x `tinggi`); the app wants 0-1 fractions as [x, y, w, h].
 * The boxes have no names, so spots are numbered from left to right.
 */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

type Box = { status: Spot['status']; bbox: Spot['bbox'] };

function parseBox(v: unknown, width: number, height: number): Box | null {
  if (!v || typeof v !== 'object') return null;
  const k = v as Record<string, unknown>;
  const coords = [k.x1, k.y1, k.x2, k.y2];
  if (!coords.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  if (k.kelas !== 'mobil' && k.kelas !== 'kosong') return null;

  const [x1, y1, x2, y2] = coords as [number, number, number, number];
  const x = clamp01(Math.min(x1, x2) / width);
  const y = clamp01(Math.min(y1, y2) / height);
  const w = clamp01(Math.max(x1, x2) / width) - x;
  const h = clamp01(Math.max(y1, y2) / height) - y;
  if (w <= 0 || h <= 0) return null; // box lies entirely outside the photo

  return { status: k.kelas === 'mobil' ? 'occupied' : 'free', bbox: [x, y, w, h] };
}

export function parseParkir(json: unknown): DetectionResult {
  if (!json || typeof json !== 'object') throw new Error('Invalid response: not a JSON object');
  const r = json as Record<string, unknown>;
  const width = r.lebar;
  const height = r.tinggi;
  if (typeof width !== 'number' || typeof height !== 'number' || !(width > 0) || !(height > 0)) {
    throw new Error('Invalid response: "lebar" and "tinggi" must be positive numbers');
  }
  if (!Array.isArray(r.kotak)) throw new Error('Invalid response: "kotak" must be a list');

  const spots: Spot[] = r.kotak
    .map((k) => parseBox(k, width, height))
    .filter((b): b is Box => b !== null)
    .sort((a, b) => a.bbox[0] + a.bbox[2] / 2 - (b.bbox[0] + b.bbox[2] / 2))
    .map((b, i) => ({ id: String(i + 1), ...b }));
  if (spots.length === 0) throw new Error('No front-row parking spots found in this frame');

  // Count from the spots we actually draw, so the number and the boxes always agree.
  const occupied = spots.filter((s) => s.status === 'occupied').length;
  return { timestamp: Date.now(), total: spots.length, occupied, available: spots.length - occupied, spots };
}
