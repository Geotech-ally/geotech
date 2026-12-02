import { useQuery } from '@tanstack/react-query'
import { servicesService } from '../services/servicesService'
import ServiceCard from '../components/ServiceCard'
import Async from '../components/Async'
import SEO from '../components/SEO'
import { CtaBand, PageHeader, categoryLabel } from '../components/ui'
import { ROUTE_METADATA } from '../lib/seoConfig'
import type { Service } from '../lib/money'
function groupByCategory(list: Service[]) {
  const m = new Map<string, Service[]>()
  for (const s of list) { const k = s.category || 'other'; m.set(k, [...(m.get(k) ?? []), s]) }
  return [...m.entries()]
}
export default function Services() {
  const q = useQuery({ queryKey: ['services'], queryFn: servicesService.list })
  const groups = q.data ? groupByCategory(q.data) : []
  return (<>
    <SEO title={ROUTE_METADATA.services.title} description={ROUTE_METADATA.services.description} canonical={ROUTE_METADATA.services.canonicalPath} keywords={ROUTE_METADATA.services.keywords}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }]} />
    <PageHeader eyebrow="Offering" title="Services and pricing" intro="Clear scopes with prices listed up front. Pick a service for full details, or describe what you need and get a quote.">
      {groups.length > 1 && (
        <nav aria-label="Service categories" className="mt-6 flex flex-wrap gap-2">
          {groups.map(([k]) => <a key={k} href={`#cat-${k}`} className="btn btn-secondary btn-sm">{categoryLabel(k)}</a>)}
        </nav>
      )}
    </PageHeader>
    <div className="container-page section">
      {q.isSuccess && groups.length > 0 ? groups.map(([k, items]) => (
        <section key={k} id={`cat-${k}`} aria-labelledby={`h-${k}`} className="scroll-mt-24 [&:not(:first-child)]:mt-14">
          <h2 id={`h-${k}`} className="text-2xl font-bold">{categoryLabel(k)}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(s => <ServiceCard key={s.id} s={s} />)}</div>
        </section>
      )) : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><Async q={q} empty="No services are published yet.">{() => null}</Async></div>}
    </div>
    <CtaBand title="Not sure which service fits?" text="Describe the problem and get a recommended scope and a price." />
  </>)
}
