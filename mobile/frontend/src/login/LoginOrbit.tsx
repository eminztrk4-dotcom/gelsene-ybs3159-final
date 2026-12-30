import { wordmark } from '../brand';
import { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { loginTheme as theme } from './theme';

export type LoginPhase = 'idle' | 'checking' | 'success';
export const orbitTiming = { reveal: 180, minimum: 510, turn: 760, open: 340, exit: 150 } as const;

const diameter = 252;
const orbitEase = Easing.bezier(0.22, 0.8, 0.28, 1);

export function LoginOrbit({ phase, reduced }: { phase: LoginPhase; reduced: boolean }) {
  const { width, height } = useWindowDimensions();
  const opacity = useSharedValue(0);
  const rotation = useSharedValue(-72);
  const expansion = useSharedValue(1);
  const ribbonOpacity = useSharedValue(1);
  const overlayMotion = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const orbitMotion = useAnimatedStyle(() => ({
    opacity: ribbonOpacity.value,
    transform: [{ rotate: `${rotation.value}deg` }, { scale: expansion.value }],
  }));

  useEffect(() => {
    const timing = { easing: orbitEase, reduceMotion: ReduceMotion.System };
    const duration = (ms: number) => reduced ? 0 : ms;

    if (phase === 'idle') {
      cancelAnimation(rotation);
      cancelAnimation(expansion);
      opacity.value = withTiming(0, { ...timing, duration: duration(orbitTiming.exit) });
    } else if (phase === 'checking') {
      expansion.value = 1;
      ribbonOpacity.value = 1;
      rotation.value = -72;
      opacity.value = withTiming(1, { ...timing, duration: duration(orbitTiming.reveal) });
      if (!reduced) rotation.value = withTiming(108, { ...timing, duration: orbitTiming.turn });
    } else if (!reduced) {
      cancelAnimation(rotation);
      expansion.value = withTiming(Math.max(2, Math.hypot(width, height) / diameter), {
        ...timing, duration: orbitTiming.open,
      });
      ribbonOpacity.value = withTiming(0, { ...timing, duration: orbitTiming.open });
    }
  }, [phase, reduced, opacity, rotation, expansion, ribbonOpacity, width, height]);

  const active = phase !== 'idle';
  return <Animated.View style={[styles.screen, overlayMotion]} pointerEvents={active ? 'auto' : 'none'}
    accessibilityViewIsModal={active} accessibilityElementsHidden={!active}
    importantForAccessibility={active ? 'yes' : 'no-hide-descendants'} aria-hidden={!active}>
    <View style={styles.center}>
      {!reduced && <Animated.View style={[styles.orbit, orbitMotion]} pointerEvents="none" accessible={false}>
        <View style={[styles.ribbon, styles.first]} />
        <View style={[styles.ribbon, styles.second]} />
      </Animated.View>}
      <Text accessibilityLabel="gelsene" style={styles.logo}>gelsene</Text>
      <Text accessibilityRole="progressbar" accessibilityLiveRegion="polite"
        accessibilityValue={{ text: phase === 'success' ? 'Giriş başarılı' : 'Giriş yapılıyor' }} style={styles.status}>
        {phase === 'success' ? 'Giriş başarılı' : 'Giriş yapılıyor…'}
      </Text>
    </View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, zIndex: 10, backgroundColor: theme.colors.cream, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  center: { width: diameter, height: diameter, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.label },
  orbit: { ...StyleSheet.absoluteFill },
  ribbon: { ...StyleSheet.absoluteFill, borderRadius: diameter / 2, borderWidth: 4, borderColor: 'transparent' },
  first: { borderTopColor: theme.colors.orange, transform: [{ rotate: '16deg' }] },
  second: { margin: 10, borderWidth: 3, borderBottomColor: '#FFB184', transform: [{ rotate: '-14deg' }] },
  logo: { ...wordmark(theme.size.logo), color: theme.colors.ink, lineHeight: theme.size.logo + 10 },
  status: { fontFamily: theme.type.text, fontSize: theme.size.body, color: theme.colors.secondary },
});
