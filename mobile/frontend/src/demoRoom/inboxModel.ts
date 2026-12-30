import type { RoomMessage } from './api';

export type InboxSummary = {
  latest: RoomMessage | null;
  lastIncomingId: number;
  unread: number;
};

export function mergeInboxPage(
  previous: InboxSummary | undefined,
  messages: readonly RoomMessage[],
  userId: string,
  reading: boolean,
  startedAt: number,
) {
  const current = previous ?? { latest: null, lastIncomingId: 0, unread: 0 };
  let latest = current.latest;
  let lastIncomingId = current.lastIncomingId;
  const newIncoming = new Map<number, RoomMessage>();

  for (const message of messages) {
    if (!latest || message.id > latest.id) latest = message;
    if (message.sender_id === userId || message.id <= current.lastIncomingId) continue;
    newIncoming.set(message.id, message);
    lastIncomingId = Math.max(lastIncomingId, message.id);
  }

  return {
    summary: { latest, lastIncomingId, unread: reading ? 0 : current.unread + newIncoming.size },
    shouldSound: Array.from(newIncoming.values()).some((message) =>
      previous !== undefined || Date.parse(message.sent_at) >= startedAt),
  };
}

export function mergeInboxSummary(
  previous: InboxSummary | undefined,
  latestMessage: RoomMessage | null,
  incoming: readonly { id: number; sent_at: string }[],
  reading: boolean,
  startedAt: number,
) {
  const current = previous ?? { latest: null, lastIncomingId: 0, unread: 0 };
  let latest = current.latest;
  if (latestMessage && (!latest || latestMessage.id > latest.id)) latest = latestMessage;
  let lastIncomingId = current.lastIncomingId;
  const newIncoming = new Map<number, { id: number; sent_at: string }>();

  for (const message of incoming) {
    if (message.id <= current.lastIncomingId) continue;
    newIncoming.set(message.id, message);
    lastIncomingId = Math.max(lastIncomingId, message.id);
  }

  return {
    summary: { latest, lastIncomingId, unread: reading ? 0 : current.unread + newIncoming.size },
    shouldSound: !reading && Array.from(newIncoming.values()).some((message) =>
      previous !== undefined || Date.parse(message.sent_at) >= startedAt),
  };
}
