import type { DetectionResult, DetectionService, Frame } from './DetectionService';
import { parseResult } from './parseResult';
import { joinUrl, postFrame } from './postFrame';

/** Generic API client: POST {baseUrl}/detect, multipart field "image" (the contract in PRD section 6). */
export class HttpDetectionService implements DetectionService {
  private readonly url: string;

  constructor(baseUrl: string) {
    this.url = joinUrl(baseUrl, 'detect');
  }

  async detect(frame: Frame, signal?: AbortSignal): Promise<DetectionResult> {
    if (!this.url) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
    return parseResult(await postFrame(this.url, 'image', frame, signal));
  }
}
