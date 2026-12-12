import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import Home from './pages/Home'
import Services from './pages/Services'
import ServiceDetail from './pages/ServiceDetail'
import Start from './pages/Start'
import Contact from './pages/Contact'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import About from './pages/About'
import { InsightsList, InsightPost } from './pages/Insights'
import { PrivacyPolicy, TermsOfService } from './pages/Legal'
import NotFound from './pages/NotFound'
import { isSupabaseConfigured, supabaseConfigError } from './lib/supabase'
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource-variable/source-sans-3/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './index.css'

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Login = lazy(() => import('./pages/admin/Login'))
const ResetPassword = lazy(() => import('./pages/admin/ResetPassword'))
const Inquiries = lazy(() => import('./pages/admin/Inquiries'))
const Conversations = lazy(() => import('./pages/admin/Conversations'))
const AdminServices = lazy(() => import('./pages/admin/AdminServices'))
const ClientConversation = lazy(() => import('./pages/ClientConversation'))
const ContentEditor = lazy(() => import('./pages/admin/ContentEditor'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function AppShell() {
  if (!isSupabaseConfigured) {
    return (
      <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
        <div role="alert" className="card max-w-lg p-8 text-center">
          <p className="eyebrow justify-center">Configuration Required</p>
          <h1 className="mt-3 text-2xl font-bold">Service not configured</h1>
          <p className="mt-3 text-muted">{supabaseConfigError}</p>
        </div>
      </div>
    )
  }

  return (
    <Suspense fallback={<p role="status" className="p-10 text-muted">Loading…</p>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="services" element={<Services />} />
          <Route path="services/:slug" element={<ServiceDetail />} />
          <Route path="start" element={<Start />} />
          <Route path="contact" element={<Contact />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:slug" element={<ProjectDetail />} />
          <Route path="about" element={<About />} />
          <Route path="insights" element={<InsightsList />} />
          <Route path="insights/:slug" element={<InsightPost />} />
          <Route path="privacy" element={<PrivacyPolicy />} />
          <Route path="terms" element={<TermsOfService />} />
          <Route path="c/:token" element={<ClientConversation />} />
          <Route path="admin/login" element={<Login />} />
          <Route path="admin/reset-password" element={<ResetPassword />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Inquiries />} />
          <Route path="conversations" element={<Conversations />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="content/:table" element={<ContentEditor />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
