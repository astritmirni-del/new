# UPIO — Production Deployment Guide

## Prerequisites

- Supabase project (production)
- `SUPABASE_SERVICE_ROLE_KEY` (server only — never expose to client)
- Domain with HTTPS
- Optional: Sentry DSN, Upstash Redis for distributed rate limits

## 1. Database

```bash
supabase link --project-ref YOUR_REF
supabase db push
```

Critical migrations:

- `20260522190000_packages_and_deposits.sql`
- `20260525_add_business_products.sql`
- `20260524120000_verified_tier_views_policies.sql`
- `20260525140000_production_enhancements.sql`

## 2. Environment variables

Copy `.env.example` → `.env.production` and set:

| Variable | Required | Notes |
|----------|----------|-------|
| `VITE_SUPABASE_URL` | Yes | Client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Anon key |
| `SUPABASE_URL` | Yes | Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Admin API, owner lookup |
| `VITE_SENTRY_DSN` | Recommended | Error tracking |
| `VITE_APP_ENV` | Yes | `production` |
| `VITE_MAINTENANCE_MODE` | No | `true` blocks app UI |

## 3. Build & run

```bash
npm ci
npm run build
npm run preview
```

Or with Docker:

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=... \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY=... \
  -t upio:latest .
docker run -p 3000:3000 --env-file .env.production upio:latest
```

## 4. Security checklist

- [ ] Service role key only on server
- [ ] RLS enabled on all public tables
- [ ] HTTPS enforced
- [ ] Sentry active in production
- [ ] Rate limiting on public APIs (`/api/*`)
- [ ] Storage buckets: public read only where needed

## 5. Post-deploy verification

1. Home → search → business profile → book flow
2. Owner dashboard: amenities, deposit, products, bookings list
3. Super admin: all businesses, verification, support, analytics
4. Notifications page `/notifications`
5. Owner contact card on admin business detail

## 6. Backups

Enable daily backups in Supabase → Settings → Database → Backups.

## 7. Monitoring

- Sentry for errors
- Supabase dashboard for DB metrics
- Review `verification_history` and `admin_actions_log` for audit
