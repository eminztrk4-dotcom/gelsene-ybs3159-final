import { wordmark } from './brand';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Keyboard, Modal, PanResponder, Platform, useWindowDimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReducedMotionLive } from './useReducedMotionLive';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listings, type Listing } from './demo';
import { Button, Field, Icon, colors, ui, type IconName } from './ui';
import { authClient } from './auth';
import { storyBucket, type RemoteStory } from './businessStoriesApi';
import { requestId } from './demoRoom/requestId';
import { pickProfilePhoto, type ProfilePhoto } from './profilePhoto';

const hour = 60 * 60 * 1000;
const lifetime = 24 * hour;
const slideDuration = 8000;
const publishedAtKey = 'gelsene.demo.campaign-stories.published-at.v2';
const campaignStories = [
  { id: 'kahve', business: 'Demo Müzik 23', highlight: 'Kahve ikramı', conditions: 'Öğrenci kartını göster, kahven bizden.', age: hour },
  { id: 'menu', business: 'Demo Burger 01', highlight: 'Menüde %15 indirim', conditions: 'İndirim için sipariş sırasında öğrenci kartını göster.', age: 4 * hour },
] as const;

type CampaignStory = {
  listing: Listing;
  business: string;
  highlight: string;
  conditions: string;
  publishedAt: number;
  expiresAt: number;
  remote?: RemoteStory;
};

export function liveStory(story: RemoteStory): CampaignStory {
  const businessName = story.publisher_name || 'İşletme';
  return {
    listing: { id: story.id, category: 'Kampanya', title: story.title, meta: businessName, tag: 'Kampanya', image: { uri: story.uri } },
    business: businessName, highlight: story.title, conditions: story.details,
    publishedAt: Date.parse(story.created_at), expiresAt: Date.parse(story.expires_at), remote: story,
  };
}

export type BusinessStoryActions = {
  stories: RemoteStory[];
  userId: string;
  canPublish: boolean;
  feedError: boolean;
  refresh: () => void;
  onReply: (story: RemoteStory) => void;
};

let demoPublication: Promise<number> | undefined;

async function readDemoPublication() {
  const now = Date.now();
  try {
    const stored = Number(await AsyncStorage.getItem(publishedAtKey));
    if (Number.isSafeInteger(stored) && stored > 0) return stored;
    await AsyncStorage.setItem(publishedAtKey, String(now));
  } catch {
    // The current session still keeps a stable publication time if storage is unavailable.
  }
  return now;
}

