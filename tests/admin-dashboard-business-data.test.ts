import { describe, expect, it } from 'vitest';
import { mergeAdminBusinessData, resolveAdminBusinessData } from '../src/lib/admin-business-data';

describe('resolveAdminBusinessData', () => {
  it('uses the app business catalog when no DB businesses are available', () => {
    const result = resolveAdminBusinessData([]);

    expect(result.businesses.length).toBeGreaterThan(0);
    expect(result.usedSampleFallback).toBe(true);
    expect(result.dataStatus.businesses).toBe('loaded');
  });

  it('keeps real DB records and supplements them with seeded businesses', () => {
    const dbBusiness = {
      id: 'real-1',
      name: 'Real Business',
      category: 'Beauty',
      city: 'Skopje',
      status: 'approved',
      is_vip: false,
      owner_id: 'owner-1',
      created_at: '2026-05-01T00:00:00.000Z',
      rating: 4.8,
      reviews_count: 12,
      license_expires_at: null,
      verified_tier: 'gold',
      verified: true,
      badges: [],
    };

    const result = resolveAdminBusinessData([dbBusiness as any]);

    expect(result.businesses.some((business: any) => business.id === 'real-1')).toBe(true);
    expect(result.businesses.some((business: any) => business.name === 'Glow Beauty Studio')).toBe(true);
    expect(result.usedSampleFallback).toBe(true);
    expect(result.dataStatus.businesses).toBe('loaded');
  });

  it('falls back to the app business catalog when the database and recovery store are empty', () => {
    const result = mergeAdminBusinessData([], []);

    expect(result.businesses.length).toBeGreaterThan(0);
    expect(result.usedSampleFallback).toBe(true);
    expect(result.dataStatus.businesses).toBe('loaded');
    expect(result.businesses.some((business: any) => business.name === 'Glow Beauty Studio')).toBe(true);
  });
});
