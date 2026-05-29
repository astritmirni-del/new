import { describe, expect, it } from 'vitest';
import { getDemoBusinessSeedData } from '../src/lib/demo-business-seed';
import { getPublicBusinessFallback, isSupabaseAccessError } from '../src/lib/public-business-fallback';
import { createFallbackSeedResponse } from '../src/routes/api/demo.seed';

describe('demo business seed', () => {
  it('detects nested Supabase auth failures as fallback-worthy errors', () => {
    const error = Object.create(null) as Record<string, unknown>;
    Object.defineProperty(error, 'error', {
      value: { message: 'Invalid API key' },
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(error, 'toString', {
      value: () => '[object Object]',
      enumerable: false,
      configurable: true,
    });

    expect(isSupabaseAccessError(error)).toBe(true);
  });

  it('returns a safe 200 fallback response for demo seed failures', async () => {
    const response = createFallbackSeedResponse('Seed path unavailable');
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.fallback).toBe(true);
    expect(Array.isArray(payload.businesses)).toBe(true);
    expect(payload.businesses.length).toBeGreaterThan(0);
  });

  it('returns a safe public fallback dataset when Supabase access fails', () => {
    const businesses = getPublicBusinessFallback();

    expect(businesses.length).toBeGreaterThan(0);
    expect(businesses.some((item) => item.name === 'Glow Beauty Studio')).toBe(true);
    expect(businesses.every((item) => item.status === 'approved')).toBe(true);
  });

  it('creates the full demo dataset with the previous businesses visible in the app', () => {
    const businesses = getDemoBusinessSeedData();

    expect(businesses.length).toBeGreaterThanOrEqual(8);
    expect(businesses.some((item) => item.name === 'Glow Beauty Studio')).toBe(true);
    expect(businesses.some((item) => item.name === 'Iron Fit Gym')).toBe(true);
    expect(businesses.some((item) => item.name === 'Trattoria Roma')).toBe(true);
    expect(businesses.some((item) => item.name === 'Zen Spa Wellness')).toBe(true);
    expect(businesses.some((item) => item.name === 'Urban Coffee')).toBe(true);
    expect(businesses.some((item) => item.name === 'Elite Barber Shop')).toBe(true);
    expect(businesses.some((item) => item.name === 'Smile Dental Clinic')).toBe(true);
    expect(businesses.some((item) => item.name === 'Royal Hotel & Spa')).toBe(true);
    expect(businesses.every((item) => item.status === 'approved')).toBe(true);
    expect(businesses.every((item) => item.gallery_urls.length >= 3)).toBe(true);
    expect(businesses.every((item) => item.services.length >= 3)).toBe(true);
  });
});
