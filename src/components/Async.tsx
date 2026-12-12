import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { CardSkeleton, EmptyState, ErrorState } from './ui'
/** Renders loading skeletons, an error with retry, an empty state, or children. Drop-in for list grids. */
export default function Async<T>({ q, empty, skeletons = 3, children }: { q: UseQueryResult<T>; empty: string; skeletons?: number; children: (d: T) => ReactNode }) {
  if (q.isPending) return <><span role="status" className="sr-only">Loading…</span>{Array.from({ length: skeletons }, (_, i) => <CardSkeleton key={i} />)}</>
  if (q.isError) return <ErrorState message={q.error instanceof Error ? q.error.message : 'Could not load this content. Check your connection and refresh.'} onRetry={() => q.refetch()} />
  if (Array.isArray(q.data) && q.data.length === 0) return <EmptyState title={empty} />
  return <>{children(q.data)}</>
}
