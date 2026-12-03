import { useMemo, useState, type ReactNode } from 'react'
import {
  ChefHat,
  Clock,
  LayoutGrid,
  AlertTriangle,
  CalendarClock,
  Receipt,
  Wallet,
  Users,
  XCircle,
  Timer,
  IndianRupee,
  ShoppingBag,
  Gauge,
  ChefHat as KitchenIcon,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BarRow, ReportSection } from '@/components/reports/ReportPrimitives'
import { DateRangePicker } from '@/components/reports/DateRangePicker'
import { useAuthStore, useCurrentRestaurant, useCurrentRole } from '@/store/authStore'
import {
  useDailySalesReport,
  useBestSellersReport,
  useSalesByCategoryReport,
  useTableOccupancyReport,
  useOrderCancellationAnalysisReport,
  usePaymentMethodBreakdownReport,
} from '@/hooks/useReports'
import { useOrders } from '@/hooks/useOrders'
import { useTables } from '@/hooks/useTables'
import { useReservations } from '@/hooks/useReservations'
import { useLowStockIngredients } from '@/hooks/useInventory'
import { usePayments } from '@/hooks/useBilling'
import { useCustomers } from '@/hooks/useCustomers'
import { useCanViewReports } from '@/hooks/useReportPermissions'
import { useCanViewOrders } from '@/hooks/useOrderPermissions'
import { useCanViewInventory } from '@/hooks/useInventoryPermissions'
import { useCanViewTables } from '@/hooks/useTablePermissions'
import { useCanViewBilling } from '@/hooks/useBillingPermissions'
import { useCanViewCustomers } from '@/hooks/useCustomerPermissions'
import type { ReportDateRangeParams } from '@/types/reports'
import type { OrderStatus } from '@/types/orders'

const money = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
const todayIso = () => new Date().toISOString().slice(0, 10)

const PENDING_KITCHEN_STATUSES: OrderStatus[] = ['pending', 'accepted', 'preparing']

const ORDER_STATUS_ORDER: OrderStatus[] = [
  'pending',
  'accepted',
  'preparing',
  'ready',
  'served',
  'completed',
  'cancelled',
]

const ORDER_STATUS_DOT: Record<OrderStatus, string> = {
  pending: 'bg-amber-500',
  accepted: 'bg-blue-500',
  preparing: 'bg-orange-500',
  ready: 'bg-emerald-500',
  served: 'bg-teal-500',
  completed: 'bg-primary',
  cancelled: 'bg-destructive',
}

const isoDate = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (d: Date, n: number) => {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + n)
  return copy
}

/**
 * The immediately-preceding period of equal length, for a "vs last period"
 * comparison on the hero stats - e.g. "today" compares to yesterday,
 * "last7days" compares to the 7 days before that. Always resolved to an
 * explicit custom start/end so it's a single, predictable report query
 * regardless of which preset (or custom range) is currently selected.
 */
function previousPeriodRange(range: ReportDateRangeParams): ReportDateRangeParams {
  const today = new Date()
  switch (range.range) {
    case 'today':
      return { range: 'custom', start: isoDate(addDays(today, -1)), end: isoDate(addDays(today, -1)) }
    case 'yesterday':
      return { range: 'custom', start: isoDate(addDays(today, -2)), end: isoDate(addDays(today, -2)) }
    case 'last7days':
      return { range: 'custom', start: isoDate(addDays(today, -13)), end: isoDate(addDays(today, -7)) }
    case 'last30days':
      return { range: 'custom', start: isoDate(addDays(today, -59)), end: isoDate(addDays(today, -30)) }
    case 'custom': {
      if (!range.start || !range.end) return range
      const start = new Date(range.start)
      const end = new Date(range.end)
      const spanDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
      return {
        range: 'custom',
        start: isoDate(addDays(start, -spanDays)),
        end: isoDate(addDays(start, -1)),
      }
    }
  }
}

function pctChange(current: number, previous: number): number | undefined {
  if (previous === 0) return current === 0 ? 0 : undefined // undefined = "no prior data to compare"
  return ((current - previous) / previous) * 100
}

