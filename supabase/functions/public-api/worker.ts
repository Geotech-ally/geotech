// Durable notification queue worker (Phase 1). Pure module: no Deno/edge-only
// imports so it is unit-testable under Vitest. The edge entrypoint (delivery.ts)
// re-exports these functions and supplies the service-role Supabase client.
//
// Architecture: Supabase Cron (pg_cron + pg_net) -> public-api
// 'process_notifications' action -> this worker. Jobs are persisted before
// processing; claiming/recovery run as atomic Postgres functions
// (claim_notification_deliveries / recover_notification_deliveries) so concurrent
// workers never claim the same job and abandoned jobs are recovered.
import {
  createResendProvider,
  isValidEmail,
  nextAttemptAt,
  redactError,
  type NotificationConfig,
  type NotificationRequest,
} from './notifications.ts'

// Structural type for the subset of the Supabase client the worker uses.
export type NotificationDb = { from: (table: string) => any; rpc: (fn: string, args?: unknown) => any }

export type NotificationWorkerSummary = {
  ok: boolean
  processed: number
  reclaimed: number
  skipped: number
  deadLettered: number
  health?: Record<string, unknown>
  alerts?: string[]
  error?: unknown
}

export type WorkerThresholds = {
  pendingStale?: number
  processingStale?: number
  deadLetter?: number
  failedExhausted?: number
}

const DEFAULT_THRESHOLDS: Required<WorkerThresholds> = {
  pendingStale: 10,
  processingStale: 0,
  deadLetter: 0,
  failedExhausted: 0,
}

function requestFromRow(row: any): NotificationRequest {
  return {
    eventType: row.event_type,
    eventKey: row.event_key,
    recipient: row.recipient,
    recipientRole: row.recipient_role,
    subject: row.subject ?? '',
    html: (row.payload?.html as string) || '',
    text: (row.payload?.text as string) || '',
    payload: row.payload ?? {},
  }
}

function isValidRequest(req: NotificationRequest) {
  return !!req.subject && !!req.html && !!req.text && isValidEmail(req.recipient)
}

// Send a delivery that has ALREADY been claimed (status = 'processing'). Updates
// the row with the outcome, classifying permanent vs temporary failures and
// dead-lettering exhausted/permanent jobs. Never throws.
async function deliverClaimed(db: NotificationDb, rec: any, request: NotificationRequest, config: NotificationConfig) {
  const provider = createResendProvider(fetch)
  const now = new Date()
  const nowIso = now.toISOString()
  // Claiming increments attempt_count in PostgreSQL, so a worker crash also
  // consumes an attempt and cannot loop forever through expired leases.
  const attemptCount = Math.max(1, Number(rec.attempt_count ?? 1))
  const maxAttempts = Number(rec.max_attempts ?? 5)
  const base = { attempt_count: attemptCount, last_attempt_at: nowIso, lease_expires_at: null, updated_at: nowIso }

  if (!config.providerApiKey || !config.fromAddress) {
    // Configuration is not a permanent delivery failure; retry until max then
    // dead-letter so a later config fix can still be observed.
    const exhausted = attemptCount >= maxAttempts
    await db.from('notification_deliveries').update({
      ...base,
      status: exhausted ? 'dead_letter' : 'pending',
      failure_class: 'temporary',
      last_error: 'Email provider is not configured.',
      next_attempt_at: exhausted ? rec.next_attempt_at : nextAttemptAt(now, attemptCount),
      failed_at: exhausted ? nowIso : rec.failed_at,
    }).eq('id', rec.id)
    return { delivered: false, skipped: false, reason: exhausted ? 'dead_letter' : 'not_configured' }
  }

  const result = await provider.send({
    recipient: request.recipient,
    subject: request.subject,
    html: request.html,
    text: request.text,
    idempotencyKey: rec.id,
  }, config)
  const providerName = result.provider

  if (result.ok) {
    await db.from('notification_deliveries').update({
      ...base,
      status: 'sent',
      provider: providerName,
      provider_message_id: result.id,
      failure_class: null,
      last_error: null,
      sent_at: nowIso,
      next_attempt_at: nowIso,
    }).eq('id', rec.id)
    return { delivered: true, skipped: false, reason: 'sent' }
  }

  // Permanent (non-transient) failures are dead-lettered immediately; temporary
  // failures retry with backoff until max attempts, then dead-letter.
  const exhausted = !result.transient || attemptCount >= maxAttempts
  await db.from('notification_deliveries').update({
    ...base,
    status: exhausted ? 'dead_letter' : 'pending',
    provider: providerName,
    failure_class: result.transient ? 'temporary' : 'permanent',
    last_error: redactError(result.error),
    next_attempt_at: exhausted ? rec.next_attempt_at : nextAttemptAt(now, attemptCount),
    failed_at: exhausted ? nowIso : rec.failed_at,
  }).eq('id', rec.id)
  if (exhausted) return { delivered: false, skipped: false, reason: 'dead_letter' }
  return { delivered: false, skipped: false, reason: result.transient ? 'retry_scheduled' : 'failed' }
}

