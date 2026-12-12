import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { contentService } from '../services/contentService'
import Async from '../components/Async'
import ProjectCard from '../components/ProjectCard'
import SEO from '../components/SEO'
import { CtaBand, PageHeader } from '../components/ui'
import { ROUTE_METADATA } from '../lib/seoConfig'

export default function Projects() {
  const q = useQuery({ queryKey: ['projects'], queryFn: contentService.projects })
  const [tag, setTag] = useState('')
  const tags = useMemo(() => {
    const n = new Map<string, number>()
    q.data?.forEach(p => p.technologies.forEach(t => n.set(t, (n.get(t) ?? 0) + 1)))
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10).map(([t]) => t)
  }, [q.data])
  return (<>
    <SEO title={ROUTE_METADATA.projects.title} description={ROUTE_METADATA.projects.description} canonical={ROUTE_METADATA.projects.canonicalPath} keywords={ROUTE_METADATA.projects.keywords}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Projects', path: '/projects' }]} />
    <PageHeader eyebrow="Our work" title="Projects" intro="Technical portfolio evidence: the problem, implementation approach and technology behind selected systems." />
    <div className="container-page section">
      {tags.length > 1 && (
        <div role="group" aria-label="Filter projects by technology" className="mb-8 flex flex-wrap gap-2">
          <button onClick={() => setTag('')} aria-pressed={tag === ''} className={`btn btn-sm ${tag === '' ? 'btn-primary' : 'btn-secondary'}`}>All</button>
          {tags.map(t => <button key={t} onClick={() => setTag(t)} aria-pressed={tag === t} className={`btn btn-sm ${tag === t ? 'btn-primary' : 'btn-secondary'}`}>{t}</button>)}
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        <Async q={q} empty="Case studies are coming soon.">{d => {
          const list = tag ? d.filter(p => p.technologies.includes(tag)) : d
          return list.map(p => <ProjectCard key={p.id} p={p} />)
        }}</Async>
      </div>
    </div>
    <CtaBand title="Want something like this built?" text="Tell us about your project and we will come back with an approach and a quote." />
  </>)
}
