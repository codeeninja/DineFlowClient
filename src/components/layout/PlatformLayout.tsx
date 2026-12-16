import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Building, LogOut, ShieldCheck, Store } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/lib/api'

const PLATFORM_NAV = [
  { to: '/platform', label: 'Restaurants', icon: Store, end: true },
  { to: '/platform/organizations', label: 'Organizations', icon: Building, end: false },
] as const

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

/**
 * Top-level shell for the Super Admin / Platform area - deliberately
 * separate from `DashboardLayout` (which assumes a restaurant membership:
 * Sidebar's navConfig, TopNav's useCurrentRestaurant/useCurrentRole, etc.).
 * A super admin has no RestaurantUser row at all, so nothing in that shell
 * applies to them. See `SuperAdminRoute` in components/auth/ProtectedRoute.tsx.
 */
export function PlatformLayout() {
  const user = useAuthStore((s) => s.user)
  const clearSession = useAuthStore((s) => s.clearSession)
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await authApi.logout()
    } finally {
      clearSession()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-bold tracking-tight">DineFlow Platform</div>
            <div className="text-xs text-muted-foreground">Super Admin</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Avatar className="h-9 w-9">
            <AvatarFallback>{user ? initials(user.name) : 'SA'}</AvatarFallback>
          </Avatar>
          <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Log out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <nav className="flex gap-1 border-b border-border bg-card px-4 lg:px-8">
        {PLATFORM_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors',
                isActive
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )
            }
          >
            <Icon className="h-4 w-4" /> {label}
          </NavLink>
        ))}
      </nav>

      <main className="flex-1 p-4 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
