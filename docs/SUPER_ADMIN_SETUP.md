# Super Admin Setup Guide 🔐

## Problem: "Some data didn't load completely"

When you see a toast message saying "Some data didn't load completely" in the Super Admin panel, it means the app couldn't access certain Supabase tables or doesn't have the necessary permissions. This guide helps you fix it.

---

## 🔧 Step 1: Get Your Service Role Key

The **Service Role Key** is required for the admin dashboard to load all data. Here's how to get it:

### From Supabase Cloud (https://supabase.co)
1. Go to your project: **https://supabase.co/projects**
2. Click on your project: **zxbermfarjarqcaqiqhb**
3. Go to **Settings** → **API**
4. Copy the **Service Role key** (under "API Keys")
5. This is a long string starting with `eyJhb...`

### From Local Supabase (if running locally)
```bash
# In your project directory
supabase status
```
Look for the "Service role API key" in the output.

---

## ✅ Step 2: Add to Your `.env` File

Open the `.env` file in your project root and add:

```env
SUPABASE_SERVICE_ROLE_KEY=paste_your_service_role_key_here
```

**Example:**
```env
SUPABASE_PUBLISHABLE_KEY="eyJhbGciOi..."
SUPABASE_URL="https://zxbermfarjarqcaqiqhb.supabase.co"
VITE_SUPABASE_PROJECT_ID="zxbermfarjarqcaqiqhb"
VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGciOi..."
VITE_SUPABASE_URL="https://zxbermfarjarqcaqiqhb.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3M..."
```

⚠️ **Security:** Never commit this to Git! Add `.env` to `.gitignore` (already done in this project).

---

## 🔄 Step 3: Restart Your Dev Server

```bash
# Stop the dev server (Ctrl+C)
# Then restart it
npm run dev
# or
bun dev
```

---

## 📊 Step 4: Verify Migrations Are Applied

The admin dashboard needs certain database tables to exist. Check that all migrations have been run:

```bash
# Check Supabase status
supabase status

# If using linked project (Cloud):
supabase migration list

# If running locally:
supabase db push
```

**Expected tables:**
- `businesses` ✅
- `bookings` ✅
- `reviews` ✅
- `promotions` ✅
- `coupons` ✅
- `support_tickets` ✅
- `banners` ✅
- `app_categories` ✅
- `platform_settings` ✅
- `notification_templates` ✅
- `business_audit_log` ✅

---

## 🐛 Troubleshooting

### Still seeing error after adding service key?

#### 1. **Restart dev server**
```bash
# Stop (Ctrl+C) and restart
npm run dev
```

#### 2. **Check that migrations are applied**
```bash
# If using local Supabase:
supabase db push

# If using Cloud Supabase:
supabase migration list
```

#### 3. **Check environment variable is loaded**
Open browser console (F12) → Network tab → find request to `/api/admin/dashboard` → check response headers for any errors.

#### 4. **Common issues & fixes:**

| Issue | Fix |
|-------|-----|
| `401 Unauthorized` | Make sure you're logged in as admin user |
| `SUPABASE_SERVICE_ROLE_KEY is missing` | Add it to `.env` (see Step 2) |
| `relation ... does not exist` | Run migrations: `supabase db push` |
| `permission denied` | Check user has admin role in `user_roles` table |
| `Timeout loading data` | Restart dev server and try again |

#### 5. **Check admin role**
Open Supabase dashboard → Go to SQL editor → Run:
```sql
-- Check if your user has admin role
SELECT id, email, roles FROM 
  (SELECT id, email FROM auth.users LIMIT 1) u
LEFT JOIN user_roles ur ON u.id = ur.user_id;

-- Should see "admin" in the roles column
```

---

## 📱 What Data the Admin Dashboard Needs

### Critical (App won't work without these)
- ✅ **Businesses** — Store businesses info
- ✅ **Bookings** — Store reservation data

### Important (Features incomplete)
- 📊 **Reviews** — Customer reviews
- 🏷️ **Coupons** — Discount codes
- 🎟️ **Promotions** — Marketing campaigns
- 🎫 **Tickets** — Support tickets
- 🏠 **Banners** — Homepage banners
- 📂 **Categories** — Business categories
- ⚙️ **Settings** — Platform configuration
- 🔔 **Notification Templates** — Email/SMS templates
- 📋 **Audit Log** — Admin action history

---

## ✨ What Happens Without Service Role Key

If `SUPABASE_SERVICE_ROLE_KEY` is missing, the app:

1. **Falls back to authenticated user** (uses your regular user permissions)
2. **Shows demo data** for businesses and bookings
3. **Skips non-critical data** like reviews, coupons, etc.
4. **Shows warning toast** explaining what's missing
5. **Still works!** But with limited functionality

This is fine for **local development**, but for **production** or **full features**, you need the service key.

---

## 🎯 Next Steps

After setting up:

1. ✅ Refresh admin dashboard
2. ✅ Verify no error toasts appear
3. ✅ Check that data loads (businesses, bookings, etc.)
4. ✅ Navigate through admin sections

If you still see errors:
1. Check browser console (F12)
2. Check `/api/admin/dashboard` response
3. Share the error message (DM or create issue)

---

## 📚 Related Files

- **API Route:** `src/routes/api/admin.dashboard.ts`
- **Frontend:** `src/routes/admin.tsx`
- **Supabase Setup:** `src/lib/supabase-admin.ts`
- **Migrations:** `supabase/migrations/`

---

**Need help?** Check the browser console (F12) for detailed error messages!
