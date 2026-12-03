import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard,
  UtensilsCrossed,
  Armchair,
  CalendarClock,
  ClipboardList,
  ChefHat,
  Receipt,
  Boxes,
  Users,
  BarChart3,
  UserCog,
  Settings,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** If set, only restaurant roles in this list see the link (UX only - the backend is the real gate). */
  roles?: string[]
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Menu', to: '/dashboard/menu', icon: UtensilsCrossed },
  { label: 'Tables', to: '/dashboard/tables', icon: Armchair },
  { label: 'Reservations', to: '/dashboard/reservations', icon: CalendarClock },
  { label: 'Orders', to: '/dashboard/orders', icon: ClipboardList },
  { label: 'Kitchen', to: '/dashboard/kitchen', icon: ChefHat },
  { label: 'Billing', to: '/dashboard/billing', icon: Receipt },
  { label: 'Inventory', to: '/dashboard/inventory', icon: Boxes },
  // kitchen_staff deliberately excluded - mirrors the backend's
  // customers.view/customers.manage grant (owner/manager/cashier/waiter
  // only). See server/src/seeders/20261128150004-seed-customers-permissions.js.
  { label: 'Customers', to: '/dashboard/customers', icon: Users, roles: ['owner', 'manager', 'cashier', 'waiter'] },
  // reports.view is seeded to owner/manager only - see
  // server/src/seeders/20260101000001-seed-roles-and-permissions.js.
  { label: 'Reports', to: '/dashboard/reports', icon: BarChart3, roles: ['owner', 'manager'] },
  { label: 'Staff', to: '/dashboard/staff', icon: UserCog, roles: ['owner', 'manager'] },
  // restaurant.manage is seeded to owner/manager only - see
  // server/src/seeders/20261203100001-grant-restaurant-manage-to-manager.js.
  { label: 'Settings', to: '/dashboard/settings', icon: Settings, roles: ['owner', 'manager'] },
]
