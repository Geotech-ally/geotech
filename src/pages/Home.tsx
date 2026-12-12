import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Code2, MessagesSquare, ShieldCheck, Tag, Quote } from 'lucide-react'
import { servicesService } from '../services/servicesService'
import { contentService } from '../services/contentService'
import ServiceCard from '../components/ServiceCard'
import ProjectCard from '../components/ProjectCard'
import HeroVisual from '../components/HeroVisual'
import Async from '../components/Async'
import SEO from '../components/SEO'
import { CtaBand, SectionHeading } from '../components/ui'
import { ROUTE_METADATA, getProfessionalServiceSchema } from '../lib/seoConfig'
import { lowestEntryPrice } from '../lib/money'

const why = [
  { icon: Code2, title: 'Full-stack delivery', text: 'Web interfaces, APIs and databases built around a maintainable implementation from one delivery workflow.' },
  { icon: ShieldCheck, title: 'Security-minded implementation', text: 'Authentication, authorization, RBAC, RLS and secure system configuration are considered alongside application delivery.' },
  { icon: Tag, title: 'Prices up front', text: 'Service pricing is published, so you know the starting point before you ask for a quote.' },
  { icon: MessagesSquare, title: 'One private thread per project', text: 'After you send an enquiry you get a private conversation page to follow replies and share files.' },
]
const defaultStack = [
  ['Frontend', ['React', 'Next.js', 'TypeScript']],
  ['Backend', ['Node.js', 'NestJS', 'Python', 'Django']],
  ['Data', ['PostgreSQL', 'Supabase']],
  ['Infrastructure & security', ['Docker', 'Linux', 'OWASP']],
] as const
const steps = [
  ['Discovery', 'Understand the problem, the users and the constraints.'],
  ['Planning', 'Agree scope, approach and priorities.'],
  ['Development', 'Build the solution in working increments.'],
  ['Testing', 'Verify behaviour, security and edge cases.'],
  ['Deployment', 'Release to production safely.'],
  ['Support', 'Keep the system running and improving.'],
] as const

