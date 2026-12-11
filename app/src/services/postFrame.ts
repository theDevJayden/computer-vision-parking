import { Platform } from 'react-native';
import type { Frame } from './DetectionService';

/**
 * Uploads one frame as multipart/form-data under `field` and returns the parsed JSON body.
 * Shared by the HTTP services so they differ only in endpoint, field name and response format.
 * A non-2xx reply throws; if the body is JSON like { error: "..." } or { detail: "..." } that message is used.
 */
export async function postFrame(url: string, field: string, frame: Frame, signal?: AbortSignal): Promise<unknown> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(frame.uri)).blob();
    form.append(field, blob, 'frame.jpg');
  } else {
    // React Native's FormData sends files given as { uri, name, type }; a Blob is not sent as a file.
    form.append(field, { uri: frame.uri, name: 'frame.jpg', type: frame.mimeType } as unknown as Blob);
  }

  const res = await fetch(url, { method: 'POST', body: form, signal });
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) throw new Error(`Server error: HTTP ${res.status}`);
    throw new Error('Invalid response: not JSON');
  }
  if (!res.ok) {
    const body = json as { error?: unknown; detail?: unknown } | null;
    const message = body?.error ?? body?.detail; // `detail` is FastAPI's field
    throw new Error(typeof message === 'string' && message ? message : `Server error: HTTP ${res.status}`);
  }
  return json;
}

/** `{base}/{path}` with stray slashes removed; '' when no base is configured. */
export function joinUrl(base: string, path: string): string {
  const b = base.trim().replace(/\/+$/, '');
  return b ? `${b}/${path}` : '';
}
