import { Platform } from 'react-native';
import type { DetectionResult, DetectionService, Frame } from './DetectionService';
import { parseResult } from './parseResult';

/** Real API client: POST {baseUrl}/detect, multipart field "image" (assumed contract, PRD section 6). */
export class HttpDetectionService implements DetectionService {
  private readonly url: string;

  constructor(baseUrl: string) {
    const base = baseUrl.trim().replace(/\/+$/, '');
    this.url = base ? `${base}/detect` : '';
  }

  async detect(frame: Frame, signal?: AbortSignal): Promise<DetectionResult> {
    if (!this.url) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');

    const form = new FormData();
    if (Platform.OS === 'web') {
      const blob = await (await fetch(frame.uri)).blob();
      form.append('image', blob, 'frame.jpg');
    } else {
      // React Native's FormData sends files given as { uri, name, type }; a Blob is not sent as a file.
      form.append('image', { uri: frame.uri, name: 'frame.jpg', type: frame.mimeType } as unknown as Blob);
    }

    const res = await fetch(this.url, { method: 'POST', body: form, signal });
    if (!res.ok) throw new Error(`Server error: HTTP ${res.status}`);
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new Error('Invalid response: not JSON');
    }
    return parseResult(json);
  }
}
