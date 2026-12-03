import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useAuthBootstrap } from '@/components/auth/AuthBootstrap'
import { FullScreenSpinner } from '@/components/layout/FullScreenSpinner'

export function ProtectedRoute() {
  const bootstrapped = useAuthBootstrap()
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (!bootstrapped) {
    return <FullScreenSpinner />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // A platform super admin has no restaurant membership at all (per the
  // foundation's auth model - see server/src/services/authService.ts and
  // User.isSuperAdmin), so the regular per-restaurant dashboard shell has
  // nothing to show them. Send them to their own top-level area instead.
  if (user.isSuperAdmin) {
    return <Navigate to="/platform" replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const bootstrapped = useAuthBootstrap()
  const user = useAuthStore((s) => s.user)

  if (!bootstrapped) {
    return <FullScreenSpinner />
  }

  if (user) {
    return <Navigate to={user.isSuperAdmin ? '/platform' : '/dashboard'} replace />
  }

  return <Outlet />
}

/** Guards the Super Admin / Platform area. A regular restaurant user (owner,
 * manager, etc.) is bounced to their own dashboard - this area is for
 * platform super admins only, mirroring the backend's `requireSuperAdmin`
 * middleware (see server/src/middleware/requireSuperAdmin.ts). */
export function SuperAdminRoute() {
  const bootstrapped = useAuthBootstrap()
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (!bootstrapped) {
    return <FullScreenSpinner />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!user.isSuperAdmin) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
