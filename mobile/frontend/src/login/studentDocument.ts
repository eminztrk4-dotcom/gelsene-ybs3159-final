import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { documentType, maxBytes } from './registrationRules';

export async function pickDocument() {
  const selection = await getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png'], multiple: false, copyToCacheDirectory: true, base64: false,
  });
  if (selection.canceled) return null;
  const asset = selection.assets[0];
  const copy = Platform.OS === 'web' ? null : new File(asset.uri);
  try {
    const file = copy ?? asset.file;
    if (!file || file.size > maxBytes) throw new Error('size');
    const buffer = await file.arrayBuffer();
    const type = documentType(new Uint8Array(buffer));
    if (!type) throw new Error('format');
    return { ...type, buffer, name: asset.name };
  } finally {
    // Never delete the user's source document, only Expo's temporary picker copy.
    if (Platform.OS === 'web' && asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
    if (copy && copy.uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/') + 'DocumentPicker/') && copy.exists) copy.delete();
  }
}
export type StudentDoc = NonNullable<Awaited<ReturnType<typeof pickDocument>>>;
