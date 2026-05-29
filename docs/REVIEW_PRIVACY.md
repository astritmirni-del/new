# Review Privacy & Masking System

## Overview

The review privacy system ensures that customer information is protected while giving businesses and admins the visibility they need:

- ✅ **Admins** see full names + emails
- ✅ **Businesses** see masked emails (y*****@*****.com) and masked names (J**** D****)
- ✅ **Public/Customers** see masked names only

---

## Features Implemented

### 1. **Privacy Utility Library** (`src/lib/review-privacy.ts`)

Provides utility functions for masking user information:

```typescript
// Mask email
maskEmail("john.doe@example.com") → "j*****@*****.com"

// Mask full name
maskFullName("John Doe") → "J**** D****"

// Get context-aware display
getReviewAuthorDisplay("admin", userInfo) → "John Doe | john@example.com"
getReviewAuthorDisplay("business", userInfo) → "j*****@*****.com"
getReviewAuthorDisplay("public", userInfo) → "J**** D****"
```

### 2. **Business Page Reviews** (`src/routes/business.$id.tsx`)

- Fetches user profiles along with reviews
- Shows masked names for business owners
- Shows full names only when business owner is the reviewer (self-response)

```typescript
// When viewing as business owner
"Përgjigjuni" button appears for reviews from other customers
Author shown as masked: "J**** D****"

// When viewing as admin preview
Shows masked info: "y*****@*****.com"
```

### 3. **Admin Dashboard Reviews** (`src/routes/admin.tsx`)

- Admins see full user information including email
- Enriched review data with profile information
- Search/filter by full name or email (admin only)

```typescript
// Admin sees
Nga: John Doe | john.doe@example.com

// Business sees
Ga: j*****@*****.com
```

### 4. **API Enrichment** (`src/routes/api/admin.dashboard.ts`)

- Reviews automatically enriched with user profile data
- Only happens when service role key is available
- Graceful fallback if profile data unavailable

---

## Use Cases

### Admin Panel
✅ View all reviews with full customer names and emails
✅ Identify repeat reviewers or problematic customers
✅ Respond to reviews with full context
✅ Search by customer name

### Business Owner Dashboard
✅ See customer feedback
✅ Cannot identify individual customers (privacy)
✅ Respond to reviews professionally
✅ No customer email exposure

### Public/Browse Page
✅ See customer testimonials
✅ Cannot identify customers
✅ Privacy-first approach

---

## Implementation Details

### Masking Algorithm

**Email Masking:**
- Keeps first letter + domain extension
- Example: `john.doe@example.com` → `j*****@*****.com`

**Name Masking:**
- Shows first letter of each name part + asterisks
- Example: `John Doe` → `J**** D****`
- Example: `María José García` → `M**** J**** G****`

### Context Determination

The system automatically determines context based on:
1. **Admin**: User has `admin` role
2. **Business**: User is business owner (checking `owner_id`)
3. **Public**: Everyone else (default)

### Database Integration

Reviews now include optional `user` object:
```typescript
type Review = {
  id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  // ... other fields
  user?: {
    full_name?: string | null;
    email?: string | null;
  };
};
```

---

## Privacy Guarantees

| Data | Admin | Business | Public |
|------|-------|----------|--------|
| Full Name | ✅ Yes | ❌ Masked | ❌ Masked |
| Email | ✅ Yes | ❌ Masked | ❌ Hidden |
| User ID | ✅ Yes | ❌ No | ❌ No |
| Rating | ✅ Yes | ✅ Yes | ✅ Yes |
| Comment | ✅ Yes | ✅ Yes | ✅ Yes |
| Photos | ✅ Yes | ✅ Yes | ✅ Yes |

---

## Files Modified

| File | Changes |
|------|---------|
| `src/lib/review-privacy.ts` | New privacy utility library |
| `src/routes/business.$id.tsx` | Enriched reviews with user profiles, updated display |
| `src/routes/admin.tsx` | Import privacy functions, show full names for admin |
| `src/routes/api/admin.dashboard.ts` | Enrich reviews with user profile data |

---

## Testing Privacy

### Test as Admin
1. Go to Super Admin Dashboard → Reviews section
2. Should see full names and emails: "John Doe | john@example.com"

### Test as Business Owner
1. Go to business profile (own business)
2. Reviews tab should show masked emails: "j*****@*****.com"

### Test as Public
1. Browse business page (not as owner/admin)
2. Reviews should show masked names: "J**** D****"

---

## Future Improvements

- [ ] Add toggle for businesses to show/hide reviews
- [ ] Review hiding option for verified customers
- [ ] Deeper customer privacy controls in settings
- [ ] GDPR-compliant review deletion requests
- [ ] Anonymous reviews option

---

## Security Notes

- Masking is **presentation-layer only** (client-side)
- Database contains full information (admins access real data)
- Not suitable for highly sensitive data (use encryption if needed)
- Mask functions are deterministic (same input = same mask)

---

## Example Usage

```typescript
import { getReviewAuthorDisplay } from "@/lib/review-privacy";

// In your component
const displayName = getReviewAuthorDisplay(
  isAdmin ? "admin" : isBusiness ? "business" : "public",
  {
    id: review.user_id,
    full_name: review.user?.full_name,
    email: review.user?.email,
  }
);

// Display
<p className="text-sm font-semibold">{displayName}</p>
```

---

## FAQ

**Q: Can businesses see which customer left which review?**
A: No. Email is masked to protect customer privacy.

**Q: Can customers edit their reviews after posting?**
A: Not currently, but this could be added as a future feature.

**Q: Are masked emails reversible?**
A: No, masking is one-way. Admins can see real emails in the admin panel.

**Q: Why not fully hide reviewer info?**
A: Businesses need to respond to reviews professionally. Masking balances transparency and privacy.
