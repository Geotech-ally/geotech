import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Lock, Paperclip, X } from 'lucide-react'
import { EmptyState, ErrorState, Skeleton } from '../components/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { supabase } from '../lib/supabase'
import SEO from '../components/SEO'

interface Conv { subject: string; status: string; messages: { id: string; sender_type: 'client' | 'admin'; message: string; created_at: string; attachment_url: string | null }[] }

export default function ClientConversation() {
  const { token = '' } = useParams(), qc = useQueryClient(), [text, setText] = useState(''), [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const clearFile = () => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const q = useQuery({ queryKey: ['client-conv', token], queryFn: () => api<Conv>('client_get', { token }), refetchInterval: 15000, retry: false })
  const send = useMutation({
    mutationFn: async () => {
      let attachment_path: string | undefined
      if (file) {
        const u = await api<{ path: string; token: string }>('upload_url', { token, filename: file.name, size: file.size, type: file.type })
        const up = await supabase.storage.from('attachments').uploadToSignedUrl(u.path, u.token, file)
        if (up.error) throw new Error('File upload failed. Use a PDF, PNG, JPG, TXT, or DOCX file under 5 MB.')
        attachment_path = u.path
      }
      await api('client_send', { token, message: text.trim(), attachment_path })
    },
    onSuccess: () => { setText(''); clearFile(); qc.invalidateQueries({ queryKey: ['client-conv', token] }) },
  })
  if (q.isPending) return <><SEO title="Loading Conversation — Geotech" noindex /><div role="status" className="container-page section max-w-2xl"><span className="sr-only">Loading…</span><Skeleton className="h-9 w-2/3" /><Skeleton className="mt-6 h-20 w-full" /><Skeleton className="mt-3 h-20 w-full" /></div></>
  if (q.isError) return <><SEO title="Conversation Error — Geotech" noindex /><div className="container-page section max-w-2xl"><ErrorState message={q.error instanceof Error ? q.error.message : 'Could not load this conversation.'} onRetry={() => q.refetch()} /></div></>
  const open = q.data.status === 'open'
  return (
    <div className="container-page section max-w-2xl">
      <SEO title={`Conversation: ${q.data.subject} — Geotech`} noindex />
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{q.data.subject}</h1>
        <span className={`badge ${open ? '!bg-ok-soft !text-ok' : ''}`}>{open ? 'Open' : 'Closed'}</span></div>
      <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted"><Lock size={14} aria-hidden="true" />This page is private to you. Bookmark it to come back.</p>
      {q.data.messages.length === 0 && <div className="mt-6"><EmptyState title="No messages yet" text="Replies will appear here." /></div>}
      <ul className="mt-6 space-y-4" aria-label="Messages">{q.data.messages.map(m => { const admin = m.sender_type === 'admin'; return (
        <li key={m.id} className={`flex ${admin ? 'justify-start' : 'justify-end'}`}>
          <div className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${admin ? 'rounded-tl-sm bg-band' : 'rounded-tr-sm border border-line bg-surface'}`}>
            <p className="text-xs text-muted"><span className="font-semibold text-ink">{admin ? 'Geotech' : 'You'}</span> · <time dateTime={m.created_at}>{new Date(m.created_at).toLocaleString()}</time></p>
            <p className="mt-1 whitespace-pre-wrap break-words">{m.message}</p>
            {m.attachment_url && <a className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline" href={m.attachment_url} target="_blank" rel="noreferrer"><Paperclip size={14} aria-hidden="true" />Open attachment</a>}
          </div></li>) })}</ul>
      {open ? <form className="card mt-8 grid gap-4 p-5" onSubmit={e => { e.preventDefault(); if (text.trim()) send.mutate() }}>
        <label className="font-semibold">Reply<textarea className="field mt-1" rows={4} value={text} onChange={e => setText(e.target.value)} /></label>
        <div>
          <label className="font-semibold">Attach a file <span className="text-sm font-normal text-muted">(optional · PDF, PNG, JPG, TXT or DOCX, up to 5 MB)</span>
            <input ref={fileInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,.docx" className="field mt-1 !p-2" onChange={e => setFile(e.target.files?.[0] ?? null)} />
          </label>
          {file && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted">
              <span>Selected: <strong className="text-ink">{file.name}</strong></span>
              <button type="button" onClick={clearFile} className="inline-flex items-center gap-1 text-danger hover:underline">
                <X size={14} aria-hidden="true" />Remove
              </button>
            </div>
          )}
        </div>
        {send.isError && <p role="alert" className="text-danger">{send.error instanceof Error ? send.error.message : 'Could not send reply.'}</p>}
        <button disabled={send.isPending || !text.trim()} className="btn btn-primary w-full sm:w-auto sm:justify-self-start">{send.isPending ? 'Sending…' : 'Send reply'}</button></form>
        : <p className="card mt-8 p-5 text-muted">This conversation is closed. <Link className="font-semibold text-accent underline" to="/start">Start a new project inquiry</Link> to continue.</p>}</div>)
}
