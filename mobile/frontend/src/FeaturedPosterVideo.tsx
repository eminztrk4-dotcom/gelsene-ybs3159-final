import { useEffect, useState } from 'react';
import { useVideoPlayer, VideoView } from 'expo-video';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotionLive } from './useReducedMotionLive';

const video = require('../assets/videos/featured-owl.mp4');
const web = Platform.OS === 'web';

export function FeaturedPosterVideo({ active = true, loop = false }: { active?: boolean; loop?: boolean }) {
  const reducedMotion = useReducedMotionLive();
  return reducedMotion ? null : <PosterPlayer active={active} loop={loop} />;
}

function PosterPlayer({ active, loop }: { active: boolean; loop: boolean }) {
  const [hasFrame, setHasFrame] = useState(false);
  const player = useVideoPlayer(video, (instance) => {
    instance.loop = loop;
    instance.muted = true;
  });

  useEffect(() => {
    const sync = (state: string | null | undefined) => {
      if (active && (state === 'active' || state == null)) player.play();
      else player.pause();
    };
    const appState = AppState.addEventListener('change', sync);
    const status = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') setHasFrame(false);
    });
    sync(AppState.currentState);
    return () => { appState.remove(); status.remove(); };
  }, [active, player]);

  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, styles.frame, !hasFrame && styles.loading]}>
    <VideoView player={player} style={web ? styles.webVideo : StyleSheet.absoluteFill}
      contentFit={web ? 'contain' : 'cover'}
      nativeControls={false} playsInline surfaceType="textureView" useExoShutter={false}
      onFirstFrameRender={() => setHasFrame(true)} />
  </View>;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: '#120C18' },
  webVideo: { width: '100%', aspectRatio: 16 / 9 },
  loading: { opacity: 0 },
});
