import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Image, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions, type TextStyle, type StyleProp } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { authClient } from './auth';
import { hapticLight } from './haptics';
import { initials } from './demo';
import { ui } from './ui';

const bucket = 'profile-photos';
const maxSize = 5 * 1024 * 1024;
const signedUrlTtlSeconds = 300;
const photoVersions = new Map<string, number>();
const signedUrlCache = new Map<string, { uri: string; expiresAt: number; version: number }>();
const pendingUrls = new Map<string, Promise<string | undefined>>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function photoVersion(path: string) {
  return photoVersions.get(path) ?? 0;
}

export function photoPath(userId: string, roomId?: string | null) {
  return roomId ? `rooms/${roomId}/${userId}` : `accounts/${userId}`;
}

export async function pickProfilePhoto(aspect: [number, number] = [1, 1]) {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.7,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const mime = asset.file?.type || asset.mimeType;
  if (!mime || !['image/jpeg', 'image/png', 'image/webp'].includes(mime) ||
    (asset.fileSize ?? asset.file?.size ?? 0) > maxSize) {
    throw new Error('En fazla 5 MB boyutunda JPG, PNG veya WebP fotoğraf seç.');
  }
  const buffer = await (asset.file ?? new File(asset.uri)).arrayBuffer();
  if (!buffer.byteLength || buffer.byteLength > maxSize) {
    throw new Error('En fazla 5 MB boyutunda bir fotoğraf seç.');
  }
  return { uri: asset.uri, mime, buffer };
}

export type ProfilePhoto = NonNullable<Awaited<ReturnType<typeof pickProfilePhoto>>>;

export async function uploadProfilePhoto(path: string, photo: ProfilePhoto) {
  const result = await authClient?.storage.from(bucket).upload(path, photo.buffer, {
    contentType: photo.mime, upsert: true, cacheControl: '0',
  });
  if (!result || result.error) throw new Error('Profil fotoğrafı yüklenemedi. Tekrar dene.');
  photoVersions.set(path, photoVersion(path) + 1);
  signedUrlCache.delete(path);
  listeners.forEach((listener) => listener());
}

export function ProfilePhotoImage({ uri, size }: { uri: string; size: number }) {
  return <Image accessible={false} source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
}

export function ProfileAvatar({ uri, size, name, fallbackStyle }: {
  uri?: string | null; size: number; name: string; fallbackStyle?: StyleProp<TextStyle>;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return uri && failedUri !== uri
    ? <Image accessible={false} source={{ uri }} onError={() => setFailedUri(uri)}
        style={{ width: size, height: size, borderRadius: size / 2 }} />
    : <Text accessible={false} style={fallbackStyle ?? ui.accent}>{initials(name)}</Text>;
}

function loadSignedPhoto(path: string, version: number): Promise<string | undefined> {
  const now = Date.now();
  const cached = signedUrlCache.get(path);
  if (cached && cached.version === version && cached.expiresAt > now) {
    return Promise.resolve(cached.uri);
  }
  const key = `${path}:${version}`;
  const inflight = pendingUrls.get(key);
  if (inflight) return inflight;
  if (!authClient) return Promise.resolve(undefined);
  const request = authClient.storage.from(bucket).createSignedUrl(path, signedUrlTtlSeconds)
    .then(({ data }) => {
      if (data?.signedUrl && photoVersion(path) === version) {
        signedUrlCache.set(path, {
          uri: data.signedUrl,
          expiresAt: Date.now() + Math.floor(signedUrlTtlSeconds * 0.8) * 1000,
          version,
        });
        return data.signedUrl;
      }
      return undefined;
    })
    .catch(() => undefined)
    .finally(() => { pendingUrls.delete(key); });
  pendingUrls.set(key, request);
  return request;
}

export function useProfilePhoto(path: string) {
  const version = useSyncExternalStore(subscribe, () => photoVersion(path), () => 0);
  const [photo, setPhoto] = useState<{ path: string; uri: string; version: number } | undefined>(() => {
    const cached = signedUrlCache.get(path);
    return cached && cached.version === version && cached.expiresAt > Date.now()
      ? { path, uri: cached.uri, version } : undefined;
  });
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let generation = 0;
    function refresh() {
      clearTimeout(timer);
      const request = ++generation;
      void loadSignedPhoto(path, version).then((uri) => {
        if (!active || request !== generation) return;
        setPhoto(uri ? { path, uri, version } : undefined);
        const renewAt = signedUrlCache.get(path)?.expiresAt;
        timer = setTimeout(refresh, uri && renewAt ? Math.max(1000, renewAt - Date.now()) : 120_000);
      });
    }
    refresh();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => { active = false; clearTimeout(timer); app.remove(); };
  }, [path, version]);
  return photo?.path === path && photo.version === version ? photo.uri : undefined;
}

export function useRoomPersonPhoto(userId: string, roomId: string) {
  const roomPhoto = useProfilePhoto(photoPath(userId, roomId));
  const accountPhoto = useProfilePhoto(photoPath(userId));
  return roomPhoto ?? accountPhoto;
}

type Preview = { uri: string; name: string } | null;
let currentPreview: Preview = null;
const previewListeners = new Set<() => void>();

export function showProfilePhoto(uri: string, name: string) {
  hapticLight();
  currentPreview = { uri, name };
  previewListeners.forEach((listener) => listener());
}

function closeProfilePhoto() {
  currentPreview = null;
  previewListeners.forEach((listener) => listener());
}

function subscribePreview(listener: () => void) {
  previewListeners.add(listener);
  return () => { previewListeners.delete(listener); };
}

export function ProfilePhotoPreview() {
  const preview = useSyncExternalStore(subscribePreview, () => currentPreview, () => null);
  const [shown, setShown] = useState<Preview>(null);
  const { width, height } = useWindowDimensions();
  const size = Math.max(80, Math.min(width - 64, height - 160, 340));
  const progress = useSharedValue(0);

  const clearShown = useCallback(() => setShown(null), []);

  useEffect(() => {
    if (preview) {
      setShown(preview);
      progress.value = 0;
      progress.value = withSpring(1, { duration: 300, dampingRatio: 1, reduceMotion: ReduceMotion.System });
    } else {
      progress.value = withSpring(0, { duration: 240, dampingRatio: 1, reduceMotion: ReduceMotion.System }, (done) => {
        if (done) scheduleOnRN(clearShown);
      });
    }
  }, [preview, progress, clearShown]);

  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const picture = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.9 + progress.value * 0.1 }],
  }));

  return <Modal visible={!!shown} transparent animationType="none" onRequestClose={closeProfilePhoto}>
    <View style={previewStyles.layer}>
      <Animated.View style={[previewStyles.backdrop, backdrop]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Fotoğraf önizlemesini kapat"
        onPress={closeProfilePhoto} style={StyleSheet.absoluteFill} />
      {shown && <Animated.View pointerEvents="box-none" style={[previewStyles.picture, picture]}>
        <Pressable accessibilityRole="image" accessibilityLabel={shown.name} onPress={() => {}} style={{ width: size, height: size }}>
          <ProfilePhotoImage uri={shown.uri} size={size} />
        </Pressable>
        <Text style={previewStyles.name}>{shown.name}</Text>
      </Animated.View>}
    </View>
  </Modal>;
}

const previewStyles = StyleSheet.create({
  layer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.82)' },
  picture: { alignItems: 'center' },
  name: { color: '#fff', fontSize: 16, marginTop: 12 },
});
