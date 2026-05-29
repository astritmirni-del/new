export const productionConfig = {
  isProd: import.meta.env.PROD,
  appEnv: import.meta.env.VITE_APP_ENV || (import.meta.env.PROD ? "production" : "development"),
  version: import.meta.env.VITE_APP_VERSION || "1.0.0",
  maintenanceMode: import.meta.env.VITE_MAINTENANCE_MODE === "true",
  enableRealtime: import.meta.env.VITE_ENABLE_REALTIME === "true",
  enablePerfMonitoring: import.meta.env.VITE_ENABLE_PERFORMANCE_MONITORING !== "false",
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
  hasSentry: Boolean(import.meta.env.VITE_SENTRY_DSN),
} as const;

export function assertClientEnv() {
  if (!productionConfig.supabaseUrl || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY");
  }
}
