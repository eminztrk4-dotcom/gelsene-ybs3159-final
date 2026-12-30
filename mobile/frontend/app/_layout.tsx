import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { loginTheme } from '../src/login/theme';

export default function RootLayout() {
  const [allowFallback, setAllowFallback] = useState(false);
  const [loaded, error] = useFonts({
    Display: BarlowCondensed_800ExtraBold, InterMedium: Inter_500Medium, InterSemi: Inter_600SemiBold,
    Inter: Inter_400Regular, InterBold: Inter_700Bold,
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || loaded || error) return;
    const timeout = setTimeout(() => setAllowFallback(true), 5000);
    return () => clearTimeout(timeout);
  }, [loaded, error]);
  if (!allowFallback && (!loaded || error)) return <View style={styles.loading}>
    {error ? <>
      <Text style={styles.message}>Yazı tipleri yüklenemedi. Uygulamayı yeniden aç veya sistem fontuyla devam et.</Text>
      <Pressable accessibilityRole="button" onPress={() => setAllowFallback(true)} style={styles.fallbackButton}>
        <Text style={styles.fallbackLabel}>Sistem fontuyla devam et</Text>
      </Pressable>
    </> :
      <ActivityIndicator accessibilityLabel="Gelsene yükleniyor" color={loginTheme.colors.deep} />}
  </View>;
  return <GestureHandlerRootView style={styles.root}><KeyboardProvider>
    <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
  </KeyboardProvider></GestureHandlerRootView>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: loginTheme.colors.cream, gap: 12 },
  message: { color: loginTheme.colors.ink, paddingHorizontal: 20, textAlign: 'center' },
  fallbackButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, backgroundColor: loginTheme.colors.peach, borderWidth: 1.5, borderColor: loginTheme.colors.deep },
  fallbackLabel: { color: loginTheme.colors.deep, fontWeight: '600' },
});
