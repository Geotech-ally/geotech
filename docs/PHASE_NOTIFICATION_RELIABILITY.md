# Phase 1 Implementation Report — Notification Reliability & Background Processing

## Objective
Upgrade the existing notification delivery records/idempotency/retry scheduling into
a production-grade asynchronous processing architecture with durable background
execution, atomic claiming, dead-lettering, observability, alerting and tests.

## 1. Audit of the existing implementation
- `delivery.ts`: `enqueueNotification` (idempotent upsert on `idempotency_key`),
  `sendNotification` and per-event senders; the worker existed but was not
  scheduled. Sender functions used to perform an inline first attempt.
- `index.ts`: post-storage notification enqueue is awaited, but enqueue failures
  are logged without changing the already-committed inquiry/message result.
- Workflows: `submit_inquiry`, `client_send`, `admin_send_reply`,
  `admin_update_inquiry_status`, `admin_set_conversation_status` all persist first,
  then `safeNotify(...)` the relevant sender.
- Migrations `0007` (table + idempotency + backoff), `0012` (reclaim index).
- Gap: no scheduler, no atomic DB-side claim, no dead-letter, no health/alerts,
  no provider idempotency.

## 2. Durable background execution (architecture choice)
Chosen: **Supabase Cron (`pg_cron` + `pg_net`) → `public-api` `process_notifications`
→ atomic Postgres claim/recover functions**. Request handlers only persist jobs;
provider delivery runs exclusively in the scheduled worker.

## 3. Atomic job claiming
- `claim_notification_deliveries(limit, lease)` (migration `0013`): single SQL
  statement, `FOR UPDATE SKIP LOCKED`, moves `pending|failed` due rows to
  `processing` and returns them — concurrent workers cannot claim the same job.
- `recover_notification_deliveries(lease)`: recovers expired processing rows with
  backoff and dead-letters exhausted jobs. Claims increment attempt count, so
  repeated worker termination cannot retry forever.

## 4. Retry & failure recovery
- Exponential backoff capped at one hour (`nextAttemptAt`), configurable
  `NOTIFICATION_MAX_ATTEMPTS`.
- Temporary failures (429/408/5xx/network) → `pending` with backoff; permanent
  (other 4xx) → immediate `dead_letter` (never retried indefinitely).
- Exhausted temporary failures → `dead_letter`.
- Provider calls have a 20-second timeout; timeout/network failures are temporary.
- Interrupted `processing` jobs recovered by lease reclaim.
- Provider idempotency: every send includes `Idempotency-Key: <delivery id>` so
  Resend suppresses duplicate external delivery on retry.

## 5. Delivery observability
`notification_deliveries` records id, `channel`, `status`, `attempt_count`,
`last_attempt_at`, `next_attempt_at`, `provider`/`provider_message_id`,
`failure_class`, redacted `last_error`, `sent_at`, `failed_at`. No credentials,
tokens or message bodies are stored/logged (errors redacted; templates omit content).

## 6. Operational alerts
`notification_delivery_health` view + worker `alerts` (logged as
`notification_worker_alerts`, returned in response) detect: `dead_letter_24h`,
`processing_stale`, `pending_stale`, `failed_exhausted`. Thresholds configurable.

## 7. Security
- Worker endpoint secret-gated (`x-worker-secret`, constant-time compare), fail-closed
  (503 unset / 401 mismatch); non-browser server-to-server only.
- Claim/recover functions `security definer`, execute granted to `service_role` only;
  tables/view/config revoked from `anon`/`authenticated`; RLS unchanged (service-role).
- Job payloads validated (`isValidRequest`); invalid → `dead_letter`, never sent.
- No secrets in code; worker secret stored in service-role-only `notification_worker_config`.

## 8. Files created and modified
Created:
- `supabase/migrations/0013_notification_worker_lifecycle.sql`
- `supabase/migrations/0014_notification_worker_schedule.sql`
- `supabase/functions/public-api/worker.ts` (new pure worker; `delivery.ts` re-exports)
- `src/lib/workerAuth.ts`, `src/services/workerAuth.test.ts`
- `src/services/notificationWorker.test.ts`

Modified:
- `supabase/functions/public-api/delivery.ts` (re-export worker; trimmed imports)
- `supabase/functions/public-api/index.ts` (worker action, lease/batch, alerts)
- `src/lib/notificationEmail.ts` (provider `Idempotency-Key`)
- `tsconfig.json` (`allowImportingTsExtensions`)
- `../../supabase/functions/public-api/README.md`, `PRODUCTION.md`, `PRODUCTION_READINESS_REPORT.md`

## 9. Migrations introduced
- `0012_notification_worker.sql`: `(status, updated_at)` index (additive).
- `0013_notification_worker_lifecycle.sql`: `channel`/`last_attempt_at`/`failure_class`
  columns, `dead_letter` status, due partial index, `claim_notification_deliveries`,
  `recover_notification_deliveries`, `notification_delivery_health` view (additive).
- `0014_notification_worker_schedule.sql`: `notification_worker_config` table,
  `run_notification_worker()`, conditional `pg_cron` schedule (no-op if extensions absent).
All non-destructive; no data reset; safe on a live database.

## 10. Tests executed and actual results
- `npx tsc -b` — PASS (exit 0).
- `npm test` (Vitest) — PASS, 17 files / 149 tests. Worker tests cover: successful
  delivery + idempotency key, temporary failure/backoff, permanent failure
  dead-letter, max-attempt enforcement, provider-not-configured retry, concurrent
  workers (single claim/send), duplicate prevention, terminated-worker recovery,
  invalid payload dead-letter, and operational alerts. `workerAuth` covers
  constant-time secret verification (unauthorized invocation fails closed).
- `npm run build` — PASS (tsc + vite build + prerender, exit 0).

## 11. Remaining limitations / outstanding work
- No live Supabase/Resend run here: migration `0013`/`0014` application, RLS,
  `pg_cron`/`pg_net` scheduling and real email delivery are not exercised in this
  environment. Operator must enable `pg_cron`+`pg_net` (or wire external cron),
  set `NOTIFICATION_WORKER_SECRET`, and insert `notification_worker_config`.
- Exactly-once is bounded by provider idempotency; a crash between provider accept
  and the `sent` update can still cause one duplicate, which the idempotency key
  is intended to suppress at the provider.
- Production domain/origins/provider config remain deployment-specific.
