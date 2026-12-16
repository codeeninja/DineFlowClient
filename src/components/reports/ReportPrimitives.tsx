import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 py-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  )
}

/**
 * A single-hue, real-data-proportional horizontal bar: magnitude is encoded
 * by bar length (one consistent color, since this is a ranked list of
 * independently-labeled rows, not a multi-series chart where color would
 * need to carry identity). Every value is also direct-labeled in text
 * alongside its bar, so nothing here depends on color alone.
 */
export function BarRow({ label, value, maxValue, valueLabel }: { label: string; value: number; maxValue: number; valueLabel: string }) {
  const pct = maxValue > 0 ? Math.min(100, Math.max(value > 0 ? 3 : 0, (value / maxValue) * 100)) : 0
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="truncate font-medium">{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">{valueLabel}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function ReportSection({
  title,
  description,
  isLoading,
  isError,
  isEmpty,
  emptyMessage = 'No data for this range.',
  onExport,
  onExportExcel,
  headerExtra,
  children,
}: {
  title: string
  description?: string
  isLoading: boolean
  isError: boolean
  isEmpty?: boolean
  emptyMessage?: string
  onExport?: () => void
  onExportExcel?: () => void
  headerExtra?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerExtra}
          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport} disabled={isLoading || isError}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          )}
          {onExportExcel && (
            <Button variant="outline" size="sm" onClick={onExportExcel} disabled={isLoading || isError}>
              <Download className="h-4 w-4" /> Export Excel
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {!isLoading && isError && (
          <p className="text-sm text-destructive">Could not load this report. Try again shortly.</p>
        )}
        {!isLoading && !isError && isEmpty && <p className="text-sm text-muted-foreground">{emptyMessage}</p>}
        {!isLoading && !isError && !isEmpty && children}
      </CardContent>
    </Card>
  )
}

export function NotAvailableNote({ children }: { children: ReactNode }) {
  return (
    <p className={cn('rounded-md border border-dashed border-border bg-secondary/40 p-3 text-sm text-muted-foreground')}>
      {children}
    </p>
  )
}
