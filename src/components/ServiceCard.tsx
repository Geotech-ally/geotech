import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { formatPrice, type Service } from '../lib/money'
import { categoryLabel, serviceIcon } from './ui'

export default function ServiceCard({ s }: { s: Service }) {
  const Icon = serviceIcon(s.icon, s.category)
  return (
    <article className="card card-hover group relative flex flex-col p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-soft text-accent"><Icon size={22} aria-hidden="true" /></span>
        <span className="badge">{categoryLabel(s.category)}</span>
      </div>
      <h3 className="mt-4 text-xl font-bold">
        <Link to={`/services/${s.slug}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-accent">{s.name}</Link>
      </h3>
      <p className="mt-2 text-muted">{s.short_description}</p>
      <ul className="mt-4 space-y-1.5 text-sm">{s.features.slice(0, 3).map(f => <li key={f} className="flex items-start gap-2"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>{f}</span></li>)}</ul>
      <div className="mt-auto pt-6">
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <p className="font-semibold text-accent">{formatPrice(s)}</p>
          <span className="inline-flex items-center gap-1 text-sm font-semibold" aria-hidden="true">Details<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
        </div>
      </div>
    </article>
  )
}
