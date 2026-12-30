import { venuePhotos } from './venuePhotos';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Dimensions, Image, Linking, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { authClient } from './auth';
import type { Listing } from './demo';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReducedMotionLive } from './useReducedMotionLive';

type Photo = { uri: string; authors: { displayName: string; uri?: string }[] };
const photoCache = new Map<string, Photo>();
const checks = new Set<() => void>();
let timer: ReturnType<typeof setTimeout>;
export function checkVenueVisibility() {
  if (!checks.size) return;
  clearTimeout(timer);
  timer = setTimeout(() => checks.forEach(check => check()), 180);
}

export function VenuePhoto({ item, style, detail = false }: {
  item: Listing; style: StyleProp<ViewStyle>; detail?: boolean;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [photo, setPhoto] = useState<Photo>();
  const [loaded, setLoaded] = useState(false);
  const reveal = useSharedValue(0);
  const reduced = useReducedMotionLive();
  const incoming = useAnimatedStyle(() => ({ opacity: reveal.value }));
  const coords = item.venue?.coords;
  const localPhoto = coords && venuePhotos[coords];
  useEffect(() => {
    const client = authClient;
    if (item.title.startsWith('Demo ') || !client || !coords || process.env.EXPO_PUBLIC_VENUE_PHOTOS !== '1') return;
    const cacheKey = `${coords}:${detail}`;
    const cached = photoCache.get(cacheKey);
    if (cached) { setPhoto(cached); return; }
    let alive = true;
    let started = false;
    const check = () => ref.current?.measureInWindow((x, y, w, h) => {
      const screen = Dimensions.get('window');
      if (!alive || started || !w || !h || x >= screen.width || y >= screen.height || x + w <= 0 || y + h <= 0) return;
      started = true;
      checks.delete(check);
      void client.functions.invoke<Photo>('venue-photo', { body: { coords, detail } })
        .then(({ data }) => {
          if (data?.uri) photoCache.set(cacheKey, data);
          if (alive && data?.uri) setPhoto(data);
        })
        .catch(() => {});
    });
    checks.add(check);
    checkVenueVisibility();
    return () => { alive = false; checks.delete(check); };
  }, [coords, detail]);

  return <View style={{ width: StyleSheet.flatten(style)?.width }}>
    <View ref={ref} collapsable={false} onLayout={checkVenueVisibility} style={[style, styles.frame]}>
      <Image source={item.image} style={styles.photo} resizeMode="cover" />
      {photo && <Animated.Image source={{ uri: photo.uri }} style={[styles.photo, incoming]}
        resizeMode="cover" fadeDuration={0} onLoad={() => {
          setLoaded(true);
          reveal.value = withTiming(1, { duration: reduced ? 100 : 220 });
        }} onError={() => { reveal.value = 0; setLoaded(false); setPhoto(undefined); }} />}
    </View>
    {detail && !loaded && localPhoto && <Text style={[styles.source, styles.authorLink]} accessibilityRole="link"
      onPress={() => void Linking.openURL(localPhoto.source).catch(() => {})}>Fotoğraf · {localPhoto.credit ?? 'SageNearby'} ↗</Text>}
    {loaded && photo && <View style={styles.credit}>
      <Text style={styles.source}>Google Maps</Text>
      {photo.authors.map(({ displayName, uri }, i) => <Text key={i}
        style={[styles.source, uri?.startsWith('https://') && styles.authorLink]}
        accessibilityRole={uri?.startsWith('https://') ? 'link' : undefined}
        onPress={uri?.startsWith('https://') ? e => { e.stopPropagation(); void Linking.openURL(uri).catch(() => {}); } : undefined}>
        {displayName}
      </Text>)}
    </View>}
  </View>;
}
const styles = StyleSheet.create({
  photo: { position: 'absolute', inset: 0, width: '100%', height: '100%' },
  frame: { overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center' },
  credit: { paddingTop: 4, gap: 2 },
  source: { fontSize: 12, color: '#494442' },
  authorLink: { paddingVertical: 6 },
});
