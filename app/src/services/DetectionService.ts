export interface Spot {
  id: string;
  bbox: [number, number, number, number]; // normalized 0-1: x, y, width, height
  status: 'free' | 'occupied';
  zone?: string; // optional area name, e.g. "A" or "Level 1"
}

export interface DetectionResult {
  timestamp: number; // epoch ms
  total: number;
  available: number;
  occupied: number;
  spots?: Spot[]; // optional, used for overlay boxes
}

/** One captured, downscaled JPEG frame. `uri` is a blob:/data: URL on web and a file:// URI on native. */
export interface Frame {
  uri: string;
  width: number;
  height: number;
  mimeType: 'image/jpeg';
}

export interface DetectionService {
  detect(frame: Frame, signal?: AbortSignal): Promise<DetectionResult>;
}
