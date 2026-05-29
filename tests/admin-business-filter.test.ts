import { describe, expect, it } from 'vitest';

import {
  DEFAULT_ADMIN_BUSINESS_STATUS_FILTER,
  matchesAdminBusinessStatusFilter,
} from '../src/lib/admin-business-filter';

describe('admin business filter defaults', () => {
  it('shows all registered businesses by default in the super admin list', () => {
    expect(DEFAULT_ADMIN_BUSINESS_STATUS_FILTER).toBe('all');
  });

  it('matches the selected status filter for the admin management list', () => {
    expect(matchesAdminBusinessStatusFilter('all', 'pending')).toBe(true);
    expect(matchesAdminBusinessStatusFilter('approved', 'pending')).toBe(false);
    expect(matchesAdminBusinessStatusFilter('suspended', 'suspended')).toBe(true);
  });

  it('treats active businesses as approved for admin filters', () => {
    expect(matchesAdminBusinessStatusFilter('approved', 'active')).toBe(true);
    expect(matchesAdminBusinessStatusFilter('approved', 'approved')).toBe(true);
    expect(matchesAdminBusinessStatusFilter('pending', 'active')).toBe(false);
  });
});
