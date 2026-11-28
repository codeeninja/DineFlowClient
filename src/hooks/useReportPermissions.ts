import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's real, DB-backed permission grant - see
// server/src/seeders/20260101000001-seed-roles-and-permissions.js
// (`reports.view` -> owner, manager only). Client-side UX convenience ONLY
// (same pattern as useBillingPermissions.ts / useOrderPermissions.ts) - the
// real enforcement is the backend's `requirePermission('reports.view')` on
// every reports route.
const REPORTS_VIEW_ROLES = ['owner', 'manager']

export function useCanViewReports(): boolean {
  const role = useCurrentRole()
  return !!role && REPORTS_VIEW_ROLES.includes(role.name)
}
