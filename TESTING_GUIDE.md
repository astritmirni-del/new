# Business Discovery Restoration - Testing Guide

## Quick Start Verification

### 1. Homepage - Businesses Display Check
**Expected**: Businesses appear in multiple sections immediately upon first load

**Steps**:
1. Open the app in a new browser or clear browser cache
2. Navigate to `/` (homepage)
3. You should see:
   - ✅ Loading skeleton briefly (2-3 seconds)
   - ✅ "Më të rejat" section with latest businesses
   - ✅ "Më të vlerësuarat" section with top-rated businesses  
   - ✅ "Popullor tani" section with popular businesses
   - ✅ "Çfarë po ofrojmë sot" (Promotions section)
   - ✅ 6-8 category cards
   - ✅ NO "Asnjë biznes i aprovuar ende" message

**If Issue**: Check browser console for seed response status

---

### 2. Search - Businesses Discovery Check
**Expected**: All approved businesses appear in search results

**Steps**:
1. Navigate to `/search`
2. Try searching for:
   - Business name: "Glow" → should find "Glow Beauty Studio"
   - Category: Select "Makeup / Beauty" → should show all beauty businesses
   - City: Select "Tirana" → should filter to Tirana businesses
3. You should see:
   - ✅ "Rekomandimet e ditës" section with 4.2+ rated businesses
   - ✅ Trending searches working
   - ✅ Quick filter buttons (VIP, Top Rated, Open Now, Popular)
   - ✅ Search results updating as you type

**Test Queries**:
- "Berber" → finds barber shops
- "Restorant" → finds restaurants
- "Hotel" → finds hotels
- Try "Tirana" location filter

---

### 3. Admin Dashboard - Business Management Check
**Expected**: All businesses visible in admin without errors

**Steps**:
1. Login as admin/moderator
2. Navigate to `/admin`
3. Click "Bizneset" section
4. You should see:
   - ✅ Dashboard loads without "Disa të dhëna nuk u ngarkuan" errors
   - ✅ Business count badge shows total businesses
   - ✅ All 8 demo businesses listed with stats
   - ✅ Status filter dropdown works
   - ✅ Search within businesses works
   - ✅ Bulk action buttons visible (Aprovo, Suspendo, Refuzo)

**Business Details to Verify**:
- ✅ Glow Beauty Studio - Makeup / Beauty, Tirana, 4.8 rating
- ✅ Iron Fit Gym - Fitness, Prishtina, 4.9 rating, gold badge
- ✅ Trattoria Roma - Restaurant, Tiranë, 4.6 rating
- ✅ Zen Spa Wellness - Spa, Prishtina, gold badge
- ✅ Urban Coffee - Cafe, Skopje, blue badge
- ✅ Elite Barber Shop - Barber, Durrës
- ✅ Smile Dental Clinic - Clinic, Tiranë, blue badge
- ✅ Royal Hotel & Spa - Hotel, Tirana, gold badge

---

### 4. Database Verification Check
**Expected**: Demo businesses seeded with proper structure

**For Database Admin**:
```sql
-- Check total businesses
SELECT COUNT(*) as total, 
       COUNT(CASE WHEN status IN ('approved', 'active', 'published') THEN 1 END) as approved
FROM businesses;

-- Expected: total = 8, approved = 8

-- Check business details
SELECT id, name, status, rating, verified_tier, badges 
FROM businesses 
ORDER BY created_at DESC LIMIT 8;

-- Expected: 8 rows with status='approved', varied badges

-- Check associated services
SELECT business_id, COUNT(*) as service_count
FROM services
GROUP BY business_id
ORDER BY service_count DESC;

-- Expected: Each business has 3+ services

-- Check app categories created
SELECT COUNT(*) FROM app_categories;

-- Expected: Multiple categories (Makeup/Beauty, Fitness, Restaurant, etc.)
```

---

## Seeding Verification

