import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Link } from 'expo-router';
import { ui } from '../src/ui';

export default function AuthCallback() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') WebBrowser.maybeCompleteAuthSession();
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return <View style={[ui.card, { margin: 24, marginTop: 70 }]}>
    <Text style={ui.name}>Google oturumuna dönülüyor…</Text>
    {slow && <Text style={ui.meta}>Otomatik yönlendirme geciktiyse aşağıdaki bağlantıdan giriş ekranına dönebilirsin.</Text>}
    <Link href="/login" style={ui.accent}>Giriş ekranına dön</Link>
  </View>;
}
