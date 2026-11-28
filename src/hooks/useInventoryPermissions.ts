import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's permission grants - see
// server/src/seeders/20261128160001-seed-inventory-permissions.js. Client-side
// UX convenience ONLY (same pattern as useTablePermissions.ts) - the real
// enforcement is the backend's DB-backed `requirePermission(...)` check on
// every route.
const MANAGE_ROLES = ['owner', 'manager']
const VIEW_ROLES = ['owner', 'manager', 'cashier']

export function useCanManageInventory(): boolean {
  const role = useCurrentRole()
  return !!role && MANAGE_ROLES.includes(role.name)
}

export function useCanViewInventory(): boolean {
  const role = useCurrentRole()
  return !!role && VIEW_ROLES.includes(role.name)
}
