import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { adminService } from '../../services/adminService'
import { supabase } from '../../lib/supabase'
import SEO from '../../components/SEO'

export default function AdminLayout() {
  const q = useQuery({ queryKey: ['is-admin'], queryFn: adminService.isAdmin, retry: false }), qc = useQueryClient(), nav = useNavigate()
  const [signOutError, setSignOutError] = useState('')
  const unreadQ = useQuery({
    queryKey: ['admin-conversations', { status: undefined, unreadOnly: true }],
    queryFn: () => adminService.conversationSummaries({ unreadOnly: true }),
    enabled: !!q.data,
    refetchInterval: 30_000,
  })
  const unreadTotal = (unreadQ.data ?? []).reduce((sum, c) => sum + Number(c.unread_count || 0), 0)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(() => { void qc.invalidateQueries({ queryKey: ['is-admin'] }) }, 0)
    })
    return () => subscription.unsubscribe()
  }, [qc])

  if (q.isPending) return <><SEO title="Checking Access — Geotech Admin" noindex /><p role="status" className="p-10">Checking access…</p></>
  if (q.isError || !q.data) return <Navigate to="/admin/login" replace />

  const navItems: [string, string][] = [
    ['/admin', 'Inquiries'],
    ['/admin/conversations', 'Conversations'],
    ['/admin/services', 'Services & pricing'],
    ['/admin/content/company_profile', 'Company profile'],
    ['/admin/content/projects', 'Projects'],
    ['/admin/content/testimonials', 'Testimonials'],
    ['/admin/content/blog_posts', 'Blog'],
  ]

  return (
    <div className="container-page py-6">
      <SEO title="Geotech Admin Dashboard" noindex />
      <nav aria-label="Admin" className="flex items-center gap-1 overflow-x-auto border-b border-line pb-3 [scrollbar-width:thin]">
        <Link to="/" className="mr-3 shrink-0 font-display font-bold">Geotech admin</Link>
        {navItems.map(([to, l]) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) => `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm ${isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-band hover:text-ink'}`}
          >
            <span>{l}</span>
            {to === '/admin/conversations' && unreadTotal > 0 && (
              <span className="rounded-full bg-warn-soft px-1.5 py-0.5 text-xs font-bold text-warn" aria-label={`${unreadTotal} unread messages`}>
                {unreadTotal}
              </span>
            )}
          </NavLink>
        ))}
        <button className="btn btn-ghost btn-sm ml-auto shrink-0" onClick={async () => {
          setSignOutError('')
          try { await adminService.signOut(); qc.clear(); nav('/admin/login') }
          catch { setSignOutError('Could not sign out. Please try again.') }
        }}>Sign out</button>
      </nav>
      {signOutError && <p role="alert" className="mt-3 text-danger">{signOutError}</p>}
      <Outlet />
    </div>
  )
}
