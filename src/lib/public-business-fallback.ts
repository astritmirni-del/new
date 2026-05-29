import { getDemoBusinessSeedData } from './demo-business-seed';

export function getPublicBusinessFallback() {
  return getDemoBusinessSeedData();
}

function collectTextCandidates(value: unknown, seen = new Set<unknown>()): string[] {
  if (value === null || value === undefined) {
    return [];
  }

  if (typeof value === 'string') {
    return [value];
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return [String(value)];
  }

  if (typeof value !== 'object') {
    return [String(value)];
  }

  if (seen.has(value)) {
    return [];
  }

  seen.add(value);

  const candidates: string[] = [];

  for (const key of Object.getOwnPropertyNames(value as object)) {
    candidates.push(key);
    candidates.push(...collectTextCandidates((value as Record<string, unknown>)[key], seen));
  }

  return candidates;
}

export function isSupabaseAccessError(error: unknown) {
  const candidate = collectTextCandidates(error)
    .join(' ')
    .toLowerCase();

  return /invalid api key|service role unavailable|missing supabase_service_role_key|jwt malformed|jwt|authorization token is invalid|service-role|unauthorized|auth.*invalid/i.test(candidate);
}
