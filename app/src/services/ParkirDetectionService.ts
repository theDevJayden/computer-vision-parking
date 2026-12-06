import type { DetectionResult, DetectionService, Frame } from './DetectionService';
import { parseParkir } from './parseParkir';
import { joinUrl, postFrame } from './postFrame';

/**
 * Client for the parking model server in `model/` (Flask, `python api.py`):
 * POST {baseUrl}/deteksi, multipart field "foto". See parseParkir.ts for the response format.
 */
export class ParkirDetectionService implements DetectionService {
  private readonly url: string;

  constructor(baseUrl: string) {
    this.url = joinUrl(baseUrl, 'deteksi');
  }

  async detect(frame: Frame, signal?: AbortSignal): Promise<DetectionResult> {
    if (!this.url) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
    return parseParkir(await postFrame(this.url, 'foto', frame, signal));
  }
}
