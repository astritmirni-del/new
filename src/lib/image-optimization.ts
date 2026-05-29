/**
 * Image optimization utilities for performance
 * - Preloading critical images
 * - Lazy loading for deferred images
 * - Image format negotiation (webp, jpg)
 */

/**
 * Preload an image (critical path)
 * Fires immediately and doesn't wait for user interaction
 */
export function preloadImage(src: string | null | undefined) {
  if (!src || typeof window === "undefined") return;
  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "image";
  link.href = src;
  document.head.appendChild(link);
}

/**
 * Wait for an image to load completely
 * Returns a promise that resolves when the image is loaded
 */
export async function loadImageAsync(src: string | null | undefined): Promise<string | null> {
  if (!src || typeof window === "undefined") return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(src);
    img.onerror = () => resolve(src); // Resolve anyway to prevent blocking
    img.src = src;
  });
}

/**
 * Lazy load an image (for below-the-fold content)
 */
export function lazyLoadImage(src: string | null | undefined): string | null {
  if (!src) return null;
  // Return the src as-is; browser will handle lazy-loading with loading="lazy"
  return src;
}

/**
 * Get WebP version of image if supported, fallback to original
 */
export function getOptimizedImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;

  // Check if WebP is supported (this would be set during app init)
  const win = window as Window & { __supportsWebP?: boolean };
  const supportsWebP = (typeof window !== "undefined" && win.__supportsWebP) ?? true;

  // For Supabase images, append format transform
  if (url.includes("supabase") || url.includes("r2.dev")) {
    // Cloudflare R2 and Supabase support format parameter
    const separator = url.includes("?") ? "&" : "?";
    if (supportsWebP) {
      return `${url}${separator}format=webp&q=80`;
    } else {
      return `${url}${separator}q=80`;
    }
  }

  return url;
}

/**
 * Detect WebP support
 */
export function detectWebPSupport(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL("image/webp").includes("webp");
  } catch {
    return false;
  }
}

/**
 * Initialize image optimization on app start
 */
export function initImageOptimization() {
  if (typeof window === "undefined") return;

  // Detect WebP support once at startup
  const supportsWebP = detectWebPSupport();
  const win = window as Window & { __supportsWebP?: boolean };
  win.__supportsWebP = supportsWebP;

  // Set up Intersection Observer for lazy loading
  if ("IntersectionObserver" in window) {
    const imageObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            const src = img.dataset.src;
            if (src) {
              img.src = src;
              img.removeAttribute("data-src");
              imageObserver.unobserve(img);
            }
          }
        });
      },
      { rootMargin: "50px" },
    );

    // Observe all images with data-src attribute
    document.querySelectorAll("img[data-src]").forEach((img) => imageObserver.observe(img));
  }
}

/**
 * Preload multiple critical images
 */
export function preloadCriticalImages(urls: (string | null | undefined)[]) {
  urls.filter(Boolean).forEach((url) => {
    preloadImage(url);
  });
}
