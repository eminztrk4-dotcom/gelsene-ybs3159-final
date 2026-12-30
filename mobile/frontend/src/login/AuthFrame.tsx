import { wordmark } from '../brand';
import { useEffect, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { AppState, Image, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurTargetView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, {
  Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { useReducedMotionLive } from '../useReducedMotionLive';
import { loginTheme as theme } from './theme';

const poster = require('../../assets/images/login-poster.jpg');
const video = require('../../assets/videos/login-loop.mp4');
const { colors, radius, size, spacing } = theme;

export function AuthFrame({ children, busy = false, registration = false, sheet = false, blurTarget }: {
  children: ReactNode; busy?: boolean; registration?: boolean; sheet?: boolean;
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
}) {
  const reduced = useReducedMotionLive();
  const { height } = useWindowDimensions();
  const registrationHeight = Math.min(560, Math.max(360, Math.round(height * 0.78)));
  const glassBackdrop = sheet && theme.glass.surface === 'glass';
  return <View style={styles.screen}>
    <StatusBar style="light" />
    {Platform.OS === 'android' && blurTarget && Number(Platform.Version) >= 31
      ? <BlurTargetView ref={blurTarget} pointerEvents="none" style={StyleSheet.absoluteFill}><Backdrop reduced={reduced} glassBackdrop={glassBackdrop} /></BlurTargetView>
      : <Backdrop reduced={reduced} glassBackdrop={glassBackdrop} />}
    <SafeAreaView style={styles.safe} pointerEvents={busy ? 'none' : 'box-none'}
      accessibilityElementsHidden={busy} importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'} aria-hidden={busy}>
      <KeyboardAvoidingView style={styles.safe} behavior="padding" enabled={Platform.OS !== 'web'} pointerEvents="box-none">
        <View style={styles.layout}>
          <Entrance reduced={reduced} offset={-14} duration={380} style={styles.brand}>
            <Text accessibilityLabel="gelsene" style={styles.wordmark}>gelsene</Text>
          </Entrance>
          {sheet ? children : <Entrance reduced={reduced} offset={26} spring style={[styles.cardWidth, registration && [styles.registration, { height: registrationHeight }]]}>
            <View style={[styles.card, registration && styles.registrationCard]}>{children}</View>
          </Entrance>}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </View>;
}

export function Entrance({ children, reduced, offset = 8, delay = 0, duration = 250, spring = false, style }: {
  children: ReactNode; reduced: boolean; offset?: number; delay?: number; duration?: number;
  spring?: boolean; style?: React.ComponentProps<typeof View>['style'];
}) {
  const opacity = useSharedValue(reduced ? 1 : 0);
  const position = useSharedValue(reduced ? 0 : offset);
  useEffect(() => {
    if (reduced) {
      opacity.value = 1;
      position.value = 0;
      return;
    }
    const timing = { duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };
    opacity.value = withDelay(delay, withTiming(1, timing));
    position.value = withDelay(delay, spring
      ? withSpring(0, { damping: 24, stiffness: 115, mass: 0.85, reduceMotion: ReduceMotion.System })
      : withTiming(0, timing));
  }, [delay, duration, opacity, position, reduced, spring]);
  const motion = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: position.value }] }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}

function Backdrop({ reduced, glassBackdrop }: { reduced: boolean; glassBackdrop: boolean }) {
  const { height } = useWindowDimensions();
  const player = useVideoPlayer(reduced ? null : video, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });
  const posterOpacity = useSharedValue(1);
  const posterMotion = useAnimatedStyle(() => ({ opacity: posterOpacity.value }));

  useEffect(() => {
    posterOpacity.value = 1;
    const reveal = () => {
      if (!reduced) posterOpacity.value = withTiming(0, { duration: 380, reduceMotion: ReduceMotion.System });
    };
    const status = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') posterOpacity.value = 1;
    });
    const playback = player.addListener('playingChange', ({ isPlaying }) => {
      if (Platform.OS === 'web' && isPlaying) reveal();
    });
    function syncPlayback(state: string) {
      if (state === 'active' && !reduced) player.play();
      else player.pause();
    }
    syncPlayback(AppState.currentState ?? 'active');
    const subscription = AppState.addEventListener('change', syncPlayback);
    return () => { subscription.remove(); status.remove(); playback.remove(); };
  }, [player, reduced, posterOpacity]);

  return <View pointerEvents="none" importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, Platform.OS === 'android' && { height }]}>
    {!reduced && <VideoView player={player} style={styles.video} contentFit="cover" nativeControls={false} playsInline
      surfaceType="textureView" useExoShutter={false}
      onFirstFrameRender={() => {
        if (!reduced) posterOpacity.value = withTiming(0, { duration: 380, reduceMotion: ReduceMotion.System });
      }} />}
    <Animated.View style={[StyleSheet.absoluteFill, posterMotion]}>
      <Image source={poster} style={styles.poster} resizeMode="cover" accessible={false} />
    </Animated.View>
    <LinearGradient colors={glassBackdrop ? theme.glass.backdropGradient : colors.gradient} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  safe: { flex: 1 },
  video: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  poster: { width: '100%', height: '100%' },
  layout: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: spacing.edge, paddingBottom: spacing.edge },
  brand: { position: 'absolute', top: spacing.section, width: '100%', maxWidth: size.cardWidth, paddingHorizontal: spacing.edge + spacing.label },
  wordmark: { ...wordmark(size.logo), lineHeight: size.logo + 10, color: colors.white, textShadowColor: '#3B1F14AA', textShadowRadius: 18, textShadowOffset: { width: 0, height: 2 } },
  cardWidth: { width: '100%', maxWidth: size.cardWidth, flexShrink: 1, minHeight: 0 },
  registration: { maxHeight: '82%', flexShrink: 1 },
  registrationCard: { flex: 1 },
  card: { flexGrow: 1, flexShrink: 1, overflow: 'hidden', borderRadius: radius.card, backgroundColor: colors.cream, boxShadow: '0 6px 28px rgba(64,34,17,0.13)' },
});
