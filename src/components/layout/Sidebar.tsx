import { NavLink } from 'react-router-dom'
import { UtensilsCrossed } from 'lucide-react'
import { cn } from '@/lib/utils'
import { navItems } from '@/components/layout/navConfig'
import { useCurrentRestaurant, useCurrentRole } from '@/store/authStore'
import { useMyPageAccess } from '@/hooks/usePageAccess'

// Maps each navConfig.ts `to` path to its page-access key (see
// server/src/constants/pageAccess.ts) - kept local to this file rather than
// added to navConfig.ts's NavItem shape, to avoid touching that
// concurrently-edited shared file for a purely additive client-side check.
const PAGE_KEY_BY_PATH: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/dashboard/menu': 'menu',
  '/dashboard/tables': 'tables',
  '/dashboard/reservations': 'reservations',
  '/dashboard/orders': 'orders',
  '/dashboard/kitchen': 'kitchen',
  '/dashboard/billing': 'billing',
  '/dashboard/inventory': 'inventory',
  '/dashboard/customers': 'customers',
  '/dashboard/reports': 'reports',
  '/dashboard/staff': 'staff',
  '/dashboard/roles': 'roles',
  '/dashboard/attendance': 'attendance',
  '/dashboard/settings': 'settings',
  '/dashboard/error-monitor': 'error_monitor',
  '/dashboard/links': 'link_manager',
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const role = useCurrentRole()
  const restaurant = useCurrentRestaurant()
  // ADDITIONAL filter on top of navConfig.ts's existing static `roles` check
  // below - never a replacement for it. Resolution always falls back to
  // agreeing with that static default when no override exists (see
  // server/src/services/pageAccessService.ts), so restaurants that never
  // touch the Page Access feature see no change at all. While this hasn't
  // loaded yet, `pageAccess` is undefined and every item passes (fail open) -
  // the static `roles` check below still applies either way.
  const { data: pageAccess } = useMyPageAccess(restaurant?.id)

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <UtensilsCrossed className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold tracking-tight">DineFlow</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems
          .filter((item) => !item.roles || (role && item.roles.includes(role.name)))
          .filter((item) => {
            const pageKey = PAGE_KEY_BY_PATH[item.to]
            if (!pageKey || !pageAccess) return true
            return pageAccess[pageKey] !== false
          })
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground/70 hover:bg-secondary hover:text-foreground',
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
      </nav>

      <div className="border-t border-border p-4 text-xs text-muted-foreground">
        DineFlow Foundation &middot; v0.1
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
      <SidebarContent />
    </aside>
  )
}
