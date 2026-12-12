import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Thread from './Thread'
import { adminService, PRIORITIES, STATUSES, type Inquiry, type InquiriesQuery } from '../../services/adminService'

const f = 'field-sm'
const PAGE_SIZE = 20

export default function Inquiries() {
  const qc = useQueryClient()
  const [status, setStatus] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [sel, setSel] = useState<string>('')

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1)
      setSearch(searchInput.trim())
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const query: InquiriesQuery = useMemo(() => ({
    page,
    pageSize: PAGE_SIZE,
    status: status || undefined,
    search: search || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  }), [page, status, search, fromDate, toDate])

  const q = useQuery({
    queryKey: ['inquiries', query],
    queryFn: () => adminService.inquiries(query),
    placeholderData: keepPreviousData,
  })

  const upd = useMutation({
    mutationFn: (v: { id: string; patch: Partial<Inquiry> }) => adminService.updateInquiry(v.id, v.patch),
    onSuccess: async (_data, vars) => {
      qc.setQueriesData<{ rows: Inquiry[] } & Record<string, unknown>>({ queryKey: ['inquiries'] }, (old) => {
        if (!old?.rows) return old
        return { ...old, rows: old.rows.map((r) => r.id === vars.id ? { ...r, ...vars.patch } : r) }
      })
      await qc.invalidateQueries({ queryKey: ['inquiries'] })
    },
  })

  const rows = q.data?.rows ?? []
  const cur = rows.find((i) => i.id === sel) ?? null
  const total = q.data?.count ?? 0
  const totalPages = q.data?.totalPages ?? 1
  const newCount = rows.filter((r) => r.status === 'new' || r.status === 'reviewing').length
  const highPriorityCount = rows.filter((r) => r.priority === 'high').length

  useEffect(() => {
    if (rows.length === 0) { if (sel) setSel(''); return }
    if (!rows.some((r) => r.id === sel)) setSel(rows[0].id)
  }, [rows, sel])

  const setFilter = <T,>(setter: (v: T) => void, value: T) => {
    setter(value)
    setPage(1)
  }

  return (
    <div className="mt-6">
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Matching inquiries</p>
          <p className="mt-1 font-display text-2xl font-bold tabular">{q.isPending ? '—' : total}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">New / Reviewing (page)</p>
          <p className="mt-1 font-display text-2xl font-bold tabular text-accent">{q.isPending ? '—' : newCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">High priority (page)</p>
          <p className="mt-1 font-display text-2xl font-bold tabular text-warn">{q.isPending ? '—' : highPriorityCount}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="Search inquiries"
              placeholder="Search name, email, company, description"
              className={`${f} flex-1 min-w-[14rem]`}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <select aria-label="Filter by status" className={f} value={status} onChange={(e) => setFilter(setStatus, e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <label className="text-sm text-muted flex items-center gap-1">From
              <input aria-label="From date" type="date" className={f} value={fromDate} onChange={(e) => setFilter(setFromDate, e.target.value)} />
            </label>
            <label className="text-sm text-muted flex items-center gap-1">To
              <input aria-label="To date" type="date" className={f} value={toDate} onChange={(e) => setFilter(setToDate, e.target.value)} />
            </label>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
            <span>
              {q.isPending ? 'Loading inquiries…' : `${total} record${total === 1 ? '' : 's'}`}
            </span>
            <span>Page {q.data?.page ?? page} of {totalPages}</span>
          </div>

          {q.isError && (
            <div role="alert" className="mt-4 rounded border border-danger/40 bg-danger-soft p-3 text-danger">
              <p>{q.error instanceof Error ? q.error.message : 'Could not load inquiries.'}</p>
              <button className="mt-2 cursor-pointer underline" onClick={() => q.refetch()}>Try again</button>
            </div>
          )}

          {!q.isError && !q.isPending && rows.length === 0 && (
            <p className="mt-4 text-muted">No inquiries found. Try clearing filters or check back later.</p>
          )}

          {q.isFetching && !q.isPending && <p role="status" className="mt-2 text-sm text-muted">Refreshing…</p>}

          <ul className="card mt-3 divide-y divide-line overflow-hidden">
            {rows.map((i) => (
              <li key={i.id}>
                <button
                  onClick={() => setSel(i.id)}
                  aria-current={i.id === sel}
                  className={`w-full cursor-pointer border-l-4 p-3 text-left transition-colors hover:bg-band ${i.id === sel ? 'border-accent bg-accent-soft' : 'border-transparent'}`}
                >
                  <span className="font-semibold">{i.name}</span>{' '}
                  <span className="badge ml-1 capitalize">{i.status}</span> <span className="text-sm text-muted">· {i.priority}</span><br />
                  <span className="text-sm text-muted">{new Date(i.created_at).toLocaleDateString()} · {i.email}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex items-center gap-2">
            <button
              className={`${f} cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={(q.data?.page ?? page) <= 1 || q.isFetching}
            >
              Previous
            </button>
            <button
              className={`${f} cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={() => setPage((p) => p + 1)}
              disabled={(q.data?.page ?? page) >= totalPages || q.isFetching}
            >
              Next
            </button>
            <span className="text-sm text-muted">Server-side pagination · {PAGE_SIZE} per page</span>
          </div>
        </div>

        <div>
          {cur ? (
            <article className="card p-5">
              <h2 className="text-2xl font-bold">{cur.name}</h2>
              <p className="text-muted">{cur.company_name || '—'} · {cur.email}{cur.phone && ` · ${cur.phone}`}</p>
              <p className="mt-3 whitespace-pre-wrap">{cur.project_description}</p>
              <p className="mt-2 text-sm text-muted">Budget: {cur.budget_range ?? '—'} · Timeline: {cur.timeline ?? '—'}</p>
              <p className="mt-1 text-sm text-muted">Received: {new Date(cur.created_at).toLocaleString()}</p>

              <div className="mt-4 flex flex-wrap gap-3">
                <label>Status{' '}
                  <select className={f} value={cur.status} onChange={(e) => upd.mutate({ id: cur.id, patch: { status: e.target.value } })}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label>Priority{' '}
                  <select className={f} value={cur.priority} onChange={(e) => upd.mutate({ id: cur.id, patch: { priority: e.target.value } })}>
                    {PRIORITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              </div>
              {upd.isError && <p role="alert" className="mt-2 text-sm text-danger">Update failed. Please try again.</p>}

              <label className="mt-4 block">Private notes
                <textarea
                  key={cur.id}
                  className={`${f} mt-1 w-full`}
                  rows={3}
                  defaultValue={cur.admin_notes ?? ''}
                  onBlur={(e) => e.target.value !== (cur.admin_notes ?? '') && upd.mutate({ id: cur.id, patch: { admin_notes: e.target.value } })}
                />
              </label>

              <Thread i={cur} />
            </article>
          ) : (
            <p className="text-muted">{q.isPending ? 'Loading inquiry details…' : 'Select an inquiry to review it.'}</p>
          )}
        </div>
      </div>
    </div>
  )
}
