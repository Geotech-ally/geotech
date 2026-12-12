-- Phase 1: durable notification lifecycle.
-- Adds: dead_letter status, observability columns, atomic claim/recover functions
-- (row-lock based, safe for concurrent workers), and a health view for alerting.
-- Additive and non-destructive; safe to apply on a live database.

-- 1) Observability columns.
alter table public.notification_deliveries
  add column if not exists channel text not null default 'email',
  add column if not exists last_attempt_at timestamptz,
  add column if not exists failure_class text,
  add column if not exists lease_expires_at timestamptz;

alter table public.notification_deliveries
  drop constraint if exists notification_deliveries_failure_class_check;
alter table public.notification_deliveries
  add constraint notification_deliveries_failure_class_check
  check (failure_class is null or failure_class in ('temporary', 'permanent'));

-- 2) Dead-letter status for exhausted/permanent failures.
alter table public.notification_deliveries
  drop constraint if exists notification_deliveries_status_check;
alter table public.notification_deliveries
  add constraint notification_deliveries_status_check
  check (status in ('pending', 'processing', 'sent', 'failed', 'skipped', 'dead_letter'));

-- Partial index to make the due-queue scan cheap (pending/failed only).
create index if not exists notification_deliveries_due_idx
  on public.notification_deliveries (next_attempt_at)
  where status in ('pending', 'failed');

-- 3) Atomic claim: single statement, row locks with SKIP LOCKED so concurrent
--    workers never claim the same job. Returns the claimed rows (now 'processing').
create or replace function public.claim_notification_deliveries(
  p_limit integer default 25,
  p_lease_seconds integer default 300
) returns setof public.notification_deliveries
language sql
security definer
set search_path = public, pg_temp
as $$
  with due as (
    select id
    from public.notification_deliveries
    where status in ('pending', 'failed')
      and next_attempt_at <= now()
    order by next_attempt_at asc
    limit greatest(1, least(coalesce(p_limit, 25), 100))
    for update skip locked
  ),
  claimed as (
    update public.notification_deliveries d
    set status = 'processing',
        attempt_count = d.attempt_count + 1,
        last_attempt_at = now(),
        lease_expires_at = now() + make_interval(secs => greatest(30, least(coalesce(p_lease_seconds, 300), 3600))),
        updated_at = now()
    where d.id in (select id from due)
    returning d.*
  )
  select * from claimed;
$$;

-- 4) Recover jobs abandoned by terminated workers (expired processing lease).
create or replace function public.recover_notification_deliveries(
  p_lease_seconds integer default 300
) returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  with expired as (
    select id, attempt_count, max_attempts
    from public.notification_deliveries
    where status = 'processing'
      and coalesce(lease_expires_at, updated_at + make_interval(secs => greatest(30, least(coalesce(p_lease_seconds, 300), 3600)))) < now()
    for update skip locked
  ), recovered as (
    update public.notification_deliveries d
    set status = case when d.attempt_count >= d.max_attempts then 'dead_letter' else 'pending' end,
        lease_expires_at = null,
        failure_class = 'temporary',
        last_error = 'Worker lease expired before delivery was recorded.',
        failed_at = case when d.attempt_count >= d.max_attempts then now() else d.failed_at end,
        next_attempt_at = case
          when d.attempt_count >= d.max_attempts then d.next_attempt_at
          else now() + make_interval(secs => least(3600, 30 * power(2, greatest(0, d.attempt_count - 1))::integer))
        end,
        updated_at = now()
    from expired e
    where d.id = e.id
    returning d.id
  )
  select count(*)::integer into v_count from recovered;
  return v_count;
end;
$$;

revoke all on function public.claim_notification_deliveries(integer, integer) from public, anon;
revoke all on function public.recover_notification_deliveries(integer) from public, anon;
grant execute on function public.claim_notification_deliveries(integer, integer) to service_role;
grant execute on function public.recover_notification_deliveries(integer) to service_role;

-- 5) Operational health view (service-role only) for alerting/metrics.
create or replace view public.notification_delivery_health as
select
  count(*) filter (where status = 'pending') as pending,
  count(*) filter (where status = 'processing') as processing,
  count(*) filter (where status = 'failed') as failed,
  count(*) filter (where status = 'dead_letter') as dead_letter,
  count(*) filter (where status = 'sent') as sent,
  count(*) filter (where status = 'pending' and next_attempt_at < now() - interval '1 hour') as pending_stale,
  count(*) filter (where status = 'processing' and updated_at < now() - interval '5 minutes') as processing_stale,
  count(*) filter (where status = 'failed' and attempt_count >= max_attempts) as failed_exhausted,
  count(*) filter (where status = 'dead_letter' and created_at > now() - interval '24 hours') as dead_letter_24h,
  coalesce(sum(attempt_count) filter (where last_attempt_at > now() - interval '24 hours'), 0) as retry_activity_24h,
  max(updated_at) as last_update
from public.notification_deliveries;

revoke all on public.notification_delivery_health from anon, authenticated;
