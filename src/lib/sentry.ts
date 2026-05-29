import * as Sentry from "@sentry/react";

/**
 * Initialize Sentry for error tracking and performance monitoring
 * 
 * Call this early in your app, before any other code
 * 
 * Usage:
 * ```
 * import { initializeSentry } from '@/lib/sentry';
 * initializeSentry();
 * ```
 */
export function initializeSentry(): void {
  const isDevelopment = import.meta.env.DEV;
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (!dsn) {
    console.warn(
      "Sentry DSN not configured. Set VITE_SENTRY_DSN in your .env file."
    );
    return;
  }

  Sentry.init({
    dsn,
    environment: isDevelopment ? "development" : "production",
    release: `upio@${import.meta.env.VITE_APP_VERSION || "1.0.0"}`,
    tracesSampleRate: isDevelopment ? 1.0 : 0.1,
    beforeSend(event) {
      if (isDevelopment && !import.meta.env.VITE_SENTRY_DEV) {
        return null;
      }
      if (
        event.request?.url?.includes("localhost") ||
        event.request?.url?.includes("127.0.0.1")
      ) {
        return null;
      }
      return event;
    },
    ignoreErrors: [
      "top.GLOBALS",
      "chrome-extension://",
      "moz-extension://",
      "NetworkError",
      "Network request failed",
      "Can't find variable: ZiteReader",
    ],
    initialScope: {
      tags: {
        app: "upio",
        component: "web",
      },
    },
  });

  // Set user context if authenticated
  if (typeof window !== "undefined") {
    // This will be set by your auth system
    window.setSentryUser = (userId: string, email: string, name?: string) => {
      Sentry.setUser({
        id: userId,
        email,
        username: name,
      });
    };

    // Clear user on logout
    window.clearSentryUser = () => {
      Sentry.setUser(null);
    };
  }
}

/**
 * Capture custom exception
 * Usage: captureException(error, { tags: { section: "booking" } })
 */
export function captureException(
  error: Error | string,
  context?: Record<string, any>
) {
  if (typeof error === "string") {
    Sentry.captureMessage(error, "error");
  } else {
    Sentry.captureException(error, { contexts: { custom: context } });
  }
}

/**
 * Capture custom message
 * Usage: captureMessage("User clicked button", "info")
 */
export function captureMessage(
  message: string,
  level: "fatal" | "error" | "warning" | "info" | "debug" = "info"
) {
  Sentry.captureMessage(message, level);
}

/**
 * Add breadcrumb for debugging
 * Usage: addBreadcrumb("booking_created", { bookingId: 123 })
 */
export function addBreadcrumb(
  message: string,
  data?: Record<string, any>,
  level: "fatal" | "error" | "warning" | "info" | "debug" = "info"
) {
  Sentry.addBreadcrumb({
    message,
    level,
    data,
    timestamp: Date.now() / 1000,
  });
}

/**
 * Start a transaction for performance monitoring
 * Usage:
 * ```
 * const transaction = startTransaction("booking_creation");
 * // ... do work ...
 * transaction.finish();
 * ```
 */
export function startTransaction(name: string) {
  const hub = (Sentry as any).getCurrentHub?.() ?? (Sentry as any);
  return hub.startTransaction?.({
    op: name,
    name,
  });
}

/**
 * Wrap an async function for error tracking
 * Usage: const result = await captureAsyncError(() => fetchData());
 */
export async function captureAsyncError<T>(
  fn: () => Promise<T>
): Promise<T | null> {
  try {
    return await fn();
  } catch (error) {
    captureException(error as Error);
    return null;
  }
}

/**
 * Wrap a sync function for error tracking
 * Usage: const result = captureSyncError(() => riskyOperation());
 */
export function captureSyncError<T>(
  fn: () => T
): T | null {
  try {
    return fn();
  } catch (error) {
    captureException(error as Error);
    return null;
  }
}

// Export Sentry instance for advanced usage
export { Sentry };

// Declare window types for TS
declare global {
  interface Window {
    setSentryUser?: (userId: string, email: string, name?: string) => void;
    clearSentryUser?: () => void;
  }
}
