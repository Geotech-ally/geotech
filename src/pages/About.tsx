import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Mail, MapPin, Phone, Quote, Target, Eye, Globe } from 'lucide-react'
import { contentService } from '../services/contentService'
import { toSafeParagraphs } from '../lib/safeText'
import SEO from '../components/SEO'
import { CtaBand, ErrorState, SectionHeading, Skeleton } from '../components/ui'
import { ROUTE_METADATA, getOrganizationSchema } from '../lib/seoConfig'

const clean = (a?: string[]) => (a ?? []).filter(Boolean)
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '')
const Paras = ({ items, cls = '' }: { items: string[]; cls?: string }) => <>{items.map((p, i) => <p key={i} className={`mt-4 first:mt-0 ${cls}`}>{p}</p>)}</>

export default function About() {
  const t = useQuery({ queryKey: ['testimonials'], queryFn: contentService.testimonials })
  const p = useQuery({ queryKey: ['company-profile'], queryFn: contentService.companyProfile })
  const profile = p.data
  const companyName = profile?.company_name || 'Geotech'
  const intro = toSafeParagraphs(profile?.introduction), background = toSafeParagraphs(profile?.background)
  const mission = toSafeParagraphs(profile?.mission), vision = toSafeParagraphs(profile?.vision)
  const values = clean(profile?.core_values), objectives = clean(profile?.objectives), capabilities = clean(profile?.capabilities)
  const gallery = profile?.supporting_images ?? [], team = profile?.team ?? []
  const c = profile?.contact ?? {}
  const email = str(c.email), professionalEmail = str(c.professional_email), phone = str(c.phone), address = str(c.address), website = str(c.website)

  return (<>
    <SEO title={companyName === 'Geotech' ? 'About Geotech' : `About ${companyName} — Geotech`} description={profile?.introduction || ROUTE_METADATA.about.description} canonical={ROUTE_METADATA.about.canonicalPath}
      keywords={ROUTE_METADATA.about.keywords} schema={getOrganizationSchema()} breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }]} />

    <header className="border-b border-line bg-band"><div className={`container-page grid items-center gap-10 py-12 lg:py-16 ${profile?.hero_image_url ? 'lg:grid-cols-2' : ''}`}>
      <div>
        <p className="eyebrow">About us</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl">About {companyName}</h1>
        {p.isPending && <div role="status" className="mt-6"><span className="sr-only">Loading company profile…</span><Skeleton className="h-4 w-full" /><Skeleton className="mt-2 h-4 w-5/6" /></div>}
        {intro.length > 0 && <div className="mt-5 text-lg text-muted"><Paras items={intro} /></div>}
        {!p.isPending && !p.isError && !profile && <p className="mt-5 text-lg text-muted">Company information is being prepared. Please check back soon.</p>}
        {!p.isPending && !p.isError && profile && intro.length === 0 && <p className="mt-5 text-lg text-muted">Company introduction will be available soon.</p>}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row"><Link to="/start" className="btn btn-primary">Start a Project</Link><Link to="/services" className="btn btn-secondary">Our services</Link></div>
      </div>
      {profile?.hero_image_url && <img src={profile.hero_image_url} alt={companyName} width={800} height={600} decoding="async" className="aspect-[4/3] w-full rounded-xl border border-line object-cover shadow-[var(--shadow-md)]" />}
    </div></header>

    {p.isError && <div className="container-page section"><ErrorState message="Company profile could not be loaded right now. Please try again later." onRetry={() => p.refetch()} /></div>}

    {background.length > 0 && <section className="container-page section grid gap-8 lg:grid-cols-[1fr_2fr]" aria-labelledby="story">
      <SectionHeading eyebrow="Our story" id="story" title="Background" /><div className="max-w-3xl text-lg"><Paras items={background} /></div></section>}

    {(mission.length > 0 || vision.length > 0) && <section className="bg-band" aria-label="Mission and vision"><div className="container-page section grid gap-6 md:grid-cols-2">
      {mission.length > 0 && <div className="card p-7"><Target className="text-accent" aria-hidden="true" /><h2 className="mt-3 text-2xl font-bold">Mission</h2><div className="mt-3 text-lg"><Paras items={mission} /></div></div>}
      {vision.length > 0 && <div className="card p-7"><Eye className="text-accent" aria-hidden="true" /><h2 className="mt-3 text-2xl font-bold">Vision</h2><div className="mt-3 text-lg"><Paras items={vision} /></div></div>}
    </div></section>}

    {values.length > 0 && <section className="container-page section" aria-labelledby="values">
      <SectionHeading eyebrow="What guides us" id="values" title="Core values" />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{values.map((v, i) => <li key={`${v}-${i}`} className="card flex items-start gap-3 p-5"><CheckCircle2 size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>{v}</span></li>)}</ul></section>}

    {objectives.length > 0 && <section className="bg-band" aria-labelledby="obj"><div className="container-page section">
      <SectionHeading eyebrow="Where we are heading" id="obj" title="Objectives" />
      <ol className="mt-8 grid gap-4 md:grid-cols-2">{objectives.map((o, i) => <li key={`${o}-${i}`} className="card flex gap-4 p-5"><span className="font-display text-2xl font-bold text-accent" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span>{o}</span></li>)}</ol>
    </div></section>}

    {capabilities.length > 0 && <section className="container-page section" aria-labelledby="cap">
      <SectionHeading eyebrow="Expertise" id="cap" title="Technical capabilities" />
      <ul className="mt-8 flex flex-wrap gap-2">{capabilities.map((v, i) => <li key={`${v}-${i}`} className="badge !px-4 !py-1.5 !text-sm">{v}</li>)}</ul></section>}

    {team.length > 0 && <section className="bg-band" aria-labelledby="team"><div className="container-page section">
      <SectionHeading eyebrow="People" id="team" title="Professional technical leadership" />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{team.map((m, i) => (
        <li key={`${m.name}-${i}`} className="card p-6">
          {m.image_url && <img src={m.image_url} alt={m.name} width={80} height={80} loading="lazy" decoding="async" className="mb-4 h-20 w-20 rounded-full object-cover" />}
          <p className="font-display text-lg font-bold">{m.name}</p>{m.role && <p className="text-sm text-accent">{m.role}</p>}
          {m.bio && toSafeParagraphs(m.bio).map((bp, j) => <p key={j} className="mt-3 text-sm text-muted">{bp}</p>)}
        </li>))}</ul></div></section>}

    {gallery.length > 0 && <section className="container-page section" aria-labelledby="gal">
      <SectionHeading id="gal" title="Gallery" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">{gallery.map((url, i) => <img key={`${url}-${i}`} src={url} alt={`${companyName} supporting image ${i + 1}`} loading="lazy" decoding="async" width={600} height={450} className="aspect-[4/3] w-full rounded-lg border border-line object-cover" />)}</div></section>}

    <section className="bg-band" aria-labelledby="tst"><div className="container-page section">
      <SectionHeading eyebrow="Client feedback" id="tst" title="What clients say" />
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {t.isPending && <p role="status" className="text-muted">Loading testimonials…</p>}
        {t.isError && <ErrorState message="Testimonials couldn’t be loaded. Please refresh to try again." onRetry={() => t.refetch()} />}
        {t.data?.length === 0 && !t.isError && <p className="text-muted">Client testimonials will appear here.</p>}
        {t.data?.map(x => <figure key={x.id} className="card p-6"><Quote size={20} className="text-accent" aria-hidden="true" /><blockquote className="mt-3 text-lg">{x.quote}</blockquote>
          <figcaption className="mt-4 text-sm text-muted"><span className="font-semibold text-ink">{x.author}</span>{x.role && `, ${x.role}`}</figcaption></figure>)}
      </div></div></section>

    {(email || professionalEmail || phone || address || website) && <section className="container-page section" aria-labelledby="ci">
      <SectionHeading id="ci" title="Contact information" />
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {email && <li className="card flex items-start gap-3 p-5"><Mail size={20} className="text-accent" aria-hidden="true" /><a className="break-all hover:underline" href={`mailto:${email}`}>{email}</a></li>}
        {professionalEmail && <li className="card flex items-start gap-3 p-5"><Mail size={20} className="text-accent" aria-hidden="true" /><a className="break-all hover:underline" href={`mailto:${professionalEmail}`}>{professionalEmail}</a><span className="text-xs text-muted">Professional contact</span></li>}
        {phone && <li className="card flex items-start gap-3 p-5"><Phone size={20} className="text-accent" aria-hidden="true" /><a className="hover:underline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></li>}
        {address && <li className="card flex items-start gap-3 p-5"><MapPin size={20} className="text-accent" aria-hidden="true" /><span>{address}</span></li>}
        {/^https?:\/\//i.test(website) && <li className="card flex items-start gap-3 p-5"><Globe size={20} className="text-accent" aria-hidden="true" /><a className="break-all hover:underline" href={website} target="_blank" rel="noreferrer">{website.replace(/^https?:\/\//i, '')}</a></li>}
      </ul></section>}

    <CtaBand title="Let's talk about your project" text="Send an enquiry and get a reply by email." />
  </>)
}