export default function Home() {
  const q = useQuery({ queryKey: ['services'], queryFn: servicesService.list, staleTime: 5 * 60_000 })
  const projects = useQuery({ queryKey: ['projects'], queryFn: contentService.projects, staleTime: 5 * 60_000 })
  const profile = useQuery({ queryKey: ['company-profile'], queryFn: contentService.companyProfile, staleTime: 5 * 60_000 })
  const entryPrice = q.data ? lowestEntryPrice(q.data) : null
  const testimonials = useQuery({ queryKey: ['testimonials'], queryFn: contentService.testimonials, staleTime: 5 * 60_000 })
  const hasProjects = !!(projects.data && projects.data.length > 0)
  const cmsCapabilities = (profile.data?.capabilities ?? []).filter(Boolean)

  return (<>
    <SEO title={ROUTE_METADATA.home.title} description={ROUTE_METADATA.home.description} canonical={ROUTE_METADATA.home.canonicalPath} keywords={ROUTE_METADATA.home.keywords} schema={getProfessionalServiceSchema(q.data)} />

    <section className="relative overflow-hidden" aria-labelledby="hero-title">
      <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="container-page relative grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div>
          <p className="eyebrow">Software development · Cybersecurity</p>
          <h1 id="hero-title" className="mt-3 max-w-3xl text-4xl font-bold sm:text-5xl lg:text-6xl">Software that holds up when someone tries to break it.</h1>
          <p className="mt-6 max-w-xl text-lg text-muted">Geotech designs and builds web applications, APIs and databases, with security-aware implementation and clear service enquiries.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/start" className="btn btn-primary">Start a Project<ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/services" className="btn btn-secondary">See services and pricing</Link>
          </div>
          <ul className="hero-meta mt-8 grid max-w-xl gap-2 text-sm text-muted sm:grid-cols-2" aria-label="What to expect">
            {entryPrice && <li><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>Published prices, from <strong className="tabular font-semibold text-ink">{entryPrice}</strong></span></li>}
            <li><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>Private conversation page per project</span></li>
            <li><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>Security considered from the start</span></li>
          </ul>
        </div>
        <HeroVisual />
      </div>
    </section>

    <section className="bg-band" aria-labelledby="services-h"><div className="container-page section">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow="Services" id="services-h" title="What can be built and secured for you" />
        <Link to="/services" className="btn btn-secondary btn-sm">All services<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><Async q={q} empty="No services are published yet.">{d => d.filter(s => s.is_featured).slice(0, 6).map(s => <ServiceCard key={s.id} s={s} />)}</Async></div>
    </div></section>

    <section className="container-page section" aria-labelledby="capabilities-h">
      <SectionHeading eyebrow="Technical capabilities" id="capabilities-h" title="Technology across the full application stack" intro="Implementation experience spans frontend, backend, databases, infrastructure and security-minded system design." />
      {cmsCapabilities.length > 0 ? (
        <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="Technical capabilities">
          {cmsCapabilities.map((item, i) => <li key={`${item}-${i}`} className="badge !px-3.5 !py-1.5 !text-sm">{item}</li>)}
        </ul>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {defaultStack.map(([label, items]) => (
            <div key={label} className="stack-group">
              <h3 className="stack-label !font-mono">{label}</h3>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${label} technologies`}>
                {items.map(item => <li key={item} className="badge !px-3 !py-1.5 !text-sm">{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>

    {/* Hidden entirely when there are no published projects or the request fails: no placeholders. */}
    {hasProjects && (
      <section className="bg-band" aria-labelledby="projects-h">
        <div className="container-page section">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow="Selected work" id="projects-h" title="Selected projects" />
            <Link to="/projects" className="btn btn-secondary btn-sm">All projects<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{projects.data!.slice(0, 3).map(p => <ProjectCard key={p.id} p={p} />)}</div>
        </div>
      </section>
    )}

    <section className={hasProjects ? '' : 'bg-band'} aria-labelledby="why-h"><div className="container-page section grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:items-start">
      <div className="lg:sticky lg:top-24"><SectionHeading eyebrow="Why Geotech" id="why-h" title="Built carefully, explained plainly" intro="Four working habits you can check for yourself before and during a project." /></div>
      <div className="grid gap-5 sm:grid-cols-2">
        {why.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-6"><span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-soft text-accent"><Icon size={22} aria-hidden="true" /></span>
            <h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mt-2 text-muted">{text}</p></div>
        ))}
      </div>
    </div></section>

    <section className="section-dark" aria-labelledby="process-h"><div className="container-page section">
      <div className="max-w-2xl">
        <p className="eyebrow">Process</p>
        <h2 id="process-h" className="mt-2 text-3xl font-bold sm:text-4xl">How a project runs</h2>
        <p className="mt-3 text-lg text-white/75">Six stages from first conversation to ongoing support.</p>
      </div>
      <ol className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map(([s, d], i) => (
          <li key={s} className="relative border-t border-white/20 pt-4">
            <span className="font-mono text-sm font-medium text-accent-on-dark" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-1 text-lg font-bold"><span className="sr-only">Step {i + 1}: </span>{s}</h3>
            <p className="mt-1 text-white/75">{d}</p>
          </li>
        ))}
      </ol>
    </div></section>

    {/* Only real, published testimonials are shown. */}
    {testimonials.data && testimonials.data.length > 0 && (
      <section className="bg-band" aria-labelledby="t-h"><div className="container-page section">
        <SectionHeading eyebrow="Client feedback" id="t-h" title="What clients say" />
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {testimonials.data.slice(0, 4).map(x => (
            <figure key={x.id} className="card p-6"><Quote size={20} className="text-accent" aria-hidden="true" />
              <blockquote className="mt-3 text-lg">{x.quote}</blockquote>
              <figcaption className="mt-4 text-sm text-muted"><span className="font-semibold text-ink">{x.author}</span>{x.role && `, ${x.role}`}</figcaption></figure>
          ))}
        </div>
      </div></section>
    )}

    <CtaBand title="Have a project in mind?" text="Tell us what you need. You will get a reply by email and a private page to follow the conversation." />
  </>)
}
