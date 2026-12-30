import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function createAuthClient() {
  if (!url || !publishableKey?.startsWith('sb_publishable_')) return null;
  try {
    if (new URL(url).protocol !== 'https:') return null;
    return createClient(url, publishableKey, {
      auth: { flowType: 'pkce', persistSession: false, autoRefreshToken: true, detectSessionInUrl: false },
    });
  } catch {
    return null;
  }
}

export const authClient = createAuthClient();
