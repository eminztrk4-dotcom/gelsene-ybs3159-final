import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { authClient } from './auth';

export const storyBucket = 'business-stories';
export type RemoteStory = {
  id: string;
  publisher_id: string;
  publisher_name: string;
  title: string;
  details: string;
  created_at: string;
  expires_at: string;
  uri: string;
};
export type BusinessThread = {
  id: string; publisher_id: string; publisher_name: string; visitor_id: string; visitor_name: string;
  last_message: string; updated_at: string;
};
export type BusinessMessage = {
  id: string; thread_id: string; sender_id: string; story_id: string | null;
  body: string; created_at: string;
};

export function useCampaignQuery<T>(read: () => Promise<T>, empty: T, enabled = true) {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const next = await read();
        if (active) { setData(next); setError(false); }
      } catch {
        if (active) setError(true);
      } finally {
        pending = false;
        if (active) setLoading(false);
      }
    }
    void load();
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = (state: string | null | undefined) => {
      if (timer) { clearInterval(timer); timer = undefined; }
      if (state === 'active' || !state) {
        timer = setInterval(() => void load(), 7000);
      }
    };
    sync(AppState.currentState);
    const sub = AppState.addEventListener('change', (state) => {
      sync(state);
      if (state === 'active') void load();
    });
    return () => { active = false; if (timer) clearInterval(timer); sub.remove(); };
  }, [enabled, read, revision]);
  return { data, loading, error, refresh };
}

const storyUrlCache = new Map<string, { uri: string; expiresAt: number }>();

export async function readStories(): Promise<RemoteStory[]> {
  if (!authClient) return [];
  const result = await authClient.from('demo_business_stories').select('id,publisher_id,publisher_name,title,details,created_at,expires_at')
    .order('created_at', { ascending: false }).limit(100);
  if (result.error) throw result.error;
  const now = Date.now();
  const rows = (result.data as Omit<RemoteStory, 'uri'>[])
    .filter((story) => Date.parse(story.expires_at) > now + 1000);
  if (!rows.length) return [];
  const paths = rows.map((item) => `${item.publisher_id}/${item.id}`);
  const missing = paths.filter((path) => {
    const entry = storyUrlCache.get(path);
    return !entry || entry.expiresAt <= now;
  });
  if (missing.length) {
    const ttlRows = rows.filter((_, i) => missing.includes(paths[i]));
    const ttl = Math.max(10, Math.min(60, ...ttlRows.map((story) => Math.floor((Date.parse(story.expires_at) - now) / 1000))));
    const photos = await authClient.storage.from(storyBucket).createSignedUrls(missing, ttl);
    if (photos.error) throw photos.error;
    const cacheUntil = now + Math.floor(ttl * 0.8) * 1000;
    photos.data.forEach((photo) => {
      if (photo.path && photo.signedUrl) storyUrlCache.set(photo.path, { uri: photo.signedUrl, expiresAt: cacheUntil });
    });
  }
  return rows.map((story, index) => ({ ...story, uri: storyUrlCache.get(paths[index])?.uri ?? '' }));
}

export async function readThreads(): Promise<BusinessThread[]> {
  if (!authClient) return [];
  const result = await authClient.from('demo_business_threads').select('id,publisher_id,publisher_name,visitor_id,visitor_name,last_message,updated_at')
    .order('updated_at', { ascending: false }).limit(100);
  if (result.error) throw result.error;
  return result.data as BusinessThread[];
}

export async function readMessages(thread: string | null): Promise<BusinessMessage[]> {
  if (!authClient || !thread) return [];
  const result = await authClient.from('demo_business_messages').select('id,thread_id,sender_id,story_id,body,created_at')
    .eq('thread_id', thread).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100);
  if (result.error) throw result.error;
  return (result.data as BusinessMessage[]).reverse();
}
