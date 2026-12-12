import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { ArrowRight, AlertTriangle, Inbox, Code2, ShieldCheck, Server, Layers, Globe, Database, Wrench, Smartphone, type LucideIcon } from 'lucide-react'

/** Page title block used by inner pages so every page opens the same way. */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-band">
      <div className="container-page py-12 lg:py-16">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 max-w-3xl text-4xl font-bold sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>}
        {children}
      </div>
    </header>
  )
}

export function SectionHeading({ eyebrow, title, intro, id }: { eyebrow?: string; title: string; intro?: ReactNode; id?: string }) {
  return (
    <div className="max-w-2xl">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 id={id} className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h2>
      {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {it.to ? <Link to={it.to} className="hover:text-accent hover:underline">{it.label}</Link> : <span aria-current="page" className="text-ink">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function CtaBand({ title, text, to = '/start', label = 'Start a Project' }: { title: string; text?: string; to?: string; label?: string }) {
  return (
    <section className="bg-band" aria-label="Start a project">
      <div className="container-page section text-center">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">{title}</h2>
        {text && <p className="mx-auto mt-3 max-w-xl text-lg text-muted">{text}</p>}
        <Link to={to} className="btn btn-primary mt-7">{label}<ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </section>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} />
}

export function CardSkeleton() {
  return (
    <div className="card p-6" aria-hidden="true">
      <Skeleton className="h-10 w-10" /><Skeleton className="mt-4 h-5 w-2/3" /><Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-2 h-4 w-5/6" />
    </div>
  )
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="col-span-full flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <Inbox className="text-muted" size={28} aria-hidden="true" />
      <p className="mt-3 font-display text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-md text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="col-span-full flex items-start gap-3 rounded-xl border border-danger/40 bg-danger-soft p-4 text-danger">
      <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div><p>{message}</p>{onRetry && <button onClick={onRetry} className="mt-2 cursor-pointer font-semibold underline">Try again</button>}</div>
    </div>
  )
}

const ICONS: Record<string, LucideIcon> = {
  code: Code2, development: Code2, web: Globe, website: Globe, security: ShieldCheck, cybersecurity: ShieldCheck, shield: ShieldCheck,
  infrastructure: Server, server: Server, support: Wrench, wrench: Wrench, database: Database, mobile: Smartphone, digital: Layers, layers: Layers,
}
/** Resolve an icon from the service's own `icon` field first, then its category, then a neutral default. */
export function serviceIcon(icon?: string | null, category?: string | null): LucideIcon {
  const key = (icon || '').toLowerCase().trim(), cat = (category || '').toLowerCase().trim()
  return ICONS[key] ?? ICONS[cat] ?? Layers
}
export function categoryLabel(c: string) {
  const t = c.replace(/[_-]+/g, ' ').trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Services'
}
