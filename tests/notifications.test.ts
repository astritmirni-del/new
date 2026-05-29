import { describe, it, expect } from 'vitest';
import fs from 'fs';

describe('Notifications asset', () => {
  it('has hero SVG available', () => {
    const exists = fs.existsSync('public/illustrations/notifications-hero.svg');
    expect(exists).toBe(true);
  });
});
