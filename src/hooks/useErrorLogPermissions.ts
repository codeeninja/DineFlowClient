import { useCurrentRole } from '@/store/authStore'

// Mirrors the backend's real, DB-backed permission grant - the Error Monitor
// routes are gated by `requirePermission('restaurant.manage')`, same as
// Settings (see server/src/routes/errorLogRoutes.ts and
// seeders/20261203100001-grant-restaurant-manage-to-manager.js for exactly
// which roles hold it: owner + manager). Client-side UX convenience ONLY -
// the real enforcement is the backend check.
const ERROR_MONITOR_ROLES = ['owner', 'manager']

export function useCanViewErrorMonitor(): boolean {
  const role = useCurrentRole()
  return !!role && ERROR_MONITOR_ROLES.includes(role.name)
}
