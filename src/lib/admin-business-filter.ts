export type AdminBusinessStatusFilter = 'all' | 'pending' | 'approved' | 'suspended' | 'rejected';

export const DEFAULT_ADMIN_BUSINESS_STATUS_FILTER: AdminBusinessStatusFilter = 'all';

function normalizeAdminBusinessStatus(status: string | null | undefined): string {
  const normalized = String(status ?? '').trim().toLowerCase();

  if (normalized === 'active' || normalized === 'approved') return 'approved';
  if (normalized === 'inactive') return 'suspended';
  if (normalized === 'revoked') return 'rejected';

  return ['pending', 'approved', 'suspended', 'rejected'].includes(normalized)
    ? normalized
    : 'approved';
}

export function matchesAdminBusinessStatusFilter(
  filter: AdminBusinessStatusFilter,
  status: string,
): boolean {
  if (filter === 'all') return true;

  const normalized = normalizeAdminBusinessStatus(status);
  return filter === normalized;
}
