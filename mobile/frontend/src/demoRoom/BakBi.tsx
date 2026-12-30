import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, withTiming } from 'react-native-reanimated';
import { useReducedMotionLive } from '../useReducedMotionLive';
import { motion as appMotion } from '../motion';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authClient } from '../auth';
import { requestId } from './requestId';
import { Button, colors, Icon, ui } from '../ui';
import { BakBiIntro } from './BakBiIntro';
import { prepareBakBiPhoto, type BakBiPhoto } from './bakBiPhoto';

const bucket = 'bak-bi';
const web = Platform.OS === 'web';
type Entry = { path: string; display_name: string; expires_at: string; uri: string };

const easeOut = appMotion.out;
function enterPhoto() {
  'worklet';
  const motion = { duration: 340, easing: easeOut };
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 36 }, { scale: 0.94 }, { rotate: '-6deg' }] },
    animations: {
      opacity: withTiming(1, { duration: 180 }),
      transform: [{ translateY: withTiming(0, motion) }, { scale: withTiming(1, motion) }, { rotate: withTiming('0deg', motion) }],
    },
  };
}

export function BakBi({ roomId, userId, onManageRoom }: {
  roomId: string | null; userId: string; onManageRoom?: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const [mode, setMode] = useState<'intro' | 'feed' | null>(null);
  const [step, setStep] = useState<0 | 1>(0);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<string>();
  const [photo, setPhoto] = useState<BakBiPhoto>();
  const [feedError, setFeedError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!!roomId);
  const reading = useRef<Promise<void> | null>(null);
  const acting = useRef(false);
  const uploadPath = useRef<string | undefined>(undefined);
  const mounted = useRef(true);
  const urlCache = useRef(new Map<string, { uri: string; expiresAt: number }>());
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => () => {
    if (web && photo?.uri.startsWith('blob:')) URL.revokeObjectURL(photo.uri);
  }, [photo]);
  const reduceMotion = useReducedMotionLive();
  const showPhotos = useCallback(() => setMode('feed'), []);

  const refresh = useCallback(async (force = false) => {
    const client = authClient;
    if (!roomId || !client || !mounted.current) return;
    if (reading.current) {
      await reading.current;
      if (!force || !mounted.current) return;
    }
    const request = (async () => {
    try {
      const { data, error } = await client.rpc('demo_bak_bi_feed', { target_room_id: roomId });
      if (error) throw error;
      const now = Date.now();
      const items = ((data ?? []) as Omit<Entry, 'uri'>[]).filter((item) => Date.parse(item.expires_at) > now + 1000);
      const paths = new Set(items.map((item) => item.path));
      for (const path of urlCache.current.keys()) if (!paths.has(path)) urlCache.current.delete(path);
      const missing = items.filter((item) => {
        const cached = urlCache.current.get(item.path);
        return !cached || cached.expiresAt <= now;
      });
      if (missing.length) {
        const ttl = Math.max(10, Math.min(60, ...missing.map((item) => Math.floor((Date.parse(item.expires_at) - now) / 1000))));
        const signed = await client.storage.from(bucket).createSignedUrls(missing.map((item) => item.path), ttl);
        if (signed.error) throw signed.error;
        const cacheUntil = now + Math.floor(ttl * 0.8) * 1000;
        signed.data.forEach((item) => {
          if (item.path && item.signedUrl) urlCache.current.set(item.path, { uri: item.signedUrl, expiresAt: cacheUntil });
        });
      }
      if (mounted.current) {
        setEntries(items.flatMap((item) => {
          const uri = urlCache.current.get(item.path)?.uri;
          return uri ? [{ ...item, uri }] : [];
        }));
        setFeedError(items.length > 0 && !items.some((item) => urlCache.current.has(item.path)));
      }
    } catch {
      if (mounted.current) setFeedError(true);
    } finally {
      if (mounted.current) setLoading(false);
    }
    })();
    reading.current = request;
    await request;
    if (reading.current === request) reading.current = null;
  }, [roomId]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let expirationTimer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      if (timer) { clearInterval(timer); timer = undefined; }
      if (expirationTimer) { clearInterval(expirationTimer); expirationTimer = undefined; }
    };
    const tick = () => {
      const isForeground = AppState.currentState === 'active' || !AppState.currentState;
      stop();
      if (!isForeground) return;
      void refresh();
      timer = setInterval(() => void refresh(), 7000);
      expirationTimer = setInterval(() => {
        const now = Date.now();
        setEntries((current) => current.some((item) => Date.parse(item.expires_at) <= now)
          ? current.filter((item) => Date.parse(item.expires_at) > now) : current);
      }, 1000);
    };
    tick();
    const listener = AppState.addEventListener('change', tick);
    return () => { stop(); listener.remove(); };
  }, [refresh]);

  const currentIndex = Math.max(0, entries.findIndex((item) => item.path === selected));
  const current = entries[currentIndex];

  function open() {
    setSelected(undefined);
    setActionError('');
    setStep(0);
    setMode('intro');
    void refresh();
  }

  async function capture(source: 'camera' | 'library' = web ? 'library' : 'camera') {
    if (!roomId) {
      setActionError('Fotoğraf paylaşmak için bir demo odasına katıl.');
      return;
    }
    if (acting.current) return;
    acting.current = true;
    setBusy(true);
    setActionError('');
    try {
      if (!web && source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) throw new Error('Fotoğraf çekmek için kamera izni ver.');
      }
      // On web the picker must open directly from the original tap.
      const result = await (source === 'camera'
        ? ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.65, cameraType: ImagePicker.CameraType.front })
        : ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.65 }));
      if (result.canceled) return;
      const asset = result.assets[0];
      let kept = false;
      try {
        const prepared = await prepareBakBiPhoto(asset);
        if (mounted.current) {
          uploadPath.current = undefined;
          setPhoto(prepared);
          kept = true;
        }
      } finally {
        if (!kept && web && asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
      }
    } catch (error) {
      if (mounted.current) setActionError(error instanceof Error ? error.message : 'Fotoğraf seçilemedi. Tekrar dene.');
    } finally {
      acting.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function share() {
    if (!photo || !roomId || !authClient || acting.current) return;
    acting.current = true;
    setBusy(true);
    setActionError('');
    try {
      const path = uploadPath.current ??= `${roomId}/${userId}_${requestId()}`;
      const { error } = await authClient.storage.from(bucket).upload(path, photo.bytes, {
        contentType: photo.mime, cacheControl: '0',
      });
      if (error && !('statusCode' in error && String(error.statusCode) === '409')) throw error;
      if (!mounted.current) return;
      await refresh(true);
      if (!mounted.current) return;
      setPhoto(undefined);
      setSelected(path);
    } catch {
      if (mounted.current) setActionError('Fotoğraf paylaşılamadı. Odanın açık olduğunu kontrol edip tekrar dene.');
    } finally {
      acting.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function close() {
    if (acting.current) return;
    setPhoto(undefined);
    setMode(null);
  }

  return <>
    <View pointerEvents="box-none" style={styles.anchor}>
      <Pressable accessibilityRole="button" accessibilityLabel="Bak bi fotoğraflarını aç" onPress={open} style={styles.launcher}>
        <View style={styles.stack} pointerEvents="none">
          {[2, 1, 0].map((index) => <View key={index} style={[styles.mini, {
            right: index * 9, top: 5 - index, transform: [{ rotate: `${[8, -7, -16][index]}deg` }],
          }]}>
            {entries[index]
              ? <Image source={{ uri: entries[index].uri }} style={styles.miniImage} />
              : <Icon name="camera" size={17} color={colors.deep} />}
          </View>)}
        </View>
        <Text style={[ui.name, styles.launchLabel]}>Bak bi</Text>
      </Pressable>
    </View>
    <Modal visible={mode !== null} transparent animationType={web || reduceMotion ? 'none' : 'fade'} onRequestClose={close}>
      <SafeAreaView style={[styles.overlay, mode === 'intro' && styles.introBackdrop]}>
        {mode === 'intro' ? <BakBiIntro step={step} onStep={setStep} reduced={reduceMotion}
          onSkip={showPhotos} onStart={() => { showPhotos(); if (roomId) void capture('camera'); }} /> : <View style={styles.viewer} accessibilityViewIsModal>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Bak bi ekranını kapat" onPress={close}
              style={({ pressed }) => [styles.cornerAction, pressed && ui.pressed]}>
              <Icon name="x" size={23} color={colors.white} />
            </Pressable>
            {roomId && <View style={styles.captureActions}>
              {web && <Pressable accessibilityRole="button" accessibilityLabel="Galeriden fotoğraf seç" disabled={busy}
                onPress={() => void capture('library')} style={({ pressed }) => [styles.cornerAction, pressed && ui.pressed]}>
                <Icon name="image" size={22} color={colors.peach} />
              </Pressable>}
              <Pressable accessibilityRole="button" accessibilityLabel="Fotoğraf çek" disabled={busy}
                onPress={() => void capture('camera')} style={({ pressed }) => [styles.cornerAction, pressed && ui.pressed]}>
                <Icon name="camera" size={22} color={colors.peach} />
              </Pressable>
            </View>}
          </View>
          <View style={styles.stage}>
            {photo || current ? <Animated.View key={photo?.uri ?? current?.path}
              entering={reduceMotion ? undefined : web ? FadeIn.duration(180) : enterPhoto}
              style={[styles.print, { width: Math.min(420, width - 58, height * 0.48) }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={photo ? 'Çekilen fotoğraf' : 'Sonraki fotoğraf'}
                disabled={!!photo || entries.length < 2}
                onPress={() => setSelected(entries[(currentIndex + 1) % entries.length]?.path)}>
                <Image source={{ uri: photo?.uri ?? current?.uri }} resizeMode="contain"
                  style={styles.picture} />
              </Pressable>
              <View style={styles.caption}>
                <Text numberOfLines={1} style={[ui.meta, ui.flex]}>{photo ? 'Odaya paylaşmadan önce kontrol et' : current?.display_name}</Text>
                {!photo && <Text style={ui.meta}>{currentIndex + 1} / {entries.length}</Text>}
              </View>
            </Animated.View> : loading ? <ActivityIndicator color={colors.orange} /> : <Text style={styles.empty}>
              {!roomId ? (onManageRoom ? 'Bak Bi için bu oturumu demo odasına bağla.' : 'Fotoğraf paylaşmak için bir demo odasına katıl.') : feedError
                ? 'Fotoğraflar yüklenemedi.' : web ? 'Henüz kare yok. Fotoğraf çek veya galeriden seç.' : 'Henüz kare yok. İlk fotoğrafı sen çek!'}
            </Text>}
          </View>
          {!roomId && onManageRoom && <Button label="Demo odasını yönet" onPress={() => {
            close();
            onManageRoom();
          }} />}
          {busy && <ActivityIndicator accessibilityLabel="İşlem sürüyor" color={colors.orange} />}
          {!!actionError && <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text>}
          {!photo && feedError && <Button secondary label="Yeniden yükle" onPress={() => void refresh()} />}
          {photo && !busy && <View style={styles.actions}>
            <Button secondary label="Vazgeç" onPress={() => { setPhoto(undefined); setActionError(''); }} />
            <Button label="Odaya paylaş" onPress={() => void share()} />
          </View>}
        </View>}
      </SafeAreaView>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  anchor: { minHeight: 76, alignItems: 'flex-end', paddingRight: 12, paddingBottom: 9, zIndex: 2 },
  launcher: { gap: 4, minWidth: 86, alignItems: 'center', paddingHorizontal: 8 },
  stack: { width: 57, height: 43 },
  mini: { position: 'absolute', width: 39, height: 39, borderRadius: 7, borderWidth: 2, borderColor: colors.white,
    backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  miniImage: { width: '100%', height: '100%' },
  launchLabel: { textAlign: 'center', fontSize: 15, lineHeight: 20 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, backgroundColor: colors.ink },
  introBackdrop: { backgroundColor: 'rgba(17,17,22,0.8)' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  viewer: { width: '100%', flex: 1, maxWidth: 480, justifyContent: 'space-between', gap: 12, paddingVertical: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  captureActions: { flexDirection: 'row', gap: 8 },
  cornerAction: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, minHeight: 0, width: '100%', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 9 },
  print: { backgroundColor: colors.paper, padding: 7, borderRadius: 15, boxShadow: '0 12px 40px rgba(0,0,0,0.34)' },
  picture: { width: '100%', aspectRatio: 1, backgroundColor: colors.ink, borderRadius: 9 },
  caption: { flexDirection: 'row', paddingHorizontal: 5, paddingVertical: 12, gap: 10 },
  empty: { color: colors.white, fontSize: 16, textAlign: 'center', padding: 20 },
  error: { color: colors.white, fontSize: 15, textAlign: 'center' },
});
