import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { DemoRoomError, demoRpc, type RoomFeed } from './api';
import { requestId } from './requestId';
import { activeRoomActivities } from './roomActivityModel';

const emptyFeed: RoomFeed = { messages: [], activities: [] };
type FeedSnapshot = { roomId: string | null; feed: RoomFeed; pending: boolean; ready: boolean; error: string };
type ActivityDraft = { image: string; title: string; details: string; slots: number };

export function useRoomFeed(roomId: string | null, enabled: boolean, onError: (error: unknown) => string) {
  const [snapshot, setSnapshot] = useState<FeedSnapshot>({ roomId, feed: emptyFeed, pending: true, ready: false, error: '' });
  const [now, setNow] = useState(Date.now);
  const [action, setAction] = useState<{ key: string; roomId: string } | null>(null);
  const [actionError, setActionError] = useState<{ message: string; roomId: string } | null>(null);
  const pending = useRef<{ roomId: string } | null>(null);
  const retry = useRef(new Map<string, { fingerprint: string; id: string }>());
  const refresh = useRef<() => void>(() => {});
  const report = useRef(onError);
  const currentRoom = useRef(roomId);

  useEffect(() => { report.current = onError; }, [onError]);
  useEffect(() => {
    currentRoom.current = roomId;
    retry.current.clear();
    setSnapshot({ roomId, feed: emptyFeed, pending: true, ready: false, error: '' });
  }, [roomId]);

  useEffect(() => {
    if (!roomId || !enabled) return;
    const target = roomId;
    let disposed = false;
    let controller: AbortController | null = null;
    let unavailable = false;
    let queued = false;
    let foreground = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';

    async function load(force = false) {
      if (!foreground || disposed || (unavailable && !force)) return;
      if (controller) {
        queued ||= force;
        return;
      }
      controller = new AbortController();
      const signal = controller.signal;
      const timeout = setTimeout(() => controller?.abort(), 8500);
      try {
        const feed = await demoRpc('demo_room_feed', { target_room_id: target }, signal);
        if (disposed || signal.aborted) return;
        if (!Array.isArray(feed?.messages) || !Array.isArray(feed?.activities)) throw new Error('Invalid room feed');
        unavailable = false;
        setNow(Date.now());
        setSnapshot({ roomId: target, feed, pending: false, ready: true, error: '' });
      } catch (error) {
        if (disposed || !foreground) return;
        unavailable = error instanceof DemoRoomError && error.code === 'DEMO_FEATURE_UNAVAILABLE';
        const message = report.current(error);
        setSnapshot((current) => current.roomId === target ?
          { ...current, pending: false, ready: current.ready && !unavailable, error: message } : current);
      } finally {
        clearTimeout(timeout);
        controller = null;
        if (queued) {
          queued = false;
          void load(true);
        }
      }
    }

    refresh.current = () => { void load(true); };
    void load();
    const timer = setInterval(load, 5500);
    const app = AppState.addEventListener('change', (state) => {
      foreground = state === 'active';
      if (foreground) void load(true);
      else controller?.abort();
    });
    return () => {
      disposed = true;
      controller?.abort();
      clearInterval(timer);
      app.remove();
      refresh.current = () => {};
    };
  }, [roomId, enabled]);

  const view = snapshot.roomId === roomId ? snapshot : { roomId, feed: emptyFeed, pending: true, ready: false, error: '' };
  const activities = activeRoomActivities(view.feed.activities, now);
  const expiry = activities.reduce((first, activity) => Math.min(first, Date.parse(activity.expires_at)), Infinity);
  useEffect(() => {
    if (!Number.isFinite(expiry)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(1, expiry - Date.now()));
    return () => clearTimeout(timer);
  }, [expiry, now]);

  async function write(key: string, operation: (target: string, id: string) => Promise<unknown>, fingerprint?: string) {
    if (!roomId || !view.ready || pending.current?.roomId === roomId) return false;
    const target = roomId;
    const token = { roomId: target };
    pending.current = token;
    setAction({ key, roomId: target });
    setActionError(null);
    try {
      let id = '';
      if (fingerprint) {
        const previous = retry.current.get(key);
        id = previous?.fingerprint === fingerprint ? previous.id : requestId();
        retry.current.set(key, { fingerprint, id });
      }
      await operation(target, id);
      if (currentRoom.current !== target) return false;
      if (fingerprint) retry.current.delete(key);
      refresh.current();
      return true;
    } catch (error) {
      if (currentRoom.current !== target) return false;
      if (error instanceof DemoRoomError && error.code === 'DEMO_REQUEST_CONFLICT') retry.current.delete(key);
      setActionError({ roomId: target, message: report.current(error) });
      refresh.current();
      return false;
    } finally {
      if (pending.current === token) {
        pending.current = null;
        setAction(null);
      }
    }
  }

  const send = (body: string) => write('message', (target, id) => demoRpc('demo_send_room_message', {
    target_room_id: target, message_body: body, client_request_id: id,
  }), JSON.stringify(['message', body]));

  const publish = ({ title, details, slots, image }: ActivityDraft) => write('publish', (target, id) =>
    demoRpc('demo_create_room_activity', {
      target_room_id: target, activity_title: title, activity_cover: image, activity_details: details, slots_requested: slots, client_request_id: id,
    }), JSON.stringify(['publish', title, details, slots, image]));

  const join = (id: string) => write(id, (target) =>
    demoRpc('demo_join_room_activity', { target_room_id: target, target_activity_id: id }));

  const leave = (id: string) => write(`leave:${id}`, (target) =>
    demoRpc('demo_leave_room_activity', { target_room_id: target, target_activity_id: id }));

  const cancel = (id: string) => write(`cancel:${id}`, (target) =>
    demoRpc('demo_cancel_room_activity', { target_room_id: target, target_activity_id: id }));

  return { ...view, activities, now,
    action: action?.roomId === roomId ? action.key : null,
    actionError: actionError?.roomId === roomId ? actionError.message : '',
    refresh: () => refresh.current(), send, publish, join, leave, cancel };
}

export type RoomFeedState = ReturnType<typeof useRoomFeed>;
