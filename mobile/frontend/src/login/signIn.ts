import { authClient } from '../auth';

export type Credentials = { email: string; password: string };

export async function signIn(credentials: Credentials): Promise<{ error: string | null }> {
  if (!authClient) return { error: 'Giriş servisi henüz yapılandırılmadı.' };

  try {
    const { data, error } = await authClient.auth.signInWithPassword(credentials);
    if (!error && data.session) return { error: null };
    if (error?.status === 429) return { error: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.' };
    if (error?.name === 'AuthRetryableFetchError' || (error?.status ?? 0) >= 500) {
      return { error: 'Bağlantı kurulamadı. Biraz sonra tekrar dene.' };
    }
    return { error: 'Giriş yapılamadı. E-posta adresini ve şifreni kontrol et.' };
  } catch {
    return { error: 'Bağlantı kurulamadı. Biraz sonra tekrar dene.' };
  }
}
