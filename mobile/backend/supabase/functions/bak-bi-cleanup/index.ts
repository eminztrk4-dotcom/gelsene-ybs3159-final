import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

async function cleanBucket(
  supabase: ReturnType<typeof createClient>,
  rpcName: 'demo_bak_bi_expired_paths' | 'demo_business_stories_expired_paths',
  bucket: 'bak-bi' | 'business-stories',
) {
  for (let batch = 0; batch < 10; batch++) {
    const { data, error } = await supabase.rpc(rpcName);
    if (error) return new Response('Expiration lookup failed', { status: 500 });
    const paths = (data as { path: string }[]).map(({ path }) => path);
    if (paths.length === 0) break;
    const result = await supabase.storage.from(bucket).remove(paths);
    if (result.error) return new Response('Storage cleanup failed', { status: 500 });
  }
  return null;
}

Deno.serve(async (request) => {
  const presented = request.headers.get('Authorization')?.match(/^Bearer ([0-9a-f-]{72})$/)?.[1];
  if (request.method !== 'POST' || !presented) {
    return new Response(null, { status: 401 });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const authorization = await supabase.rpc('demo_bak_bi_cleanup_authorized', { presented });
  if (authorization.error) return new Response('Authorization check failed', { status: 500 });
  if (authorization.data !== true) return new Response(null, { status: 401 });

  const bakBiError = await cleanBucket(supabase, 'demo_bak_bi_expired_paths', 'bak-bi');
  if (bakBiError) return bakBiError;
  const storiesError = await cleanBucket(supabase, 'demo_business_stories_expired_paths', 'business-stories');
  if (storiesError) return storiesError;
  return new Response(null, { status: 204 });
});
