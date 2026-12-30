import { File as ExpoFile } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';

const maxBytes = 5 * 1024 * 1024;
const accepted = ['image/jpeg', 'image/png', 'image/webp'];

export type BakBiPhoto = { uri: string; mime: string; bytes: Blob | ArrayBuffer };

async function resizeWebPhoto(uri: string) {
  const image = new window.Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Tarayıcı bu fotoğrafı açamadı. JPG veya PNG seçmeyi dene.'));
    image.src = uri;
  });
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Fotoğraf hazırlanamadı. Başka bir fotoğraf seçmeyi dene.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob?.size || blob.size > maxBytes) throw new Error('Bu fotoğraf çok büyük. Daha küçük bir fotoğraf seç.');
  return blob;
}

export async function prepareBakBiPhoto(asset: ImagePickerAsset): Promise<BakBiPhoto> {
  if (Platform.OS === 'web') {
    const original = asset.file ?? await (await fetch(asset.uri)).blob();
    const mime = original.type || asset.mimeType;
    if (!original.size) throw new Error('Fotoğraf boş veya okunamıyor.');
    if (mime && accepted.includes(mime) && original.size <= maxBytes) {
      return { uri: asset.uri, mime, bytes: original };
    }
    const resized = await resizeWebPhoto(asset.uri);
    return { uri: asset.uri, mime: 'image/jpeg', bytes: resized };
  }
  const mime = asset.mimeType ?? 'image/jpeg';
  const bytes = await new ExpoFile(asset.uri).arrayBuffer();
  if (!accepted.includes(mime) || !bytes.byteLength || bytes.byteLength > maxBytes) {
    throw new Error('5 MB veya daha küçük bir JPG, PNG ya da WebP fotoğraf seç.');
  }
  return { uri: asset.uri, mime, bytes };
}
