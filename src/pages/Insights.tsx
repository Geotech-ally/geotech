import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Calendar } from 'lucide-react'
import { blogService, type PostSummary } from '../services/contentService'
import Async from '../components/Async'
import SEO from '../components/SEO'
import { CtaBand, EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui'
import { ROUTE_METADATA, getArticleSchema } from '../lib/seoConfig'

const fmt = (d: string | null) => d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : ''
function Date_({ d }: { d: string | null }) {
  return d ? <p className="inline-flex items-center gap-1.5 text-sm text-muted"><Calendar size={14} aria-hidden="true" /><time dateTime={d}>{fmt(d)}</time></p> : null
}
function PostCard({ p, featured = false }: { p: PostSummary; featured?: boolean }) {
  return (
    <article className={`card card-hover group relative flex flex-col p-6 ${featured ? 'md:col-span-2 lg:col-span-3 md:p-8' : ''}`}>
      {featured && <span className="badge mb-3 self-start">Latest</span>}
      <Date_ d={p.published_at} />
      <h2 className={`mt-2 font-bold ${featured ? 'text-3xl' : 'text-xl'}`}><Link to={`/insights/${p.slug}`} className="after:absolute after:inset-0">{p.title}</Link></h2>
      {p.excerpt && <p className={`mt-3 text-muted ${featured ? 'max-w-3xl text-lg' : ''}`}>{p.excerpt}</p>}
      <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-accent" aria-hidden="true">Read article<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
    </article>
  )
}

export function InsightsList() {
  const q = useQuery({ queryKey: ['posts'], queryFn: blogService.list })
  return (<>
    <SEO title={ROUTE_METADATA.insights.title} description={ROUTE_METADATA.insights.description} canonical={ROUTE_METADATA.insights.canonicalPath} keywords={ROUTE_METADATA.insights.keywords}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Insights', path: '/insights' }]} />
    <PageHeader eyebrow="Articles" title="Insights" intro="Notes on building and securing software." />
    <div className="container-page section grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Async q={q} empty="No articles yet.">{d => d.map((p, i) => <PostCard key={p.id} p={p} featured={i === 0 && d.length > 1} />)}</Async>
    </div>
  </>)
}

/** Splits a plain-text body into paragraphs, "## " / "### " headings and ``` fenced code. Everything renders as React text (never HTML). */
function renderBody(body: string) {
  const out: JSX.Element[] = []
  body.replace(/\r\n?/g, '\n').split(/```[^\n]*\n?/).forEach((seg, i) => {
    if (i % 2 === 1) { out.push(<pre key={`c${i}`} tabIndex={0}><code>{seg.replace(/\n$/, '')}</code></pre>); return }
    seg.split(/\n{2,}/).map(t => t.trim()).filter(Boolean).forEach((t, j) => {
      const k = `${i}-${j}`
      if (t.startsWith('### ')) out.push(<h3 key={k}>{t.slice(4)}</h3>)
      else if (t.startsWith('## ')) out.push(<h2 key={k}>{t.slice(3)}</h2>)
      else out.push(<p key={k}>{t}</p>)
    })
  })
  return out
}

export function InsightPost() {
  const { slug = '' } = useParams()
  const q = useQuery({ queryKey: ['post', slug], queryFn: () => blogService.get(slug) })
  const all = useQuery({ queryKey: ['posts'], queryFn: blogService.list, staleTime: 5 * 60_000 })
  if (q.isPending) return <div className="container-page section" role="status"><span className="sr-only">Loading…</span><Skeleton className="h-10 w-2/3" /><Skeleton className="mt-6 h-4 w-full" /><Skeleton className="mt-2 h-4 w-5/6" /></div>
  if (q.isError) return <div className="container-page section"><ErrorState message={q.error instanceof Error ? q.error.message : 'Could not load this article.'} onRetry={() => q.refetch()} /></div>
  const p = q.data
  if (!p) return <div className="container-page section"><SEO title="Article Not Found — Geotech" noindex /><EmptyState title="Article not found" action={<Link className="btn btn-primary" to="/insights">All insights</Link>} /></div>
  const related = (all.data ?? []).filter(x => x.id !== p.id).slice(0, 3)
  return (<>
    <SEO title={`${p.title} — Geotech`} description={p.excerpt || p.title} canonical={`/insights/${p.slug}`} ogType="article" schema={getArticleSchema(p)}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Insights', path: '/insights' }, { name: p.title, path: `/insights/${p.slug}` }]} />
    <header className="border-b border-line bg-band"><div className="container-page py-10 lg:py-14">
      <Link to="/insights" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"><ArrowLeft size={16} aria-hidden="true" />All insights</Link>
      <h1 className="mt-5 max-w-3xl text-4xl font-bold sm:text-5xl">{p.title}</h1>
      <div className="mt-4"><Date_ d={p.published_at} /></div>
    </div></header>
    <article className="container-page section"><div className="article-body">
      {p.excerpt && <p className="!mt-0 text-xl text-muted">{p.excerpt}</p>}
      {renderBody(p.body)}
    </div></article>
    {related.length > 0 && <section className="bg-band" aria-labelledby="rel"><div className="container-page section">
      <h2 id="rel" className="text-2xl font-bold">More articles</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{related.map(r => <PostCard key={r.id} p={r} />)}</div></div></section>}
    <CtaBand title="Need help with something like this?" />
  </>)
}
