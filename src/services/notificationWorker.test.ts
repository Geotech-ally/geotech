import { afterEach, describe, expect, it, vi } from 'vitest'
import { processPendingNotifications } from '../../supabase/functions/public-api/worker'

// In-memory stand-in for the Supabase client subset the worker uses:
// the query builder chains plus the two atomic Postgres functions
// (claim/recover) and the health view. Claim mirrors the SQL semantics
// (only pending/failed rows, due, limited) so concurrent invocation is faithful.
const HEALTH_TABLE = 'notification_delivery_health'

function computeHealth(rows: any[]) {
  const now = Date.now()
  const f = (pred: (r: any) => boolean) => rows.filter(pred).length
  return {
    pending: f((r) => r.status === 'pending'),
    processing: f((r) => r.status === 'processing'),
    failed: f((r) => r.status === 'failed'),
    dead_letter: f((r) => r.status === 'dead_letter'),
    sent: f((r) => r.status === 'sent'),
    pending_stale: f((r) => r.status === 'pending' && new Date(r.next_attempt_at).getTime() < now - 3600000),
    processing_stale: f((r) => r.status === 'processing' && new Date(r.updated_at).getTime() < now - 300000),
    failed_exhausted: f((r) => r.status === 'failed' && r.attempt_count >= r.max_attempts),
    dead_letter_24h: f((r) => r.status === 'dead_letter' && new Date(r.created_at ?? r.updated_at).getTime() > now - 86400000),
    last_update: null as string | null,
  }
}

class Builder {
  private op: 'select' | 'update' = 'select'
  private filters: Array<(r: any) => boolean> = []
  private updateVals: Record<string, unknown> | null = null
  private orderCol: string | null = null
  private limitN: number | null = null
  private singleMode = false
  private maybeMode = false
  constructor(private rows: any[], private table: string) {}
  select(_cols?: string) { return this }
  update(vals: Record<string, unknown>) { this.op = 'update'; this.updateVals = vals; return this }
  eq(col: string, val: unknown) { this.filters.push((r) => r[col] === val); return this }
  in(col: string, vals: unknown[]) { this.filters.push((r) => vals.includes(r[col])); return this }
  lte(col: string, val: string) { const t = new Date(val).getTime(); this.filters.push((r) => r[col] != null && new Date(r[col]).getTime() <= t); return this }
  lt(col: string, val: string) { const t = new Date(val).getTime(); this.filters.push((r) => r[col] != null && new Date(r[col]).getTime() < t); return this }
  order(col: string, _opts?: unknown) { this.orderCol = col; return this }
  limit(n: number) { this.limitN = n; return this }
  single() { this.singleMode = true; return this }
  maybeSingle() { this.maybeMode = true; return this }
  private matched() { return this.rows.filter((r) => this.filters.every((f) => f(r))) }
  private run() {
    if (this.table === HEALTH_TABLE && this.op === 'select') {
      return { data: computeHealth(this.rows), error: null }
    }
    const matched = this.matched()
    if (this.op === 'update') {
      const changed: Array<{ id: string }> = []
      for (const r of matched) { Object.assign(r, this.updateVals); changed.push({ id: r.id }) }
      if (this.maybeMode) return { data: changed[0] ?? null, error: null }
      if (this.singleMode) return { data: changed[0] ?? null, error: changed.length ? null : { message: 'no rows' } }
      return { data: changed, error: null }
    }
    let out = matched.map((r) => ({ ...r }))
    const orderCol = this.orderCol
    if (orderCol) out.sort((a, b) => new Date(a[orderCol]).getTime() - new Date(b[orderCol]).getTime())
    if (this.limitN != null) out = out.slice(0, this.limitN)
    if (this.singleMode) return { data: out[0] ?? null, error: out.length ? null : { message: 'no rows' } }
    if (this.maybeMode) return { data: out[0] ?? null, error: null }
    return { data: out, error: null }
  }
  then(resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) {
    try { resolve(this.run()) } catch (e) { reject(e) }
  }
}

class FakeDb {
  constructor(public rows: any[]) {}
  from(table: string) { return new Builder(this.rows, table) }
  rpc(fn: string, args?: any) {
    if (fn === 'recover_notification_deliveries') {
      const lease = Number(args?.p_lease_seconds ?? 300)
      const cutoff = Date.now() - lease * 1000
      let n = 0
      for (const r of this.rows) {
        if (r.status === 'processing' && new Date(r.updated_at).getTime() < cutoff) {
          r.status = 'pending'; r.next_attempt_at = new Date().toISOString(); r.updated_at = new Date().toISOString(); n++
        }
      }
      return Promise.resolve({ data: n, error: null })
    }
    if (fn === 'claim_notification_deliveries') {
      const limit = Number(args?.p_limit ?? 25)
      const nowIso = new Date().toISOString()
      const due = this.rows
        .filter((r) => (r.status === 'pending' || r.status === 'failed') && new Date(r.next_attempt_at).getTime() <= Date.now())
        .sort((a, b) => new Date(a.next_attempt_at).getTime() - new Date(b.next_attempt_at).getTime())
        .slice(0, limit)
      for (const r of due) { r.status = 'processing'; r.attempt_count = Number(r.attempt_count ?? 0) + 1; r.last_attempt_at = nowIso; r.updated_at = nowIso }
      return Promise.resolve({ data: due.map((r) => ({ ...r })), error: null })
    }
    return Promise.resolve({ data: null, error: { message: `unknown rpc ${fn}` } })
  }
}

const config = { providerApiKey: 'key', fromAddress: 'Nexyvon <noreply@example.com>', adminAddress: 'ops@example.com', maxAttempts: 5 }

