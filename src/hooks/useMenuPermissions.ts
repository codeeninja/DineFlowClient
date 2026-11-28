import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's `menu.manage` permission grant (owner + manager -
// see server/src/seeders/20260101000001-seed-roles-and-permissions.js and
// .../20260101000003-seed-menu-permissions.js). This is a client-side UX
// convenience ONLY (same pattern as navConfig.ts's `roles` gate) - the real
// enforcement is the backend's DB-backed `requirePermission('menu.manage')`
// check, which every mutating route goes through regardless of what this
// returns.
const MENU_MANAGE_ROLES = ['owner', 'manager']

export function useCanManageMenu(): boolean {
  const role = useCurrentRole()
  return !!role && MENU_MANAGE_ROLES.includes(role.name)
}