export function useCampaignStories() {
  const [publishedAt, setPublishedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const [seen, setSeen] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    demoPublication ??= readDemoPublication();
    void demoPublication.then((timestamp) => {
      if (mounted) {
        setPublishedAt(timestamp);
        setNow(Date.now());
      }
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => { mounted = false; subscription.remove(); };
  }, []);

  const stories = publishedAt === null ? [] : campaignStories.flatMap(({ id, business, highlight, conditions, age }) => {
    const listing = listings.find((item) => item.id === id && item.category === 'Kampanya');
    const startedAt = publishedAt - age;
    const expiresAt = startedAt + lifetime;
    return listing && startedAt <= now && now < expiresAt
      ? [{ listing, business, highlight, conditions, publishedAt: startedAt, expiresAt }]
      : [];
  });
  const nextExpiry = stories.reduce<number | null>((next, story) => next === null ? story.expiresAt : Math.min(next, story.expiresAt), null);
  useEffect(() => {
    if (nextExpiry === null) return;
    const timeout = setTimeout(() => setNow(Date.now()), Math.max(0, nextExpiry - Date.now()));
    return () => clearTimeout(timeout);
  }, [nextExpiry, now]);

  const markSeen = useCallback((id: string) => {
    setSeen((current) => current.includes(id) ? current : [...current, id]);
  }, []);
  return { stories, seen, markSeen };
}

export type CampaignStoryState = ReturnType<typeof useCampaignStories>;

export function CampaignStories({ state, onOpen, business, inline = false }: {
  inline?: boolean;
  state: CampaignStoryState; onOpen: (listing: Listing) => void; business?: BusinessStoryActions;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const reduced = useReducedMotionLive();
  const { seen, markSeen } = state;
  const stories: CampaignStory[] = [
    ...(business?.stories ?? []).filter((story) => Date.parse(story.expires_at) > Date.now()).map(liveStory),
    ...state.stories,
  ];
  const index = stories.findIndex((story) => story.listing.id === selected);
  const close = useCallback(() => setSelected(null), []);
  const open = useCallback((id: string) => {
    if (!stories.some((story) => story.listing.id === id && story.expiresAt > Date.now())) return;
    markSeen(id);
    setSelected(id);
  }, [stories, markSeen]);

  useEffect(() => {
    if (selected !== null && index === -1) close();
  }, [close, index, selected]);

  if (!stories.length && !business) return null;
  const current = index >= 0 ? stories[index] : undefined;
  const selectedRemote = current?.remote;

  return <View style={inline ? ui.stack : ui.card}>
    <View style={ui.between}>
      <Text accessibilityRole="header" style={[ui.section, !inline && { fontSize: 18 }]}>Kampanya hikâyeleri</Text>
      <View style={styles.expiry}><Icon name="clock" size={14} color={colors.deep} /><Text style={ui.accent}>24 saat</Text></View>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.covers}>
      {business?.canPublish && <Pressable accessibilityRole="button" accessibilityLabel="Hikâye paylaş"
        onPress={() => setComposing(true)} style={({ pressed }) => [styles.coverButton, pressed && ui.pressed]}>
        <View style={[styles.ring, styles.addStory]}><Icon name="plus" size={27} color={colors.deep} /></View>
        <Text style={styles.coverName}>Hikâye paylaş</Text>
      </Pressable>}
      {stories.map((story) => {
        const viewed = seen.includes(story.listing.id);
        return <Pressable key={story.listing.id} accessibilityRole="button"
          accessibilityLabel={`${story.business}, ${story.highlight}${viewed ? ', görüntülendi' : ', yeni kampanya'}`}
          accessibilityHint="Kampanya hikâyesini açar"
          onPress={() => open(story.listing.id)} style={({ pressed }) => [styles.coverButton, pressed && ui.pressed]}>
          <View style={[styles.ring, viewed && styles.seenRing]}>
            <Image source={story.listing.image} style={styles.coverPhoto} />
            {!viewed && <View style={styles.newDot} />}
          </View>
          <Text style={styles.coverName} numberOfLines={2}>{story.business}</Text>
        </Pressable>;
      })}
    </ScrollView>
    {business?.feedError && <Button secondary label="Hikâyeleri yeniden yükle" onPress={business.refresh} />}
    {!stories.length && !business?.canPublish && !business?.feedError &&
      <Text style={ui.meta}>Şu anda aktif kampanya hikâyesi yok.</Text>}
    {current && <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <StoryViewer key={current.listing.id} story={current} stories={stories} onSelect={open} index={index} count={stories.length}
        onClose={close} onPrevious={index > 0 ? () => open(stories[index - 1].listing.id) : undefined}
        onNext={index + 1 < stories.length ? () => open(stories[index + 1].listing.id) : close}
        onOpen={() => { close(); onOpen(current.listing); }} business={business}
        onReply={selectedRemote && business ? () => { close(); business.onReply(selectedRemote); } : undefined} />
    </Modal>}
    {composing && business && <StoryComposer userId={business.userId} onClose={() => setComposing(false)}
      onPublished={() => { setComposing(false); business.refresh(); }} />}
  </View>;
}

export function BusinessStoryPreview({ story, business, onClose }: {
  story: RemoteStory; business: BusinessStoryActions; onClose: () => void;
}) {
  const reduced = useReducedMotionLive();
  return <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose}>
    <StoryViewer key={story.id} story={liveStory(story)} index={0} count={1}
      business={business} onClose={onClose} onNext={onClose} onOpen={onClose} />
  </Modal>;
}

function ageLabel(story: CampaignStory) {
  const minutes = Math.max(0, Math.floor((Date.now() - story.publishedAt) / 60000));
  return minutes < 1 ? 'Şimdi' : minutes < 60 ? `${minutes} dk` : `${Math.floor(minutes / 60)} sa`;
}

