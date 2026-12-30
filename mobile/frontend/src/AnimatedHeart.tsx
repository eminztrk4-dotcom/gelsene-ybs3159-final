import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { motion } from './motion';
import { useReducedMotionLive, useScreenReader } from './useReducedMotionLive';

const points = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
export function AnimatedHeart({ active, featured, color, emptyColor, down }: {
  active: boolean; featured: boolean; color: string; emptyColor: string; down: SharedValue<number>;
}) {
  const reduced = useReducedMotionLive();
  const reader = useScreenReader();
  const previous = useRef(active);
  const fill = useSharedValue(active ? 1 : 0);
  const pop = useSharedValue(1);
  const burst = useSharedValue(1);
  useEffect(() => {
    if (previous.current === active) return;
    previous.current = active;
    fill.value = withTiming(active ? 1 : 0, { duration: reduced ? 120 : motion.fadeShort });
    cancelAnimation(pop);
    cancelAnimation(burst);
    pop.value = reduced ? 1 : withSequence(withTiming(active ? 1.28 : 0.9, { duration: 85 }), withSpring(1, active ? motion.pop : motion.press));
    burst.value = 1;
    if (active && !reduced && !reader) {
      burst.value = 0;
      burst.value = withTiming(1, { duration: 380, easing: motion.out });
    }
  }, [active, burst, fill, pop, reader, reduced]);
  useEffect(() => () => { cancelAnimation(fill); cancelAnimation(pop); cancelAnimation(burst); }, [burst, fill, pop]);
  const scale = useAnimatedStyle(() => ({ transform: [{ scale: reduced ? 1 : pop.value * (1 - down.value * (1 - motion.heart)) }] }));
  const off = useAnimatedStyle(() => ({ opacity: 1 - fill.value }));
  const on = useAnimatedStyle(() => ({ opacity: fill.value }));
  return <View pointerEvents="none" style={styles.icon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {!reduced && !reader && points.map(([x, y], index) =>
      <Spark key={index} x={x} y={y} burst={burst} color={index % 2 ? '#FFE8DD' : featured ? '#FFFFFF' : '#FF6B35'} />)}
    <Animated.View style={scale}>
      <Animated.View style={off}><Ionicons name="heart-outline" size={23} color={emptyColor} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, on]}><Ionicons name="heart" size={23} color={color} /></Animated.View>
    </Animated.View>
  </View>;
}

function Spark({ x, y, burst, color }: { x: number; y: number; burst: SharedValue<number>; color: string }) {
  const flight = useAnimatedStyle(() => ({ opacity: 1 - burst.value,
    transform: [{ translateX: x * burst.value * 16 }, { translateY: y * burst.value * 16 }] }));
  return <Animated.View style={[styles.spark, { backgroundColor: color }, flight]} />;
}
const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center' },
  spark: { width: 6, height: 6, borderRadius: 3, position: 'absolute', left: 8.5, top: 8.5 },
});
