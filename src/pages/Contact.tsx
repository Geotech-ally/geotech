import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Facebook, Github, Instagram, Linkedin, Mail, MapPin, MessageCircle, Phone, Rocket, type LucideIcon } from 'lucide-react'
import SEO from '../components/SEO'
import { PageHeader } from '../components/ui'
import { contentService } from '../services/contentService'
import { ROUTE_METADATA } from '../lib/seoConfig'
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '')
const wa = import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined
function Channel({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return <li className="card flex items-start gap-4 p-5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"><Icon size={22} aria-hidden="true" /></span>
    <div className="min-w-0"><h2 className="font-sans text-base font-semibold">{title}</h2><div className="mt-0.5 break-words text-muted">{children}</div></div></li>
}
export default function Contact() {
  const profile = useQuery({ queryKey: ['company-profile'], queryFn: contentService.companyProfile, staleTime: 5 * 60_000 })
  const c = profile.data?.contact ?? {}
  const email = str(c.email), professionalEmail = str(c.professional_email), phone = str(c.phone), address = str(c.address)
  const linkedin = str(c.linkedin), github = str(c.github), facebook = str(c.facebook), instagram = str(c.instagram)
  const waNumber = (str(c.whatsapp) || wa || '').replace(/[^\d]/g, '')
  return (<>
    <SEO title={ROUTE_METADATA.contact.title} description={ROUTE_METADATA.contact.description} canonical={ROUTE_METADATA.contact.canonicalPath} keywords={ROUTE_METADATA.contact.keywords}
      breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }]} />
    <PageHeader eyebrow="Get in touch" title="Contact" intro="Questions and project requests both go through one form, so nothing gets lost in an inbox." />
    <div className="container-page section grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <div className="card flex flex-col items-start p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-[var(--on-accent)]"><Rocket size={24} aria-hidden="true" /></span>
        <h2 className="mt-5 text-3xl font-bold">Send a message or start a project</h2>
        <p className="mt-3 max-w-lg text-lg text-muted">Tell us what you need, your budget and your timeline. You get a reply by email, plus a private page to follow the conversation and share files.</p>
        <Link to="/start" className="btn btn-primary mt-6">Open the enquiry form<ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      <ul className="grid content-start gap-4" aria-label="Other ways to get in touch">
        {waNumber && <Channel icon={MessageCircle} title="WhatsApp"><a className="font-semibold text-accent hover:underline" href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a></Channel>}
        {email && <Channel icon={Mail} title="Email"><a className="hover:text-accent hover:underline" href={`mailto:${email}`}>{email}</a></Channel>}
        {professionalEmail && <Channel icon={Mail} title="Professional email"><a className="hover:text-accent hover:underline" href={`mailto:${professionalEmail}`}>{professionalEmail}</a></Channel>}
        {phone && <Channel icon={Phone} title="Phone"><a className="hover:text-accent hover:underline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></Channel>}
        {address && <Channel icon={MapPin} title="Location">{address}</Channel>}
        {/^https?:\/\//i.test(linkedin) && <Channel icon={Linkedin} title="LinkedIn"><a className="hover:text-accent hover:underline" href={linkedin} target="_blank" rel="noreferrer">Visit profile</a></Channel>}
        {/^https?:\/\//i.test(github) && <Channel icon={Github} title="GitHub"><a className="hover:text-accent hover:underline" href={github} target="_blank" rel="noreferrer">View repositories</a></Channel>}
        {/^https?:\/\//i.test(facebook) && <Channel icon={Facebook} title="Facebook"><a className="hover:text-accent hover:underline" href={facebook} target="_blank" rel="noreferrer">Visit profile</a></Channel>}
        {/^https?:\/\//i.test(instagram) && <Channel icon={Instagram} title="Instagram"><a className="hover:text-accent hover:underline" href={instagram} target="_blank" rel="noreferrer">Visit profile</a></Channel>}
        {profile.isSuccess && !waNumber && !email && !professionalEmail && !phone && !address && <li className="text-muted">The enquiry form is the best way to get in touch.</li>}
      </ul>
    </div>
  </>)
}
