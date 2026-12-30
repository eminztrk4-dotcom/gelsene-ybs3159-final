import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotionLive } from './useReducedMotionLive';
import { motion } from './motion';
import { hapticSelection } from './haptics';

const inset = 8;
const height = 68;
const lensSpring = motion.lens;
const androidBlur = Platform.OS === 'android' && Number(Platform.Version) >= 31;

export function GlassTabBar({ children, activeIndex, count, blurTarget, wallpaper, wallpaperHeight, onSelect, tourRef }: {
  children: (tap: (index: number) => void) => ReactNode;
  activeIndex: number;
  count: number;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
  wallpaper: ImageSourcePropType;
  wallpaperHeight: number;
  onSelect: (index: number, dragged: boolean) => void;
  tourRef?: (view: ComponentRef<typeof View> | null) => void;
}) {
  const [width, setWidth] = useState(0);
  const row = useRef<ComponentRef<typeof View>>(null);
  const [sample, setSample] = useState({ x: 0, y: 0, width: 0 });
  const [opaque, setOpaque] = useState(Platform.OS === 'ios' || (Platform.OS === 'android' && !androidBlur));
  const reduced = useReducedMotionLive();
  const selected = Math.max(0, activeIndex);
  const position = useSharedValue(selected);
  const dragging = useSharedValue(false);
  const lastDetent = useSharedValue(selected);
  const ignoreTapUntil = useSharedValue(0);
  const lift = useSharedValue(0);
  const cellWidth = Math.max(0, (width - inset * 2) / count);
  const lensWidth = Math.min(58, cellWidth);

  useEffect(() => {
    if (!dragging.value) position.value = reduced ? selected : withSpring(selected, lensSpring);
  }, [dragging, position, reduced, selected]);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const preference = window.matchMedia('(prefers-reduced-transparency: reduce)');
      const update = () => setOpaque(preference.matches);
      update();
      preference.addEventListener('change', update);
      return () => preference.removeEventListener('change', update);
    }
    if (Platform.OS !== 'ios') return;
    let active = true;
    const update = (value: boolean) => { if (active) setOpaque(value); };
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', update);
    void AccessibilityInfo.isReduceTransparencyEnabled().then(update).catch(() => {});
    return () => { active = false; sub.remove(); };
  }, []);

  function measureSample() {
    row.current?.measureInWindow((x, y) => {
      blurTarget.current?.measureInWindow((wallX, wallY, wallWidth) => {
        setSample({ x: wallX - x, y: wallY - y, width: wallWidth });
      });
    });
  }

  const drag = Gesture.Pan().activateAfterLongPress(180).maxPointers(1).enabled(cellWidth > 0)
    .onStart((event) => {
      dragging.value = true;
      cancelAnimation(position);
      const next = Math.max(0, Math.min(count - 1, (event.x - inset) / cellWidth - 0.5));
      position.value = next;
      lastDetent.value = Math.round(next);
      lift.value = reduced ? 0 : withTiming(1, { duration: 120 });
    })
    .onUpdate((event) => {
      const next = Math.max(0, Math.min(count - 1, (event.x - inset) / cellWidth - 0.5));
      position.value = next;
      const detent = Math.round(next);
      if (detent !== lastDetent.value) {
        lastDetent.value = detent;
        scheduleOnRN(hapticSelection);
      }
    })
    .onFinalize((_event, success) => {
      if (!dragging.value) return;
      dragging.value = false;
      ignoreTapUntil.value = Date.now() + 180;
      const target = success ? Math.round(position.value) : selected;
      position.value = reduced ? target : withSpring(target, lensSpring);
      lift.value = reduced ? 0 : withTiming(0, { duration: 160 });
      if (success && target !== selected) scheduleOnRN(onSelect, target, true);
    });

  const lensMotion = useAnimatedStyle(() => {
    const stretch = reduced ? 0 : Math.min(Math.abs(Math.round(position.value) - position.value), 0.5) * 0.18;
    return {
      transform: [
        { translateX: position.value * cellWidth },
        { scaleX: 1 + stretch + lift.value * 0.08 },
        { scaleY: 1 - stretch * 0.55 + lift.value * 0.08 },
      ],
    };
  });
  const sampleMotion = useAnimatedStyle(() => {
    const zoom = 1.42 + lift.value * 0.16;
    const lensCenter = inset + (position.value + 0.5) * cellWidth;
    return {
      transform: [
        { translateX: lensWidth / 2 + (sample.x - lensCenter) * zoom + sample.width * (zoom - 1) / 2 },
        { translateY: 26 + (sample.y - height / 2) * zoom + wallpaperHeight * (zoom - 1) / 2 },
        { scale: zoom },
      ],
    };
  });

  return <View ref={tourRef} collapsable={false} style={styles.shell}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.material, opaque && styles.opaque]}>
      {!opaque && <BlurView intensity={50} tint="light" blurTarget={blurTarget}
        blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />}
      <LinearGradient colors={['#FFFFFFB8', '#FFF5ED75', '#FFFFFFA8']} locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill} />
    </View>
    <GestureDetector gesture={drag} touchAction="none">
    <View ref={row} collapsable={false} accessibilityRole="tablist" accessibilityLabel="Ana gezinme" style={styles.row}
      onLayout={({ nativeEvent }) => { setWidth(nativeEvent.layout.width); measureSample(); }}>
      {width > 0 && <Animated.View pointerEvents="none"
        style={[styles.lens, { left: inset + (cellWidth - lensWidth) / 2, width: lensWidth }, lensMotion]}>
        <View style={[styles.lensFill, opaque && styles.lensOpaque]}>
          {!opaque && sample.width > 0 && <Animated.Image source={wallpaper} resizeMode="stretch"
            style={[styles.sample, { width: sample.width, height: wallpaperHeight }, sampleMotion]} />}
          <LinearGradient colors={['#FFB88860', '#FFD9BD26', '#FFC29E66']} locations={[0, 0.5, 1]}
            style={StyleSheet.absoluteFill} />
        </View>
        <View style={styles.lensRim} />
      </Animated.View>}
      {children((index) => {
        if (!dragging.value && Date.now() >= ignoreTapUntil.value) onSelect(index, false);
      })}
    </View>
    </GestureDetector>
  </View>;
}

const styles = StyleSheet.create({
  shell: { marginHorizontal: 14, marginTop: 6, marginBottom: 10, borderRadius: 36,
    boxShadow: '0 4px 18px rgba(95, 48, 29, 0.13)' },
  material: { borderRadius: 36, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFFEB',
    backgroundColor: '#FFF6EE50' },
  opaque: { backgroundColor: '#FFF8F2' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: height, paddingHorizontal: inset },
  lens: { position: 'absolute', top: 8, height: 52, borderRadius: 27,
    boxShadow: '0 2px 8px rgba(209, 93, 39, 0.20)' },
  lensFill: { ...StyleSheet.absoluteFill, borderRadius: 27, overflow: 'hidden', backgroundColor: '#FFF4EA52' },
  lensOpaque: { backgroundColor: '#FFEDDF' },
  lensRim: { ...StyleSheet.absoluteFill, borderRadius: 27, borderWidth: 1.2,
    borderTopColor: '#FFCCAB', borderLeftColor: '#F4AB83', borderRightColor: '#EFA077', borderBottomColor: '#DFA17F' },
  sample: { position: 'absolute', left: 0, top: 0 },
});
