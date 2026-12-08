import { Platform } from 'react-native';
import type { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { Asset } from 'expo-asset';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { config } from '../config';
import type { Frame } from '../services/DetectionService';
import type { Photo } from './frameSource';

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

/** Downscales `uri` to at most `config.maxFrameWidth` px wide as JPEG. `original` is deleted afterwards when given. */
async function toFrame(uri: string, width: number, original?: string): Promise<CapturedFrame> {
  let saved;
  try {
    const context = ImageManipulator.manipulate(uri).resize({
      width: Math.min(config.maxFrameWidth, width),
    });
    const image = await context.renderAsync();
    saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 });
    image.release();
    context.release();
  } finally {
    // The full-size original is never needed after this point.
    if (original) cleanup([original]);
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
  return toFrame(picture.uri, picture.width, picture.uri);
}

/** Photo of the Binus lot used by demo mode (EXPO_PUBLIC_DEMO_IMAGE=true) in place of the camera. */
export const DEMO_IMAGE = require('../../assets/demo-lot.jpg');

/** The demo photo as a frame, prepared like a camera capture so a real server receives the same kind of upload. */
export async function demoFrame(): Promise<CapturedFrame> {
  const asset = Asset.fromModule(DEMO_IMAGE);
  await asset.downloadAsync();
  return toFrame(asset.localUri ?? asset.uri, asset.width ?? config.maxFrameWidth);
}

/** A photo as a frame, prepared like a camera capture. The original file is left alone (it belongs to the user). */
export async function photoFrame(photo: Photo): Promise<CapturedFrame> {
  return photo.kind === 'demo' ? demoFrame() : toFrame(photo.uri, photo.width);
}
