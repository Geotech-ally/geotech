# Production readiness

## Environment variables
- VITE_SUPABASE_URL (public, required, frontend)
- VITE_SUPABASE_ANON_KEY (public, required, frontend)
- VITE_SITE_URL (public, required, frontend)
- VITE_WHATSAPP_NUMBER (public, optional, frontend)
Supabase function secrets (privileged): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, PUBLIC_API_ALLOWED_ORIGINS, RESEND_API_KEY/EMAIL_PROVIDER_API_KEY, EMAIL_FROM, ADMIN_NOTIFICATION_EMAIL, PUBLIC_SITE_URL/SITE_URL, NOTIFICATION_MAX_ATTEMPTS, TRUST_*.

## Deployment
- Build: npm run build (tsc -b && vite build && prerender)
- Output: dist
- Vercel/Netlify configs already present with SPA rewrite and security headers.

## Pre-deploy checks
- npm ci, tsc -b, npm run test, npm run build
- supabase db push to staging/test project
- verify RLS and edge function deployment

## Rollback
- Revert deployment in Vercel/Netlify; restore DB from backup; re-run migrations.

## Monitoring
- Configure uptime checks, Supabase logs, edge function logs, notification delivery table review.
