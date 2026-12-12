import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')
const distIndexPath = path.join(distDir, 'index.html')

if (!fs.existsSync(distIndexPath)) {
  console.error('dist/index.html does not exist. Run vite build first.')
  process.exit(1)
}

const baseHtml = fs.readFileSync(distIndexPath, 'utf-8')

const BASE_URL = (process.env.VITE_SITE_URL || process.env.PUBLIC_SITE_URL || 'https://geotech.example.com').replace(/\/+$/, '')
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png`

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const PRERENDER_ROUTES = [
  {
    path: '/',
    changefreq: 'weekly',
    priority: 1.0,
    title: 'Geotech — Secure web software for businesses',
    heading: 'Software that holds up when someone tries to break it.',
    description:
      'We build web applications, APIs, and databases for businesses, and audit them for security before attackers do. Transparent pricing up front.',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${BASE_URL}/#organization`,
          name: 'Geotech',
          alternateName: 'Nexyvon Technologies',
          url: BASE_URL,
          logo: `${BASE_URL}/android-chrome-512x512.png`,
          description: 'Full-stack development and cybersecurity services with clear pricing.',
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            url: `${BASE_URL}/contact`,
          },
        },
        {
          '@type': 'ProfessionalService',
          '@id': `${BASE_URL}/#professional-service`,
          name: 'Geotech',
          alternateName: 'Nexyvon Technologies',
          url: BASE_URL,
          image: DEFAULT_IMAGE,
          description: 'Full-stack web application development and professional cybersecurity assessment services.',
        },
      ],
    },
  },
  {
    path: '/services',
    changefreq: 'weekly',
    priority: 0.9,
    title: 'Services & Transparent Pricing — Geotech',
    heading: 'Services and pricing',
    description:
      'Clear, fixed and starting pricing for web development, full-stack applications, and cybersecurity auditing. Explore packages and deliverables.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: `${BASE_URL}/services` },
      ],
    },
  },
  {
    path: '/services/website-development',
    changefreq: 'monthly',
    priority: 0.8,
    title: 'Website Development — Geotech',
    heading: 'Website Development',
    description: 'Fast, secure business websites. A responsive, SEO-ready website built to convert visitors into customers.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Website Development',
      description: 'A responsive, SEO-ready website built to convert visitors into customers.',
      url: `${BASE_URL}/services/website-development`,
      provider: { '@id': `${BASE_URL}/#organization` },
    },
  },
  {
    path: '/services/web-application-development',
    changefreq: 'monthly',
    priority: 0.8,
    title: 'Web Application Development — Geotech',
    heading: 'Web Application Development',
    description: 'Custom web apps with accounts, dashboards and APIs. Full-stack applications designed around your workflow.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Web Application Development',
      description: 'Custom web apps with accounts, dashboards and APIs. Full-stack applications designed around your workflow.',
      url: `${BASE_URL}/services/web-application-development`,
      provider: { '@id': `${BASE_URL}/#organization` },
    },
  },
  {
    path: '/services/security-audit',
    changefreq: 'monthly',
    priority: 0.8,
    title: 'Security Audit — Geotech',
    heading: 'Security Audit',
    description: 'Find vulnerabilities before attackers do. A scoped review of your application or infrastructure with a prioritised fix list.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Security Audit',
      description: 'Find vulnerabilities before attackers do. A scoped review of your application or infrastructure with a prioritised fix list.',
      url: `${BASE_URL}/services/security-audit`,
      provider: { '@id': `${BASE_URL}/#organization` },
    },
  },
  {
    path: '/projects',
    changefreq: 'weekly',
    priority: 0.8,
    title: 'Projects & Case Studies — Geotech',
    heading: 'Projects',
    description: 'Case studies and software solutions engineered for performance, resilience, and strict data security. Review past work and results.',
  },
  {
    path: '/insights',
    changefreq: 'weekly',
    priority: 0.8,
    title: 'Insights & Technical Security Articles — Geotech',
    heading: 'Insights',
    description: 'Articles, best practices, and analysis on secure web architecture, API defense, rate limiting, and software resilience.',
  },
  {
    path: '/about',
    changefreq: 'monthly',
    priority: 0.8,
    title: 'About Geotech — Secure Software Development',
    heading: 'About Geotech',
    description: 'Learn about Geotech (Nexyvon Technologies): background, core values, technical capabilities, and commitment to building resilient software.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About Geotech',
      url: `${BASE_URL}/about`,
      mainEntity: { '@id': `${BASE_URL}/#organization` },
    },
  },
  {
    path: '/contact',
    changefreq: 'monthly',
    priority: 0.7,
    title: 'Contact Us — Geotech',
    heading: 'Contact',
    description: 'Get in touch for project requests, technical security consultations, or general inquiries. Direct communication with no lost emails.',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'ContactPage',
      name: 'Contact Geotech',
      url: `${BASE_URL}/contact`,
    },
  },
  {
    path: '/start',
    changefreq: 'monthly',
    priority: 0.7,
    title: 'Start a Project — Geotech',
    heading: 'Start a project',
    description: 'Submit your project details for full-stack development or a cybersecurity audit. Receive an initial review within two business days.',
  },
  {
    path: '/privacy',
    changefreq: 'yearly',
    priority: 0.3,
    title: 'Privacy Policy — Geotech',
    heading: 'Privacy Policy',
    description: 'How Geotech collects, uses, and protects project inquiry and client conversation data.',
  },
  {
    path: '/terms',
    changefreq: 'yearly',
    priority: 0.3,
    title: 'Terms of Service — Geotech',
    heading: 'Terms of Service',
    description: 'Terms governing use of the Geotech website, published pricing estimates, and project inquiries.',
  },
]

