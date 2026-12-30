import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { authClient } from './auth';
import { demoRpc } from './demoRoom/api';

type Cache = { ids: string[]; pending: [string, boolean][] };
function change(ids: string[], id: string, saved: boolean) {
  const rest = ids.filter(key => key !== id);
  return saved ? [id, ...rest] : rest;
}

export function useFavorites(userId: string, notify: (message: string) => void) {
  const [saved, setSaved] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const message = useRef(notify);
  message.current = notify;
  const toggle = useRef<(id: string) => void>(() => {});

  useEffect(() => {
    let active = true;
    const key = 'gelsene:favorites:v1:' + userId;
    let ids: string[] = [];
    const pending = new Map<string, boolean>();
    let syncing = false;
    let writes = Promise.resolve();
    const persist = () => {
      const data = JSON.stringify({ ids, pending: [...pending] });
      writes = writes.then(() => AsyncStorage.setItem(key, data)).catch(() => {
        if (active) message.current('Favoriler cihazına kaydedilemedi.');
      });
    };
    async function sync() {
      if (!authClient || syncing || !active) return;
      syncing = true;
      try {
        do {
          const entry = pending.entries().next().value;
          const remote = await demoRpc('demo_favorites', { expected_user: userId,
            ...(entry ? { item: entry[0], saved: entry[1] } : {}) });
          if (!active) return;
          if (entry && pending.get(entry[0]) === entry[1]) pending.delete(entry[0]);
          ids = remote;
          for (const [id, selected] of pending) ids = change(ids, id, selected);
          setSaved(ids);
          persist();
        } while (pending.size);
      } catch {
        if (active) message.current('Favoriler eşitlenemedi. Cihazdaki liste gösteriliyor.');
      } finally { syncing = false; }
    }
    const ready = AsyncStorage.getItem(key).then(raw => {
      if (raw) {
        const cache: Cache = JSON.parse(raw);
        for (const [id, state] of cache.pending) pending.set(id, state);
        ids = cache.ids;
      }
    }).catch(() => {}).then(() => {
      if (!active) return;
      setSaved(ids);
      setLoading(false);
      void sync();
    });
    toggle.current = id => {
      void ready.then(() => {
        if (!active) return;
        const selected = !ids.includes(id);
        ids = change(ids, id, selected);
        if (authClient) pending.set(id, selected);
        setSaved(ids);
        persist();
        void sync();
      });
    };
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void ready.then(sync);
    });
    return () => { active = false; sub.remove(); };
  }, [userId]);
  return { saved, loading, onSave: (id: string) => toggle.current(id) };
}
