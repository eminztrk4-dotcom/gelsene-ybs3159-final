import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

export function PeachBackdrop({ compact = false }: { compact?: boolean }) {
  return <LinearGradient pointerEvents="none" colors={['#FFEAD9', '#FFD0B3']}
    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
    <View style={[styles.ring, compact && styles.small]} />
  </LinearGradient>;
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', right: -45, top: -23, width: 154, height: 154, borderRadius: 77, borderWidth: 18, borderColor: '#FFFFFF45' },
  small: { right: -36, top: -14, width: 84, height: 84, borderRadius: 42, borderWidth: 10 },
});
