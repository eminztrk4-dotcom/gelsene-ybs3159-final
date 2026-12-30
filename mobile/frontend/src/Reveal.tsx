import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View, type ImageProps, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotionLive, useScreenReader } from './useReducedMotionLive';
import Animated, { cancelAnimation, FadeInDown, Keyframe, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { motion } from './motion';

let homeIntroPlayed = false;
export function useHomeIntro() {
  const [first] = useState(() => !homeIntroPlayed);
  const reduced = useReducedMotionLive();
  useEffect(() => { homeIntroPlayed = true; }, []);
  return first && !reduced;
}

export const rise = (delay = 0, distance = 10, duration = motion.reveal as number) =>
  FadeInDown.delay(delay).duration(duration).easing(motion.out).withInitialValues({
    opacity: 0, transform: [{ translateY: distance }],
  });

export const toastIn = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 8 }, { scale: 0.96 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: motion.out },
}).duration(motion.toastIn);
export const toastOut = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }] },
  100: { opacity: 0, transform: [{ translateY: 6 }], easing: motion.out },
}).duration(motion.toastOut);

export function PressAccent({ down, children, style, x = 0, y = 0, scale = 1, degrees = 0, opacity = 1 }: {
  down: SharedValue<number>; children?: ReactNode; style?: StyleProp<ViewStyle>;
  x?: number; y?: number; scale?: number; degrees?: number; opacity?: number;
}) {
  const reduced = useReducedMotionLive();
  const animated = useAnimatedStyle(() => {
    const amount = reduced ? 0 : down.value;
    return {
      opacity: 1 - (1 - opacity) * down.value,
      transform: [{ translateX: x * amount }, { translateY: y * amount },
        { scale: 1 + (scale - 1) * amount }, { rotate: `${degrees * amount}deg` }],
    };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

export function PressOverlay({ down, color, strength }: { down: SharedValue<number>; color: string; strength: number }) {
  const animated = useAnimatedStyle(() => ({ opacity: down.value * strength }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: 19 }, animated]} />;
}

export function AppearingImage({ style, ...props }: ImageProps) {
  const reduced = useReducedMotionLive();
  const loaded = useSharedValue(0);
  const fade = useAnimatedStyle(() => ({ opacity: loaded.value }));
  return <Animated.Image {...props} style={[style, fade]} fadeDuration={0}
    onLoad={(event) => {
      loaded.value = withTiming(1, { duration: reduced ? 100 : 200 });
      props.onLoad?.(event);
    }} />;
}

export function LiveDot({ style }: { style: ViewStyle }) {
  const reduced = useReducedMotionLive();
  const reader = useScreenReader();
  const progress = useSharedValue(0);
  useEffect(() => {
    const update = (state: string | null | undefined) => {
      cancelAnimation(progress);
      progress.value = 0;
      if (state === 'active' && !reduced && !reader) {
        progress.value = withRepeat(withTiming(1, { duration: 2000 }), -1);
      }
    };
    update(AppState.currentState);
    const sub = AppState.addEventListener('change', update);
    return () => { sub.remove(); cancelAnimation(progress); };
  }, [progress, reader, reduced]);
  const pulse = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.5,
    transform: [{ scale: 1 + progress.value * 0.8 }],
  }));
  return <View style={style}>
    {!reduced && !reader && <Animated.View style={[StyleSheet.absoluteFill, style, pulse]} />}
  </View>;
}

export function Indicator({ style, value }: { style: ViewStyle; value: number }) {
  const reduced = useReducedMotionLive();
  const previous = useRef(value);
  const visibility = useSharedValue(value > 0 ? 1 : 0);
  const bump = useSharedValue(1);
  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    visibility.value = withTiming(value > 0 ? 1 : 0, { duration: reduced ? 100 : motion.fadeShort });
    cancelAnimation(bump);
    bump.value = value > 0 && !reduced
      ? withSequence(withSpring(1.15, motion.pop), withTiming(1, { duration: 130 })) : 1;
  }, [bump, reduced, value, visibility]);
  const animated = useAnimatedStyle(() => ({
    opacity: visibility.value,
    transform: [{ scale: reduced ? 1 : (0.9 + 0.1 * visibility.value) * bump.value }],
  }));
  return <Animated.View pointerEvents="none" style={[style, animated]} />;
}

export function TabGlyph({ selected, taps, inactive, active }: {
  selected: boolean; taps: number; inactive: ReactNode; active: ReactNode;
}) {
  const reduced = useReducedMotionLive();
  const fill = useSharedValue(selected ? 1 : 0);
  const size = useSharedValue(1);
  const previous = useRef({ selected, taps });
  useEffect(() => {
    if (previous.current.selected === selected && previous.current.taps === taps) return;
    previous.current = { selected, taps };
    fill.value = withTiming(selected ? 1 : 0, { duration: reduced ? 100 : motion.fadeShort });
    cancelAnimation(size);
    size.value = selected && !reduced
      ? withSequence(withTiming(1.12, { duration: 85 }), withSpring(1, motion.press)) : 1;
  }, [fill, reduced, selected, size, taps]);
  const transform = useAnimatedStyle(() => ({ transform: [{ scale: reduced ? 1 : size.value }] }));
  const off = useAnimatedStyle(() => ({ opacity: 1 - fill.value }));
  const on = useAnimatedStyle(() => ({ opacity: fill.value }));
  return <Animated.View style={transform} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Animated.View style={off}>{inactive}</Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, on]}>{active}</Animated.View>
  </Animated.View>;
}

export function AttentionGlyph({ children, hint = false, trigger = 0 }: {
  children: ReactNode; hint?: boolean; trigger?: number;
}) {
  const reduced = useReducedMotionLive();
  const reader = useScreenReader();
  const amount = useSharedValue(0);
  useEffect(() => {
    if (!reduced && !reader && (hint || trigger)) {
      const sequence = hint
        ? withSequence(withTiming(-3, { duration: 95 }), withTiming(0, { duration: 95 }),
          withTiming(-2, { duration: 95 }), withTiming(0, { duration: 95 }))
        : withSequence(withTiming(-12, { duration: 70 }), withTiming(12, { duration: 70 }),
          withTiming(-12, { duration: 70 }), withTiming(12, { duration: 70 }), withTiming(0, { duration: 70 }));
      amount.value = hint ? withDelay(1900, sequence) : sequence;
    }
    return () => { cancelAnimation(amount); amount.value = 0; };
  }, [amount, hint, reader, reduced, trigger]);
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: hint && !reduced ? amount.value : 0 },
      { rotate: `${!hint && !reduced ? amount.value : 0}deg` }],
  }));
  return <Animated.View style={animated}>{children}</Animated.View>;
}
