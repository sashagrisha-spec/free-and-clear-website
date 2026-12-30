-- Daily English Ritual: one email to every buyer on Friday, January 1, 2027, 09:00 Israel time.
-- Run once in Supabase, AFTER the site code is live. Adds only, deletes nothing.
begin;

alter table public.ritual_buyers
  add column if not exists first_day_claimed_at timestamptz,
  add column if not exists first_day_sent_at    timestamptz,
  add column if not exists first_day_attempts   int not null default 0;

-- Hands out one buyer at a time and marks them in the same step, so nobody is emailed twice.
-- Who: a real buyer who paid before 09:00 that day. Two purchases under one address = one email.
create or replace function public.ritual_claim_first_day(p_now timestamptz default now())
returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare
  b public.ritual_buyers;
  v_start constant timestamptz := '2027-01-01 09:00+02';
begin
  if p_now < v_start or p_now >= v_start + interval '3 hours' then return null; end if;
  -- Two runs at the same moment wait for each other.
  perform pg_catalog.pg_advisory_xact_lock(20270102);

  select * into b from public.ritual_buyers r
  where r.status = 'paid' and not r.is_test and r.paid_at < v_start
    and r.first_day_claimed_at is null and r.first_day_attempts < 3
    and not exists (
      select 1 from public.ritual_buyers o
      where lower(o.email) = lower(r.email) and o.first_day_claimed_at is not null)
  order by r.first_day_attempts, r.paid_at desc, r.id limit 1;
  if not found then return null; end if;

  update public.ritual_buyers
  set first_day_claimed_at = p_now, first_day_attempts = first_day_attempts + 1
  where id = b.id;
  return jsonb_build_object('order', b.id, 'name', b.name, 'email', b.email, 'token', b.token);
end $$;

-- Sent: remember it. Not sent: free the place, up to 3 tries.
create or replace function public.ritual_first_day_result(p_order uuid, p_sent boolean)
returns void
language sql security definer set search_path to ''
as $$
  update public.ritual_buyers
  set first_day_sent_at    = case when p_sent then now() end,
      first_day_claimed_at = case when p_sent then first_day_claimed_at end
  where id = p_order and first_day_sent_at is null
$$;

revoke all on function public.ritual_claim_first_day(timestamptz) from public, anon, authenticated;
revoke all on function public.ritual_first_day_result(uuid, boolean) from public, anon, authenticated;
grant execute on function public.ritual_claim_first_day(timestamptz) to service_role;
grant execute on function public.ritual_first_day_result(uuid, boolean) to service_role;

commit;

-- Every 2 minutes from 09:00 to 11:58 Israel time (07:00-09:58 UTC) on January 1.
-- Uses the key that is already saved in the vault for the meeting reminders.
select cron.schedule(
  'ritual-first-day',
  '*/2 7-9 1 1 *',
  $job$
  select net.http_get(
    url := 'https://www.freeandclearenglish.com/api/ritual-first-day',
    headers := jsonb_build_object('Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'meet_cron_secret')),
    timeout_milliseconds := 60000
  );
  $job$
);
