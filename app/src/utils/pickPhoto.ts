import * as ImagePicker from 'expo-image-picker';
import type { Photo } from './frameSource';

/** Opens the photo picker (file dialog on web, gallery on phones). Returns null if cancelled or it fails. */
export async function pickPhoto(): Promise<Photo | null> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return null;
    return { kind: 'picked', uri: asset.uri, width: asset.width, height: asset.height };
  } catch {
    return null;
  }
}