function renderRouteHtml(html, route) {
  let res = html
  const canonicalUrl = `${BASE_URL}${route.path}`
  const safeTitle = escapeHtml(route.title)
  const safeDesc = escapeHtml(route.description)
  const safeCanonical = escapeHtml(canonicalUrl)
  const safeImage = escapeHtml(DEFAULT_IMAGE)

  res = res.replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`)
  res = res.replace(
    /<meta\s+name=["']description["']\s+content=["'].*?["']\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  )
  res = res.replace(
    /<link\s+rel=["']canonical["']\s+href=["'].*?["']\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  )
  res = res.replace(/<meta\s+property=["']og:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`)
  res = res.replace(/<meta\s+property=["']og:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`)
  res = res.replace(/<meta\s+property=["']og:url["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:url" content="${safeCanonical}" />`)
  res = res.replace(/<meta\s+property=["']og:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:image" content="${safeImage}" />`)
  res = res.replace(/<meta\s+property=["']og:image:secure_url["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:image:secure_url" content="${safeImage}" />`)
  res = res.replace(/<meta\s+name=["']twitter:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
  res = res.replace(/<meta\s+name=["']twitter:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
  res = res.replace(/<meta\s+name=["']twitter:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:image" content="${safeImage}" />`)

  if (route.schema) {
    const schemaTag = `<script type="application/ld+json">${JSON.stringify(route.schema)}</script>`
    if (res.includes('<script type="application/ld+json">')) {
      res = res.replace(/<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>/i, schemaTag)
    } else {
      res = res.replace('</head>', `  ${schemaTag}\n  </head>`)
    }
  }

  // Provide semantic fallback content inside #root so non-JS crawlers see real content before hydration
  const fallbackBody = `<div id="root"><main style="max-width:48rem;margin:3rem auto;padding:0 1rem;font-family:system-ui,sans-serif"><h1>${escapeHtml(route.heading)}</h1><p>${safeDesc}</p><nav aria-label="Primary"><a href="/">Home</a> · <a href="/services">Services</a> · <a href="/projects">Projects</a> · <a href="/insights">Insights</a> · <a href="/about">About</a> · <a href="/contact">Contact</a> · <a href="/start">Start a Project</a></nav></main></div>`
  res = res.replace(/<div id="root"><\/div>/i, fallbackBody)

  return res
}

for (const route of PRERENDER_ROUTES) {
  const rendered = renderRouteHtml(baseHtml, route)
  if (route.path === '/') {
    fs.writeFileSync(distIndexPath, rendered, 'utf-8')
    console.log('Prerendered root / -> dist/index.html')
  } else {
    const outDir = path.join(distDir, route.path.replace(/^\//, ''))
    fs.mkdirSync(outDir, { recursive: true })
    const outPath = path.join(outDir, 'index.html')
    fs.writeFileSync(outPath, rendered, 'utf-8')
    console.log(`Prerendered ${route.path} -> ${path.relative(process.cwd(), outPath)}`)
  }
}

// Generate dist/sitemap.xml and dist/robots.txt from BASE_URL so build env overrides static placeholder domain
const sitemapEntries = PRERENDER_ROUTES.map((r) =>
  `  <url>\n    <loc>${escapeHtml(`${BASE_URL}${r.path}`)}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority.toFixed(1)}</priority>\n  </url>`
).join('\n')
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8')

const robotsTxt = `# Robots.txt for Geotech (${BASE_URL})
User-agent: *
Allow: /
Allow: /services
Allow: /services/
Allow: /projects
Allow: /insights
Allow: /insights/
Allow: /about
Allow: /contact
Allow: /start
Allow: /privacy
Allow: /terms

Disallow: /admin
Disallow: /admin/
Disallow: /c/

Sitemap: ${BASE_URL}/sitemap.xml
`
fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8')
console.log(`Generated dist/sitemap.xml and dist/robots.txt for ${BASE_URL}`)
