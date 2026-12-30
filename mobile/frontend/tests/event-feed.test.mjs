import assert from 'node:assert/strict';
import test from 'node:test';
import { activeRoomActivities } from '../src/demoRoom/roomActivityModel.ts';

test('Live activities exclude expired entries and put newest publications first without mutating the feed', () => {
  const now = Date.parse('2026-12-21T10:00:00Z');
  const item = (id, published, expires) => ({ id, published_at: published, expires_at: expires });
  const old = item('old', '2026-12-21T09:00:00Z', '2026-12-21T11:00:00Z');
  const recent = item('new', '2026-12-21T09:30:00Z', '2026-12-21T11:00:00Z');
  const expired = item('expired', '2026-12-21T09:45:00Z', '2026-12-21T10:00:00Z');
  const feed = [old, expired, recent];
  assert.deepEqual(activeRoomActivities(feed, now).map(item => item.id), ['new', 'old']);
  assert.deepEqual(feed.map(item => item.id), ['old', 'expired', 'new']);
});
