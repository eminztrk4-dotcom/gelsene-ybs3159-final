import { useEffect, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { introLayers, type IntroLayer } from './bakBiIntroLayers';

const cream = '#FFF6EB';
const navy = '#101B33';
const orange = '#FF6B2C';

function ArtworkLayer({ layer, scale, index, clock }: {
  layer: IntroLayer; scale: number; index: number; clock: SharedValue<number>;
}) {
  const [source, x, y, width, height, motion] = layer;
  const animated = useAnimatedStyle(() => {
    const angle = clock.value * Math.PI * 2;
    const wave = Math.sin(angle + index * 0.72);
    if (motion === 'character') {
      return { transform: [{ translateY: Math.sin(angle) * -3 * scale }, { rotate: `${Math.sin(angle) * 1.8}deg` }] };
    }
    if (motion === 'focus') {
      return { transform: [{ translateX: wave * (x < 200 ? 2 : -2) * scale }, { translateY: wave * (y < 200 ? 2 : -2) * scale }] };
    }
    if (motion === 'polaroid' || motion === 'hand') {
      return { transform: [{ translateY: wave * 4 * scale }, { rotate: `${wave * 6}deg` }] };
    }
    if (motion === 'flash') {
      const pulse = Math.pow(Math.max(0, Math.sin(angle * 2)), 6);
      return { opacity: 0.44 + pulse * 0.56, transform: [{ scale: 0.94 + pulse * 0.15 }] };
    }
    return { opacity: 0.78 + wave * 0.18, transform: [{ scale: 1 + wave * 0.09 }] };
  });

  return <Animated.View style={[styles.layer, {
    left: x * scale, top: y * scale, width: width * scale, height: height * scale,
  }, animated]}>
    <Image accessible={false} source={source} style={styles.image} resizeMode="contain" />
  </Animated.View>;
}

export function BakBiIntro({ step, onStep, onSkip, onStart, reduced }: {
  step: 0 | 1; onStep: (step: 0 | 1) => void; onSkip: () => void; onStart: () => void; reduced: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  const clock = useSharedValue(0);
  const transition = useSharedValue(1);
  const cardWidth = Math.min(344, width - 32);
  const artworkWidth = Math.max(48, Math.min(cardWidth - 32, 296, height - insets.top - insets.bottom - 238));
  const scale = artworkWidth / 404;
  const content = useAnimatedStyle(() => ({
    opacity: transition.value,
    transform: [{ translateX: (1 - transition.value) * (step === 0 ? -15 : 15) }],
  }));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    clock.value = 0;
    if (!reduced && foreground) {
      clock.value = withRepeat(withTiming(1, { duration: 4000, easing: Easing.linear }), -1);
    }
    return () => cancelAnimation(clock);
  }, [clock, foreground, reduced, step]);

  useEffect(() => {
    transition.value = reduced ? 1 : 0;
    transition.value = withTiming(1, { duration: reduced ? 0 : 230, easing: Easing.out(Easing.cubic) });
    return () => cancelAnimation(transition);
  }, [reduced, step, transition]);

  return <View style={[styles.card, { width: cardWidth }]} accessibilityViewIsModal>
    <Animated.View style={[styles.content, content]}>
      <Text accessibilityRole="header" style={styles.title}>
        {step === 0 ? <>GelÇek<Text style={styles.dot}>.</Text></> : 'Anını paylaş'}
      </Text>
      <Text style={styles.subtitle}>
        {step === 0 ? 'GelÇek, sen de dene!' : 'Kendini çek, paylaş. Herkesin anına bir bak.'}
      </Text>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ width: artworkWidth, height: 405 * scale }}>
        <View style={{ marginTop: step === 0 ? 10 * scale : 0 }}>
          {introLayers[step].map((layer, index) =>
            <ArtworkLayer key={`${step}-${index}`} layer={layer} scale={scale} index={index} clock={clock} />)}
        </View>
      </View>
    </Animated.View>
    <View style={styles.footer}>
      <Pressable accessibilityRole="button" accessibilityLabel={step === 0 ? 'Atla, fotoğrafları aç' : 'Daha sonra, fotoğrafları aç'}
        onPress={onSkip} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.label}>{step === 0 ? 'Atla' : 'Daha sonra'}</Text>
      </Pressable>
      <View style={styles.pages}>
        {([0, 1] as const).map((page) => <Pressable key={page} accessibilityRole="button"
          accessibilityLabel={`Tanıtım sayfası ${page + 1}`} accessibilityState={{ selected: page === step }}
          onPress={() => onStep(page)} style={styles.pageButton}>
          <View style={[styles.indicator, page === step && styles.activeIndicator]} />
        </Pressable>)}
      </View>
      <Pressable accessibilityRole="button" onPress={step === 0 ? () => onStep(1) : onStart}
        style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
        <Text style={styles.label}>{step === 0 ? 'İleri' : 'Şimdi dene'}</Text>
      </Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, borderWidth: 2, borderColor: navy, backgroundColor: cream, overflow: 'hidden' },
  content: { alignItems: 'center', paddingTop: 18, paddingHorizontal: 12 },
  title: { fontFamily: 'Display', fontSize: 46, lineHeight: 51, textAlign: 'center', color: navy },
  dot: { color: orange },
  subtitle: { fontFamily: 'InterSemi', fontSize: 15, lineHeight: 20, minHeight: 40, textAlign: 'center', color: navy },
  layer: { position: 'absolute' },
  image: { width: '100%', height: '100%' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    columnGap: 2, paddingHorizontal: 10, paddingBottom: 12 },
  button: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 22 },
  primary: { backgroundColor: orange, paddingHorizontal: 12 },
  label: { fontFamily: 'InterBold', fontSize: 13, color: navy, textAlign: 'center' },
  pressed: { opacity: 0.65 },
  pages: { flexDirection: 'row' },
  pageButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  indicator: { backgroundColor: navy, opacity: 0.25, width: 8, height: 8, borderRadius: 4 },
  activeIndicator: { opacity: 1, backgroundColor: orange, width: 16 },
});
