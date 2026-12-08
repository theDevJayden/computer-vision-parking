/** A still photo the user can run detection on instead of the live camera. */
export type Photo =
  | { kind: 'demo' } // the bundled Binus lot photo
  | { kind: 'picked'; uri: string; width: number; height: number }; // chosen from the device / computer

/** Where the detection loop gets its frames. `photo: null` means "photo mode, nothing chosen yet". */
export type FrameSource = { kind: 'camera' } | { kind: 'photo'; photo: Photo | null };

/** Changes whenever the loop must restart and drop old results (camera <-> photo, or another photo). */
export function sourceKey(source: FrameSource): string {
  if (source.kind === 'camera') return 'camera';
  if (!source.photo) return 'photo:none';
  return source.photo.kind === 'demo' ? 'photo:demo' : `photo:${source.photo.uri}`;
}
