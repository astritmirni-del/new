import { captureException, captureMessage } from "@/lib/sentry";

type LogLevel = "debug" | "info" | "warn" | "error";

const isProd = import.meta.env.PROD;
const debugEnabled = import.meta.env.VITE_ENABLE_DEBUG_CONSOLE === "true";

export function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  if (level === "debug" && isProd && !debugEnabled) return;
  const payload = meta ? { message, ...meta } : message;
  if (level === "error") {
    console.error(`[UPIO]`, payload);
    if (isProd && meta?.error instanceof Error) captureException(meta.error as Error, meta);
    else if (isProd) captureMessage(message, "error");
  } else if (level === "warn") {
    console.warn(`[UPIO]`, payload);
  } else if (level === "info") {
    console.info(`[UPIO]`, payload);
  } else {
    console.debug(`[UPIO]`, payload);
  }
}

export const logger = {
  debug: (m: string, meta?: Record<string, unknown>) => log("debug", m, meta),
  info: (m: string, meta?: Record<string, unknown>) => log("info", m, meta),
  warn: (m: string, meta?: Record<string, unknown>) => log("warn", m, meta),
  error: (m: string, meta?: Record<string, unknown>) => log("error", m, meta),
};
