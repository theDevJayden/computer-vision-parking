import type { DetectionResult, Spot } from './DetectionService';

function count(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null;
}

function parseSpot(v: unknown, i: number): Spot | null {
  if (!v || typeof v !== 'object') return null;
  const s = v as Record<string, unknown>;
  const bbox = s.bbox;
  if (!Array.isArray(bbox) || bbox.length !== 4 || !bbox.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return null;
  }
  if (s.status !== 'free' && s.status !== 'occupied') return null;
  return {
    id: typeof s.id === 'string' || typeof s.id === 'number' ? String(s.id) : String(i),
    bbox: bbox as Spot['bbox'],
    status: s.status,
    zone: typeof s.zone === 'string' && s.zone.trim() ? s.zone.trim() : undefined,
  };
}

/**
 * Validates a /detect response so a bad server reply shows up as a failed request
 * instead of "undefined" or NaN on screen.
 */
export function parseResult(json: unknown): DetectionResult {
  if (!json || typeof json !== 'object') throw new Error('Invalid response: not a JSON object');
  const r = json as Record<string, unknown>;
  const total = count(r.total);
  const available = count(r.available);
  if (total === null || available === null) throw new Error('Invalid response: "total" and "available" must be numbers');
  if (available > total) throw new Error('Invalid response: "available" is larger than "total"');
  const occupied = count(r.occupied) ?? total - available;
  const timestamp = count(r.timestamp) ?? Date.now();
  const spots = Array.isArray(r.spots)
    ? r.spots.map(parseSpot).filter((s): s is Spot => s !== null)
    : undefined;
  return { timestamp, total, available, occupied, spots };
}
