import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { Project } from '../services/contentService'
export default function ProjectCard({ p, maxTags = 5 }: { p: Project; maxTags?: number }) {
  const [broken, setBroken] = useState(false)
  return (
    <article className="card card-hover group relative flex flex-col overflow-hidden">
      {p.image_url && !broken && (
        <div className="aspect-[16/9] w-full overflow-hidden border-b border-line bg-band">
          <img src={p.image_url} alt={`Screenshot of ${p.title}`} loading="lazy" decoding="async" width={640} height={360} onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-bold"><Link to={`/projects/${p.slug}`} className="after:absolute after:inset-0">{p.title}</Link></h3>
        <p className="mt-2 text-muted">{p.summary}</p>
        {p.technologies.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
            {p.technologies.slice(0, maxTags).map(t => <li key={t} className="chip">{t}</li>)}
            {p.technologies.length > maxTags && <li className="chip">+{p.technologies.length - maxTags}</li>}
          </ul>
        )}
        <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-accent" aria-hidden="true">Read case study<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
      </div>
    </article>
  )
}
