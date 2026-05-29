# Seed & Verify Businesses (Development)

This guide shows how to seed a demo business and verify it appears in the app.

Prerequisites
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (service role) for the target Supabase project.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`) set for local dev environment.

1) Run dev server

```bash
npm install
npm run dev
```

Open the app in the browser and go to the Home route (`/`). In development the `BusinessDebug` panel will appear at the top of Home and show:
- `Count` — number of rows reported by Supabase
- `Sample` — up to 5 rows with `id`, `name`, `status`
- `Error` — any client-side errors from the Supabase client

Also check DevTools Console for logs that begin with `useApprovedBusinesses:`.

2) Seed demo data (requires service role key)

The repository includes `scripts/seed.ts` which uses the service role key to create demo users and a demo business with `status = 'approved'`.

Bun (recommended for this project if installed):

```powershell
$env:SUPABASE_URL="https://your-supabase-url"
$env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
npm run seed
```

If you don't have Bun, run via Node using `ts-node` or a TS loader:

```powershell
$env:SUPABASE_URL="https://your-supabase-url"
$env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
node --loader ts-node/esm scripts/seed.ts
```

3) Verify in DB (psql)

```bash
psql "postgresql://<DB_USER>:<DB_PASS>@<DB_HOST>:5432/<DB_NAME>" -c "SELECT id,name,status,created_at FROM businesses ORDER BY created_at DESC LIMIT 20;"
```

Or via Supabase SQL Editor:

```sql
SELECT id, name, status, license_expires_at FROM businesses ORDER BY created_at DESC LIMIT 20;
```

4) Migrations (if `license_expires_at` column not present)

Apply migrations using Supabase CLI or psql. Example with psql:

```bash
psql "postgresql://<DB_USER>:<DB_PASS>@<DB_HOST>:5432/<DB_NAME>" -f supabase/migrations/20260524120000_add_license_to_businesses.sql
```

5) Troubleshooting
- If `BusinessDebug` shows an error about missing env variables, ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are available in `.env` or the environment used by Vite.
- If `Count` is `0` after seeding, verify the seed completed without errors and the seeded row has `status='approved'`.
- If RLS blocks the query, temporarily run the query in Supabase SQL Editor as the project owner to confirm rows exist.

6) Clean up
- After verification remove or hide the `BusinessDebug` component. It's wired in `src/routes/index.tsx` and located at `src/components/upio/BusinessDebug.tsx`.

If you want, I can run the seed here if you provide `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (do not share secrets in chat if you prefer not to). Alternatively, I can produce PowerShell/Bash scripts you can run locally.
