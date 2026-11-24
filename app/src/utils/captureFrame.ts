import { Platform } from 'react-native';
import type { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { config } from '../config';
import type { Frame } from '../services/DetectionService';

export interface CapturedFrame extends Frame {
  /** Frees the temporary files (native) or object URLs (web) behind this frame. Safe to call twice. */
  dispose(): void;
}

function cleanup(uris: string[]): void {
  for (const uri of uris) {
    try {
      if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
      else if (Platform.OS !== 'web' && uri.startsWith('file:')) new File(uri).delete();
    } catch {
      // Already gone; nothing to do.
    }
  }
}

/**
 * Takes a picture and downscales it to at most `config.maxFrameWidth` px wide as JPEG.
 * Without this, web sends full-size PNGs and native leaves one full-size photo in the cache per capture.
 */
export async function captureFrame(camera: CameraView): Promise<CapturedFrame> {
  const picture = await camera.takePictureAsync({
    quality: 0.7,
    imageType: 'jpg',
    skipProcessing: true,
    shutterSound: false,
  });
  let saved;
  try {
    const context = ImageManipulator.manipulate(picture.uri).resize({
      width: Math.min(config.maxFrameWidth, picture.width),
    });
    const image = await context.renderAsync();
    saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 });
    image.release();
    context.release();
  } finally {
    // The full-size original is never needed after this point.
    cleanup([picture.uri]);
  }
  let disposed = false;
  return {
    uri: saved.uri,
    width: saved.width,
    height: saved.height,
    mimeType: 'image/jpeg',
    dispose() {
      if (disposed) return;
      disposed = true;
      cleanup([saved.uri]);
    },
  };
}
