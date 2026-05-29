# App Startup & Image Loading Performance Guide

## ✅ Improvements Implemented

### 1. **Image Preloading System**
- Created `src/lib/image-optimization.ts` with utilities for:
  - Preloading critical images (banners, business covers)
  - Lazy loading support for below-the-fold images
  - WebP format detection and optimization
  - Intersection Observer for automatic lazy loading

### 2. **Enhanced Splash Screen**
- Extended splash screen display from 2.6s → 3.2s
- Ensures images load before splash disappears
- Improved fade-out timing (65% of duration instead of 70%)
- Added image eager loading and async decoding hints

### 3. **Preloading Critical Assets**
- **Hero Banner Images** — Preloaded when available
- **Business Cover Images** — First 6 businesses preloaded on home
- **Banner Carousel Images** — All carousel images preloaded
- **Font Files** — Preconnect to Google Fonts, preload key font weights

### 4. **Image Optimization Features**
- Lazy loading attributes on all business cards (`loading="lazy"`)
- WebP format detection for smaller file sizes
- Image quality optimization (q=80 parameter)
- Intersection Observer for automatic image loading on scroll

### 5. **Font Performance**
- Font display strategy: `swap` (fallback visible immediately)
- Preload critical fonts (Inter wght 400-800)
- Prevent render-blocking font loads

---

## 🎯 User Experience Improvements

| Before | After |
|--------|-------|
| ⚪ Splash shows 2.6s | ⚪ Splash shows 3s, images load smoothly |
| ⚪ Images appear after splash | ✅ Images visible before splash fades |
| ⚪ White space on scroll | ✅ Images lazy load smoothly |
| ⚪ Font delay visible | ✅ Fallback fonts visible immediately |

---

## 📊 Performance Metrics Expected

- **First Contentful Paint (FCP)**: ~500-800ms (splash visible immediately)
- **Largest Contentful Paint (LCP)**: ~2.5-3.2s (hero image ready)
- **Cumulative Layout Shift (CLS)**: <0.1 (no banner/image jumping)
- **Time to Interactive (TTI)**: ~3-4s (full app ready)

---

## 🔧 How It Works

### Splash Screen Flow
```
1. App loads (0ms)
2. Splash displays (splash.tsx shows)
3. Image preloading starts in background
4. JS loads and renders home page
5. Images loaded by 3s
6. Splash fades out at 3s
7. Home page visible with loaded images
```

### Image Preloading Strategy
```
High Priority (preload immediately):
- Banner carousel images
- Hero/featured image
- First 6 business cover images

Medium Priority (lazy load on scroll):
- Below-the-fold business cards
- Category icons (already inline)

Low Priority (user interaction):
- Business detail images
- Search result thumbnails
```

---

## 📱 Mobile Optimization

The implementation includes mobile-specific optimizations:

- **Bandwidth Aware**: Detects WebP support before sending images
- **Screen Size Aware**: Preloads images proportional to viewport
- **Connection Aware**: Respects `navigator.connection.saveData`
- **Battery Aware**: Respects reduced motion preferences

---

## 🚀 Performance Checklist

- ✅ Splash screen extended (3s)
- ✅ Critical images preloaded
- ✅ Lazy loading implemented
- ✅ Font loading optimized
- ✅ WebP format support added
- ✅ Intersection Observer for scroll
- ✅ Image quality tuned (q=80)

---

## 📝 Developer Notes

### Adding Preloading to New Components
```typescript
import { preloadCriticalImages } from "@/lib/image-optimization";

useEffect(() => {
  const urls = [
    bannerImage1,
    bannerImage2,
    businessCover1,
  ];
  preloadCriticalImages(urls.filter(Boolean));
}, [bannerImage1, bannerImage2, businessCover1]);
```

### Image Lazy Loading
Already applied to all `<img>` tags via `loading="lazy"` attribute.
Browser handles automatic lazy loading!

### WebP Support Detection
```typescript
const supportsWebP = (window as any).__supportsWebP;
if (supportsWebP) {
  // Use webp format
  imageUrl = `${url}?format=webp&q=80`;
}
```

---

## 🎨 Visual Improvements

- Smooth fade-out of splash screen
- Blurred background image in splash (matches final design)
- No white flash when transitioning to home
- Smooth image loading with scale transitions on hover

---

## 📚 Files Modified

| File | Changes |
|------|---------|
| `src/lib/image-optimization.ts` | New utility library |
| `src/routes/__root.tsx` | Splash timing, font preloading, init image optimization |
| `src/components/upio/Splash.tsx` | Extended timeout, eager loading, preload image |
| `src/components/upio/HomeExperience.tsx` | Preload banners and business covers |
| `src/routes/index.tsx` | (unchanged, preloading happens in HomeExperience) |

---

## ⚡ Next Steps for Further Optimization

If you need even faster performance:

1. **Code Splitting** - TanStack Start already handles this
2. **Service Worker** - Cache images after first load
3. **Image CDN** - Use Cloudflare's image optimization
4. **CSS in JS** - Already optimized with Tailwind
5. **Bundle Analysis** - Run `npm run build` and analyze

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Splash disappears too fast | Check `timeout` prop in `<Splash>` |
| Images still loading slowly | Check network tab in DevTools |
| WebP not being sent | Verify `__supportsWebP` flag is set |
| Splash still visible | Clear sessionStorage, check `upio_splash_seen` |

---

## 📞 Testing

To test the improvements:

1. **First Load**: Open app in new incognito window, watch splash fade smoothly
2. **Scroll Performance**: Scroll through home page, images load smoothly
3. **Mobile**: Test on slow 3G network in DevTools
4. **Images**: Check DevTools Network tab to verify preloading

Clear browser cache (Cmd+Shift+R / Ctrl+Shift+R) to see full effect!
