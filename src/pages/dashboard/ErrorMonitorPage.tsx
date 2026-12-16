import { useState } from 'react'
import { AlertTriangle, RefreshCw, Search, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { useClearOldErrorLogs, useErrorLogStats, useErrorLogs } from '@/hooks/useErrorLogs'
import { useCanViewErrorMonitor } from '@/hooks/useErrorLogPermissions'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { useCurrentRestaurant } from '@/store/authStore'
import { toast, getErrorMessage } from '@/lib/toast'

const PAGE_SIZE_OPTIONS = [20, 50, 100, 200]
const AUTO_REFRESH_INTERVAL_MS = 20_000

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

/** "just now" / "5m ago" / "3h ago" / falls back to a plain date past a day. */
function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return new Date(iso).toLocaleDateString()
}

function statusBadgeVariant(statusCode: number): 'destructive' | 'secondary' {
  return statusCode >= 500 ? 'destructive' : 'secondary'
}

export default function ErrorMonitorPage() {
  const restaurant = useCurrentRestaurant()
  const canView = useCanViewErrorMonitor()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [clearing, setClearing] = useState(false)

  const debouncedSetSearch = useDebouncedCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, 300)

  const restaurantId = canView ? restaurant?.id : undefined
  const refetchInterval = autoRefresh ? AUTO_REFRESH_INTERVAL_MS : false

  const {
    data,
    isLoading,
    isFetching,
    refetch,
  } = useErrorLogs(
    restaurantId,
    { search: search || undefined, from: from || undefined, to: to || undefined, page, pageSize },
    { refetchInterval },
  )
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useErrorLogStats(restaurantId, {
    refetchInterval,
  })
  const clearOld = useClearOldErrorLogs(restaurantId)

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Error Monitor" icon={AlertTriangle} />
  }

  async function handleRefresh() {
    await Promise.all([refetch(), refetchStats()])
  }

  async function handleClearOld() {
    const olderThanDays = 30
    if (
      !window.confirm(
        `Permanently delete all error logs older than ${olderThanDays} days for ${restaurant?.name ?? 'this restaurant'}? This cannot be undone.`,
      )
    ) {
      return
    }
    setClearing(true)
    try {
      const res = await clearOld.mutateAsync(olderThanDays)
      toast.success(`Cleared ${res.data.deleted} old error log${res.data.deleted === 1 ? '' : 's'}`)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setClearing(false)
    }
  }

  const logs = data?.errorLogs ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        icon={AlertTriangle}
        title="Error Monitor"
        description="Server-side errors caught by the backend's global error handler - persisted here instead of only ever reaching a console nobody is tailing."
        actions={
          <>
            <div className="flex items-center gap-2">
              <Switch id="auto-refresh" checked={autoRefresh} onCheckedChange={setAutoRefresh} />
              <Label htmlFor="auto-refresh" className="text-sm text-muted-foreground">
                Auto-refresh
              </Label>
            </div>
            <Button variant="outline" onClick={handleRefresh} disabled={isFetching}>
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button variant="outline" onClick={handleClearOld} disabled={clearing}>
              <Trash2 className="h-4 w-4" /> Clear old logs
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Errors (Last 24h)</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold tracking-tight">{stats?.errorsLast24h ?? 0}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Last Error</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : stats?.lastErrorAt ? (
              <div>
                <p className="text-lg font-semibold">{formatRelative(stats.lastErrorAt)}</p>
                <p className="text-xs text-muted-foreground">{formatTimestamp(stats.lastErrorAt)}</p>
              </div>
            ) : (
              <p className="text-lg font-semibold text-muted-foreground">None yet</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Most Common Type</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : stats?.mostCommonErrorType ? (
              <Badge variant="destructive">{stats.mostCommonErrorType}</Badge>
            ) : (
              <p className="text-lg font-semibold text-muted-foreground">-</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-6">
          <div className="relative">
            <Label htmlFor="error-search" className="mb-2 block">
              Search
            </Label>
            <Search className="pointer-events-none absolute left-2.5 top-[calc(50%+8px)] h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="error-search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                debouncedSetSearch(e.target.value)
              }}
              placeholder="Path, error type or message..."
              className="w-64 pl-8"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="error-from">From</Label>
            <Input
              id="error-from"
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="error-to">To</Label>
            <Input
              id="error-to"
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="error-page-size">Per page</Label>
            <Select
              id="error-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              className="w-24"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {data ? `${data.pagination.total} error${data.pagination.total === 1 ? '' : 's'}` : 'Error log'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {!isLoading && logs.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No errors {search || from || to ? 'matching these filters' : 'logged yet - that is a good thing.'}
            </p>
          )}

          {!isLoading && logs.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 font-medium">Timestamp</th>
                    <th className="py-2 pr-4 font-medium">Method</th>
                    <th className="py-2 pr-4 font-medium">Path</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Error Type</th>
                    <th className="py-2 pr-4 font-medium">Message</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((row) => (
                    <tr key={row.id} className="border-b border-border last:border-0 align-top">
                      <td className="py-2 pr-4 whitespace-nowrap">{formatTimestamp(row.createdAt)}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{row.method}</td>
                      <td className="max-w-xs truncate py-2 pr-4 font-mono text-xs" title={row.path}>
                        {row.path}
                      </td>
                      <td className="py-2 pr-4">
                        <Badge variant={statusBadgeVariant(row.statusCode)}>{row.statusCode}</Badge>
                      </td>
                      <td className="py-2 pr-4 font-medium">{row.errorType}</td>
                      <td className="max-w-md truncate py-2 pr-4 text-muted-foreground" title={row.message}>
                        {row.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 text-sm text-muted-foreground">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Prev
              </Button>
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
