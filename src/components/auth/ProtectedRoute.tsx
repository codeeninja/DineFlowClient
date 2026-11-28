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

  return <Outlet />
}

export function PublicOnlyRoute() {
  const bootstrapped = useAuthBootstrap()
  const user = useAuthStore((s) => s.user)

  if (!bootstrapped) {
    return <FullScreenSpinner />
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
