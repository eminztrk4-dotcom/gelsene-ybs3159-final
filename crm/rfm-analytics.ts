import type { CampaignEvent, Engagement, EngagementType, FilterState, User } from './models.ts';

/** Points indicate interaction depth only; they are not purchases, spend, or revenue. */
export const ENGAGEMENT_WEIGHTS: Partial<Record<EngagementType, number>> = {
  event_click: 1,
  save: 2,
  campaign_open: 1,
  follow: 2,
  interest: 3,
  join_request: 4,
  contact_request: 4,
  attendance_confirmed: 8,
};

/** CampaignEvent has no status field; only events in the recorded workspace snapshot are considered. */
export const CAMPAIGN_EVENT_WEIGHTS: Record<string, number> = {
  open: 1,
  click: 1,
  save: 2,
  redeem: 4,
};

export const RFM_SEGMENTS = [
  { id: 'champions', name: 'Şampiyonlar', criteria: 'R ≥ 4 · F ≥ 4 · M ≥ 4', description: 'Yakın zamanda tekrar eden, güçlü etkileşim gösteren kullanıcılar.', next: 'İlgilendikleri içeriklere benzer yeni etkinlikleri veya kampanyaları ürün içinde öncelikli gösterin.' },
  { id: 'loyal', name: 'Sadık kullanıcılar', criteria: 'R ≥ 3 · F ≥ 3 · M ≥ 3', description: 'Son 30 günde düzenli ve çeşitli etkileşim gösteren kullanıcılar.', next: 'İlgi duydukları içeriklere uygun yeni içeriklerle ilişkiyi sürdürün.' },
  { id: 'potential', name: 'Potansiyel sadıklar', criteria: 'R ≥ 3 · F ≥ 2', description: 'Yakın zamanda birden fazla anlamlı etkileşimde bulunan kullanıcılar.', next: 'Son ilgi gösterdikleri içeriğe yakın bir sonraki etkinliği görünür kılın.' },
  { id: 'new', name: 'Yeni kullanıcılar', criteria: 'Kayıt ≤ 30 gün · düşük etkileşim', description: 'Yakın zamanda kaydolmuş ve henüz az etkileşim biriktirmiş kullanıcılar.', next: 'İlk anlamlı etkileşim için ilgili etkinliği veya topluluğu uygulama içinde öne çıkarın.' },
  { id: 'recovery', name: 'Geri kazanım fırsatı', criteria: 'R ≤ 2 · F ≥ 2', description: 'Daha önce tekrar etkileşim kurmuş, ancak 30 günden uzun süredir dönmemiş kullanıcılar.', next: 'İçerik uyumunu gözden geçirin. Temas gerekiyorsa önce geçerli kanal iznini denetleyin; bu analiz mesaj göndermez.' },
  { id: 'dormant', name: 'Uzun süredir geri dönmeyenler', criteria: 'R = 1 · F < 2', description: '61 gün veya daha uzun süredir anlamlı etkileşimi olmayan kullanıcılar.', next: 'İzinli kanal denetimi olmadan doğrudan temas kurmayın; önce içerik uygunluğunu değerlendirin.' },
  { id: 'light', name: 'İlgi bekleyenler', criteria: 'Diğer güncel etkileşim profilleri', description: 'Yakın zamanda etkileşim kurmuş, ancak henüz düzenli kullanım göstermemiş kullanıcılar.', next: 'İlgilendikleri konuya uygun yeni içerikleri uygulama içinde keşfetmelerini kolaylaştırın.' },
] as const;

export type RfmSegmentId = typeof RFM_SEGMENTS[number]['id'];
export interface RfmRow {
  user: User;
  lastAt: string;
  recencyDays: number;
  r: number;
  frequency: number;
  f: number;
  weightedPoints: number;
  m: number;
  segmentId: RfmSegmentId;
}

const dateNumber = (value: string): number => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return Date.UTC(year!, month! - 1, day!);
};

