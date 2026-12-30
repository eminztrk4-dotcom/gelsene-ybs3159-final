import { venues } from './venues.ts';

type Photo = { name: string; widthPx: number; heightPx: number; authorAttributions?: { displayName: string; uri?: string }[] };
type Place = { displayName?: { text: string }; location?: { latitude: number; longitude: number }; photos?: Photo[] };
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Cache-Control': 'no-store',
};
const reply = (status: number, data: unknown = null) => Response.json(data, { status, headers });
const normalize = (name: string) => name.toLowerCase().normalize('NFD').replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');
const limits = new Map<string, number>();
setInterval(() => limits.clear(), 60000);

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply(405);
  const key = Deno.env.get('GOOGLE_PLACES_API_KEY');
  if (!key) return reply(503);
  const auth = req.headers.get('authorization');
  if (!auth) return reply(401);
  const body = await req.json().catch(() => null);
  const venue = venues.find(v => v.coords === body?.coords);
  if (!venue) return reply(400);
  try {
    const user = await fetch(Deno.env.get('SUPABASE_URL') + '/auth/v1/user', {
      headers: { authorization: auth, apikey: Deno.env.get('SUPABASE_ANON_KEY')! },
    });
    if (!user.ok) return reply(401);
    const { id } = await user.json();
    if (!id) return reply(401);
    const count = limits.get(id) ?? 0;
    if (count >= 75) return reply(429);
    limits.set(id, count + 1);
    const [latitude, longitude] = venue.coords.split(',').map(Number);
    const base = 'https://places.googleapis.com/v1/';
    const search = await fetch(base + 'places:searchText', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.displayName,places.location,places.photos' },
      body: JSON.stringify({ textQuery: venue.name + ', ' + venue.address + ', Bandırma, Türkiye',
        languageCode: 'tr', maxResultCount: 3, locationBias: { circle: { center: { latitude, longitude }, radius: 100 } } }),
    });
    if (!search.ok) return reply(502);
    const { places = [] }: { places?: Place[] } = await search.json();
    const matches = places.filter(p => p.location && normalize(p.displayName?.text ?? '') === normalize(venue.name) &&
      Math.hypot((p.location.latitude - latitude) * 111320, (p.location.longitude - longitude) * 85000) < 85);
    const photo = matches.length === 1 && matches[0].photos?.filter(p => p.widthPx >= 720 && p.heightPx >= 480)
      .sort((a,b) => Math.min(b.widthPx, 1600) - Math.min(a.widthPx, 1600))[0];
    if (!photo) return reply(404);
    const width = body.detail === true ? 1600 : 512;
    const media = await fetch(base + photo.name + '/media?skipHttpRedirect=true&maxWidthPx=' + width,
      { headers: { 'X-Goog-Api-Key': key }, signal: AbortSignal.timeout(8000) });
    if (!media.ok) return reply(502);
    const { photoUri } = await media.json();
    if (!photoUri?.startsWith('https://')) return reply(502);
    return reply(200, { uri: photoUri, authors: photo.authorAttributions ?? [] });
  } catch {
    return reply(502);
  }
});
