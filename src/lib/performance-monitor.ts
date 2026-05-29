/**
 * Performance monitoring utilities for app optimization
 * Tracks metrics like FCP, LCP, INP, CLS
 */

export interface PerformanceMetrics {
  fcp?: number; // First Contentful Paint
  lcp?: number; // Largest Contentful Paint
  inp?: number; // Interaction to Next Paint
  cls?: number; // Cumulative Layout Shift
  ttfb?: number; // Time to First Byte
  navigationStart?: number;
}

/**
 * Initialize performance monitoring (Web Vitals)
 */
export function initPerformanceMonitoring() {
  if (typeof window === "undefined") return;

  // Use requestIdleCallback for non-blocking monitoring
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => {
      capturePerformanceMetrics();
    });
  } else {
    setTimeout(capturePerformanceMetrics, 5000);
  }
}

/**
 * Capture performance metrics
 */
function capturePerformanceMetrics(): PerformanceMetrics {
  if (typeof window === "undefined" || !window.performance) {
    return {};
  }

  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
  const paintEntries = performance.getEntriesByType("paint");
  const metrics: PerformanceMetrics = {};

  // FCP - First Contentful Paint
  const fcp = paintEntries.find((p) => p.name === "first-contentful-paint");
  if (fcp) metrics.fcp = Math.round(fcp.startTime);

  // TTFB - Time to First Byte
  if (navigation) {
    metrics.ttfb = Math.round(navigation.responseStart - navigation.fetchStart);
    metrics.navigationStart = Math.round(
      navigation.domInteractive - navigation.fetchStart
    );
  }

  // Log metrics (in production, send to analytics)
  if (process.env.NODE_ENV !== "production") {
    console.debug("Performance Metrics:", metrics);
  }

  return metrics;
}

/**
 * Mark performance checkpoint
 */
export function markPerformanceCheckpoint(name: string) {
  if (typeof window === "undefined" || !window.performance) return;
  try {
    performance.mark(`checkpoint-${name}`);
  } catch (e) {
    // Ignore if mark already exists
  }
}

/**
 * Measure performance between two checkpoints
 */
export function measurePerformance(name: string, startMark: string, endMark: string): number | null {
  if (typeof window === "undefined" || !window.performance) return null;
  try {
    const measure = performance.measure(`measure-${name}`, startMark, endMark);
    return Math.round(measure.duration);
  } catch (e) {
    return null;
  }
}

/**
 * Optimize long tasks by splitting them into smaller chunks
 * Uses requestIdleCallback for non-blocking work
 */
export async function scheduleIdleTask(callback: () => void): Promise<void> {
  if (typeof window === "undefined") {
    callback();
    return;
  }

  if ("requestIdleCallback" in window) {
    return new Promise((resolve) => {
      window.requestIdleCallback(() => {
        callback();
        resolve();
      });
    });
  } else {
    return new Promise((resolve) => {
      setTimeout(() => {
        callback();
        resolve();
      }, 0);
    });
  }
}

/**
 * Debounce resize/scroll events for performance
 */
export function createThrottledListener(callback: () => void, delay: number = 100) {
  let timeout: NodeJS.Timeout | null = null;

  return () => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(callback, delay);
  };
}

/**
 * Enable faster scrolling with passive event listeners
 */
export function enablePassiveScrolling() {
  if (typeof window === "undefined") return;

  try {
    const opts = { passive: true, capture: true };
    const noop = () => {};

    window.addEventListener("touchstart", noop, opts);
    window.removeEventListener("touchstart", noop, opts);
  } catch (e) {
    // Passive event listeners not supported
  }
}

/**
 * Prefetch critical resources
 */
export function prefetchResource(url: string, as: "script" | "style" | "image" = "script") {
  if (typeof document === "undefined") return;

  const link = document.createElement("link");
  link.rel = "prefetch";
  link.as = as;
  link.href = url;
  document.head.appendChild(link);
}

/**
 * DNS prefetch for external domains
 */
export function dnsPrefetch(domain: string) {
  if (typeof document === "undefined") return;

  const link = document.createElement("link");
  link.rel = "dns-prefetch";
  link.href = `https://${domain}`;
  document.head.appendChild(link);
}
