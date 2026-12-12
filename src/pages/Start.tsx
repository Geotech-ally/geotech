import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2, ArrowRight, Copy, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { inquirySchema, type InquiryInput } from '../lib/schemas'
import { inquiriesService } from '../services/inquiriesService'
import { servicesService } from '../services/servicesService'
import SEO from '../components/SEO'
import { PageHeader } from '../components/ui'
import { ROUTE_METADATA } from '../lib/seoConfig'

const budgets = ['Under KSh 50,000', 'KSh 50,000 – 150,000', 'KSh 150,000 – 500,000', 'Above KSh 500,000', 'Not sure yet']
const timelines = ['As soon as possible', 'Within 1 month', '1–3 months', 'Flexible']
const MAX_DESC = 5000

function F({ id, label, err, hint, required, children }: { id: string; label: string; err?: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (<div>
    <label htmlFor={id} className="font-semibold">{label}{required ? <span aria-hidden="true" className="text-danger"> *</span> : <span className="ml-1 text-sm font-normal text-muted">(optional)</span>}</label>
    {hint && <p id={`${id}-h`} className="text-sm text-muted">{hint}</p>}
    <div className="mt-1">{children}</div>
    {err && <p id={`${id}-e`} role="alert" className="mt-1 text-sm text-danger">{err}</p>}
  </div>)
}

function Group({ legend, desc, children }: { legend: string; desc?: string; children: ReactNode }) {
  return (<fieldset className="card grid gap-5 p-6"><legend className="float-left mb-1 w-full font-display text-xl font-bold">{legend}</legend>
    {desc && <p className="-mt-3 clear-both text-sm text-muted">{desc}</p>}{children}</fieldset>)
}

export default function Start() {
  const [params] = useSearchParams()
  const [copied, setCopied] = useState(false)
  const services = useQuery({ queryKey: ['services'], queryFn: servicesService.list })
  const pre = services.data?.find(s => s.slug === params.get('service'))?.id ?? ''
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<InquiryInput>({ resolver: zodResolver(inquirySchema), values: { service_id: pre } as InquiryInput })
  const m = useMutation({ mutationFn: inquiriesService.submit, onSuccess: () => reset() })
  const len = (watch('project_description') ?? '').length
  const errCount = Object.keys(errors).length
  const d = (id: string, hasHint = false) => [errors[id as keyof InquiryInput] ? `${id}-e` : '', hasHint ? `${id}-h` : ''].filter(Boolean).join(' ') || undefined

  if (m.isSuccess) {
    const portalUrl = m.data ? `${window.location.origin}/c/${m.data}` : ''
    const copyLink = async () => {
      if (!portalUrl) return
      try {
        await navigator.clipboard.writeText(portalUrl)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2500)
      } catch {
        // Fallback: user can still click the link directly
      }
    }

    return (
      <div role="status" className="container-page section"><div className="card mx-auto max-w-xl p-8 text-center">
        <CheckCircle2 size={44} className="mx-auto text-ok" aria-hidden="true" />
        <h1 className="mt-4 text-3xl font-bold">Inquiry sent</h1>
        <p className="mt-3 text-muted">Thanks. We&apos;ll review your project and reply by email within two working days.</p>
        {m.data && (
          <div className="mt-5 rounded-lg border border-line bg-band p-4 text-left">
            <p className="text-sm text-muted">Follow the conversation, add files and reply here. Bookmark it; the link is private to you.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link className="btn btn-primary btn-sm" to={`/c/${m.data}`}>Open conversation page<ArrowRight size={16} aria-hidden="true" /></Link>
              <button type="button" onClick={copyLink} className="btn btn-secondary btn-sm">
                {copied ? <><Check size={15} aria-hidden="true" />Copied!</> : <><Copy size={15} aria-hidden="true" />Copy private link</>}
              </button>
            </div>
          </div>
        )}
        <Link to="/" className="btn btn-secondary mt-6">Back to home</Link>
      </div></div>
    )
  }

  return (<>
    <SEO title={ROUTE_METADATA.start.title} description={ROUTE_METADATA.start.description} canonical={ROUTE_METADATA.start.canonicalPath} keywords={ROUTE_METADATA.start.keywords}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Start a Project', path: '/start' }]} />
    <PageHeader eyebrow="Enquiry" title="Start a project" intro={<>Share a few details and you will get a reply by email. Fields marked <span className="text-danger" aria-hidden="true">*</span><span className="sr-only">with an asterisk</span> are required.</>} />
    <div className="container-page section"><form onSubmit={handleSubmit(v => m.mutate(v))} noValidate className="relative mx-auto grid max-w-2xl gap-6" aria-busy={m.isPending}>
      {errCount > 0 && <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-danger">Please fix the {errCount} highlighted field{errCount === 1 ? '' : 's'} below and send again.</p>}

      <Group legend="1. Contact details">
        <div className="grid gap-5 sm:grid-cols-2">
          <F id="name" label="Full name" required err={errors.name?.message}><input id="name" autoComplete="name" className="field" aria-describedby={d('name')} aria-invalid={!!errors.name} {...register('name')} /></F>
          <F id="email" label="Email" required err={errors.email?.message}><input id="email" type="email" autoComplete="email" inputMode="email" className="field" aria-describedby={d('email')} aria-invalid={!!errors.email} {...register('email')} /></F>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <F id="company_name" label="Company"><input id="company_name" autoComplete="organization" className="field" {...register('company_name')} /></F>
          <F id="phone" label="Phone"><input id="phone" type="tel" autoComplete="tel" className="field" {...register('phone')} /></F>
          <F id="whatsapp" label="WhatsApp"><input id="whatsapp" type="tel" autoComplete="tel" className="field" {...register('whatsapp')} /></F>
        </div>
      </Group>

      <Group legend="2. Project & scope">
        <F id="service_id" label="Service" hint="Choose the closest match, or leave as “Not sure yet”."><select id="service_id" className="field" aria-describedby="service_id-h" {...register('service_id')}><option value="">Not sure yet</option>{services.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></F>
        <F id="project_description" label="Project description" required hint="What do you need built, and what problem should it solve? At least 20 characters." err={errors.project_description?.message}>
          <textarea id="project_description" rows={6} maxLength={MAX_DESC} className="field" aria-describedby={d('project_description', true)} aria-invalid={!!errors.project_description} {...register('project_description')} />
          <p className="mt-1 text-right text-xs text-muted" aria-hidden="true">{len} / {MAX_DESC}</p>
        </F>
      </Group>

      <Group legend="3. Budget, timeline & referral">
        <div className="grid gap-5 sm:grid-cols-2">
          <F id="budget_range" label="Budget"><select id="budget_range" className="field" {...register('budget_range')}><option value="">Select</option>{budgets.map(b => <option key={b}>{b}</option>)}</select></F>
          <F id="timeline" label="Timeline"><select id="timeline" className="field" {...register('timeline')}><option value="">Select</option>{timelines.map(b => <option key={b}>{b}</option>)}</select></F>
        </div>
        <F id="referral_source" label="How did you hear about us?"><input id="referral_source" className="field" {...register('referral_source')} /></F>
      </Group>

      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label></div>
      {m.isError && <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-danger">{m.error.message}</p>}
      <button disabled={m.isPending} className="btn btn-primary w-full sm:w-auto sm:justify-self-start">
        {m.isPending ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" />Sending…</> : <>Send inquiry<ArrowRight size={18} aria-hidden="true" /></>}
      </button>
    </form></div>
  </>)
}
