import { useCurrentRole } from '@/store/authStore'

// Link Manager (branded short links) is gated behind the existing
// `restaurant.manage` permission - same marketing/settings-adjacent reuse as
// the Settings module (see useSettingsPermissions.ts and
// server/src/routes/shortLinkRoutes.ts's comment) rather than introducing a
// new permission key. Client-side UX convenience ONLY - the real enforcement
// is the backend's DB-backed `requirePermission(...)` check on every route.
const MANAGE_ROLES = ['owner', 'manager']

export function useCanManageLinks(): boolean {
  const role = useCurrentRole()
  return !!role && MANAGE_ROLES.includes(role.name)
}
