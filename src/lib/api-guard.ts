/**
 * Lightweight in-memory rate limit for server API routes (per IP).
 * For multi-instance production, use Upstash Redis (see .env.example).
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit = Number(import.meta.env.VITE_API_RATE_LIMIT_REQUESTS || 100),
  windowMs = Number(import.meta.env.VITE_API_RATE_LIMIT_WINDOW_MS || 60_000),
): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  const row = buckets.get(key);
  if (!row || now > row.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (row.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((row.resetAt - now) / 1000) };
  }
  row.count += 1;
  return { ok: true };
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function jsonResponse(data: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export function apiError(message: string, status = 400) {
  return jsonResponse({ error: message }, status);
}

export function withRateLimit(request: Request): Response | null {
  const ip = clientIp(request);
  const rl = checkRateLimit(ip);
  if (!rl.ok) {
    return jsonResponse({ error: "Too many requests" }, 429, {
      "Retry-After": String(rl.retryAfter),
    });
  }
  return null;
}
