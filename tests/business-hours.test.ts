import { describe, expect, it } from 'vitest';
import { normalizeOpeningHours } from '../src/lib/business-hours';

describe('normalizeOpeningHours', () => {
  it('converts demo-style string ranges into the profile format', () => {
    const normalized = normalizeOpeningHours({
      monday: '09:00-19:00',
      tuesday: '09:00-19:00',
      sunday: 'Closed',
    } as any);

    expect(normalized.mon).toEqual({ open: '09:00', close: '19:00', closed: false });
    expect(normalized.tue).toEqual({ open: '09:00', close: '19:00', closed: false });
    expect(normalized.sun).toEqual({ open: '', close: '', closed: true });
  });

  it('keeps structured mon-sun hours unchanged', () => {
    const normalized = normalizeOpeningHours({
      mon: { open: '09:00', close: '18:00', closed: false },
      sun: { open: '10:00', close: '14:00', closed: true },
    } as any);

    expect(normalized.mon).toEqual({ open: '09:00', close: '18:00', closed: false });
    expect(normalized.sun).toEqual({ open: '10:00', close: '14:00', closed: true });
  });
});
