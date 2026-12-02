/** Decorative illustration: a layered application stack guarded by a shield. No data, no claims, purely visual. */
export default function HeroVisual() {
  return (
    <svg viewBox="0 0 480 400" role="img" aria-label="Illustration of a layered application stack protected by a security shield" className="mx-auto h-auto w-full max-w-lg">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="40" y="250" width="320" height="86" rx="14" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
        <rect x="60" y="150" width="320" height="86" rx="14" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
        <rect x="80" y="50" width="320" height="86" rx="14" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
        {/* top layer: code */}
        <path d="M118 80l-16 13 16 13M146 80l16 13-16 13" stroke="var(--accent)" strokeWidth="3.5" />
        <rect x="184" y="78" width="120" height="8" rx="4" fill="var(--band)" /><rect x="184" y="98" width="84" height="8" rx="4" fill="var(--band)" />
        <circle cx="366" cy="93" r="7" fill="var(--accent)" />
        {/* middle layer: API / services */}
        <circle cx="104" cy="193" r="9" stroke="var(--muted)" strokeWidth="3" /><circle cx="138" cy="193" r="9" stroke="var(--muted)" strokeWidth="3" /><path d="M113 193h16" stroke="var(--muted)" strokeWidth="3" />
        <rect x="170" y="178" width="130" height="8" rx="4" fill="var(--band)" /><rect x="170" y="198" width="96" height="8" rx="4" fill="var(--band)" />
        {/* bottom layer: database */}
        <ellipse cx="96" cy="281" rx="22" ry="8" stroke="var(--muted)" strokeWidth="3" /><path d="M74 281v34c0 4.5 10 8 22 8s22-3.500 22-8v-34M74 298c0 4.500 10 8 22 8s22-3.500 22-8" stroke="var(--muted)" strokeWidth="3" />
        <rect x="150" y="280" width="140" height="8" rx="4" fill="var(--band)" /><rect x="150" y="300" width="100" height="8" rx="4" fill="var(--band)" />
        {/* shield */}
        <path d="M388 190c0 0-46-8-46-8v62c0 26 22 46 46 56 24-10 46-30 46-56v-62s-46 8-46 8z" transform="translate(-0 -10)" fill="var(--accent)" stroke="var(--bg)" strokeWidth="6" />
        <path d="M368 242l16 16 30-34" stroke="var(--on-accent)" strokeWidth="6" />
      </g>
    </svg>
  )
}
