import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's permission grants - see
// server/src/seeders/20261128120001-seed-tables-reservations-permissions.js.
// Client-side UX convenience ONLY (same pattern as useMenuPermissions.ts /
// navConfig.ts's `roles` gate) - the real enforcement is the backend's
// DB-backed `requirePermission(...)` check on every route.
const MANAGE_ROLES = ['owner', 'manager']
const VIEW_ROLES = ['owner', 'manager', 'waiter', 'cashier']

export function useCanManageTables(): boolean {
  const role = useCurrentRole()
  return !!role && MANAGE_ROLES.includes(role.name)
}

export function useCanViewTables(): boolean {
  const role = useCurrentRole()
  return !!role && VIEW_ROLES.includes(role.name)
}

export function useCanManageReservations(): boolean {
  const role = useCurrentRole()
  return !!role && MANAGE_ROLES.includes(role.name)
}

export function useCanViewReservations(): boolean {
  const role = useCurrentRole()
  return !!role && VIEW_ROLES.includes(role.name)
}
