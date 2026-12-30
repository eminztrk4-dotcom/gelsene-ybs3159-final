import type { RoomActivity } from './api';

export function activeRoomActivities(activities: RoomActivity[], now: number) {
  return activities.filter((activity) => Date.parse(activity.expires_at) > now)
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
}

export function isValidSlotCount(value: string) {
  return /^[0-9]{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100;
}

export function roomActivityStatus(activity: RoomActivity, userId: string) {
  if (activity.organizer_id === userId) return 'Düzenleyen sensin';
  if (activity.joined_by_me) return 'Katıldın';
  return activity.joined_count >= activity.slots_requested ? 'Kontenjan dolu' : '';
}
