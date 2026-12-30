import { useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { DemoRoomError, demoRpc, type RoomInboxSummaryItem, type RoomMessage, type RoomPerson } from './api';
import { mergeInboxPage, mergeInboxSummary, type InboxSummary } from './inboxModel';

type Entry = InboxSummary & { person: RoomPerson };
type InboxSnapshot = { roomId: string | null; entries: Record<string, Entry> };
const messageTone = require('../../assets/audio/new-message.wav');
const pollInterval = 5500;

export function useRoomInbox(
  roomId: string | null, userId: string, people: RoomPerson[] | null, openPeerId: string | null,
  onError: (error: unknown) => string,
) {
  const player = useAudioPlayer(roomId ? messageTone : null);
  const [soundEnabled, setSoundEnabled] = useState(Platform.OS !== 'web');
  const soundOn = useRef(soundEnabled);
  const active = useRef(AppState.currentState == null || AppState.currentState === 'active');
  const lastSound = useRef(0);
  const known = useRef(new Map<string, RoomPerson>());
  const started = useRef(Date.now());
  const openPeer = useRef(openPeerId);
  const errorHandler = useRef(onError);
  const snapshot = useRef<InboxSnapshot>({ roomId, entries: {} });
  const [visible, setVisible] = useState(snapshot.current);

  const playTone = useCallback(async (unlock = false) => {
    if (!active.current || (!unlock && !player.isLoaded)) return false;
    try {
      if (unlock) {
        // Safari ties the first play to the button's synchronous user gesture.
        void player.seekTo(0).catch(() => {});
        await player.play();
      } else {
        await player.seekTo(0);
        if (active.current && soundOn.current) await player.play();
      }
      return true;
    } catch {
      return false;
    }
  }, [player]);

  function toggleSound() {
    const next = !soundOn.current;
    soundOn.current = next;
    setSoundEnabled(next);
    if (next) void playTone(true);
  }

  useEffect(() => { errorHandler.current = onError; }, [onError]);
  useEffect(() => {
    openPeer.current = openPeerId;
    const current = snapshot.current;
    if (!openPeerId || current.roomId !== roomId) return;
    const entry = current.entries[openPeerId];
    if (entry?.unread) {
      snapshot.current = { ...current, entries: { ...current.entries, [openPeerId]: { ...entry, unread: 0 } } };
      setVisible(snapshot.current);
    }
  }, [openPeerId, roomId]);

  useEffect(() => {
    snapshot.current = { roomId, entries: {} };
    known.current.clear();
    started.current = Date.now();
    lastSound.current = 0;
    setVisible(snapshot.current);
  }, [roomId, userId]);
  useEffect(() => {
    for (const person of people ?? []) if (person.user_id !== userId) known.current.set(person.user_id, person);
  }, [people, roomId, userId]);

  const acceptPage = useCallback((person: RoomPerson, messages: readonly RoomMessage[]) => {
    const current = snapshot.current;
    if (!roomId || current.roomId !== roomId) return;
    const personId = person.user_id;
    const latestPerson = known.current.get(personId) ?? person;
    known.current.set(personId, latestPerson);
    const previous = current.entries[personId];
    const { summary, shouldSound } = mergeInboxPage(
      previous, messages, userId, active.current && openPeer.current === personId, started.current,
    );
    if (!previous || previous.latest?.id !== summary.latest?.id || previous.unread !== summary.unread ||
      previous.lastIncomingId !== summary.lastIncomingId || previous.person.display_name !== latestPerson.display_name) {
      snapshot.current = { roomId, entries: { ...current.entries, [personId]: { ...summary, person: latestPerson } } };
      setVisible(snapshot.current);
    }
    const now = Date.now();
    if (shouldSound && soundOn.current && active.current && now - lastSound.current > 600) {
      lastSound.current = now;
      void playTone();
    }
  }, [playTone, roomId, userId]);

  const acceptSummaries = useCallback((items: readonly RoomInboxSummaryItem[]) => {
    const current = snapshot.current;
    if (!roomId || current.roomId !== roomId) return;
    let changed = false;
    let anyShouldSound = false;
    let nextEntries: Record<string, Entry> | null = null;

    for (const { person, latest, incoming } of items) {
      const personId = person.user_id;
      if (personId === userId) continue;
      known.current.set(personId, person);
      if (personId === openPeer.current) continue;
      const previous = (nextEntries ?? current.entries)[personId];
      const { summary, shouldSound } = mergeInboxSummary(
        previous, latest, incoming, false, started.current,
      );
      if (shouldSound) anyShouldSound = true;
      if (!previous || previous.latest?.id !== summary.latest?.id || previous.unread !== summary.unread ||
        previous.lastIncomingId !== summary.lastIncomingId || previous.person.display_name !== person.display_name ||
        previous.person.about !== person.about) {
        if (!nextEntries) nextEntries = { ...current.entries };
        nextEntries[personId] = { ...summary, person };
        changed = true;
      }
    }

    if (changed && nextEntries) {
      snapshot.current = { roomId, entries: nextEntries };
      setVisible(snapshot.current);
    }
    const now = Date.now();
    if (anyShouldSound && soundOn.current && active.current && now - lastSound.current > 600) {
      lastSound.current = now;
      void playTone();
    }
  }, [playTone, roomId, userId]);

  useEffect(() => {
    if (!roomId) return;
    const targetRoom = roomId;
    let disposed = false;
    let inFlight = false;
    let controller: AbortController | null = null;

    async function poll() {
      if (disposed || !active.current || inFlight || snapshot.current.roomId !== targetRoom) return;
      inFlight = true;
      controller = new AbortController();
      const signal = controller.signal;
      const deadline = setTimeout(() => controller?.abort(), 8500);
      try {
        const items = await demoRpc('demo_inbox_summaries', { target_room_id: targetRoom }, signal);
        if (!disposed && !signal.aborted && Array.isArray(items)) acceptSummaries(items);
      } catch (error) {
        if (disposed || signal.aborted || !(error instanceof DemoRoomError)) return;
        if (error.code === 'DEMO_ROOM_UNAVAILABLE' || error.code === 'DEMO_ROOM_FORBIDDEN') {
          controller?.abort();
          errorHandler.current(error);
        }
      } finally {
        clearTimeout(deadline);
        inFlight = false;
        controller = null;
      }
    }

    active.current = AppState.currentState == null || AppState.currentState === 'active';
    const app = AppState.addEventListener('change', (state) => {
      active.current = state === 'active';
      if (active.current) void poll();
      else controller?.abort();
    });
    void poll();
    const interval = setInterval(poll, pollInterval);
    return () => {
      disposed = true;
      controller?.abort();
      clearInterval(interval);
      app.remove();
    };
  }, [acceptSummaries, roomId]);

  const threads = visible.roomId === roomId ? Object.values(visible.entries)
    .filter((entry) => entry.latest !== null)
    .sort((first, second) => (second.latest?.id ?? 0) - (first.latest?.id ?? 0)) : [];
  const unread = threads.reduce((sum, entry) => sum + entry.unread, 0);
  return { threads, unread, soundEnabled, toggleSound, acceptPage };
}

export type RoomInboxState = ReturnType<typeof useRoomInbox>;
