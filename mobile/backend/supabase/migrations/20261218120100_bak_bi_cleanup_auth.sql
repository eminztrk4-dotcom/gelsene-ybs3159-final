create extension if not exists supabase_vault with schema vault;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'bak_bi_cleanup_token') then
    perform vault.create_secret(
      gen_random_uuid()::text || gen_random_uuid()::text,
      'bak_bi_cleanup_token',
      'Authorizes the scheduled Bak bi Storage cleanup'
    );
  end if;
end;
$$;

create function public.demo_bak_bi_cleanup_authorized(presented text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'bak_bi_cleanup_token' and decrypted_secret = presented
  );
$$;

revoke all on function public.demo_bak_bi_cleanup_authorized(text) from public, anon, authenticated;
grant execute on function public.demo_bak_bi_cleanup_authorized(text) to service_role;
