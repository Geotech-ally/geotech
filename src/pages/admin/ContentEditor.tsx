import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminService, type ContentTable, type Row } from '../../services/adminService'
import { supabase } from '../../lib/supabase'

type Kind = 'text' | 'area' | 'list' | 'bool' | 'url'
type TeamMember = { name: string; role?: string | null; bio?: string | null; image_url?: string | null }
type ContactFields = Record<string, string | null | undefined>

const CONTACT_KEYS: [string, string][] = [
  ['email', 'Primary email'],
  ['professional_email', 'Professional email'],
  ['phone', 'Phone'],
  ['whatsapp', 'WhatsApp number'],
  ['address', 'Location / Address'],
  ['website', 'Website URL'],
  ['linkedin', 'LinkedIn URL'],
  ['github', 'GitHub URL'],
  ['facebook', 'Facebook URL'],
  ['instagram', 'Instagram URL'],
]

const CFG: Record<ContentTable, { label: string; title: string; fields: [string, string, Kind][] }> = {
  projects: { label: 'Projects', title: 'title', fields: [['title', 'Title', 'text'], ['slug', 'Slug (URL name)', 'text'], ['summary', 'Summary', 'area'], ['problem', 'Problem', 'area'], ['solution', 'Solution', 'area'], ['result', 'Result', 'area'], ['technologies', 'Technologies (comma separated)', 'list'], ['image_url', 'Screenshot URL (optional)', 'url'], ['repository_url', 'GitHub repository URL (optional)', 'url'], ['is_published', 'Published', 'bool']] },
  testimonials: { label: 'Testimonials', title: 'author', fields: [['author', 'Author', 'text'], ['role', 'Role or company', 'text'], ['quote', 'Quote', 'area'], ['is_published', 'Published', 'bool']] },
  blog_posts: { label: 'Blog posts', title: 'title', fields: [['title', 'Title', 'text'], ['slug', 'Slug (URL name)', 'text'], ['excerpt', 'Excerpt', 'area'], ['body', 'Body (blank line between paragraphs)', 'area'], ['is_published', 'Published', 'bool']] },
  company_profile: { label: 'Company profile', title: 'company_name', fields: [
    ['company_name', 'Company name', 'text'],
    ['slug', 'Slug (usually "default")', 'text'],
    ['introduction', 'Company introduction', 'area'],
    ['background', 'Company background', 'area'],
    ['mission', 'Mission', 'area'],
    ['vision', 'Vision', 'area'],
    ['core_values', 'Core values (comma separated)', 'list'],
    ['objectives', 'Company objectives (comma separated)', 'list'],
    ['capabilities', 'Company capabilities (comma separated)', 'list'],
    ['hero_image_url', 'Hero/supporting image URL (optional)', 'text'],
    ['supporting_images', 'Supporting image URLs (comma separated)', 'list'],
    ['is_published', 'Published', 'bool'],
  ] },
}
const c = 'field mt-1'

