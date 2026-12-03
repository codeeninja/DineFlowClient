import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * The shared page-header shape used at the top of every dashboard module
 * page: a module icon (matching the icon already assigned to that module in
 * navConfig.ts, so the same glyph follows the user from sidebar to page),
 * a title, an optional one-line description, and an optional right-aligned
 * actions slot (filters, "New X" buttons, etc). Extracted so every page
 * shares one header instead of each hand-rolling a near-identical
 * `<h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">`
 * block with slightly different spacing/wrapping.
 */
export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: LucideIcon
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Icon className="h-6 w-6" /> {title}
        </h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
