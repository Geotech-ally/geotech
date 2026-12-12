# Production readiness

## Environment variables
- VITE_SUPABASE_URL (public, required, frontend)
- VITE_SUPABASE_ANON_KEY (public, required, frontend)
- VITE_SITE_URL (public, required, frontend)
- VITE_WHATSAPP_NUMBER (public, optional, frontend)
Supabase function secrets (privileged): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, PUBLIC_API_ALLOWED_ORIGINS, RESEND_API_KEY/EMAIL_PROVIDER_API_KEY, EMAIL_FROM, ADMIN_NOTIFICATION_EMAIL, PUBLIC_SITE_URL/SITE_URL, NOTIFICATION_MAX_ATTEMPTS, NOTIFICATION_WORKER_SECRET, NOTIFICATION_WORKER_BATCH, NOTIFICATION_WORKER_LEASE, TRUST_*.

## Notification retry worker (durable queue)
- Architecture: Supabase Cron (`pg_cron` + `pg_net`) -> `public-api` action `process_notifications` -> atomic Postgres functions. One coherent queue; no overlapping systems.
- `process_notifications` recovers expired `processing` leases (`recover_notification_deliveries`), atomically claims a due batch with `FOR UPDATE SKIP LOCKED` (`claim_notification_deliveries`), sends via Resend with an `Idempotency-Key`, and dead-letters permanent/exhausted jobs. Gated by `NOTIFICATION_WORKER_SECRET` (fail-closed: 503 if unset, 401 on mismatch); invoke server-to-server with `x-worker-secret: <secret>` and `Content-Type: application/json`.
- Scheduling (pick one):
  - Migrations `0013`+`0014`: if `pg_cron` and `pg_net` are enabled, `0014` schedules `run_notification_worker()` every minute. Configure it by inserting the function URL and secret into `public.notification_worker_config` (service-role only): `insert into notification_worker_config (function_url, worker_secret) values ('https://<ref>.functions.supabase.co/public-api', '<secret>');`
  - External: Vercel/Netlify scheduled function or GitHub Actions cron `curl` the endpoint.
- Secrets: `NOTIFICATION_WORKER_SECRET` (enable), `NOTIFICATION_WORKER_BATCH` (default 25, max 100), `NOTIFICATION_WORKER_LEASE` (default 300s).
- Migrations: `0012` (reclaim index), `0013` (dead_letter status, `channel`/`last_attempt_at`/`failure_class` columns, claim/recover functions, `notification_delivery_health` view), `0014` (conditional pg_cron schedule + config table). All additive/non-destructive.
- Monitoring/alerts: the worker returns and logs `notification_worker_alerts` when `notification_delivery_health` shows `dead_letter_24h`, `processing_stale`, `pending_stale`, or `failed_exhausted` above thresholds. Review dead-letter rows (`status = 'dead_letter'`) and the health view in Supabase logs / a scheduled metric export.

## Deployment
- Build: npm run build (tsc -b && vite build && prerender)
- Output: dist
- Vercel/Netlify configs already present with SPA rewrite and security headers.

## Pre-deploy checks
- npm ci, tsc -b, npm run test, npm run build
- supabase db push to staging/test project
- verify RLS and edge function deployment

## Rollback
- Revert deployment in Vercel/Netlify; restore DB from backup; re-run migrations.

## Monitoring
- Configure uptime checks, Supabase logs, edge function logs, notification delivery table review.