async function getHealth(db: NotificationDb): Promise<Record<string, unknown> | undefined> {
  const res = await db.from('notification_delivery_health').select('*').maybeSingle()
  if (res.error || !res.data) return undefined
  return res.data as Record<string, unknown>
}

function buildAlerts(health: Record<string, unknown> | undefined, t: Required<WorkerThresholds>): string[] {
  if (!health) return []
  const alerts: string[] = []
  const n = (v: unknown) => (typeof v === 'number' ? v : 0)
  if (n(health.dead_letter_24h) > t.deadLetter) alerts.push(`dead_letter_24h=${n(health.dead_letter_24h)}`)
  if (n(health.processing_stale) > t.processingStale) alerts.push(`processing_stale=${n(health.processing_stale)}`)
  if (n(health.pending_stale) > t.pendingStale) alerts.push(`pending_stale=${n(health.pending_stale)}`)
  if (n(health.failed_exhausted) > t.failedExhausted) alerts.push(`failed_exhausted=${n(health.failed_exhausted)}`)
  return alerts
}

export async function processPendingNotifications(
  db: NotificationDb,
  config: NotificationConfig,
  limit = 25,
  leaseSeconds = 300,
  thresholds: WorkerThresholds = {},
): Promise<NotificationWorkerSummary> {
  const t = { ...DEFAULT_THRESHOLDS, ...thresholds }

  // 1) Recover jobs abandoned by terminated workers (expired lease).
  const recovered = await db.rpc('recover_notification_deliveries', { p_lease_seconds: leaseSeconds })
  if (recovered.error) return { ok: false, processed: 0, reclaimed: 0, skipped: 0, deadLettered: 0, error: recovered.error }
  const reclaimed = Number(recovered.data ?? 0)

  // 2) Atomically claim a batch of due jobs (SKIP LOCKED prevents races).
  const claimed = await db.rpc('claim_notification_deliveries', { p_limit: limit, p_lease_seconds: leaseSeconds })
  if (claimed.error) return { ok: false, processed: 0, reclaimed, skipped: 0, deadLettered: 0, error: claimed.error }
  const rows = (claimed.data ?? []) as any[]

  let processed = 0
  let skipped = 0
  let deadLettered = 0
  for (const row of rows) {
    const req = requestFromRow(row)
    if (!isValidRequest(req)) {
      await db.from('notification_deliveries').update({
        status: 'dead_letter', failure_class: 'permanent', last_error: 'Invalid notification payload.',
        lease_expires_at: null, updated_at: new Date().toISOString(), failed_at: new Date().toISOString(),
      }).eq('id', row.id)
      deadLettered++
      continue
    }
    const result = await deliverClaimed(db, row, req, config)
    if (result.skipped) skipped++
    else processed++
    if (result.reason === 'dead_letter') deadLettered++
  }

  const health = await getHealth(db)
  const alerts = buildAlerts(health, t)
  return { ok: true, processed, reclaimed, skipped, deadLettered, health, alerts }
}
