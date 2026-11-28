import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's real, DB-backed permission grants - see
// server/src/seeders/20260101000001-seed-roles-and-permissions.js
// (orders.create, kitchen.manage) and
// server/src/seeders/20261128130010-seed-orders-permissions.js
// (orders.manage). Client-side UX convenience ONLY (same pattern as
// useMenuPermissions.ts / useTablePermissions.ts) - the real enforcement is
// the backend's `requirePermission(...)` / orderService's
// `permissionForStatusTransition` checks on every route.
const ORDERS_CREATE_ROLES = ['owner', 'manager', 'cashier', 'waiter']
const ORDERS_MANAGE_ROLES = ['owner', 'manager', 'cashier']
const KITCHEN_MANAGE_ROLES = ['owner', 'manager', 'kitchen_staff']

export function useCanCreateOrders(): boolean {
  const role = useCurrentRole()
  return !!role && ORDERS_CREATE_ROLES.includes(role.name)
}

export function useCanManageOrders(): boolean {
  const role = useCurrentRole()
  return !!role && ORDERS_MANAGE_ROLES.includes(role.name)
}

export function useCanManageKitchen(): boolean {
  const role = useCurrentRole()
  return !!role && KITCHEN_MANAGE_ROLES.includes(role.name)
}

export function useCanViewOrders(): boolean {
  const role = useCurrentRole()
  return (
    !!role &&
    (ORDERS_CREATE_ROLES.includes(role.name) || ORDERS_MANAGE_ROLES.includes(role.name) || KITCHEN_MANAGE_ROLES.includes(role.name))
  )
}
