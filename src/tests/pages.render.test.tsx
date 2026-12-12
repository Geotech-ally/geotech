// @vitest-environment node
// Render smoke test: each public page is rendered to HTML with seeded query data, so crashes, bad imports
// and missing-data handling are caught without a browser. It does NOT verify layout, styling or interactions.
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('../lib/supabase', () => ({ isSupabaseConfigured: true, supabaseConfigError: null, supabase: { from: vi.fn(), auth: { onAuthStateChange: vi.fn() } } }))

import Home from '../pages/Home'
import Services from '../pages/Services'
import ServiceDetail from '../pages/ServiceDetail'
import Projects from '../pages/Projects'
import ProjectDetail from '../pages/ProjectDetail'
import About from '../pages/About'
import Contact from '../pages/Contact'
import Start from '../pages/Start'
import { InsightsList, InsightPost } from '../pages/Insights'
import { PrivacyPolicy, TermsOfService } from '../pages/Legal'
import NotFound from '../pages/NotFound'

const service = { id: '11111111-1111-4111-8111-111111111111', name: 'Web Application Development', slug: 'web-app', short_description: 'Custom web apps.', description: 'Para one.\n\nPara two.',
  category: 'development', starting_price: 150000, pricing_type: 'starting_from', currency: 'KES', estimated_duration: '4-8 weeks', features: ['Auth', 'API', 'Database', 'Deploy'], is_featured: true, icon: null, image_url: null }
const project = { id: 'p1', title: 'Clinic Referral Platform', slug: 'clinic', summary: 'Referral tracking.', problem: 'Paper referrals.', solution: 'A web platform.', result: null, technologies: ['React', 'Supabase', 'TypeScript'], image_url: 'https://example.com/a.png', repository_url: 'https://github.com/example/clinic' }
const post = { id: 'b1', title: 'Hardening a Supabase app', slug: 'hardening', excerpt: 'Row level security.', published_at: '2026-01-05T00:00:00Z', body: 'Intro paragraph.\n\n## A heading\n\n- Bullet one\n- Bullet two\n\n```\nselect 1;\n\nselect 2;\n```\n\nClosing.' }
const post2 = { ...post, id: 'b2', slug: 'second', title: 'Second post' }
const profile = { id: 'c1', slug: 'x', company_name: 'Nexyvon Technologies', introduction: 'Intro text.', background: 'Bg.', mission: 'Mission text.', vision: 'Vision text.', core_values: ['Integrity'], objectives: ['Ship'], capabilities: ['React'],
  team: [{ name: 'A Person', role: 'Engineer' }], contact: { email: 'hello@example.com', linkedin: 'javascript:alert(1)' }, hero_image_url: null, supporting_images: [], is_published: true }

function page(path: string, route: string, el: JSX.Element, seeded = true) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  if (seeded) {
    qc.setQueryData(['services'], [service]); qc.setQueryData(['service', 'web-app'], service)
    qc.setQueryData(['projects'], [project]); qc.setQueryData(['project', 'clinic'], project)
    qc.setQueryData(['testimonials'], [{ id: 't1', author: 'Real Client', role: 'CTO', quote: 'Great work.' }])
    qc.setQueryData(['company-profile'], profile)
    qc.setQueryData(['posts'], [post, post2]); qc.setQueryData(['post', 'hardening'], post)
  }
  return renderToString(<QueryClientProvider client={qc}><MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={el} /></Routes></MemoryRouter></QueryClientProvider>)
}

describe('public pages render', () => {
  it('Home shows hero, service, project, testimonial and process', () => {
    const h = page('/', '/', <Home />)
    for (const t of ['Software that holds up', 'Web Application Development', 'Clinic Referral Platform', 'Real Client', 'Discovery', 'Support']) expect(h).toContain(t)
  })
  it('Home omits projects and testimonials sections when there are none (no placeholders)', () => {
    const qc = new QueryClient(); qc.setQueryData(['services'], [service]); qc.setQueryData(['projects'], []); qc.setQueryData(['testimonials'], [])
    const h = renderToString(<QueryClientProvider client={qc}><MemoryRouter initialEntries={['/']}><Home /></MemoryRouter></QueryClientProvider>)
    expect(h).not.toContain('Selected projects'); expect(h).not.toContain('What clients say')
  })
  it('Services groups by category and links to detail', () => {
    const h = page('/services', '/services', <Services />)
    expect(h).toContain('Development'); expect(h).toContain('/services/web-app'); expect(h).toContain('Starting from KSh 150,000')
  })
  it('ServiceDetail shows price, duration, features and quote CTA', () => {
    const h = page('/services/web-app', '/services/:slug', <ServiceDetail />)
    for (const t of ['4-8 weeks', 'Auth', 'Para two.', '/start?service=web-app']) expect(h).toContain(t)
  })
  it('Projects and ProjectDetail render only fields that exist', () => {
    expect(page('/projects', '/projects', <Projects />)).toContain('Clinic Referral Platform')
    const d = page('/projects/clinic', '/projects/:slug', <ProjectDetail />)
    expect(d).toContain('Paper referrals.'); expect(d).toContain('A web platform.'); expect(d).not.toContain('Outcome')
  })
  it('About renders profile sections and refuses non-http LinkedIn/website URLs', () => {
    const h = page('/about', '/about', <About />)
    for (const t of ['Mission text.', 'Integrity', 'A Person', 'hello@example.com', 'Real Client']) expect(h).toContain(t)
    expect(h).not.toContain('javascript:')
  })
  it('Contact shows only configured channels', () => {
    const h = page('/contact', '/contact', <Contact />)
    expect(h).toContain('hello@example.com'); expect(h).not.toContain('javascript:')
  })
  it('Start renders grouped fieldsets with required markers and the honeypot', () => {
    const h = page('/start', '/start', <Start />)
    expect(h.match(/<fieldset/g)?.length).toBe(3); expect(h).toContain('Project description'); expect(h).toContain('name="website"')
  })
  it('Insights list and post render; code fences, lists and headings are rendered as text', () => {
    expect(page('/insights', '/insights', <InsightsList />)).toContain('Second post')
    const h = page('/insights/hardening', '/insights/:slug', <InsightPost />)
    expect(h).toContain('<h2>A heading</h2>'); expect(h).toContain('<ul'); expect(h).toContain('Bullet one'); expect(h).toContain('<pre'); expect(h).toContain('select 1;'); expect(h).toContain('More articles')
  })
  it('Legal pages render Privacy Policy and Terms of Service', () => {
    expect(page('/privacy', '/privacy', <PrivacyPolicy />)).toContain('Privacy Policy')
    expect(page('/terms', '/terms', <TermsOfService />)).toContain('Terms of Service')
  })
  it('Pages render loading skeletons (not crashes) before data arrives', () => {
    expect(page('/services', '/services', <Services />, false)).toContain('Loading')
    expect(page('/projects/x', '/projects/:slug', <ProjectDetail />, false)).toContain('Loading')
  })
  it('NotFound renders', () => { expect(page('/zzz', '*', <NotFound />)).toContain('Page not found') })
})
