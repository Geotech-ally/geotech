-- Notification reliability: support the durable queue worker.
-- The worker (public-api 'process_notifications' action) drains due deliveries
-- and reclaims rows stuck in 'processing' after a crashed invocation. This
-- index backs the stale-processing reclaim scan (status + updated_at).
-- Non-destructive: additive index only, safe to apply on a live database.

create index if not exists notification_deliveries_status_updated_idx
  on public.notification_deliveries (status, updated_at);