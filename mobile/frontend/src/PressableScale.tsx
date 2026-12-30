import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, interpolateColor, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { hapticLight, hapticMedium, hapticSelection } from './haptics';
import { motion } from './motion';
import { useReducedMotionLive } from './useReducedMotionLive';

const FOCUS_OUTLINE = '#C84912';

export const RailDragging = createContext<SharedValue<boolean> | null>(null);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
type Props = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode | ((down: SharedValue<number>) => ReactNode);
  style?: StyleProp<ViewStyle>; scaleTo?: number; haptic?: 'none' | 'light' | 'medium' | 'selection';
  hapticOn?: 'pressIn' | 'press'; scrollSafe?: boolean; pressedBackground?: string;
  pressedBorder?: string; pressedOverlayColor?: string; disableAnimation?: boolean;
  pressedOpacity?: number; instantFeedback?: boolean;
};

export function PressableScale({ children, style, scaleTo = motion.button, haptic = 'none', hapticOn = 'press',
  scrollSafe = false, pressedBackground, pressedBorder, pressedOverlayColor, disableAnimation = false,
  pressedOpacity = 1, instantFeedback = scrollSafe,
  onPressIn, onPressOut, onPress, onHoverIn, onHoverOut, onFocus, onBlur, ...props }: Props) {
  const reduced = useReducedMotionLive();
  const noMotion = reduced || disableAnimation;
  const dragging = useContext(RailDragging);
  const down = useSharedValue(0);
  const scale = useSharedValue(1);
  const hover = useSharedValue(1);
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const started = useRef(false);
  const [focusVisible, setFocusVisible] = useState(false);
  const { backgroundColor: background, borderColor: border } = StyleSheet.flatten(style) ?? {};
  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: noMotion ? 1 : scale.value * hover.value }],
    opacity: 1 - down.value * (1 - (noMotion ? Math.min(0.82, pressedOpacity) : pressedOpacity)),
    ...(pressedBackground && typeof background === 'string'
      ? { backgroundColor: interpolateColor(down.value, [0, 1], [background, pressedBackground]) } : {}),
    ...(pressedBorder && typeof border === 'string'
      ? { borderColor: interpolateColor(down.value, [0, 1], [border, pressedBorder]) } : {}),
  }));
  const overlayStyle = useAnimatedStyle(() => ({ opacity: down.value }));
  useAnimatedReaction(() => dragging?.value ?? false, (active) => {
    if (active && scrollSafe) {
      cancelAnimation(scale); cancelAnimation(down); cancelAnimation(hover);
      scale.value = 1; down.value = 0; hover.value = 1;
    }
  });
  useEffect(() => () => {
    clearTimeout(wait.current);
    cancelAnimation(down); cancelAnimation(scale); cancelAnimation(hover);
  }, [down, hover, scale]);

  const feedback = haptic === 'light' ? hapticLight
    : haptic === 'medium' ? hapticMedium
      : haptic === 'selection' ? hapticSelection
        : undefined;
  return <AnimatedPressable accessibilityRole="button" {...props}
    style={[style, Platform.OS === 'web' && web.touch, focusVisible && web.focus, motionStyle]}
    onFocus={(event) => {
      if (Platform.OS === 'web') setFocusVisible((event.nativeEvent.target as unknown as HTMLElement)?.matches?.(':focus-visible') ?? false);
      onFocus?.(event);
    }}
    onBlur={(event) => { setFocusVisible(false); onBlur?.(event); }}
    onHoverIn={(event) => { hover.value = withTiming(noMotion || dragging?.value ? 1 : motion.hover, { duration: motion.pressIn }); onHoverIn?.(event); }}
    onHoverOut={(event) => { hover.value = withTiming(1, { duration: motion.pressIn }); onHoverOut?.(event); }}
    onPressIn={(event) => {
      clearTimeout(wait.current);
      started.current = false;
      const begin = () => {
        if (dragging?.value) return;
        started.current = true;
        down.value = withTiming(1, { duration: motion.pressIn });
        if (!noMotion) scale.value = withTiming(scaleTo, { duration: motion.pressIn });
      };
      if (scrollSafe) {
        if (instantFeedback && !dragging?.value) down.value = withTiming(1, { duration: motion.pressIn });
        wait.current = setTimeout(begin, motion.scrollDelay);
      }
      else { begin(); if (hapticOn === 'pressIn') feedback?.(); }
      onPressIn?.(event);
    }}
    onPressOut={(event) => {
      clearTimeout(wait.current);
      down.value = withTiming(0, { duration: motion.pressIn });
      scale.value = noMotion ? 1 : withSpring(1, motion.press);
      onPressOut?.(event);
    }}
    onPress={(event) => {
      if (scrollSafe && dragging?.value) return;
      if (scrollSafe && !started.current && !noMotion) {
        scale.value = withSequence(withTiming(scaleTo, { duration: 55 }), withSpring(1, motion.press));
      }
      if (scrollSafe || hapticOn === 'press') feedback?.();
      onPress?.(event);
    }}>
    {!noMotion && !!pressedOverlayColor &&
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: pressedOverlayColor }, overlayStyle]} />}
    {typeof children === 'function' ? children(down) : children}
  </AnimatedPressable>;
}

const web = StyleSheet.create({
  touch: { cursor: 'pointer', userSelect: 'none' },
  focus: { outlineColor: FOCUS_OUTLINE, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
});
