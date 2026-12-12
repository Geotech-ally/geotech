import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Clock, Tag } from 'lucide-react'
import { servicesService } from '../services/servicesService'
import { formatPrice } from '../lib/money'
import SEO from '../components/SEO'
import ServiceCard from '../components/ServiceCard'
import { Breadcrumbs, CtaBand, EmptyState, ErrorState, Skeleton, categoryLabel, serviceIcon } from '../components/ui'
import { getServiceSchema } from '../lib/seoConfig'
import { toSafeParagraphs } from '../lib/safeText'

export default function ServiceDetail() {
  const { slug = '' } = useParams()
  const [broken, setBroken] = useState(false)
  const q = useQuery({ queryKey: ['service', slug], queryFn: () => servicesService.getBySlug(slug) })
  const all = useQuery({ queryKey: ['services'], queryFn: servicesService.list, staleTime: 5 * 60_000 })
  if (q.isPending) return <div className="container-page section" role="status"><span className="sr-only">Loading…</span><Skeleton className="h-4 w-48" /><Skeleton className="mt-6 h-12 w-2/3" /><Skeleton className="mt-6 h-4 w-full" /><Skeleton className="mt-2 h-4 w-5/6" /></div>
  if (q.isError) return <div className="container-page section"><ErrorState message={q.error instanceof Error ? q.error.message : 'Could not load this service.'} onRetry={() => q.refetch()} /></div>
  const s = q.data
  if (!s) return (
    <div className="container-page section"><SEO title="Service Not Available — Geotech" noindex />
      <EmptyState title="This service isn't available" text="It may have been renamed or removed." action={<Link className="btn btn-primary" to="/services">Browse all services</Link>} /></div>)
  const Icon = serviceIcon(s.icon, s.category)
  const paras = toSafeParagraphs(s.description)
  const related = (all.data ?? []).filter(x => x.id !== s.id && x.category === s.category).slice(0, 3)
  return (<>
    <SEO title={`${s.name} — Geotech`} description={s.short_description || s.description} canonical={`/services/${s.slug}`} schema={getServiceSchema(s)}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: s.name, path: `/services/${s.slug}` }]} />
    <header className="border-b border-line bg-band"><div className="container-page py-10 lg:py-14">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Services', to: '/services' }, { label: s.name }]} />
      <div className="mt-6 flex items-start gap-4">
        <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:flex"><Icon size={28} aria-hidden="true" /></span>
        <div><span className="badge">{categoryLabel(s.category)}</span><h1 className="mt-3 text-4xl font-bold sm:text-5xl">{s.name}</h1>
          {s.short_description && <p className="mt-3 max-w-2xl text-lg text-muted">{s.short_description}</p>}</div>
      </div>
    </div></header>
    <div className="container-page section grid gap-10 lg:grid-cols-[1fr_20rem]">
      <article>
        {s.image_url && !broken && <img src={s.image_url} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="mb-8 aspect-[16/9] w-full rounded-xl border border-line object-cover" />}
        <h2 className="text-2xl font-bold">Overview</h2>
        <div className="mt-3 max-w-2xl space-y-4 text-lg">{(paras.length ? paras : [s.description]).map((p, i) => <p key={i}>{p}</p>)}</div>
        {s.features.length > 0 && <>
          <h2 className="mt-10 text-2xl font-bold">What's included</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">{s.features.map(f => <li key={f} className="card flex items-start gap-3 p-4"><Check size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>{f}</span></li>)}</ul></>}
      </article>
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Pricing and enquiry">
        <div className="card p-6">
          <p className="inline-flex items-center gap-2 text-sm text-muted"><Tag size={16} aria-hidden="true" />Pricing</p>
          <p className="mt-1 font-display text-2xl font-bold text-accent">{formatPrice(s)}</p>
          {s.estimated_duration && <p className="mt-4 inline-flex items-center gap-2 text-muted"><Clock size={16} aria-hidden="true" />Typical duration: <span className="font-semibold text-ink">{s.estimated_duration}</span></p>}
          <Link to={`/start?service=${s.slug}`} className="btn btn-primary mt-6 w-full">Request a quote<ArrowRight size={18} aria-hidden="true" /></Link>
          <Link to="/contact" className="btn btn-secondary mt-3 w-full">Ask a question</Link>
        </div>
      </aside>
    </div>
    {related.length > 0 && <section className="bg-band" aria-labelledby="related"><div className="container-page section">
      <h2 id="related" className="text-2xl font-bold">Related services</h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map(r => <ServiceCard key={r.id} s={r} />)}</div></div></section>}
    <CtaBand title={`Ready to start with ${s.name}?`} to={`/start?service=${s.slug}`} label="Request a quote" />
  </>)
}
