import { useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { motion } from './motion';
import { colors } from './ui';
import { useReducedMotionLive } from './useReducedMotionLive';
import { hapticSelection, hapticSuccess } from './haptics';

const steps = [
  { key: 'featured', title: 'Öne çıkan etkinlik', body: 'Popüler etkinlikler ilk bakışta burada.' },
  { key: 'categories', title: 'Kategoriler', body: 'Etkinlikleri, kampanyaları ve toplulukları keşfet.' },
  { key: 'search', title: 'Ara ve filtrele', body: 'Aradığın etkinliği veya mekânı burada bul.' },
  { key: 'social', title: 'Sosyalleşme ilanları', body: 'Konser ya da kahve arkadaşı bul.' },
  { key: 'quick', title: 'Hızlı erişim', body: 'Etkinliklere ve bildirimlerine buradan ulaş.' },
  { key: 'navigation', title: 'Kendi planını oluştur', body: 'Yeni bir etkinlik eklemek için artıya dokun.' },
] as const;

export type HomeTourTarget = typeof steps[number]['key'];
export type HomeTourTargets = Record<HomeTourTarget, ComponentRef<typeof View> | null>;
type Rect = { x: number; y: number; width: number; height: number };

function bounds(view: ComponentRef<typeof View> | null | undefined): Promise<Rect | undefined> {
  return new Promise((resolve) => {
    if (!view) { resolve(undefined); return; }
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

export function HomeTour({ targets, scroll, scrollY, onFinished }: {
  targets: RefObject<Partial<HomeTourTargets>>;
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  scrollY: RefObject<number>;
  onFinished: () => void;
}) {
  const reduced = useReducedMotionLive();
  const { top, bottom } = useSafeAreaInsets();
  const host = useRef<ComponentRef<typeof View>>(null);
  const [step, setStep] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [target, setTarget] = useState<Rect>();
  const [ready, setReady] = useState(false);
  const [cardHeight, setCardHeight] = useState(112);
  const spotOpacity = useSharedValue(0);
  const current = steps[step];

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onFinished(); return true; });
    return () => back.remove();
  }, [onFinished]);

  useEffect(() => {
    if (!size.width || !size.height) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const retry = (run: () => void, ms: number) => { timer = setTimeout(() => { if (active) run(); }, ms); };
    setReady(false);
    spotOpacity.value = 0;

    async function measure(attempt = 0, canScroll = true) {
      const [frame, item, viewport] = await Promise.all([
        bounds(host.current), bounds(targets.current[current.key]), bounds(scroll.current),
      ]);
      if (!active) return;
      const pinned = current.key === 'quick' || current.key === 'navigation';
      if (!frame || !item?.width || !item.height || (!viewport && !pinned)) {
        if (attempt < 15) retry(() => { void measure(attempt + 1, canScroll); }, 40);
        else { setTarget(undefined); setReady(true); spotOpacity.value = withTiming(1, { duration: reduced ? 100 : motion.fadeShort, easing: motion.out }); }
        return;
      }
      if (canScroll && viewport && !pinned &&
        (item.y < viewport.y + 8 || item.y + item.height > viewport.y + viewport.height - 12)) {
        scroll.current?.scrollTo({
          y: Math.max(0, scrollY.current + item.y - viewport.y - Math.max(12, (viewport.height - item.height) / 3)),
          animated: !reduced,
        });
        retry(() => { void measure(attempt + 1, false); }, reduced ? 45 : 340);
        return;
      }
      const left = Math.max(5, item.x - frame.x - 6);
      const upper = Math.max(top, (pinned ? item.y : Math.max(item.y, viewport?.y ?? item.y)) - frame.y - 6);
      const end = Math.min(size.height - bottom, (pinned ? item.y + item.height :
        Math.min(item.y + item.height, viewport ? viewport.y + viewport.height : item.y + item.height)) - frame.y + 6);
      const rect = {
        x: left, y: upper,
        width: Math.min(size.width - left - 5, item.width + 12),
        height: Math.max(0, end - upper),
      };
      setTarget(rect);
      setReady(true);
      spotOpacity.value = withTiming(1, { duration: reduced ? 100 : motion.fadeMedium, easing: motion.out });
    }
    retry(() => { void measure(); }, 35);
    return () => { active = false; clearTimeout(timer); };
  }, [bottom, current, reduced, scroll, scrollY, size.height, size.width, spotOpacity, targets, top]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: spotOpacity.value }));
  const anchorBottom = target ? target.y + target.height : top;
  const belowTarget = anchorBottom + cardHeight + 24 < size.height - bottom;
  const cardTop = target
    ? belowTarget ? anchorBottom + 15 : Math.max(top + 8, target.y - cardHeight - 15)
    : Math.max(top + 8, (size.height - cardHeight) / 2);
  const arrowLeft = target ? Math.min(size.width - 52, Math.max(36, target.x + target.width / 2)) - 16 : undefined;

  return <View ref={host} collapsable={false} style={StyleSheet.absoluteFill} accessibilityViewIsModal
    onLayout={({ nativeEvent: { layout: { width, height } } }) =>
      setSize((previous) => previous.width === width && previous.height === height ? previous : { width, height })}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fadeStyle]}>
      {target ? <>
        <View style={[styles.dim, styles.above, { height: target.y }]} />
        <View style={[styles.dim, styles.below, { top: target.y + target.height }]} />
        <View style={[styles.dim, styles.left, { top: target.y, height: target.height, width: target.x }]} />
        <View style={[styles.dim, styles.right, { top: target.y, height: target.height, left: target.x + target.width }]} />
        <View style={[styles.border, { left: target.x, top: target.y, width: target.width, height: target.height }]} />
      </> : <View style={[StyleSheet.absoluteFill, styles.dim]} />}
    </Animated.View>
    {ready && <Animated.View key={current.key} pointerEvents="none"
      entering={reduced ? undefined : FadeInDown.duration(motion.fadeMedium).easing(motion.out)}
      style={[styles.card, { top: cardTop }]}
      onLayout={({ nativeEvent }) => setCardHeight(nativeEvent.layout.height)}>
      {!!target && <View style={[styles.arrow, { left: arrowLeft }, belowTarget ? styles.arrowAbove : styles.arrowBelow]} />}
      <Text style={styles.step}>{step + 1} / {steps.length} · {current.title}</Text>
      <Text style={styles.body}>{current.body}</Text>
      <Text style={styles.hint}>{step === steps.length - 1 ? 'Tamamlamak için dokun' : 'İlerlemek için dokun'}</Text>
    </Animated.View>}
    <Pressable accessibilityRole="button" disabled={!ready} style={StyleSheet.absoluteFill}
      accessibilityLabel={`${current.title}. ${current.body} ${step === steps.length - 1 ? 'Turu tamamla.' : 'Sonraki adım.'}`}
      onPress={() => {
        if (step === steps.length - 1) { hapticSuccess(); onFinished(); }
        else { hapticSelection(); setReady(false); setStep((previous) => previous + 1); }
      }} />
    <Pressable accessibilityRole="button" accessibilityLabel="Turu atla"
      onPress={() => { hapticSelection(); onFinished(); }}
      style={[styles.skip, { top: Math.max(12, top + 8) }]}>
      <Text style={styles.skipText}>Turu atla</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', backgroundColor: '#1510169E' },
  above: { top: 0, left: 0, right: 0 },
  below: { bottom: 0, left: 0, right: 0 },
  left: { left: 0 },
  right: { right: 0 },
  border: { position: 'absolute', borderRadius: 22, borderWidth: 2, borderColor: '#FF8047',
    boxShadow: '0 0 13px rgba(255, 104, 47, 0.78), inset 0 0 5px rgba(255, 156, 107, 0.45)' },
  card: { position: 'absolute', left: 16, right: 16, gap: 6, padding: 14, borderRadius: 17,
    borderColor: '#FF8753', borderWidth: 1, backgroundColor: '#231C20' },
  arrow: { position: 'absolute', width: 12, height: 12, borderColor: '#FF8753',
    borderTopWidth: 1, borderLeftWidth: 1, backgroundColor: '#231C20' },
  arrowAbove: { top: -7, transform: [{ rotate: '45deg' }] },
  arrowBelow: { bottom: -7, transform: [{ rotate: '225deg' }] },
  step: { color: '#FFAE86', fontFamily: 'InterBold', fontSize: 12 },
  body: { color: colors.white, fontFamily: 'InterBold', fontSize: 18 },
  hint: { color: '#F9DEC9', fontFamily: 'Inter', fontSize: 12 },
  skip: { position: 'absolute', right: 16, minHeight: 44, minWidth: 44, paddingHorizontal: 14,
    justifyContent: 'center', alignItems: 'center', borderRadius: 22,
    backgroundColor: '#231C20EE', borderWidth: 1, borderColor: '#FF8753' },
  skipText: { color: colors.white, fontFamily: 'InterSemi', fontSize: 13 },
});
