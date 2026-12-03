import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's real, DB-backed permission grants - see
// server/src/seeders/20260101000001-seed-roles-and-permissions.js. Client-side
// UX convenience ONLY (same pattern as useOrderPermissions.ts /
// useMenuPermissions.ts) - the real enforcement is the backend's
// `requirePermission('staff.view' | 'staff.manage')` on every staff route.
//
// Per the current seed grants: owner and manager both hold `staff.view`
// (can see the roster), but ONLY owner holds `staff.manage` (can add staff,
// change roles, deactivate/reactivate). This mirrors navConfig.ts's existing
// `['owner', 'manager']` gate for the Staff nav link itself.
const STAFF_VIEW_ROLES = ['owner', 'manager']
const STAFF_MANAGE_ROLES = ['owner']

export function useCanViewStaff(): boolean {
  const role = useCurrentRole()
  return !!role && STAFF_VIEW_ROLES.includes(role.name)
}

export function useCanManageStaff(): boolean {
  const role = useCurrentRole()
  return !!role && STAFF_MANAGE_ROLES.includes(role.name)
}
