# Geotech

Geotech is a business website for web application development and cybersecurity services. It combines a public portfolio and service catalogue with project inquiries, private client conversations, and an administrator dashboard.

## Features

- Responsive public pages for services, projects, company information, and insights
- Supabase-backed content management for services, projects, testimonials, and blog posts
- Project inquiry and token-protected client messaging workflows
- Admin dashboard for inquiries, conversations, services, and published content
- Supabase Edge Function API with server-side validation, rate limiting, and queued email notifications
- Prerendered public pages, route-specific metadata, sitemap, and social-sharing assets

## Tech stack

- React, TypeScript, Vite, and Tailwind CSS
- Supabase Auth, Postgres, Storage, and Edge Functions
- Upstash Redis for public API rate limiting
- Resend-compatible provider for transactional email
- Netlify or Vercel for static hosting

## Getting started

### Prerequisites

- Node.js 20 or later and npm
- A Supabase project
- Supabase CLI for database migrations and Edge Function deployment

### Local development

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env` and set the frontend values:

   ```dotenv
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<supabase-anon-key>
   VITE_SITE_URL=http://localhost:5173
   # Optional
   VITE_WHATSAPP_NUMBER=<international-number>
   ```

   These `VITE_` values are included in the browser bundle. Never put service-role, Redis, or email-provider credentials in them.

3. Start the development server:

   ```bash
   npm run dev
   ```

### Database and admin setup

Link the Supabase CLI to your project, then apply the migrations in order:

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

The migrations in `supabase/migrations/` create the schema, access policies, content tables, notification queue, and supporting functions. Review the migrations and apply them to a staging project before production.

To grant dashboard access, first create the user's account through Supabase Auth. Then promote that user's UUID in the SQL Editor:

```sql
insert into public.profiles (id, role)
values ('<auth-user-uuid>', 'admin')
on conflict (id) do update set role = 'admin';
```

The admin dashboard is available at `/admin`; client conversation links use `/c/<token>`.

## Public API and notifications

Deploy the Supabase Edge Function used by public inquiry and client conversation flows:

```bash
supabase functions deploy public-api
```

Configure the function's server-side secrets in the Supabase project. Production requires the Supabase service-role and anon keys, Upstash Redis credentials, and the real frontend origin in `PUBLIC_API_ALLOWED_ORIGINS`. Redis-backed limits fail closed: sensitive public actions return an error if Redis is unavailable or not configured. Configure email-provider and notification-worker secrets if enabling transactional email and scheduled retries.

The API deployment and operational details—including CORS, trusted client IP settings, email delivery, worker scheduling, and secret names—are documented in [`supabase/functions/public-api/README.md`](supabase/functions/public-api/README.md). See [`docs/PRODUCTION.md`](docs/PRODUCTION.md) for deployment readiness and monitoring guidance.

## Build, tests, and deployment

```bash
npm run test
npm run build
```

The build runs TypeScript project checks, creates the Vite production bundle, and prerenders eligible public routes to `dist/`. Deploy `dist/` to Netlify or Vercel; hosting configuration is included in `netlify.toml` and `vercel.json`.

Set `VITE_SITE_URL` to the canonical production origin in the build environment so canonical links and prerendered SEO metadata use the correct domain. Keep frontend and Supabase function configuration aligned with the deployed site origin.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/pages/` | Public, client portal, and admin pages |
| `src/services/` and `src/lib/` | Data access, API helpers, validation, and shared utilities |
| `supabase/migrations/` | Ordered database migrations |
| `supabase/functions/public-api/` | Public and admin Edge Function API |
| `public/` | Static assets, robots.txt, and sitemap.xml |
| `scripts/prerender.js` | Generates static HTML and metadata for public routes |
| `docs/PRODUCTION.md` | Production setup, checks, and operations |
