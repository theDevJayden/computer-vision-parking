import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import type { Frame } from './DetectionService';

/** A non-2xx reply. `status` lets callers tell "this photo is not usable" (4xx) from "server trouble" (5xx). */
export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/**
 * Uploads one frame as multipart/form-data under `field` and returns the parsed JSON body.
 * Shared by the HTTP services so they differ only in endpoint, field name and response format.
 * A non-2xx reply throws; if the body is JSON like { error: "..." } that message is used.
 */
export async function postFrame(url: string, field: string, frame: Frame, signal?: AbortSignal): Promise<unknown> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(frame.uri)).blob();
    form.append(field, blob, 'frame.jpg');
  } else {
    // In Expo SDK 58 the global fetch is expo/fetch, which rejects React Native's { uri, name, type } parts
    // with "Unsupported FormDataPart implementation". An expo-file-system File is Blob-like (bytes(), name, type),
    // so expo/fetch sends it as a real file part; its name ends in .jpg, which the server needs to see a file.
    form.append(field, new File(frame.uri) as unknown as Blob, 'frame.jpg');
  }

  const res = await fetch(url, { method: 'POST', body: form, signal });
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) throw new HttpError(`Server error: HTTP ${res.status}`, res.status);
    throw new Error('Invalid response: not JSON');
  }
  if (!res.ok) {
    const message = (json as { error?: unknown } | null)?.error;
    throw new HttpError(typeof message === 'string' && message ? message : `Server error: HTTP ${res.status}`, res.status);
  }
  return json;
}

/** `{base}/{path}` with stray slashes removed; '' when no base is configured. */
export function joinUrl(base: string, path: string): string {
  const b = base.trim().replace(/\/+$/, '');
  return b ? `${b}/${path}` : '';
}
