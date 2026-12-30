import { useEffect, useState } from 'react';
import { photos, type Listing } from '../demo';
import { eventCoverSource } from '../PosterPicker';
import { demoRpc, type RoomActivity } from './api';

export function useActivityListings(roomId: string | null, activities: RoomActivity[]): Listing[] {
  const [covers, setCovers] = useState<{ roomId: string; values: Record<string, string> } | null>(null);
  const ids = activities.map(activity => activity.id).sort().join(',');
  useEffect(() => {
    if (!roomId) return;
    let active = true;
    for (const id of ids.split(',').filter(Boolean)) {
      if (covers?.roomId === roomId && covers.values[id]) continue;
      void demoRpc('demo_activity_cover', { target_room_id: roomId, target_activity_id: id })
        .then(image => {
          if (active && image) setCovers(current => ({ roomId,
            values: { ...(current?.roomId === roomId ? current.values : {}), [id]: image } }));
        }).catch(() => {});
    }
    return () => { active = false; };
  }, [roomId, ids]);
  return activities.map(activity => ({
    id: activity.id, category: 'Etkinlik', title: activity.title,
    meta: activity.organizer_name + ' · ' + activity.details, tag: 'Etkinlik',
    image: (covers?.roomId === roomId && eventCoverSource(covers.values[activity.id] ?? '')) || photos.event,
  }));
}
