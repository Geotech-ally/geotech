import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Github } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { contentService } from '../services/contentService'
import SEO from '../components/SEO'
import { Breadcrumbs, CtaBand, EmptyState, ErrorState, Skeleton } from '../components/ui'
export default function ProjectDetail() {
  const { slug = '' } = useParams()
  const q = useQuery({ queryKey: ['project', slug], queryFn: () => contentService.project(slug) })
  const [broken, setBroken] = useState(false)
  if (q.isPending) return <div className="container-page section" role="status"><span className="sr-only">Loading…</span><Skeleton className="h-12 w-2/3" /><Skeleton className="mt-6 aspect-[16/9] w-full" /></div>
  if (q.isError) return <div className="container-page section"><ErrorState message={q.error instanceof Error ? q.error.message : 'Could not load this project.'} onRetry={() => q.refetch()} /></div>
  const p = q.data
  if (!p) return <div className="container-page section"><SEO title="Project Not Found — Geotech" noindex /><EmptyState title="Project not found" action={<Link to="/projects" className="btn btn-primary">All projects</Link>} /></div>
  // Sections are rendered only when the project record has content for them: nothing is invented.
  const sections = ([['The problem', p.problem], ['The solution', p.solution], ['Outcome', p.result]] as const).filter(([, v]) => v && v.trim())
  return (<>
    <SEO title={`${p.title} — Geotech`} description={p.summary} canonical={`/projects/${p.slug}`}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Projects', path: '/projects' }, { name: p.title, path: `/projects/${p.slug}` }]} />
    <header className="border-b border-line bg-band"><div className="container-page py-10 lg:py-14">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Projects', to: '/projects' }, { label: p.title }]} />
      <h1 className="mt-5 max-w-3xl text-4xl font-bold sm:text-5xl">{p.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{p.summary}</p>
    </div></header>
    <div className="container-page section grid gap-10 lg:grid-cols-[1fr_18rem]">
      <article className="max-w-3xl">
        {p.image_url && !broken && <img src={p.image_url} alt={`Screenshot of ${p.title}`} width={1200} height={675} onError={() => setBroken(true)} className="mb-10 aspect-[16/9] w-full rounded-xl border border-line object-cover" />}
        {sections.map(([h, v]) => <section key={h} className="mb-8"><h2 className="text-2xl font-bold">{h}</h2>{v!.split(/\n{2,}/).map((t, i) => <p key={i} className="mt-3 text-lg leading-relaxed">{t}</p>)}</section>)}
        {sections.length === 0 && <p className="text-lg text-muted">A fuller write-up of this project is coming soon.</p>}
      </article>
      <aside aria-label="Project details" className="lg:sticky lg:top-24 lg:self-start"><div className="card p-6">
        {p.technologies.length > 0 && <><h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-muted">Technology</h2>
          <ul className="mt-3 flex flex-wrap gap-1.5">{p.technologies.map(t => <li key={t} className="chip">{t}</li>)}</ul></>}
        {/^https:\/\/github\.com\/[^/]+\/[^/]+/i.test(p.repository_url ?? '') && <a className="btn btn-secondary mt-6 w-full" href={p.repository_url!} target="_blank" rel="noreferrer"><Github size={18} aria-hidden="true" />View repository</a>}
        <Link to="/start" className="btn btn-primary mt-6 w-full">Start a similar project</Link>
        <Link to="/projects" className="btn btn-secondary mt-3 w-full">Back to projects</Link>
      </div></aside>
    </div>
    <CtaBand title="Have a project in mind?" />
  </>)
}
