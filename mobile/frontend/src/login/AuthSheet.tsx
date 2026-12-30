import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { loginTheme } from './theme';
import { PressableScale } from '../PressableScale';
import { motion as appMotion } from '../motion';

const spring = appMotion.sheet;
const { glass } = loginTheme;

function useOpaqueGlass() {
  const [opaque, setOpaque] = useState(Platform.OS === 'ios');
  useEffect(() => {
    if (Platform.OS === 'android') {
      setOpaque(Number(Platform.Version) < 31);
      return;
    }
    if (Platform.OS === 'web') {
      const preference = window.matchMedia('(prefers-reduced-transparency: reduce)');
      const sync = () => setOpaque(preference.matches ||
        !(CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')));
      sync();
      preference.addEventListener('change', sync);
      return () => preference.removeEventListener('change', sync);
    }
    let active = true;
    const update = (enabled: boolean) => { if (active) setOpaque(enabled); };
    const event = AccessibilityInfo.addEventListener('reduceTransparencyChanged', update);
    void AccessibilityInfo.isReduceTransparencyEnabled().then(update).catch(() => {});
    return () => { active = false; event.remove(); };
  }, []);
  return opaque;
}

export function AuthSheet({ expanded, onChange, keyboardOpen, reduced, busy, preview, children, blurTarget, room }: {
  room?: boolean;
  expanded: boolean; onChange: (next: boolean) => void; keyboardOpen: boolean;
  reduced: boolean; busy: boolean; preview: ReactNode; children: ReactNode;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
}) {
  const [viewport, setViewport] = useState(0);
  const opaque = useOpaqueGlass();
  const frosted = glass.surface === 'glass';
  const shown = useRef(false);
  const fullHeight = room && expanded
    ? Math.min(viewport, 576, Math.max(viewport * 0.8, viewport - 68))
    : Math.min(viewport, Math.max(320, viewport * 0.7));
  const peekHeight = Math.min(fullHeight, Math.max(200, viewport * 0.25));
  const travel = fullHeight - peekHeight;
  const offset = useSharedValue(0);
  const opacity = useSharedValue(0);
  const startOffset = useSharedValue(0);
  const velocity = useRef(0);
  const motion = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: offset.value }] }));

  useLayoutEffect(() => {
    if (!viewport) return;
    const target = expanded || keyboardOpen ? 0 : travel;
    if (!shown.current) {
      shown.current = true;
      offset.value = target + 32;
      opacity.value = 1;
      offset.value = reduced || keyboardOpen ? target : withTiming(target, { duration: 210, easing: Easing.out(Easing.cubic) });
      return;
    }
    if (offset.value !== target) {
      offset.value = reduced ? target : withSpring(target, { ...spring, velocity: velocity.current });
    }
    velocity.current = 0;
  }, [expanded, fullHeight, keyboardOpen, offset, opacity, reduced, travel, viewport]);

  function snap(next: boolean, speed: number) {
    if (next === expanded) {
      const target = expanded ? 0 : travel;
      offset.value = reduced ? target : withSpring(target, { ...spring, velocity: speed });
      return;
    }
    velocity.current = speed;
    onChange(next);
  }

  const pan = Gesture.Pan().enabled(!busy && !keyboardOpen && travel > 0)
    .activeOffsetY([-9, 9]).failOffsetX([-24, 24])
    .onStart(() => { cancelAnimation(offset); startOffset.value = offset.value; })
    .onUpdate((event) => {
      const next = startOffset.value + event.translationY;
      offset.value = next < 0 ? next * 0.2 : next > travel ? travel + (next - travel) * 0.2 : next;
    })
    .onEnd((event, success) => {
      const projected = offset.value + event.velocityY * 0.18;
      scheduleOnRN(snap, success ? projected < travel / 2 : expanded, success ? event.velocityY : 0);
    });

  return <View pointerEvents="box-none" onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.height)} style={styles.viewport}>
    {viewport > 0 && <Animated.View style={[styles.sheet, frosted && styles.frosted, { height: fullHeight }, motion]}>
      {frosted && <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {!opaque && <>
          <BlurView tint={glass.tint} intensity={glass.intensity} blurTarget={blurTarget}
            blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.lightWash]} />
        </>}
        <View style={[StyleSheet.absoluteFill, styles.fill, opaque && styles.opaque]} />
      </View>}
      {room && expanded && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,249,241,0.96)' }]} />}
      <GestureDetector gesture={pan}>
        <View collapsable={false}>
          <PressableScale scaleTo={1} haptic="none" pressedOpacity={loginTheme.motion.linkOpacity}
            accessibilityLabel={expanded ? 'Giriş panelini küçült' : 'Giriş panelini aç'}
            accessibilityState={{ expanded, disabled: busy || keyboardOpen }} disabled={busy || keyboardOpen}
            onPress={() => onChange(!expanded)} style={styles.handleTarget}>
            <View style={styles.handle} />
          </PressableScale>
          {!expanded && preview}
        </View>
      </GestureDetector>
      {expanded && children}
    </Animated.View>}
  </View>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, width: '100%', maxWidth: loginTheme.size.cardWidth, justifyContent: 'flex-end', overflow: 'hidden' },
  sheet: { borderRadius: loginTheme.radius.card, backgroundColor: loginTheme.colors.cream, overflow: 'hidden' },
  frosted: { borderRadius: glass.radius, backgroundColor: 'transparent' },
  lightWash: { backgroundColor: glass.lightWash },
  fill: { backgroundColor: Platform.OS === 'android' ? glass.androidFill : glass.fill, borderWidth: glass.borderWidth,
    borderColor: glass.border, borderRadius: glass.radius },
  opaque: { backgroundColor: glass.opaque },
  handleTarget: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 34, height: 4, borderRadius: 2, backgroundColor: loginTheme.colors.edge },
});
