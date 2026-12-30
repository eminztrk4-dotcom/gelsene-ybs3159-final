import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PressableScale } from '../src/PressableScale';
import { useReducedMotionLive } from '../src/useReducedMotionLive';

const appIcon = require('../assets/images/gelsene-app-icon.png');
const brandOrange = '#FF5A1F';
const ink = '#19191D';
const cream = '#FAF9F6';

function isSafeAppUrl(value: string) {
  return value.startsWith('exp://') || value.startsWith('gelsene://');
}

function resolveTargetUrl(appParam?: string) {
  if (appParam && isSafeAppUrl(appParam)) return appParam;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const { hostname, host, port } = window.location;
    const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
    if (port === '8081' || isIpv4) return `exp://${host}/--/login`;
  }
  return 'gelsene://login';
}

export default function EmailConfirmedScreen() {
  const router = useRouter();
  const reduced = useReducedMotionLive();
  const { app } = useLocalSearchParams<{ app?: string | string[] }>();
  const appParam = Array.isArray(app) ? app[0] : app;
  const [showHint, setShowHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  function openApp() {
    if (Platform.OS !== 'web') {
      router.replace('/login');
      return;
    }
    const targetUrl = resolveTargetUrl(appParam);
    if (typeof window !== 'undefined') {
      window.location.href = targetUrl;
    }
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShowHint(true), 2500);
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <ConfettiLayer />
      <SafeAreaView style={styles.safe}>
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(360)}
          style={styles.center}
        >
          <View style={styles.iconFrame} accessible accessibilityLabel="Gelsene uygulama ikonu">
            <Image source={appIcon} style={styles.iconImage} resizeMode="cover" />
          </View>

          <Text accessibilityLabel="gelsene" style={styles.wordmark}>
            gelsene<Text style={styles.dot}>.</Text>
          </Text>

          <Text accessibilityRole="header" style={styles.heading}>
            Aramıza Hoş Geldin!
          </Text>

          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Uygulamayı Aç"
            haptic="light"
            scaleTo={0.96}
            onPress={openApp}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>Uygulamayı Aç</Text>
          </PressableScale>

          {showHint && (
            <Text accessibilityLiveRegion="polite" style={styles.hint}>
              Expo Go otomatik açılmadıysa uygulamaya dönüp yeni hesabınla giriş yapabilirsin.
            </Text>
          )}
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

function ConfettiLayer() {
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={styles.confettiOuter}>
      <View style={styles.confettiInner}>
      {/* Upper area */}
      <Text style={[styles.sparkle, { top: '12%', left: '16%', fontSize: 22, color: '#F5B582' }]}>✦</Text>
      <Text style={[styles.sparkle, { top: '15%', right: '14%', fontSize: 16, color: '#F5B582' }]}>✦</Text>
      <View style={[styles.rect, { top: '11%', left: '35%', backgroundColor: '#F29A72', transform: [{ rotate: '-28deg' }] }]} />
      <View style={[styles.rect, { top: '13%', right: '26%', backgroundColor: '#F8C49E', width: 12, height: 6, transform: [{ rotate: '48deg' }] }]} />
      <View style={[styles.circle, { top: '14%', right: '28%', width: 9, height: 9, backgroundColor: '#F5A678' }]} />
      <View style={[styles.arc, { top: '10%', left: '54%', width: 32, height: 42, borderColor: '#F2A97C', transform: [{ rotate: '28deg' }] }]} />
      <View style={[styles.arc, { top: '16%', right: '12%', width: 42, height: 34, borderColor: '#F29B70', transform: [{ rotate: '-35deg' }] }]} />
      <View style={[styles.curl, { top: '21%', right: '9%', borderColor: '#F5A77B', transform: [{ rotate: '20deg' }] }]} />

      {/* Left flank */}
      <View style={[styles.arc, { top: '23%', left: '8%', width: 52, height: 32, borderColor: '#F6BA8E', transform: [{ rotate: '-18deg' }] }]} />
      <View style={[styles.rect, { top: '28%', left: '9%', width: 16, height: 7, backgroundColor: '#F38B62', transform: [{ rotate: '18deg' }] }]} />
      <View style={[styles.curl, { top: '34%', left: '7%', borderColor: '#F18E67', transform: [{ rotate: '-25deg' }] }]} />
      <View style={[styles.circle, { top: '44%', left: '12%', width: 7, height: 7, backgroundColor: '#F8C49E' }]} />
      <View style={[styles.rect, { top: '47%', left: '10%', width: 14, height: 7, backgroundColor: '#F3946B', transform: [{ rotate: '-36deg' }] }]} />
      <View style={[styles.circle, { top: '76%', left: '11%', width: 8, height: 8, backgroundColor: '#F8C49E' }]} />
      <View style={[styles.curl, { top: '80%', left: '16%', borderColor: '#F5B582', transform: [{ rotate: '15deg' }] }]} />
      <Text style={[styles.sparkle, { top: '87%', left: '10%', fontSize: 18, color: '#F5B582' }]}>✦</Text>

      {/* Right flank */}
      <View style={[styles.rect, { top: '26%', right: '11%', width: 13, height: 6, backgroundColor: '#F6BA8E', transform: [{ rotate: '55deg' }] }]} />
      <View style={[styles.arc, { top: '38%', right: '8%', width: 30, height: 50, borderColor: '#F29D72', transform: [{ rotate: '12deg' }] }]} />
      <Text style={[styles.sparkle, { top: '53%', right: '13%', fontSize: 20, color: '#F5B582' }]}>✦</Text>
      <View style={[styles.arc, { top: '71%', right: '8%', width: 38, height: 48, borderColor: '#F19B71', transform: [{ rotate: '-28deg' }] }]} />
      <Text style={[styles.sparkle, { top: '79%', right: '12%', fontSize: 22, color: '#F5B582' }]}>✦</Text>
      <View style={[styles.circle, { top: '85%', right: '26%', width: 9, height: 9, backgroundColor: '#F5A678' }]} />
      <View style={[styles.rect, { top: '87%', right: '14%', width: 16, height: 7, backgroundColor: '#F3946B', transform: [{ rotate: '-32deg' }] }]} />

      {/* Lower area */}
      <View style={[styles.arc, { top: '86%', left: '44%', width: 34, height: 34, borderColor: '#F6BA8E', transform: [{ rotate: '140deg' }] }]} />
      <View style={[styles.rect, { top: '89%', left: '29%', width: 11, height: 6, backgroundColor: '#F6BA8E', transform: [{ rotate: '35deg' }] }]} />
      <View style={[styles.circle, { top: '91%', left: '62%', width: 6, height: 6, backgroundColor: '#F5A678' }]} />
      <Text style={[styles.sparkle, { top: '16%', left: '21%', fontSize: 12, color: '#F8C49E' }]}>✦</Text>
      <View style={[styles.circle, { top: '11%', left: '70%', width: 8, height: 8, backgroundColor: '#F5A678' }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: cream,
    overflow: 'hidden',
  },
  safe: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiOuter: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiInner: {
    position: 'relative',
    width: '100%',
    height: '100%',
    maxWidth: 480,
  },
  sparkle: {
    position: 'absolute',
    fontWeight: '400',
    includeFontPadding: false,
  },
  rect: {
    position: 'absolute',
    width: 14,
    height: 7,
    borderRadius: 2,
  },
  circle: {
    position: 'absolute',
    borderRadius: 99,
  },
  arc: {
    position: 'absolute',
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: 40,
  },
  curl: {
    position: 'absolute',
    width: 28,
    height: 36,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    borderRightWidth: 0,
    borderBottomWidth: 2.5,
    borderRadius: 18,
  },
  center: {
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconFrame: {
    width: 132,
    height: 132,
    borderRadius: 32,
    backgroundColor: brandOrange,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    boxShadow: '0 10px 26px rgba(255,90,31,0.24)',
  },
  iconImage: {
    width: 162,
    height: 162,
  },
  wordmark: {
    fontFamily: 'InterBold',
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -2.2,
    color: ink,
    marginBottom: 38,
  },
  dot: {
    color: brandOrange,
  },
  heading: {
    fontFamily: 'InterBold',
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.7,
    color: ink,
    textAlign: 'center',
    marginBottom: 34,
  },
  cta: {
    minWidth: 224,
    minHeight: 56,
    paddingHorizontal: 36,
    borderRadius: 28,
    backgroundColor: brandOrange,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 20px rgba(255,90,31,0.28)',
  },
  ctaText: {
    fontFamily: 'InterSemi',
    fontSize: 18,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  hint: {
    marginTop: 18,
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 20,
    color: '#6B635E',
    textAlign: 'center',
    maxWidth: 300,
  },
});