function StoryViewer({ story, stories = [], onSelect, index, count, onClose, onPrevious, onNext, onOpen, business, onReply }: {
  stories?: CampaignStory[]; onSelect?: (id: string) => void;
  story: CampaignStory; index: number; count: number; onClose: () => void; onPrevious?: () => void;
  onNext: () => void; onOpen: () => void;
  business?: BusinessStoryActions; onReply?: () => void;
}) {
  const reduced = useReducedMotionLive();
  const [paused, setPaused] = useState(reduced);
  const [holding, setHolding] = useState(false);
  const [active, setActive] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const progress = useSharedValue(0);
  const elapsed = useRef(0);
  const next = useRef(onNext);
  const progresses = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));

  useEffect(() => { next.current = onNext; }, [onNext]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (paused || holding || !active) return;
    const startedAt = performance.now();
    const remaining = Math.max(0, slideDuration - elapsed.current);
    progress.value = elapsed.current / slideDuration;
    progress.value = withTiming(1, { duration: remaining, easing: Easing.linear });
    const timer = setTimeout(() => next.current(), remaining);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
      elapsed.current = Math.min(slideDuration, elapsed.current + performance.now() - startedAt);
    };
  }, [active, holding, paused, progress]);

  const { width, height } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 760;
  const stageHeight = Math.min(height - 32, width * 0.8);
  const stageWidth = stageHeight * 9 / 16;
  const sideSpace = (width - stageWidth) / 2;
  const previewWidth = Math.min(200, stageWidth * 0.41, sideSpace - 78);
  const previewCount = Math.min(2, Math.floor((sideSpace - 40) / (previewWidth + 20)));
  const neighbors = wide && previewWidth >= 96 ? stories.flatMap((item, i) => {
    const distance = Math.abs(i - index);
    if (!distance || distance > previewCount) return [];
    const offset = sideSpace + stageWidth + 56 + (distance - 1) * (previewWidth + 20);
    return <Pressable key={item.listing.id} accessibilityRole="button" accessibilityLabel={item.business}
      onPress={() => onSelect?.(item.listing.id)}
      style={({ pressed }) => [styles.preview, { width: previewWidth, top: (height - previewWidth * 16 / 9) / 2 },
        i < index ? { right: offset } : { left: offset }, pressed && ui.pressed]}>
      <Image source={item.listing.image} style={styles.storyImage} resizeMode="cover" />
      <View style={styles.previewShade} />
      <Image source={item.listing.image} style={styles.previewAvatar} />
      <Text style={styles.previewName} numberOfLines={2}>{item.business}</Text>
      <Text style={styles.remaining}>{ageLabel(item)}</Text>
    </Pressable>;
  }) : [];

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const keyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft') onPrevious?.();
      if (event.key === 'ArrowRight') onNext();
    };
    document.addEventListener('keydown', keyDown);
    return () => document.removeEventListener('keydown', keyDown);
  }, [onNext, onPrevious]);

  const navigation = useRef({ onNext, onPrevious, onClose });
  useEffect(() => {
    navigation.current = { onNext, onPrevious, onClose };
  }, [onNext, onPrevious, onClose]);
  // Keep the same responder while press-in and hold change the timer state.
  const gestures = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
      Math.abs(dx) > Math.abs(dy) ? Math.abs(dx) > 12 : dy > 16,
    onPanResponderGrant: () => setHolding(true),
    onPanResponderTerminate: () => setHolding(false),
    onPanResponderRelease: (_, { dx, dy }) => {
      setHolding(false);
      if (Math.abs(dy) > Math.abs(dx)) {
        if (dy > 70) navigation.current.onClose();
      } else if (dx < -42) navigation.current.onNext();
      else if (dx > 42) navigation.current.onPrevious?.();
    },
  }), []);
  const hold = { onPressIn: () => setHolding(true), onPressOut: () => setHolding(false), onLongPress: () => setHolding(true) };

  return <View style={styles.modal}>
      <StatusBar style="light" />
      {wide && <>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <Text style={styles.brand}>gelsene</Text>
        <View style={styles.close}><StoryButton icon="x" label="Hikâyeyi kapat" onPress={onClose} /></View>
        {neighbors}
        {onPrevious && <View style={[styles.arrow, { left: sideSpace - 50 }]}>
          <StoryButton icon="chevron-left" label="Önceki kampanya" onPress={onPrevious} />
        </View>}
        {index < count - 1 && <View style={[styles.arrow, { right: sideSpace - 50 }]}>
          <StoryButton icon="chevron-right" label="Sonraki kampanya" onPress={onNext} />
        </View>}
      </>}
      <View style={[styles.viewer, wide && { width: stageWidth, height: stageHeight, borderRadius: 14 }]}>
        {story.listing.id !== 'kahve' && <Image source={story.listing.image} style={styles.storyImage} blurRadius={28} accessible={false} />}
        <Image source={story.listing.image} style={styles.storyImage} resizeMode={story.listing.id === 'kahve' ? 'cover' : 'contain'} accessible={false} />
        <LinearGradient colors={['#000000B8', '#00000009', '#00000005', '#000000EB']}
          locations={[0, 0.23, 0.48, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <SafeAreaView style={styles.safe}>
          <View style={styles.progressRow} accessibilityLabel={`${index + 1} / ${count} kampanya`}>
            {Array.from({ length: count }, (_, step) => <View key={step} style={styles.track}>
              {step < index && <View style={styles.fill} />}
              {step === index && <Animated.View style={[styles.fill, progresses]} />}
            </View>)}
          </View>
          <View style={styles.header}>
            <Image source={story.listing.image} style={styles.avatar} accessible={false} />
            <View style={ui.flex}>
              <Text style={styles.business} numberOfLines={2}>{story.business}</Text>
              <Text style={styles.remaining}>{ageLabel(story)}</Text>
            </View>
            <StoryButton icon={paused ? 'play' : 'pause'} label={paused ? 'Hikâyeyi oynat' : 'Hikâyeyi duraklat'}
              onPress={() => setPaused((current) => !current)} />
            {!wide && <StoryButton icon="x" label="Hikâyeyi kapat" onPress={onClose} />}
          </View>
          <View style={styles.tapZones} {...gestures.panHandlers}>
            <Pressable {...hold} accessibilityRole="button" accessibilityLabel="Önceki kampanya"
              accessibilityState={{ disabled: !onPrevious }} onPress={onPrevious} style={styles.previousZone} />
            <Pressable {...hold} accessibilityRole="button" accessibilityLabel={index === count - 1 ? 'Hikâyeleri bitir' : 'Sonraki kampanya'}
              onPress={onNext} style={styles.nextZone} />
          </View>
          <ScrollView style={styles.offer} contentContainerStyle={styles.offerBody} onScrollBeginDrag={() => setPaused(true)}>
            {!story.remote && <Text style={styles.sampleLabel}>Örnek kampanya</Text>}
            <Text accessibilityRole="header" style={styles.offerTitle}>{story.highlight}</Text>
            <Text style={styles.offerDetails}>{story.conditions}</Text>
            {story.remote && business
              ? <StorySocial story={story.remote} userId={business.userId} pause={() => setPaused(true)} onReply={onReply} />
              : <Pressable accessibilityRole="button" onPress={onOpen} style={styles.reply}>
                  <Text style={styles.replyText}>Kampanyayı incele</Text><Icon name="arrow-up-right" color={colors.white} />
                </Pressable>}
          </ScrollView>
        </SafeAreaView>
      </View>
  </View>;
}

function StorySocial({ story, userId, pause, onReply }: {
  story: RemoteStory; userId: string; pause: () => void; onReply?: () => void;
}) {
  const [liked, setLiked] = useState<boolean>();
  const [likers, setLikers] = useState<{ user_id: string; display_name: string }[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const owner = userId === story.publisher_id;

  useEffect(() => {
    if (owner) return;
    let active = true;
    void authClient?.from('demo_business_story_likes').select('story_id').eq('story_id', story.id).maybeSingle()
      .then(({ data, error: readError }) => { if (active) setLiked(!readError && !!data); });
    return () => { active = false; };
  }, [story.id, owner]);

  async function react() {
    if (!authClient || liked === undefined || busy) return;
    pause();
    setBusy(true);
    setError('');
    try {
      const table = authClient.from('demo_business_story_likes');
      const result = liked
        ? await table.delete().eq('story_id', story.id)
        : await table.insert({ story_id: story.id });
      if (result.error && !(result.error.code === '23505' && !liked)) throw result.error;
      setLiked(!liked);
    } catch {
      setError('Beğeni kaydedilemedi. Tekrar dene.');
    } finally {
      setBusy(false);
    }
  }

  async function showLikers() {
    if (!authClient || busy) return;
    pause();
    setBusy(true);
    setError('');
    try {
      const { data, error: readError } = await authClient.rpc('demo_business_story_likers', { target_story: story.id });
      if (readError) throw readError;
      setLikers(data ?? []);
    } catch {
      setError('Beğenenler yüklenemedi.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    {busy && <ActivityIndicator color={colors.peach} />}
    {!!error && <Text accessibilityRole="alert" style={styles.offerDetails}>{error}</Text>}
    {owner ? <Button label="Beğenenler" onPress={() => { if (!busy) void showLikers(); }} /> : <View style={ui.row}>
      {onReply && <Pressable accessibilityRole="button" style={[styles.reply, ui.flex]} onPress={() => { if (!busy) onReply(); }}>
        <Text style={styles.replyText} numberOfLines={1}>Yanıt gönder…</Text><Icon name="send" color={colors.white} />
      </Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel={liked ? 'Beğeniyi kaldır' : 'Beğen'}
        accessibilityState={{ selected: !!liked, disabled: busy }} disabled={busy} style={styles.storyButton} onPress={() => void react()}>
        <Ionicons name={liked ? 'heart' : 'heart-outline'} size={29} color={liked ? '#FF6B65' : colors.white} />
      </Pressable>
    </View>}
    {!!likers && <ScrollView style={{ maxHeight: 130 }} keyboardShouldPersistTaps="handled">
      {likers.length ? likers.map((person) =>
        <Text key={person.user_id} style={styles.offerDetails}>{person.display_name}</Text>)
        : <Text style={styles.offerDetails}>Henüz beğeni yok.</Text>}
    </ScrollView>}
  </>;
}

function StoryComposer({ userId, onClose, onPublished }: {
  userId: string; onClose: () => void; onPublished: () => void;
}) {
  const [photo, setPhoto] = useState<ProfilePhoto>();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const uploaded = useRef<{ id: string; photo: ProfilePhoto } | null>(null);
  const published = useRef(false);

  function cleanupAndClose() {
    if (busy) return;
    if (uploaded.current && !published.current) {
      const orphanPath = `${userId}/${uploaded.current.id}`;
      uploaded.current = null;
      void authClient?.storage.from(storyBucket).remove([orphanPath]).catch(() => {});
    }
    onClose();
  }

  async function selectPhoto() {
    if (busy) return;
    setError('');
    try {
      const image = await pickProfilePhoto([9, 16]);
      if (image) setPhoto(image);
    } catch {
      setError('5 MB veya daha küçük bir JPG, PNG ya da WebP fotoğraf seç.');
    }
  }

  async function publish() {
    if (!authClient || busy) return;
    if (!photo || !title.trim()) { setError('Bir fotoğraf seç ve hikâye başlığını yaz.'); return; }
    setBusy(true);
    setError('');
    try {
      if (uploaded.current?.photo !== photo) {
        const id = requestId();
        const upload = await authClient.storage.from(storyBucket).upload(`${userId}/${id}`, photo.buffer, {
          contentType: photo.mime, cacheControl: '0',
        });
        if (upload.error) throw upload.error;
        uploaded.current = { id, photo };
      }
      const { error: writeError } = await authClient.from('demo_business_stories')
        .insert({ id: uploaded.current.id, title: title.trim(), details: details.trim() });
      if (writeError && writeError.code !== '23505') throw writeError;
      published.current = true;
      Keyboard.dismiss();
      onPublished();
    } catch {
      setError('Hikâye yayınlanamadı. Tekrar dene.');
    } finally {
      setBusy(false);
    }
  }

  const reduced = useReducedMotionLive();
  return <Modal visible animationType={reduced ? 'none' : 'fade'} onRequestClose={cleanupAndClose}>
    <SafeAreaView style={styles.composer}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.composerContent}>
        <Text accessibilityRole="header" style={ui.title}>Kampanya hikâyesi</Text>
        {!!photo && <Image source={{ uri: photo.uri }} style={styles.composerPhoto} />}
        <Button label={photo ? 'Fotoğrafı değiştir' : 'Fotoğraf seç'} secondary onPress={() => void selectPhoto()} />
        <Field label="Başlık" value={title} maxLength={80} onChangeText={setTitle} />
        <Field label="Kampanya koşulları" multiline value={details} maxLength={500} onChangeText={setDetails} />
        {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
        {busy ? <ActivityIndicator color={colors.deep} accessibilityLabel="Hikâye yayınlanıyor" /> : <View style={ui.wrap}>
          <Button label="Hikâyeyi paylaş" onPress={() => void publish()} />
          <Button label="Vazgeç" onPress={cleanupAndClose} secondary />
        </View>}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

function StoryButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.storyButton, pressed && ui.pressed]}>
    <Icon name={icon} color={colors.white} />
  </Pressable>;
}

const styles = StyleSheet.create({
  addStory: { backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  composer: { flex: 1, backgroundColor: colors.paper },
  composerContent: { padding: 20, gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center' },
  composerPhoto: { width: '100%', height: 230, borderRadius: 17, backgroundColor: colors.soft },
  expiry: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.peach, borderRadius: 13, paddingHorizontal: 8, paddingVertical: 5 },
  covers: { gap: 14 },
  coverButton: { width: 90, alignItems: 'center', gap: 6 },
  ring: { width: 72, height: 72, borderRadius: 36, padding: 3, borderWidth: 2.5, borderColor: colors.orange },
  seenRing: { borderColor: colors.border },
  coverPhoto: { width: '100%', height: '100%', borderRadius: 36 },
  newDot: { position: 'absolute', width: 13, height: 13, right: 0, bottom: 1, backgroundColor: colors.orange, borderColor: colors.white, borderWidth: 2, borderRadius: 7 },
  coverName: { fontFamily: 'InterBold', fontSize: 13, textAlign: 'center', color: colors.ink },
  modal: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#191919', overflow: 'hidden' },
  viewer: { width: '100%', height: '100%', overflow: 'hidden', backgroundColor: '#141414' },
  brand: { ...wordmark(29), color: colors.white, position: 'absolute', top: 18, left: 22 },
  close: { position: 'absolute', right: 12, top: 10 },
  arrow: { position: 'absolute', top: '50%', marginTop: -22, backgroundColor: '#FFFFFF24', borderRadius: 22 },
  preview: { position: 'absolute', aspectRatio: 9 / 16, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  previewShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.46)' },
  previewAvatar: { width: '38%', aspectRatio: 1, borderRadius: 100, borderColor: colors.orange, borderWidth: 3, marginBottom: 10 },
  previewName: { fontFamily: 'InterBold', fontSize: 14, textAlign: 'center', color: colors.white, paddingHorizontal: 6 },
  storyImage: { width: '100%', height: '100%', position: 'absolute' },
  safe: { flex: 1, paddingHorizontal: 18, paddingTop: 9, paddingBottom: 14 },
  progressRow: { flexDirection: 'row', gap: 6 },
  track: { flex: 1, height: 3, borderRadius: 4, overflow: 'hidden', backgroundColor: '#FFFFFF55' },
  fill: { flex: 1, backgroundColor: colors.white, transformOrigin: 'left center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: colors.orange },
  business: { fontFamily: 'InterBold', color: colors.white, fontSize: 15 },
  remaining: { color: '#F5EEE8', fontFamily: 'Inter', fontSize: 13, paddingTop: 3 },
  storyButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tapZones: { flex: 1, minHeight: 48, flexDirection: 'row' },
  previousZone: { flex: 1 },
  nextZone: { flex: 2 },
  offer: { flexGrow: 0, maxHeight: '53%' },
  offerBody: { gap: 8, paddingVertical: 6 },
  reply: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, borderRadius: 24, paddingHorizontal: 17, borderWidth: 1, borderColor: '#FFFFFF99', backgroundColor: '#00000033' },
  replyText: { color: colors.white, fontFamily: 'InterSemi', fontSize: 14, flexShrink: 1 },
  sampleLabel: { alignSelf: 'flex-start', backgroundColor: '#FFE8DC', color: '#92320D', fontFamily: 'InterBold', fontSize: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  offerTitle: { fontFamily: 'InterBold', fontSize: 27, letterSpacing: -0.8, color: colors.white },
  offerDetails: { fontFamily: 'Inter', color: '#F5EEE8', fontSize: 15, lineHeight: 22, marginBottom: 5 },
});
