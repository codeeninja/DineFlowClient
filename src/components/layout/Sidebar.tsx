import { NavLink } from 'react-router-dom'
import { UtensilsCrossed } from 'lucide-react'
import { cn } from '@/lib/utils'
import { navItems } from '@/components/layout/navConfig'
import { useCurrentRole } from '@/store/authStore'

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const role = useCurrentRole()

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
