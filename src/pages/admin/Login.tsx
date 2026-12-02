import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { adminService } from '../../services/adminService'
import SEO from '../../components/SEO'
export default function Login() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), nav = useNavigate(), qc = useQueryClient()
  const m = useMutation({ mutationFn: () => adminService.signIn(email, pw), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['is-admin'] }); nav('/admin') } })
  const reset = useMutation({ mutationFn: () => adminService.requestPasswordReset(email) })
  const c = 'field mt-1'
  return (
    <form onSubmit={e => { e.preventDefault(); m.mutate() }} className="mx-auto max-w-sm px-4 py-20">
      <SEO title="Admin Sign In — Geotech" noindex />
      <h1 className="text-3xl font-bold">Admin sign in</h1>
    <label className="mt-6 block font-semibold">Email<input className={c} type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username"/></label>
    <label className="mt-4 block font-semibold">Password<input className={c} type="password" value={pw} onChange={e => setPw(e.target.value)} required autoComplete="current-password"/></label>
    {m.isError && <p role="alert" className="mt-3 text-danger">{m.error.message}</p>}
    <div className="mt-6 flex flex-wrap items-center gap-4"><button disabled={m.isPending} className="btn btn-primary btn-sm">{m.isPending ? 'Signing in…' : 'Sign in'}</button>
      <button type="button" disabled={reset.isPending || !email.trim()} onClick={() => reset.mutate()} className="cursor-pointer underline disabled:opacity-60">{reset.isPending ? 'Sending…' : 'Forgot password?'}</button></div>
    {reset.isSuccess && <p role="status" className="mt-3 text-sm text-muted">If an account exists for that email, a password reset link has been sent.</p>}
    {reset.isError && <p role="alert" className="mt-3 text-danger">{reset.error.message}</p>}
  </form>)
}
