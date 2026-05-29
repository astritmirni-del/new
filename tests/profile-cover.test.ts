import { describe, expect, it } from 'vitest';
import { getCoverImageClassName } from '../src/lib/profile-hero';

describe('profile cover image helper', () => {
  it('keeps the top of the cover photo visible on profile pages', () => {
    expect(getCoverImageClassName()).toContain('object-top');
    expect(getCoverImageClassName()).toContain('object-cover');
  });
});
