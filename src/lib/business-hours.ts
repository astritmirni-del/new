const DAY_ALIASES: Record<string, string> = {
  monday: 'mon',
  tuesday: 'tue',
  wednesday: 'wed',
  thursday: 'thu',
  friday: 'fri',
  saturday: 'sat',
  sunday: 'sun',
};

export type NormalizedOpeningHours = Record<string, { open: string; close: string; closed: boolean }>;

function parseTimeRange(value: unknown): { open: string; close: string; closed: boolean } {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'closed' || normalized === 'mbyllur') {
      return { open: '', close: '', closed: true };
    }

    const [open, close] = normalized.split('-').map((part) => part.trim());
    if (open && close) {
      return { open, close, closed: false };
    }
  }

  if (value && typeof value === 'object') {
    const candidate = value as { open?: unknown; close?: unknown; closed?: unknown };
    return {
      open: typeof candidate.open === 'string' ? candidate.open : '',
      close: typeof candidate.close === 'string' ? candidate.close : '',
      closed: Boolean(candidate.closed),
    };
  }

  return { open: '', close: '', closed: true };
}

export function normalizeOpeningHours(hours: unknown): NormalizedOpeningHours {
  const source = (hours && typeof hours === 'object' ? hours : {}) as Record<string, unknown>;

  const normalized: NormalizedOpeningHours = {
    mon: { open: '', close: '', closed: true },
    tue: { open: '', close: '', closed: true },
    wed: { open: '', close: '', closed: true },
    thu: { open: '', close: '', closed: true },
    fri: { open: '', close: '', closed: true },
    sat: { open: '', close: '', closed: true },
    sun: { open: '', close: '', closed: true },
  };

  const entries = Object.entries(source);
  for (const [key, value] of entries) {
    const lowerKey = key.toLowerCase();
    const normalizedKey = lowerKey in DAY_ALIASES ? DAY_ALIASES[lowerKey] : lowerKey;

    if (normalizedKey in normalized) {
      normalized[normalizedKey as keyof NormalizedOpeningHours] = parseTimeRange(value);
    }
  }

  return normalized;
}
