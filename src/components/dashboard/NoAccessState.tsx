import { ShieldAlert, type LucideIcon } from 'lucide-react'

/**
 * The shared "your role can't see this module" state, shown instead of a
 * page's content when its `useCanView*` permission hook returns false. Was
 * previously an identical block of markup copy-pasted into every module
 * page (Orders, Kitchen, Billing, Customers, Tables, Reservations,
 * Inventory, Reports) - pulled out so the one visual treatment is defined
 * once. The backend's own permission check is the real gate; this is UX
 * only, same as the sidebar's role-based filtering in navConfig.ts.
 */
export function NoAccessState({ title, icon: Icon = ShieldAlert }: { title: string; icon?: LucideIcon }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-destructive">
        <Icon className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">Your role does not have access to this module.</p>
      </div>
    </div>
  )
}
