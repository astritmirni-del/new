# 🚨 URGENT: HOW TO ADD BUSINESSES TO YOUR APP

The app is not showing businesses because **the Supabase service role key is missing from `.env`**. Here are two ways to fix this immediately:

---

## Option 1: Quick Fix Using SQL (RECOMMENDED - Takes 2 minutes)

### Steps:

1. **Go to Supabase Dashboard**
   - Open: https://supabase.com/dashboard/projects

2. **Select Your Project**
   - Click on: `zxbermfarjarqcaqiqhb`

3. **Open SQL Editor**
   - Click: "SQL Editor" in the left menu
   - Click: "New query"

4. **Paste the SQL Script**
   - Open file: `scripts/seed-businesses.sql` in your project
   - Copy ALL the content
   - Paste into Supabase SQL Editor
   - Click: "Run" button

5. **Verify Success**
   - You should see output: "8 businesses, 8 categories, 24 services created"
   - Click refresh on your app
   - Businesses should now appear!

✅ **Done in 2 minutes!**

---

## Option 2: Add Service Role Key to `.env` (Proper Setup)

### Get Your Service Role Key:

1. **Go to Supabase Dashboard**
   - https://supabase.com/dashboard

2. **Select Your Project**
   - Click: `zxbermfarjarqcaqiqhb`

3. **Get Service Role Key**
   - Click: "Settings" (gear icon, bottom left)
   - Click: "API"
   - Find: "Service Role Secret"
   - Copy the entire key (it's a long JWT token)

4. **Add to `.env` File**
   - Open: `.env` file in your project root
   - Add this line at the end:
     ```
     SUPABASE_SERVICE_ROLE_KEY=your_service_role_secret_here
     ```
   - Replace `your_service_role_secret_here` with the key you copied
   - Example:
     ```
     SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
     ```

5. **Restart Development Server**
   - Stop your dev server (Ctrl+C)
   - Run again: `npm run dev` or `bun run dev`
   - Homepage will now auto-seed with businesses!

✅ **Permanent fix - now seeding works automatically**

---

## Verify It Works

After completing either option above:

### ✅ Homepage Should Show:
- "Më të rejat" section with businesses
- "Më të vlerësuarat" section with top-rated businesses
- Category cards
- Business cards with images, ratings, badges

### ✅ Search Should Show:
- All 8 demo businesses searchable
- Can filter by category, name, or location

### ✅ Admin Dashboard Should Show:
- 8 businesses in the business management section
- No "Disa të dhëna nuk u ngarkuan" errors

---

## If It Still Doesn't Work

### Check 1: Verify Data Exists
1. Go to Supabase
2. Click: "Table Editor"
3. Select: "businesses" table
4. You should see 8 rows

### Check 2: Check App Logs
1. Open browser DevTools (F12)
2. Go to "Console" tab
3. Refresh page
4. Look for `[useApprovedBusinesses]` messages
5. Should show: `fetched businesses {count: 8}`

### Check 3: Force Clear Cache
1. Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)
2. Clear: "Cookies and cached images and files"
3. Refresh page

### Check 4: Restart Dev Server
```bash
# Stop server: Ctrl+C
# Clear cache:
rm -rf node_modules/.vite
# Restart:
npm run dev
```

---

## 8 Demo Businesses Included

When you seed, you'll get:

1. **Glow Beauty Studio** (Makeup/Beauty, Tirana) - Blue Badge ✅
2. **Iron Fit Gym** (Fitness, Prishtina) - Gold Badge ✅
3. **Trattoria Roma** (Restaurant, Tiranë) - No Badge
4. **Zen Spa Wellness** (Spa, Prishtina) - Gold Badge ✅
5. **Urban Coffee** (Cafe, Skopje) - Blue Badge ✅
6. **Elite Barber Shop** (Barber, Durrës) - No Badge
7. **Smile Dental Clinic** (Clinic, Tiranë) - Blue Badge ✅
8. **Royal Hotel & Spa** (Hotel, Tirana) - Gold Badge ✅

Each has:
- ✅ Profile images & cover photos
- ✅ Gallery with 3+ photos
- ✅ 3 services with pricing
- ✅ Working hours
- ✅ Ratings (4.5-4.9)
- ✅ Verified badges where applicable

---

## Still Having Issues?

If businesses STILL don't appear after completing the steps above:

### Check Supabase Configuration
```bash
# Verify your Supabase credentials
SUPABASE_URL=https://zxbermfarjarqcaqiqhb.supabase.co
SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

These MUST be correct in your `.env` file.

### Check Database Tables Exist
1. Go to Supabase → Table Editor
2. You should see:
   - `businesses` table
   - `services` table
   - `app_categories` table
   - `bookings` table

If any are missing, database schema might not be set up. Contact support.

---

## Quick Checklist

- [ ] Option 1 or Option 2 completed
- [ ] Refreshed browser page
- [ ] Businesses appear on homepage
- [ ] Search page shows businesses
- [ ] Admin dashboard shows businesses
- [ ] Business cards display images and ratings
- [ ] No console errors about "Asnjë biznes"

✅ **When all checked, you're done!**

---

## Next: Use the App

Once businesses appear:

1. **Homepage** → Browse businesses by category
2. **Search** → Find businesses by name, category, or location
3. **Admin** → Manage businesses, bookings, customers
4. **Bookings** → Create test bookings
5. **Reviews** → Leave ratings for businesses

Enjoy testing your app! 🎉