function baseRow(overrides: Record<string, unknown>) {
  return {
    id: 'id-1',
    event_type: 'inquiry_admin',
    event_key: 'inq-1',
    recipient: 'ops@example.com',
    recipient_role: 'admin',
    channel: 'email',
    subject: 'New inquiry',
    status: 'pending',
    attempt_count: 0,
    max_attempts: 5,
    failure_class: null as string | null,
    next_attempt_at: '2000-01-01T00:00:00.000Z',
    last_attempt_at: null as string | null,
    updated_at: '2000-01-01T00:00:00.000Z',
    created_at: '2000-01-01T00:00:00.000Z',
    provider: null as string | null,
    provider_message_id: null as string | null,
    last_error: null as string | null,
    sent_at: null as string | null,
    failed_at: null as string | null,
    payload: { html: '<p>hello</p>', text: 'hello' },
    ...overrides,
  }
}

function mockFetch(impl: () => Promise<any>) {
  const fn = vi.fn(impl)
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('processPendingNotifications (durable worker)', () => {
  it('delivers a due job, marks it sent, and sends a provider idempotency key', async () => {
    const fetchFn = mockFetch(async () => ({ ok: true, status: 200, json: async () => ({ id: 'mail_1' }) }))
    const row = baseRow({})
    const summary = await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(summary.ok).toBe(true)
    expect(summary.processed).toBe(1)
    expect(row.status).toBe('sent')
    expect(row.provider_message_id).toBe('mail_1')
    expect(row.last_attempt_at).toBeTruthy()
    const call = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect((call[1].headers as any)['Idempotency-Key']).toBe('id-1')
  })

  it('requeues a temporary failure with backoff and a temporary failure_class', async () => {
    mockFetch(async () => ({ ok: false, status: 503, json: async () => ({ message: 'temporary' }) }))
    const row = baseRow({})
    const summary = await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(summary.processed).toBe(1)
    expect(row.status).toBe('pending')
    expect(row.failure_class).toBe('temporary')
    expect(row.attempt_count).toBe(1)
    expect(new Date(row.next_attempt_at).getTime()).toBeGreaterThan(Date.now())
  })

  it('dead-letters a permanent failure immediately without retrying', async () => {
    const fetchFn = mockFetch(async () => ({ ok: false, status: 400, json: async () => ({ message: 'bad' }) }))
    const row = baseRow({})
    await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(row.status).toBe('dead_letter')
    expect(row.failure_class).toBe('permanent')
    expect(fetchFn).toHaveBeenCalledOnce()
  })

  it('dead-letters a temporary failure once max attempts is reached', async () => {
    mockFetch(async () => ({ ok: false, status: 503, json: async () => ({ message: 'temporary' }) }))
    const row = baseRow({ attempt_count: 4, max_attempts: 5 })
    await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(row.status).toBe('dead_letter')
    expect(row.attempt_count).toBe(5)
  })

  it('retries (does not dead-letter) when the provider is not configured yet', async () => {
    const fetchFn = mockFetch(async () => ({ ok: true, status: 200, json: async () => ({ id: 'x' }) }))
    const row = baseRow({})
    await processPendingNotifications(new FakeDb([row]) as any, { maxAttempts: 5 })
    expect(row.status).toBe('pending')
    expect(row.failure_class).toBe('temporary')
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('lets only one of two concurrent workers claim and send a job', async () => {
    const fetchFn = mockFetch(async () => ({ ok: true, status: 200, json: async () => ({ id: 'mail_2' }) }))
    const row = baseRow({})
    const db = new FakeDb([row])
    const [a, b] = await Promise.all([
      processPendingNotifications(db as any, config),
      processPendingNotifications(db as any, config),
    ])
    expect(a.processed + b.processed).toBe(1)
    expect(fetchFn).toHaveBeenCalledOnce()
    expect(row.status).toBe('sent')
  })

  it('does not resend an already-sent job (duplicate prevention)', async () => {
    const fetchFn = mockFetch(async () => ({ ok: true, status: 200, json: async () => ({ id: 'x' }) }))
    const row = baseRow({ status: 'sent' })
    const summary = await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(summary.processed).toBe(0)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('recovers a job abandoned by a terminated worker (expired lease)', async () => {
    const fetchFn = mockFetch(async () => ({ ok: true, status: 200, json: async () => ({ id: 'mail_3' }) }))
    const stale = baseRow({ id: 'stale-1', status: 'processing', updated_at: '2000-01-01T00:00:00.000Z' })
    const summary = await processPendingNotifications(new FakeDb([stale]) as any, config)
    expect(summary.reclaimed).toBe(1)
    expect(stale.status).toBe('sent')
    expect(fetchFn).toHaveBeenCalledOnce()
  })

  it('dead-letters a job with an invalid payload without calling the provider', async () => {
    const fetchFn = mockFetch(async () => ({ ok: true, status: 200, json: async () => ({ id: 'x' }) }))
    const row = baseRow({ payload: { html: '', text: '' } })
    const summary = await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(summary.deadLettered).toBe(1)
    expect(row.status).toBe('dead_letter')
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('surfaces operational alerts when dead-letters accumulate', async () => {
    mockFetch(async () => ({ ok: false, status: 400, json: async () => ({ message: 'bad' }) }))
    const row = baseRow({ created_at: new Date().toISOString() })
    const summary = await processPendingNotifications(new FakeDb([row]) as any, config)
    expect(summary.alerts?.some((a) => a.startsWith('dead_letter_24h'))).toBe(true)
  })
})