function TrendBadge({ pct }: { pct: number | undefined }) {
  if (pct === undefined) return null
  const flat = Math.abs(pct) < 0.5
  const up = pct > 0
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
  const tone = flat ? 'text-muted-foreground' : up ? 'text-primary' : 'text-destructive'
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${tone}`}>
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(pct).toFixed(0)}%
    </span>
  )
}

/** Icon-badged hero stat tile with a vs-previous-period trend indicator. */
function HeroStat({
  icon: Icon,
  tone,
  label,
  value,
  pct,
  hint,
}: {
  icon: typeof IndianRupee
  tone: 'primary' | 'accent' | 'destructive'
  label: string
  value: ReactNode
  pct?: number
  hint?: string
}) {
  const toneClasses =
    tone === 'destructive'
      ? 'bg-destructive/10 text-destructive'
      : tone === 'accent'
        ? 'bg-accent/15 text-accent'
        : 'bg-primary/10 text-primary'
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-start justify-between gap-3 py-5">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          <div className="flex items-center gap-1.5">
            {pct !== undefined && <TrendBadge pct={pct} />}
            {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
          </div>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClasses}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * The real operational dashboard from the product spec ("today's sales,
 * orders, AOV, pending kitchen orders, table status, reservations,
 * best-sellers, sales trend, low-stock alerts") - replaces the original
 * foundation-phase placeholder that just linked to every module. Every
 * number here comes from a real query against live data; nothing is
 * hardcoded or decorative. Sections are gated by the same permission hooks
 * used elsewhere, so a role that can't see a module's data simply doesn't
 * get that card (the backend's own permission check is the real gate).
 */
export default function DashboardHome() {
  const user = useAuthStore((s) => s.user)
  const restaurant = useCurrentRestaurant()
  const role = useCurrentRole()
  const restaurantId = restaurant?.id

  const [range, setRange] = useState<ReportDateRangeParams>({ range: 'today' })

  const canViewReports = useCanViewReports()
  const canViewOrders = useCanViewOrders()
  const canViewTables = useCanViewTables()
  const canViewInventory = useCanViewInventory()
  const canViewBilling = useCanViewBilling()
  const canViewCustomers = useCanViewCustomers()

  const previousRange = useMemo(() => previousPeriodRange(range), [range])

  const sales = useDailySalesReport(restaurantId, range, canViewReports)
  const previousSales = useDailySalesReport(restaurantId, previousRange, canViewReports)
  const bestSellers = useBestSellersReport(restaurantId, range, 'revenue', 5, canViewReports)
  const salesByCategory = useSalesByCategoryReport(restaurantId, range, canViewReports)
  const tableOccupancy = useTableOccupancyReport(restaurantId, range, canViewReports)
  const cancellations = useOrderCancellationAnalysisReport(restaurantId, range, canViewReports)
  const paymentMethods = usePaymentMethodBreakdownReport(restaurantId, range, canViewReports && canViewBilling)
  const orders = useOrders(restaurantId)
  const tables = useTables(restaurantId)
  const todaysReservations = useReservations(restaurantId, { date: todayIso() })
  const lowStock = useLowStockIngredients(restaurantId)
  const recentPayments = usePayments(canViewBilling ? restaurantId : undefined)
  const customerCount = useCustomers(canViewCustomers ? restaurantId : undefined, '', 1, 1)

  const pendingKitchenCount = useMemo(() => {
    if (!orders.data) return undefined
    return orders.data.filter((o) => PENDING_KITCHEN_STATUSES.includes(o.status)).length
  }, [orders.data])

  const revenueTrend = pctChange(sales.data?.totalRevenue ?? 0, previousSales.data?.totalRevenue ?? 0)
  const ordersTrend = pctChange(sales.data?.totalOrders ?? 0, previousSales.data?.totalOrders ?? 0)
  const aovTrend = pctChange(sales.data?.averageOrderValue ?? 0, previousSales.data?.averageOrderValue ?? 0)
  const trendsReady = !sales.isLoading && !previousSales.isLoading

  const tableCounts = useMemo(() => {
    if (!tables.data) return undefined
    const counts = { available: 0, occupied: 0, reserved: 0, other: 0 }
    for (const t of tables.data) {
      if (t.status === 'available') counts.available += 1
      else if (t.status === 'occupied') counts.occupied += 1
      else if (t.status === 'reserved') counts.reserved += 1
      else counts.other += 1
    }
    return counts
  }, [tables.data])

  const recentOrders = useMemo(() => {
    if (!orders.data) return []
    return [...orders.data]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6)
  }, [orders.data])

  const recentPaymentsList = useMemo(() => {
    if (!recentPayments.data) return []
    return [...recentPayments.data]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6)
  }, [recentPayments.data])

  const orderStatusCounts = useMemo(() => {
    if (!orders.data) return undefined
    const counts = Object.fromEntries(ORDER_STATUS_ORDER.map((s) => [s, 0])) as Record<OrderStatus, number>
    for (const o of orders.data) counts[o.status] += 1
    return counts
  }, [orders.data])

  const maxDayRevenue = useMemo(
    () => Math.max(1, ...(sales.data?.breakdown.map((d) => d.revenue) ?? [0])),
    [sales.data],
  )
  const maxBestSellerRevenue = useMemo(
    () => Math.max(1, ...(bestSellers.data?.bestSellers.map((i) => i.revenue) ?? [0])),
    [bestSellers.data],
  )
  const maxCategoryRevenue = useMemo(
    () => Math.max(1, ...(salesByCategory.data?.categories.map((c) => c.revenue) ?? [0])),
    [salesByCategory.data],
  )
  const maxBusiestTableSessions = useMemo(
    () => Math.max(1, ...(tableOccupancy.data?.busiestTables.map((t) => t.sessionCount) ?? [0])),
    [tableOccupancy.data],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">{restaurant?.name}</span>
            {role && (
              <Badge variant="secondary" className="ml-2 align-middle uppercase tracking-wide">
                {role.name.replace('_', ' ')}
              </Badge>
            )}
          </p>
        </div>
        {canViewReports && <DateRangePicker value={range} onChange={setRange} />}
      </div>

      {canViewReports && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <HeroStat
            icon={IndianRupee}
            tone="primary"
            label="Sales"
            value={sales.isLoading ? <Skeleton className="h-8 w-20" /> : money(sales.data?.totalRevenue ?? 0)}
            pct={trendsReady ? revenueTrend : undefined}
            hint="vs last period"
          />
          <HeroStat
            icon={ShoppingBag}
            tone="primary"
            label="Orders"
            value={sales.isLoading ? <Skeleton className="h-8 w-12" /> : (sales.data?.totalOrders ?? 0)}
            pct={trendsReady ? ordersTrend : undefined}
            hint="vs last period"
          />
          <HeroStat
            icon={Gauge}
            tone="accent"
            label="Avg order value"
            value={
              sales.isLoading ? <Skeleton className="h-8 w-16" /> : money(Math.round(sales.data?.averageOrderValue ?? 0))
            }
            pct={trendsReady ? aovTrend : undefined}
            hint="vs last period"
          />
          {canViewOrders && (
            <HeroStat
              icon={KitchenIcon}
              tone={(pendingKitchenCount ?? 0) > 0 ? 'destructive' : 'primary'}
              label="Pending in kitchen"
              value={orders.isLoading ? <Skeleton className="h-8 w-10" /> : (pendingKitchenCount ?? 0)}
              hint="right now"
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {canViewTables && (
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <LayoutGrid className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Tables</CardTitle>
            </CardHeader>
            <CardContent>
              {tables.isLoading || !tableCounts ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                // emerald/rose/amber match lib/tableStatus.ts's TABLE_STATUS_META
                // dot colors for these same three statuses everywhere else.
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{tableCounts.available}</p>
                    <p className="text-xs text-muted-foreground">Available</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-rose-600 dark:text-rose-400">{tableCounts.occupied}</p>
                    <p className="text-xs text-muted-foreground">Occupied</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{tableCounts.reserved}</p>
                    <p className="text-xs text-muted-foreground">Reserved</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <CalendarClock className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Today's reservations</CardTitle>
          </CardHeader>
          <CardContent>
            {todaysReservations.isLoading ? (
              <Skeleton className="h-8 w-12" />
            ) : (
              <p className="text-2xl font-bold tracking-tight">{todaysReservations.data?.length ?? 0}</p>
            )}
          </CardContent>
        </Card>

        {canViewInventory && (
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <CardTitle className="text-base">Low stock</CardTitle>
            </CardHeader>
            <CardContent>
              {lowStock.isLoading ? (
                <Skeleton className="h-8 w-12" />
              ) : (lowStock.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">All ingredients are stocked above their minimum.</p>
              ) : (
                <div className="space-y-1">
                  <p className="text-2xl font-bold tracking-tight text-amber-700">{lowStock.data?.length}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {lowStock.data?.slice(0, 3).map((i) => i.name).join(', ')}
                    {(lowStock.data?.length ?? 0) > 3 ? '...' : ''}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {canViewReports && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ReportSection
            title="Sales trend"
            description="Revenue by day for the selected range."
            isLoading={sales.isLoading}
            isError={sales.isError}
            isEmpty={(sales.data?.breakdown.length ?? 0) === 0}
          >
            <div className="space-y-3">
              {sales.data?.breakdown.map((d) => (
                <BarRow
                  key={d.date}
                  label={new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  value={d.revenue}
                  maxValue={maxDayRevenue}
                  valueLabel={money(d.revenue)}
                />
              ))}
            </div>
          </ReportSection>

          <ReportSection
            title="Best sellers"
            description="Top items by revenue for the selected range."
            isLoading={bestSellers.isLoading}
            isError={bestSellers.isError}
            isEmpty={(bestSellers.data?.bestSellers.length ?? 0) === 0}
          >
            <div className="space-y-3">
              {bestSellers.data?.bestSellers.map((item) => (
                <BarRow
                  key={item.menuItemId}
                  label={item.itemName}
                  value={item.revenue}
                  maxValue={maxBestSellerRevenue}
                  valueLabel={`${item.quantitySold} sold · ${money(item.revenue)}`}
                />
              ))}
            </div>
          </ReportSection>
        </div>
      )}

      {canViewOrders && orderStatusCounts && (
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <LayoutGrid className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Order status distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {ORDER_STATUS_ORDER.map((status) => (
                <div
                  key={status}
                  className="flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-sm"
                >
                  <span className={`h-2 w-2 rounded-full ${ORDER_STATUS_DOT[status]}`} />
                  <span className="capitalize text-muted-foreground">{status}</span>
                  <span className="font-semibold tabular-nums">{orderStatusCounts[status]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {canViewReports && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ReportSection
            title="Sales by category"
            description="Revenue share per menu category for the selected range."
            isLoading={salesByCategory.isLoading}
            isError={salesByCategory.isError}
            isEmpty={(salesByCategory.data?.categories.length ?? 0) === 0}
          >
            <div className="space-y-3">
              {salesByCategory.data?.categories.map((c) => (
                <BarRow
                  key={c.categoryId}
                  label={c.categoryName}
                  value={c.revenue}
                  maxValue={maxCategoryRevenue}
                  valueLabel={`${c.sharePct.toFixed(1)}% · ${money(c.revenue)}`}
                />
              ))}
            </div>
          </ReportSection>

          <ReportSection
            title="Busiest tables"
            description="By session count for the selected range."
            isLoading={tableOccupancy.isLoading}
            isError={tableOccupancy.isError}
            isEmpty={(tableOccupancy.data?.busiestTables.length ?? 0) === 0}
          >
            <div className="space-y-3">
              {tableOccupancy.data?.busiestTables.map((t) => (
                <BarRow
                  key={t.tableId}
                  label={`${t.tableNumber} · ${t.floorName}`}
                  value={t.sessionCount}
                  maxValue={maxBusiestTableSessions}
                  valueLabel={`${t.sessionCount} sessions · avg ${Math.round(t.avgSessionMinutes)}m`}
                />
              ))}
            </div>
            {tableOccupancy.data && (
              <p className="pt-1 text-xs text-muted-foreground">
                <Timer className="mr-1 inline h-3 w-3" />
                Average session length across all tables: {Math.round(tableOccupancy.data.overallAvgSessionMinutes)}{' '}
                minutes
              </p>
            )}
          </ReportSection>
        </div>
      )}

      {canViewReports && cancellations.data && cancellations.data.totalOrders > 0 && (
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <XCircle className="h-4 w-4 text-destructive" />
            <div>
              <CardTitle className="text-base">Cancellations</CardTitle>
              <CardDescription>
                {cancellations.data.cancelledCount} of {cancellations.data.totalOrders} orders cancelled (
                {cancellations.data.cancellationRatePct.toFixed(1)}%) in this range.
              </CardDescription>
            </div>
          </CardHeader>
          {cancellations.data.reasonBreakdown.length > 0 && (
            <CardContent className="flex flex-wrap gap-2">
              {cancellations.data.reasonBreakdown.map((r) => (
                <Badge key={r.reason} variant="outline">
                  {r.reason}: {r.count}
                </Badge>
              ))}
            </CardContent>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {canViewBilling && (
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Wallet className="h-4 w-4 text-primary" />
              <div>
                <CardTitle className="text-base">Recent payments</CardTitle>
                {paymentMethods.data && (
                  <CardDescription>
                    Net revenue this range: {money(paymentMethods.data.totalNetRevenue)}
                  </CardDescription>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {recentPayments.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : recentPaymentsList.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
              ) : (
                <div className="divide-y divide-border">
                  {recentPaymentsList.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {p.method}
                        </Badge>
                        <Badge variant={p.status === 'completed' ? 'default' : 'secondary'} className="capitalize">
                          {p.status}
                        </Badge>
                      </div>
                      <span className="font-medium tabular-nums">{money(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {canViewCustomers && (
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Users className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Customers</CardTitle>
            </CardHeader>
            <CardContent>
              {customerCount.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <>
                  <p className="text-2xl font-bold tracking-tight">
                    {customerCount.data?.pagination.total ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Total customer profiles on file.</p>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {canViewOrders && (
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Receipt className="h-4 w-4 text-primary" />
            <div>
              <CardTitle className="text-base">Recent orders</CardTitle>
              <CardDescription>The latest activity across every table and takeaway.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {orders.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {recentOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{o.orderNumber}</span>
                      <Badge variant="outline" className="capitalize">
                        {o.status}
                      </Badge>
                      {o.table && <span className="text-muted-foreground">{o.table.tableNumber}</span>}
                    </div>
                    <span className="flex items-center gap-1 tabular-nums text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      <span className="ml-2 font-medium text-foreground">{money(o.totalAmount)}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!canViewReports && !canViewOrders && !canViewTables && !canViewInventory && (
        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <ChefHat className="h-5 w-5 text-primary" />
            <CardDescription>Use the sidebar to get to your work for the day.</CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