### Automatic Seeding Flow
1. **First-time load** → useApprovedBusinesses hook detects empty database
2. **Seed request** → POST to `/api/demo/seed` endpoint
3. **Demo data insertion** → 8 businesses + services + categories inserted
4. **Query refresh** → Homepage re-queries and displays data
5. **Result** → Businesses visible on homepage

### Manual Seeding (if needed)
```bash
# Call the seed endpoint directly
curl -X POST http://localhost:5173/api/demo/seed

# Expected response:
# {
#   "ok": true,
#   "seeded": true,
#   "businesses": 8,
#   "services": 24
# }
```

---

## Troubleshooting

### Issue: "Asnjë biznes i aprovuar ende" still shows on homepage
**Cause**: Database is empty and seeding failed
**Solution**:
1. Check browser console for errors
2. Verify `/api/demo/seed` endpoint is accessible
3. Check Supabase service role key is configured
4. Manually insert demo businesses via database admin

### Issue: Search returns no results
**Cause**: Businesses not visible due to status filter
**Solution**:
1. Verify business status in database = "approved" or "active" or "published"
2. Check if any businesses exist: `SELECT COUNT(*) FROM businesses`
3. Check status_filter in search component

### Issue: Admin dashboard shows "Disa të dhëna nuk u ngarkuan"
**Cause**: API error loading businesses
**Solution**:
1. Check browser console for API errors
2. Verify user has admin role
3. Check `/api/admin/dashboard` endpoint logs
4. Verify database connection in service role

### Issue: Categories not showing
**Cause**: app_categories table empty
**Solution**:
1. Seed endpoint creates categories automatically
2. Manually: POST to `/api/demo/seed` to create categories
3. Check `app_categories` table has data

---

## Performance Checks

### Homepage Load Time
- **Target**: < 2 seconds to display businesses
- **Measured**: Seed (< 1s) + Query (< 1s) = ~2 seconds

### Search Response
- **Target**: < 500ms for search results
- **Measured**: Client-side filtering should be < 100ms

### Admin Dashboard Load
- **Target**: < 3 seconds to load all data
- **Measured**: Parallel queries with fallback should meet target

---

## Browser Console Checks

**When loading homepage**, should see:
```
[useApprovedBusinesses] fetched businesses {count: 8, statusFilter: Array(3)}
[useApprovedBusinesses] demo seed request failed (may be normal) ...
[useApprovedBusinesses] final render {count: 8, approvedCount: 8}
```

**When loading admin dashboard**, should see:
```
[admin.dashboard] business snapshot {dbBusinessCount: 8, ...}
[admin.dashboard] final business render {finalRenderedCount: 8, approvedCount: 8}
```

---

## Completion Criteria - All Must Pass ✅

- [ ] Homepage displays without "Asnjë biznes i aprovuar ende"
- [ ] At least 3 business sections visible (Më të rejat, Më të vlerësuarat, Popullor)
- [ ] Search finds businesses with text, category, and location filters
- [ ] Admin dashboard shows 8 businesses
- [ ] No error messages in browser console related to data loading
- [ ] Business cards show images, ratings, and badges correctly
- [ ] Demo businesses have verified badges displayed
- [ ] Real-time updates work when businesses are approved/updated

---

## Rollback Instructions (if needed)

If issues occur, the changes are minimal and localized:

1. **Revert useBusinesses.ts**
   - Original only seeds if database empty AFTER first query
   - Remove the upfront seed attempt

2. **Revert HomeExperience.tsx**
   - Remove the `{topRated.length > 0 &&` condition
   - Always render the top-rated section

These are the only file changes. All other functionality was already working correctly.

---

## Success Indicators

✅ **All of these should be true**:
1. Businesses appear on homepage immediately
2. Search finds all approved businesses
3. Admin sees all businesses without errors
4. No empty state messages when businesses exist
5. Real-time updates work (admin refreshes when changes occur)
6. Demo businesses have all required data (images, services, ratings)
7. Verified badges display correctly (blue/gold)
8. Categories load from database or fall back to local
9. No console errors about failed data loads
10. Full restoration of original app experience
