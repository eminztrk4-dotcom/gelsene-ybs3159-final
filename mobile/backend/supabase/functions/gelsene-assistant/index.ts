import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};
const respond = (status: number, data: object) => new Response(JSON.stringify(data), { status, headers });
type Message = { role: 'user' | 'model'; text: string };

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return respond(405, { error: 'METHOD' });
  try {
    const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return respond(401, { error: 'AUTH' });
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return respond(401, { error: 'AUTH' });

    const key = Deno.env.get('GEMINI_API_KEY');
    if (!key) return respond(503, { error: 'CONFIG' });
    const raw = await request.text();
    if (raw.length > 18000) return respond(400, { error: 'INPUT' });
    let messages: Message[];
    try { ({ messages } = JSON.parse(raw)); } catch { return respond(400, { error: 'INPUT' }); }
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 9 || messages.at(-1)?.role !== 'user' ||
      messages.some((m) => !m || !['user','model'].includes(m.role) || typeof m.text !== 'string' ||
        !m.text.trim() || m.text.length > 1500)) return respond(400, { error: 'INPUT' });
    const quota = await supabase.rpc('demo_take_assistant_quota', { actor: user.id });
    if (quota.error) return respond(503, { error: 'QUOTA_UNAVAILABLE' });
    if (!quota.data) return respond(429, { error: 'LIMIT' });

    let weather = '';
    if (/hava|yağmur|sıcaklık|weather/i.test(messages.at(-1)!.text)) {
      try {
        const forecast = await fetch('https://api.open-meteo.com/v1/forecast?latitude=40.35&longitude=27.97&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=Europe%2FIstanbul',
          { signal: AbortSignal.timeout(4500) });
        if (forecast.ok) weather = '\nBandırma için Open-Meteo verisi: ' + JSON.stringify(await forecast.json());
      } catch { /* Continue without live weather if the provider is unavailable. */ }
    }
    const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST', signal: AbortSignal.timeout(18000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'Gelsene Asistanısın. Genel sorulara anlaşılır Türkçe ve düz metinle cevap ver. Güncel fiyat, hava durumu veya etkinlik bilgisi uydurma. Hava verisini sadece Bandırma için kullan ve kaynağı Open-Meteo olarak belirt. Başka şehir veya veri yoksa bunu belirt.' + weather }] },
        contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { maxOutputTokens: 700 },
      }),
    });
    if (!result.ok) {
      if (result.status === 429) return respond(429, { error: 'LIMIT' });
      console.warn('Gemini response status', result.status);
      return respond(502, { error: 'UPSTREAM' });
    }
    const payload = await result.json();
    const reply = payload.candidates?.[0]?.content?.parts?.filter((part: { thought?: boolean }) => !part.thought)
      .map((part: { text?: string }) => part.text ?? '').join('').trim();
    return reply ? respond(200, { reply }) : respond(422, { error: 'EMPTY' });
  } catch {
    return respond(503, { error: 'UNAVAILABLE' });
  }
});
