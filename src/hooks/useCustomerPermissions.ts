import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's real, DB-backed permission grants - see
// server/src/seeders/20261128150004-seed-customers-permissions.js. Client-side
// UX convenience ONLY (same pattern as useMenuPermissions.ts / useOrderPermissions.ts)
// - the real enforcement is the backend's `requirePermission('customers.view'
// | 'customers.manage')` check on every route.
//
// kitchen_staff is deliberately excluded from BOTH - this is what keeps the
// Customers nav link and page hidden from kitchen staff (zero exposure to
// customer PII), matching the backend's PII-restriction decision.
const CUSTOMERS_VIEW_ROLES = ['owner', 'manager', 'cashier', 'waiter']
const CUSTOMERS_MANAGE_ROLES = ['owner', 'manager', 'cashier', 'waiter']

export function useCanViewCustomers(): boolean {
  const role = useCurrentRole()
  return !!role && CUSTOMERS_VIEW_ROLES.includes(role.name)
}

export function useCanManageCustomers(): boolean {
  const role = useCurrentRole()
  return !!role && CUSTOMERS_MANAGE_ROLES.includes(role.name)
}
