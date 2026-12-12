-- Phase 1: scheduled background execution.
-- Invokes the public-api 'process_notifications' action on a fixed cadence using
-- pg_cron + pg_net. Scheduling is conditional: if either extension is absent the
-- migration is a safe no-op and the operator must wire an external scheduler
-- (see docs/PRODUCTION.md). No secrets are hardcoded; the function URL and worker
-- secret are stored in a service-role-only config table.

create table if not exists public.notification_worker_config (
  id boolean primary key default true check (id),
  function_url text not null,
  worker_secret text not null,
  updated_at timestamptz not null default now()
);

alter table public.notification_worker_config enable row level security;
revoke all on table public.notification_worker_config from anon, authenticated;

create or replace function public.run_notification_worker()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_url text;
  v_secret text;
begin
  select function_url, worker_secret into v_url, v_secret
  from public.notification_worker_config where id = true;
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    v_url,
    '{"action":"process_notifications"}'::jsonb,
    '{}'::jsonb,
    jsonb_build_object('x-worker-secret', v_secret, 'Content-Type', 'application/json'),
    10000
  );
end;
$$;

revoke all on function public.run_notification_worker() from public, anon;
grant execute on function public.run_notification_worker() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_extension where extname = 'pg_net') then
    if not exists (select 1 from cron.job where jobname = 'notification-worker') then
      perform cron.schedule('notification-worker', '* * * * *', 'select public.run_notification_worker();');
    end if;
  end if;
end;
$$;