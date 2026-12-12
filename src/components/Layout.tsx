import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MessageCircle, Menu, X, Mail, Phone, MapPin, Linkedin, Github, Facebook, Instagram, Sun, Moon } from 'lucide-react'
import { servicesService } from '../services/servicesService'
import { contentService } from '../services/contentService'
import { applyTheme, getStoredTheme, resolveIsDark, saveAndApplyTheme, type ThemePreference } from '../lib/theme'

const links = [['/', 'Home'], ['/services', 'Services'], ['/projects', 'Projects'], ['/insights', 'Insights'], ['/about', 'About'], ['/contact', 'Contact']] as const
const wa = import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '')
const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-[0.95rem] transition-colors ${isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:bg-band hover:text-ink'}`

function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 font-display text-xl font-bold" aria-label="Geotech home">
      <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8" />
      <span className={light ? 'text-white' : ''}>Geotech</span>
    </Link>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const [themePref, setThemePref] = useState<ThemePreference>(() => getStoredTheme())
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(getStoredTheme()))
  const { pathname } = useLocation()
  const menuBtn = useRef<HTMLButtonElement>(null)
  const isStartPage = pathname === '/start'

  useEffect(() => {
    setIsDark(applyTheme(themePref))
    if (themePref !== 'system') return
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)')
    const syncColorScheme = () => setIsDark(applyTheme('system'))
    colorScheme.addEventListener('change', syncColorScheme)
    return () => colorScheme.removeEventListener('change', syncColorScheme)
  }, [themePref])

  const toggleTheme = () => {
    const next: ThemePreference = isDark ? 'light' : 'dark'
    setThemePref(next)
    setIsDark(saveAndApplyTheme(next))
  }

  useEffect(() => { setOpen(false) }, [pathname])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); menuBtn.current?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const services = useQuery({ queryKey: ['services'], queryFn: servicesService.list, staleTime: 5 * 60_000 })
  const profile = useQuery({ queryKey: ['company-profile'], queryFn: contentService.companyProfile, staleTime: 5 * 60_000 })
  const c = profile.data?.contact ?? {}
  const email = str(c.email), phone = str(c.phone), address = str(c.address), linkedin = str(c.linkedin), github = str(c.github)
  const facebook = str(c.facebook), instagram = str(c.instagram)
  const waNumber = (str(c.whatsapp) || wa || '').replace(/[^\d]/g, '')

  return (<>
    <a href="#main" className="sr-only z-50 rounded bg-accent px-4 py-2 font-semibold text-[var(--on-accent)] focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to main content</a>
    <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
      <nav aria-label="Main" className="container-page flex items-center gap-3 py-2.5">
        <Brand />
        <ul className="ml-6 hidden flex-1 items-center gap-1 lg:flex">
          {links.map(([to, l]) => <li key={to}><NavLink to={to} end={to === '/'} className={navCls}>{l}</NavLink></li>)}
        </ul>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="btn btn-ghost h-10 w-10 !min-h-0 !p-0 text-muted hover:text-ink"
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <Link
            to="/start"
            aria-current={isStartPage ? 'page' : undefined}
            className={`btn btn-sm hidden sm:inline-flex ${isStartPage ? 'btn-secondary border-accent text-accent' : 'btn-primary'}`}
          >
            Start a Project
          </Link>
          <button ref={menuBtn} onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} className="btn btn-ghost h-11 w-11 !min-h-0 !p-0 lg:hidden">
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </nav>
      {open && (
        <>
          <div
            className="fixed inset-0 top-[3.75rem] z-20 bg-black/40 backdrop-blur-[1px] lg:hidden"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <div id="mobile-menu" className="relative z-30 border-t border-line bg-bg lg:hidden">
            <ul className="container-page grid gap-1 py-3">
              {links.map(([to, l]) => <li key={to}><NavLink to={to} end={to === '/'} className={(s) => `block ${navCls(s)} !py-3 text-base`}>{l}</NavLink></li>)}
              <li className="pt-2"><Link to="/start" aria-current={isStartPage ? 'page' : undefined} className="btn btn-primary w-full">Start a Project</Link></li>
            </ul>
          </div>
        </>
      )}
    </header>

    <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none"><Outlet /></main>

    <footer className="bg-footer text-white/85">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Brand light />
          <p className="mt-4 max-w-xs text-sm text-white/70">Full-stack development and cybersecurity for businesses that need software they can trust.</p>
          <Link to="/start" className="btn btn-primary btn-sm mt-5">Start a Project</Link>
        </div>
        <nav aria-label="Footer">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-white">Explore</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {links.map(([to, l]) => <li key={to}><Link className="underline-offset-4 hover:text-white hover:underline" to={to}>{l}</Link></li>)}
            <li><Link className="underline-offset-4 hover:text-white hover:underline" to="/start">Start a Project</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer services">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-white">Services</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {(services.data ?? []).slice(0, 6).map(s => <li key={s.id}><Link className="underline-offset-4 hover:text-white hover:underline" to={`/services/${s.slug}`}>{s.name}</Link></li>)}
            <li><Link className="underline-offset-4 hover:text-white hover:underline" to="/services">All services and pricing</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-white">Contact</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {email && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={`mailto:${email}`}><Mail size={16} aria-hidden="true" />{email}</a></li>}
            {phone && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone size={16} aria-hidden="true" />{phone}</a></li>}
            {waNumber && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true" />Chat on WhatsApp</a></li>}
            {address && <li className="inline-flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{address}</li>}
            {/^https?:\/\//i.test(linkedin) && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} aria-hidden="true" />LinkedIn</a></li>}
            {/^https?:\/\//i.test(github) && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={github} target="_blank" rel="noreferrer"><Github size={16} aria-hidden="true" />GitHub</a></li>}
            {/^https?:\/\//i.test(facebook) && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={facebook} target="_blank" rel="noreferrer"><Facebook size={16} aria-hidden="true" />Facebook</a></li>}
            {/^https?:\/\//i.test(instagram) && <li><a className="inline-flex items-center gap-2 hover:text-white hover:underline" href={instagram} target="_blank" rel="noreferrer"><Instagram size={16} aria-hidden="true" />Instagram</a></li>}
            <li><Link className="underline-offset-4 hover:text-white hover:underline" to="/contact">Contact page</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15 py-4 text-xs text-white/70">
        <div className="container-page flex flex-wrap items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} Geotech. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link className="underline-offset-4 hover:text-white hover:underline" to="/privacy">Privacy Policy</Link>
            <Link className="underline-offset-4 hover:text-white hover:underline" to="/terms">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer></>)
}