export default function ContentEditor() {
  const t = (useParams().table ?? '') as ContentTable, cfg = CFG[t], qc = useQueryClient(), [edit, setEdit] = useState<Row | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => { setEdit(null); setConfirmDeleteId(null); setSaveSuccess('') }, [t])
  useEffect(() => {
    if (edit) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [edit])

  const q = useQuery({ queryKey: ['content', t], queryFn: () => adminService.contentList(t), enabled: !!cfg })
  const done = () => {
    setEdit(null)
    setConfirmDeleteId(null)
    qc.invalidateQueries({ queryKey: ['content', t] })
    qc.invalidateQueries({ queryKey: [t === 'blog_posts' ? 'posts' : t === 'company_profile' ? 'company-profile' : t] })
  }
  const save = useMutation({
    mutationFn: (r: Row) => adminService.contentSave(t, r),
    onSuccess: () => {
      setSaveSuccess('Changes saved successfully.')
      done()
    },
  })
  const del = useMutation({ mutationFn: (id: string) => adminService.contentDelete(t, id), onSuccess: done })
  if (!cfg) return <p className="mt-6">Unknown section.</p>
  const set = (k: string, v: Row[string]) => setEdit(e => ({ ...e, [k]: v }))

  const contactObj: ContactFields = edit && typeof edit.contact === 'object' && edit.contact && !Array.isArray(edit.contact)
    ? (edit.contact as ContactFields)
    : {}
  const setContact = (key: string, val: string) => {
    set('contact', { ...contactObj, [key]: val })
  }

  const teamList: TeamMember[] = edit && Array.isArray(edit.team) ? (edit.team as TeamMember[]) : []
  const setTeamMember = (idx: number, patch: Partial<TeamMember>) => {
    set('team', teamList.map((m, i) => (i === idx ? { ...m, ...patch } : m)))
  }
  const addTeamMember = () => {
    set('team', [...teamList, { name: '', role: '', bio: '', image_url: '' }])
  }
  const removeTeamMember = (idx: number) => {
    set('team', teamList.filter((_, i) => i !== idx))
  }

  async function uploadCompanyImage(file: File, field: 'hero_image_url' | 'supporting_images') {
    if (!file) return
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) {
      setUploadError('Choose a PNG, JPG, WEBP, or SVG image under 5 MB.')
      return
    }
    setUploadError('')
    setUploading(true)
    try {
      const path = `company-profile/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`
      const { error } = await supabase.storage.from('company-assets').upload(path, file, { upsert: false })
      if (error) throw error
      const { data } = supabase.storage.from('company-assets').getPublicUrl(path)
      const url = data.publicUrl
      if (field === 'hero_image_url') set('hero_image_url', url)
      else set('supporting_images', [...(Array.isArray(edit?.supporting_images) ? (edit!.supporting_images as string[]) : []), url])
    } catch {
      setUploadError('Image upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-4">
        <h1 className="text-3xl font-bold">{cfg.label}</h1>
        <button className="btn btn-primary btn-sm" onClick={() => { setSaveSuccess(''); setEdit({}) }}>New</button>
      </div>
      {q.isPending && <p role="status" className="mt-4 text-muted">Loading {cfg.label.toLowerCase()}…</p>}
      {q.isError && <p role="alert" className="mt-4 text-danger">{q.error instanceof Error ? q.error.message : 'Could not load this list. Refresh to try again.'}</p>}
      {q.data?.length === 0 && !q.isError && !edit && <p className="mt-4 text-muted">Nothing here yet. Choose New to add one.</p>}
      {saveSuccess && <p role="status" className="mt-4 font-semibold text-accent">{saveSuccess}</p>}
      {del.isError && <p role="alert" className="mt-4 text-danger">{del.error instanceof Error ? del.error.message : 'Could not delete.'}</p>}

      <ul className="mt-4 divide-y divide-line card overflow-hidden">
        {q.data?.map(r => (
          <li key={String(r.id)} className="flex flex-wrap items-center gap-3 p-3">
            <span className="flex-1">{String(r[cfg.title])}{!r.is_published && <span className="ml-2 text-sm text-muted">draft</span>}</span>
            <button className="cursor-pointer underline" onClick={() => setEdit(r)}>Edit</button>
            {confirmDeleteId === String(r.id) ? (
              <span className="inline-flex items-center gap-2 rounded bg-danger-soft px-2 py-1 text-xs">
                <span className="font-semibold text-danger">Delete?</span>
                <button type="button" className="cursor-pointer font-semibold text-danger underline" disabled={del.isPending} onClick={() => del.mutate(String(r.id))}>Confirm</button>
                <button type="button" className="cursor-pointer underline" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
              </span>
            ) : (
              <button className="cursor-pointer text-danger underline" onClick={() => setConfirmDeleteId(String(r.id))}>Delete</button>
            )}
          </li>
        ))}
      </ul>

      {edit && (
        <form ref={formRef} className="mt-6 grid gap-3 card border-accent/50 p-5 scroll-mt-6" onSubmit={e => {
          e.preventDefault(); const r: Row = { ...edit }
          for (const [k, , kind] of cfg.fields) if (kind === 'list') {
            const v = r[k] as unknown
            r[k] = Array.isArray(v) ? v.map(s => String(s).trim()).filter(Boolean) : String(v ?? '').split(',').map(s => s.trim()).filter(Boolean)
          }
          if (t === 'company_profile') {
            r.team = Array.isArray(r.team)
              ? (r.team as TeamMember[]).filter(m => m.name && m.name.trim()).map(m => ({
                  name: m.name.trim(),
                  role: m.role?.trim() || null,
                  bio: m.bio?.trim() || null,
                  image_url: m.image_url?.trim() || null,
                }))
              : []
            const cleanedContact: Record<string, string | null> = {}
            for (const [key, val] of Object.entries(contactObj)) {
              cleanedContact[key] = typeof val === 'string' && val.trim() ? val.trim() : null
            }
            r.contact = cleanedContact
          }
          save.mutate(r)
        }}>
          {cfg.fields.map(([k, label, kind]) => kind === 'bool' ? <label key={k} className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={!!edit[k]} onChange={e => set(k, e.target.checked)}/>{label}</label>
            : <label key={k} className="font-semibold">{label}{kind === 'area' ? <textarea rows={4} className={c} value={String(edit[k] ?? '')} onChange={e => set(k, e.target.value)} required={k === 'summary' || k === 'quote' || (k === 'body' && !!edit.is_published)}/>
              : <input type={kind === 'url' ? 'url' : 'text'} className={c} required={kind === 'text' && !['role','hero_image_url'].includes(k) && (t !== 'company_profile' || k === 'company_name')} value={kind === 'list' ? (Array.isArray(edit[k]) ? (edit[k] as string[]).join(', ') : String(edit[k] ?? '')) : String(edit[k] ?? '')} onChange={e => set(k, kind === 'list' ? e.target.value.split(',') : e.target.value)}/>}</label>)}

          {t === 'company_profile' && (
            <>
              <div className="mt-2 grid gap-3 rounded border border-line p-4">
                <h2 className="text-lg font-bold">Contact &amp; social channels</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CONTACT_KEYS.map(([key, label]) => (
                    <label key={key} className="text-sm font-semibold">
                      {label}
                      <input className="field-sm mt-1 w-full" value={String(contactObj[key] ?? '')} onChange={e => setContact(key, e.target.value)} />
                    </label>
                  ))}
                </div>
              </div>

              <div className="mt-2 grid gap-3 rounded border border-line p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">Leadership &amp; team members</h2>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addTeamMember}>Add member</button>
                </div>
                {teamList.length === 0 && <p className="text-sm text-muted">No team members added yet.</p>}
                {teamList.map((member, idx) => (
                  <div key={idx} className="grid gap-2 rounded border border-line bg-band p-3 sm:grid-cols-2">
                    <label className="text-sm font-semibold">Name<input className="field-sm mt-1 w-full" value={member.name ?? ''} onChange={e => setTeamMember(idx, { name: e.target.value })} required /></label>
                    <label className="text-sm font-semibold">Role<input className="field-sm mt-1 w-full" value={member.role ?? ''} onChange={e => setTeamMember(idx, { role: e.target.value })} /></label>
                    <label className="text-sm font-semibold sm:col-span-2">Avatar URL (optional)<input className="field-sm mt-1 w-full" value={member.image_url ?? ''} onChange={e => setTeamMember(idx, { image_url: e.target.value })} /></label>
                    <label className="text-sm font-semibold sm:col-span-2">Bio<textarea rows={2} className="field-sm mt-1 w-full" value={member.bio ?? ''} onChange={e => setTeamMember(idx, { bio: e.target.value })} /></label>
                    <div className="sm:col-span-2">
                      <button type="button" className="text-xs font-semibold text-danger underline" onClick={() => removeTeamMember(idx)}>Remove member</button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 rounded border border-line p-4">
                <p className="text-sm font-semibold">Image uploads (Supabase Storage)</p>
                <label className="text-sm">Hero image upload
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={uploading} onChange={e => { const f = e.target.files?.[0]; if (f) void uploadCompanyImage(f, 'hero_image_url'); e.currentTarget.value = '' }} />
                </label>
                <label className="text-sm">Add supporting image upload
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={uploading} onChange={e => { const f = e.target.files?.[0]; if (f) void uploadCompanyImage(f, 'supporting_images'); e.currentTarget.value = '' }} />
                </label>
                {uploading && <p role="status" className="text-sm text-muted">Uploading image…</p>}
                {uploadError && <p role="alert" className="text-sm text-danger">{uploadError}</p>}
              </div>
            </>
          )}

          {save.isError && <p role="alert" className="text-danger">{save.error instanceof Error ? save.error.message : 'Could not save.'}</p>}
          <div className="flex gap-4"><button disabled={save.isPending} className="btn btn-primary btn-sm">{save.isPending ? 'Saving…' : 'Save'}</button><button type="button" className="cursor-pointer underline" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
    </div>
  )
}
