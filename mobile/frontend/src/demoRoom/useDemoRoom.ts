import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Keyboard } from 'react-native';
import type { User } from '@supabase/supabase-js';
import {
  DemoRoomError, clearGuestRoom, demoErrorMessage, demoRpc, guestRoom,
  organizerRoom, rememberOrganizerRoom, type RoomPerson,
} from './api';

const organizerId = process.env.EXPO_PUBLIC_ORGANIZER_ID?.trim();
const guestRoomCheckMs = 2000;

export function useDemoRoom(user: User) {
  const [guest, setGuest] = useState(() => user.is_anonymous ? guestRoom(user.id) : null);
  const [hosted, setHosted] = useState(() => user.is_anonymous ? null : organizerRoom(user.id));
  const [people, setPeople] = useState<RoomPerson[] | null>(null);
  const [presenceError, setPresenceError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [guestEnded, setGuestEnded] = useState(false);
  const busyRef = useRef(false);
  const leaving = useRef(false);
  const requests = useRef<Promise<unknown>>(Promise.resolve());
  const roomId = guest?.room_id ?? hosted?.room_id ?? null;
  // Only controls whether to show the organizer menu. The RPC checks the Auth ID.
  const canManage = !user.is_anonymous && !!organizerId && user.id === organizerId;

  const endRoom = useCallback(() => {
    if (user.is_anonymous) {
      clearGuestRoom();
      setGuest(null);
      setGuestEnded(true);
    } else {
      rememberOrganizerRoom(user.id, null);
      setHosted(null);
    }
    setPeople(null);
    setPresenceError('');
    Keyboard.dismiss();
  }, [user.id, user.is_anonymous]);

  const handleRoomError = useCallback((error: unknown) => {
    if (error instanceof DemoRoomError && error.code === 'DEMO_ROOM_UNAVAILABLE') endRoom();
    return demoErrorMessage(error);
  }, [endRoom]);

  const queuePresence = useCallback((id: string, online: boolean) => {
    const request = requests.current.catch(() => {}).then(async () => {
      const controller = new AbortController();
      const deadline = setTimeout(() => controller.abort(), 4500);
      try {
        return await demoRpc('demo_presence', { target_room_id: id, online }, controller.signal);
      } finally {
        clearTimeout(deadline);
      }
    });
    requests.current = request.catch(() => {});
    return request;
  }, []);

  useEffect(() => {
    if (!roomId) return;
    let disposed = false;
    let active = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    let pending = false;
    let updateOnForeground = false;
    const tick = async () => {
      if (disposed || pending || !active || leaving.current) return;
      pending = true;
      try {
        const result = await queuePresence(roomId, true);
        if (!disposed && active && !updateOnForeground) {
          setPeople(result);
          setPresenceError('');
        }
      } catch (error) {
        if (!disposed && active && !updateOnForeground) {
          setPeople(null);
          setPresenceError(handleRoomError(error));
        }
      } finally {
        pending = false;
        if (updateOnForeground) {
          updateOnForeground = false;
          void tick();
        }
      }
    };
    void tick();
    const interval = setInterval(tick, user.is_anonymous ? guestRoomCheckMs : 10000);
    const app = AppState.addEventListener('change', (state) => {
      const foreground = state === 'active';
      if (foreground === active) return;
      active = foreground;
      if (foreground && pending) updateOnForeground = true;
      else if (foreground) void tick();
      else void queuePresence(roomId, false).catch(() => {});
    });
    return () => {
      disposed = true;
      app.remove();
      clearInterval(interval);
      void queuePresence(roomId, false).catch(() => {});
    };
  }, [roomId, handleRoomError, queuePresence, user.is_anonymous]);

  async function changeRoom(action: 'open' | 'close') {
    if (!canManage || busyRef.current || (action === 'close' && !hosted)) return false;
    busyRef.current = true;
    setBusy(true);
    setActionError('');
    try {
      if (action === 'close' && hosted) {
        await demoRpc('demo_close_room', { target_room_id: hosted.room_id });
        endRoom();
      } else {
        const room = await demoRpc('demo_open_room', {});
        rememberOrganizerRoom(user.id, room);
        setHosted(room);
      }
      return true;
    } catch (error) {
      setActionError(handleRoomError(error));
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const saveRoomProfile = async (name: string | null, about: string) => {
    if (!roomId) throw new DemoRoomError('DEMO_ROOM_UNAVAILABLE');
    const updated = await demoRpc('demo_set_room_profile', { target_room_id: roomId, profile_name: name, profile_about: about });
    setPeople((current) => current?.map((person) => person.user_id === user.id ? updated : person) ?? null);
    setGuest((current) => current ? { ...current, nickname: updated.display_name, about: updated.about } : current);
    return updated;
  };

  async function markOffline() {
    leaving.current = true;
    if (roomId) await queuePresence(roomId, false).catch(() => {});
  }

  return { roomId, hosted, canManage, guest, guestEnded, people, presenceError, actionError, busy,
    changeRoom, markOffline, saveRoomProfile, handleRoomError, clearGuestSession: clearGuestRoom,
    resumePresence: () => { leaving.current = false; } };
}

export type DemoRoomState = ReturnType<typeof useDemoRoom>;
