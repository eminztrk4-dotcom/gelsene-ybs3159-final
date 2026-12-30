import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { authClient } from '../auth';

export const localDemo = process.env.EXPO_PUBLIC_LOCAL_DEMO === '1';

export async function googleLogin() {
  if (Platform.OS === 'web') return 'Google girişi yalnızca mobil uygulamada açıktır.';
  if (!authClient || localDemo) return 'Google girişi bu ortamda yapılandırılmadı. Demo için oda koduyla katılabilirsin.';
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await authClient.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error || !data.url) return 'Google oturumu başlatılamadı.';
  const authorize = new URL(data.url);
  // Hermes may lack Web Crypto's subtle.digest. Never send a plain verifier to the browser.
  if (authorize.searchParams.get('code_challenge_method') === 'plain') {
    const verifier = authorize.searchParams.get('code_challenge');
    if (!verifier) return 'Google oturumu başlatılamadı.';
    const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    });
    authorize.searchParams.set('code_challenge', hash.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
    authorize.searchParams.set('code_challenge_method', 's256');
  }
  const result = await WebBrowser.openAuthSessionAsync(authorize.toString(), redirectTo);
  if (result.type !== 'success') return 'Google girişi iptal edildi.';
  const callback = new URL(result.url);
  const code = callback.searchParams.get('code');
  if (result.url.split(/[?#]/)[0] !== redirectTo || !code || callback.searchParams.has('error')) {
    const desc = callback.searchParams.get('error_description') ?? '';
    if (desc.includes('DEMO_MEMBER_SIGNUP_LIMIT')) {
      return 'Demo için en fazla 4 kişisel hesap oluşturulabilir.';
    }
    return 'Google hesabı bağlanamadı. Giriş ayarlarını kontrol edip tekrar dene.';
  }
  const session = await authClient.auth.exchangeCodeForSession(code, data.flowId ? { flowId: data.flowId } : undefined);
  return session.error || !session.data.session ? 'Google oturumu doğrulanamadı.' : null;
}
