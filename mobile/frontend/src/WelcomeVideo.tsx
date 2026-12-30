import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StatusBar } from 'expo-status-bar';
import { Animated, AppState, BackHandler, Easing, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { wordmark } from './brand';
import { Button, colors, ui } from './ui';
import { motion } from './motion';
import { useReducedMotionLive } from './useReducedMotionLive';

const introVideo = require('../assets/videos/feature-tour.mp4');
export const welcomeVideoVersion = 'native-home-tour-v1';
const poster = require('../assets/images/welcome-video-poster.jpg');
const previewSeconds = 3;
const tourStartsAt = 40.4;
const revealDuration = motion.fadeMedium + 4 * motion.stagger;

function useWelcomeReveal(ready: boolean) {
  const reduced = useReducedMotionLive();
  const [elapsed] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!ready) return;
    if (reduced) {
      elapsed.setValue(revealDuration);
      return;
    }
    const animation = Animated.timing(elapsed, {
      toValue: revealDuration, duration: revealDuration, easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [elapsed, ready, reduced]);

  return (step: number) => {
    if (reduced) return undefined;
    const start = step * motion.stagger;
    const range = {
      inputRange: [start, start + motion.fadeMedium],
      extrapolate: 'clamp' as const,
      easing: Easing.out(Easing.quad),
    };
    return {
      opacity: elapsed.interpolate({ ...range, outputRange: [0, 1] }),
      transform: [{ translateY: elapsed.interpolate({ ...range, outputRange: [7, 0] }) }],
    };
  };
}

export function WelcomeVideo({ userId, onContinue }: { userId: string; onContinue: (withTour: boolean) => void }) {
  const [preferenceReady, setPreferenceReady] = useState(false);
  const [hideAgain, setHideAgain] = useState(false);
  const [watching, setWatching] = useState(false);
  const [failed, setFailed] = useState(false);
  const optedIn = useRef(false);
  const handoff = useRef(false);
  const resumeOnForeground = useRef(false);
  const continueRef = useRef(onContinue);
  const storageKey = `gelsene:hide-welcome-video:${welcomeVideoVersion}:${userId}`;
  useEffect(() => {
    continueRef.current = (withTour) => {
      if (handoff.current) return;
      handoff.current = true;
      if (hideAgain) void AsyncStorage.setItem(storageKey, '1').catch(() => {});
      onContinue(withTour);
    };
  }, [hideAgain, onContinue, storageKey]);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then((value) => {
      if (!active) return;
      if (value === '1') continueRef.current(false);
      else setPreferenceReady(true);
    }).catch(() => { if (active) setPreferenceReady(true); });
    return () => { active = false; };
  }, [storageKey]);

  const player = useVideoPlayer(introVideo, (instance) => {
    instance.muted = true;
    instance.timeUpdateEventInterval = 0.08;
  });
  useEffect(() => {
    const startHomeTour = () => {
      player.muted = true;
      player.pause();
      continueRef.current(true);
    };
    const progress = player.addListener('timeUpdate', ({ currentTime }) => {
      if (optedIn.current && currentTime >= tourStartsAt) startHomeTour();
    });
    const ended = player.addListener('playToEnd', () => {
      if (optedIn.current) startHomeTour();
    });
    const status = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') setFailed(true);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        if (player.playing) resumeOnForeground.current = true;
        player.pause();
      } else if (resumeOnForeground.current && !handoff.current && optedIn.current) {
        resumeOnForeground.current = false;
        player.play();
      }
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      continueRef.current(false);
      return true;
    });
    return () => { progress.remove(); ended.remove(); status.remove(); appState.remove(); back.remove(); };
  }, [player]);

  function watch() {
    optedIn.current = true;
    player.currentTime = previewSeconds;
    player.volume = 1;
    player.muted = false;
    player.play();
    setWatching(true);
  }

  const skip = () => continueRef.current(false);
  const playing = watching && !failed;
  const skipButton = <Pressable accessibilityRole="button" accessibilityLabel="Tanıtımı geç" onPress={skip}
    style={({ pressed }) => [styles.skip, pressed && ui.pressed]}>
    <Text style={styles.skipText}>Geç</Text>
  </Pressable>;
  const reveal = useWelcomeReveal(preferenceReady);
  return <View style={[styles.screen, playing && styles.playing]}>
    <StatusBar style={playing ? 'light' : 'dark'} />
    {preferenceReady && <>
      <VideoView player={player} style={[StyleSheet.absoluteFill, !playing && styles.hidden]}
        contentFit="contain" playsInline nativeControls={false} surfaceType="textureView" />
      {!playing && <Image source={require('../assets/images/gelsene-waves.png')}
        accessible={false} resizeMode="stretch" style={styles.waves} />}
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          {!playing && <View style={ui.row}>
            <Image source={require('../assets/images/gelsene-app-icon.png')} style={styles.logo} accessible={false} />
            <Text style={styles.brand}>gelsene</Text>
          </View>}
          {playing && skipButton}
        </View>
        {!playing && <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            {/* Only show the illustration inside the existing 9:16 poster. */}
            <Animated.View style={[styles.art, reveal(0)]}>
              <Image source={poster} resizeMode="stretch" accessible={false} style={styles.poster} />
            </Animated.View>
            <Animated.View style={[styles.copy, reveal(1)]}>
              <Text accessibilityRole="header" style={styles.title}>Gelsene’ye hoş geldin!</Text>
              <Text style={styles.description}>Kampüsteki etkinlikleri, öğrenci indirimlerini ve yeni insanlarla tanışmanın yollarını keşfet.</Text>
            </Animated.View>
            <Animated.View style={reveal(2)}>
              {failed ? <Text accessibilityLiveRegion="polite" style={ui.error}>Tanıtım videosu yüklenemedi.</Text> :
                <Pressable accessibilityRole="button" accessibilityLabel="Tanıtım videosunu izle" onPress={watch}
                  style={({ pressed }) => [ui.primary, styles.play, pressed && ui.pressed]}>
                  <View style={styles.playContent}>
                    <Ionicons name="play" size={18} color={colors.deep} style={styles.playIcon} />
                    <Text style={[ui.name, ui.actionText, styles.playLabel]}>Tanıtımı izle</Text>
                    <View style={styles.divider} />
                    <Text style={styles.duration}>45 sn</Text>
                  </View>
                </Pressable>}
            </Animated.View>
            <Animated.View style={reveal(3)}>
              <Button label="Keşfetmeye başla" secondary onPress={skip} />
            </Animated.View>
          </View>
          <Animated.View style={[styles.actions, reveal(4)]}>
            <Pressable accessibilityRole="checkbox" accessibilityLabel="Bir daha gösterme"
              accessibilityState={{ checked: hideAgain }} onPress={() => setHideAgain(value => !value)}
              style={({ pressed }) => [styles.preference, pressed && ui.pressed]}>
              <View style={[styles.box, hideAgain && styles.checked]}>
                {hideAgain && <Ionicons name="checkmark" size={16} color={colors.white} />}
              </View>
              <Text style={styles.preferenceText}>Bir daha gösterme</Text>
            </Pressable>
            {skipButton}
          </Animated.View>
        </ScrollView>}
      </SafeAreaView>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9F5' },
  safe: { flex: 1 },
  hidden: { opacity: 0 },
  playing: { backgroundColor: colors.ink },
  waves: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  logo: { width: 36, height: 36, borderRadius: 10 },
  brand: { ...wordmark(31), color: colors.ink },
  skip: { marginLeft: 'auto', minHeight: 44, paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, justifyContent: 'center' },
  skipText: { fontFamily: 'InterSemi', fontSize: 14, color: colors.deep },
  content: { flexGrow: 1, padding: 16, justifyContent: 'center', width: '100%', maxWidth: 490, alignSelf: 'center' },
  card: { gap: 10, padding: 14, borderRadius: 30, backgroundColor: colors.white, boxShadow: '0 5px 22px rgba(92,44,13,0.08)' },
  art: { aspectRatio: 1.91, width: '100%', borderRadius: 20, overflow: 'hidden' },
  poster: { position: 'absolute', width: '127%', height: '431.24%', left: '-13.5%', top: '-121%' },
  copy: { gap: 10, paddingVertical: 14, paddingHorizontal: 4 },
  title: { fontFamily: 'InterBold', fontSize: 26, letterSpacing: -1, textAlign: 'center', color: colors.ink },
  description: { fontFamily: 'Inter', fontSize: 15, lineHeight: 22, textAlign: 'center', color: colors.muted },
  play: { minHeight: 52, paddingVertical: 0 },
  playContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 10 },
  playIcon: { lineHeight: 22, includeFontPadding: false },
  playLabel: { lineHeight: 22, includeFontPadding: false, textAlign: 'center', flexShrink: 1 },
  divider: { width: 1, height: 16, backgroundColor: '#EDB397' },
  duration: { fontFamily: 'InterSemi', fontSize: 13, lineHeight: 22, includeFontPadding: false, color: colors.deep },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8, paddingHorizontal: 8 },
  preference: { minHeight: 48, flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 9 },
  preferenceText: { flexShrink: 1, fontFamily: 'InterSemi', fontSize: 14, color: colors.muted },
  box: { width: 20, height: 20, borderRadius: 6, backgroundColor: colors.white, borderWidth: 1, borderColor: '#B5ABA5', alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: colors.orangeControl, borderColor: colors.orangeControl },
});
