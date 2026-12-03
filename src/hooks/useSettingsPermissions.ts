import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's permission grants - the Settings module (restaurant
// profile, branches, payment methods) is gated by the existing
// `restaurant.manage` permission (owner, and manager as of
// server/src/seeders/20261203100001-grant-restaurant-manage-to-manager.js).
// Client-side UX convenience ONLY (same pattern as useInventoryPermissions.ts)
// - the real enforcement is the backend's DB-backed `requirePermission(...)`
// check on every route.
const MANAGE_ROLES = ['owner', 'manager']

export function useCanManageSettings(): boolean {
  const role = useCurrentRole()
  return !!role && MANAGE_ROLES.includes(role.name)
}
