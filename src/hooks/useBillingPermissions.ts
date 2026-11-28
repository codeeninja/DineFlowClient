import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's real, DB-backed permission grant - see
// server/src/seeders/20260101000001-seed-roles-and-permissions.js
// (`billing.manage` -> owner, manager, cashier). Client-side UX convenience
// ONLY (same pattern as useMenuPermissions.ts / useOrderPermissions.ts) -
// the real enforcement is the backend's `requirePermission('billing.manage')`
// on every billing route. Unlike Orders (which has a separate, wider view
// permission for kitchen_staff/waiter), Billing has a SINGLE gate for both
// viewing and managing - see server/src/routes/billingRoutes.ts's comment
// for why.
const BILLING_MANAGE_ROLES = ['owner', 'manager', 'cashier']

export function useCanManageBilling(): boolean {
  const role = useCurrentRole()
  return !!role && BILLING_MANAGE_ROLES.includes(role.name)
}

export function useCanViewBilling(): boolean {
  return useCanManageBilling()
}
