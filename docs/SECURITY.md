# Security Assessment

## RLS / Tables
- profiles: RLS, own profile or admin.
- inquiries/conversations/messages: RLS admin-only; public via service-role edge function.
- services/projects/testimonials/blog_posts/company_profile: public read published, admin write.
- notification_deliveries/inquiry_status_audit: admin-only.
- storage.objects: private attachments bucket, admin-only; company assets policy.

## RPC
- SECURITY DEFINER functions use `set search_path = public, pg_temp` and check `is_admin()` or token.
- Execute granted to authenticated; revoked from anon/public where applicable.

## API
- POST only, JSON content-type, 1MB body cap, Zod strict schemas, CORS allowlist, fail-closed rate limiting.

## Remaining risks
- Untrusted IP fallback `unverified` is shared; requires trusted gateway or non-IP dimensions.
- Live RLS integration tests not executed in this environment.