export function recencyScore(days: number): number {
  return days <= 7 ? 5 : days <= 14 ? 4 : days <= 30 ? 3 : days <= 60 ? 2 : 1;
}

export function frequencyScore(count: number): number {
  return count >= 20 ? 5 : count >= 10 ? 4 : count >= 5 ? 3 : count >= 2 ? 2 : count >= 1 ? 1 : 0;
}

export function engagementScore(points: number): number {
  return points >= 40 ? 5 : points >= 20 ? 4 : points >= 10 ? 3 : points >= 5 ? 2 : points >= 1 ? 1 : 0;
}

function classify(r: number, f: number, m: number, ageDays: number): RfmSegmentId {
  if (r >= 4 && f >= 4 && m >= 4) return 'champions';
  if (r >= 3 && f >= 3 && m >= 3) return 'loyal';
  if (r >= 3 && f >= 2) return 'potential';
  if (ageDays <= 30 && f <= 1) return 'new';
  if (r <= 2 && f >= 2) return 'recovery';
  if (r === 1) return 'dormant';
  return 'light';
}

export function calculateRfm(
  users: User[],
  engagements: Engagement[],
  campaignEvents: CampaignEvent[],
  filters: FilterState,
  onActivity?: (timestamp: string, event: Engagement | CampaignEvent) => void,
): RfmRow[] {
  const userById = new Map(users.map(user => [user.id, user]));
  const activity = new Map<number, { lastAt: string; frequency: number; points: number }>();
  const from = dateNumber(filters.from);
  const to = dateNumber(filters.to);
  const acceptsChannel = (channel: string) => filters.channel === 'all' || channel === filters.channel;

  const add = (userId: number, at: string, channel: string, weight: number, event: Engagement | CampaignEvent) => {
    const user = userById.get(userId);
    if (!user || !acceptsChannel(channel)) return;
    const date = dateNumber(at);
    if (date > to) return;
    const current = activity.get(userId) || { lastAt: '', frequency: 0, points: 0 };
    if (at > current.lastAt) current.lastAt = at;
    if (date >= from) {
      current.frequency++;
      onActivity?.(at, event);
      current.points += weight;
    }
    activity.set(userId, current);
  };

  for (const event of engagements) {
    if (event.status !== 'valid' || !userById.has(event.userId)) continue;
    const weight = ENGAGEMENT_WEIGHTS[event.type];
    if (weight === undefined) continue;
    if (filters.channel !== 'all' && event.channel !== filters.channel) continue;
    if (event.at.slice(0, 10) > filters.to) continue;
    add(event.userId, event.at, event.channel, weight, event);
  }
  for (const event of campaignEvents) {
    const weight = CAMPAIGN_EVENT_WEIGHTS[event.type];
    if (weight === undefined || !userById.has(event.userId)) continue;
    if (filters.channel !== 'all' && event.channel !== filters.channel) continue;
    if (event.at.slice(0, 10) > filters.to) continue;
    add(event.userId, event.at, event.channel, weight, event);
  }

  // RFM frequency is measured inside the selected window. Users without an
  // eligible interaction in that window are outside this analysis cohort.
  return [...activity.entries()].filter(([, value]) => value.frequency > 0).map(([userId, value]) => {
    const user = userById.get(userId)!;
    const recencyDays = Math.max(0, Math.floor((to - dateNumber(value.lastAt)) / 86_400_000));
    const ageDays = Math.max(0, Math.floor((to - dateNumber(user.registeredAt)) / 86_400_000));
    const r = recencyScore(recencyDays);
    const f = frequencyScore(value.frequency);
    const m = engagementScore(value.points);
    return {
      user,
      lastAt: value.lastAt,
      recencyDays,
      r,
      frequency: value.frequency,
      f,
      weightedPoints: value.points,
      m,
      segmentId: classify(r, f, m, ageDays),
    };
  });
}
