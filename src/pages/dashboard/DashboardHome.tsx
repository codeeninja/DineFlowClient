import { useMemo, useState } from 'react'
import { ChefHat, Clock, LayoutGrid, AlertTriangle, CalendarClock, Receipt } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { StatCard, BarRow, ReportSection } from '@/components/reports/ReportPrimitives'
import { DateRangePicker } from '@/components/reports/DateRangePicker'
import { useAuthStore, useCurrentRestaurant, useCurrentRole } from '@/store/authStore'
import { useDailySalesReport, useBestSellersReport } from '@/hooks/useReports'
import { useOrders } from '@/hooks/useOrders'
import { useTables } from '@/hooks/useTables'
import { useReservations } from '@/hooks/useReservations'
import { useLowStockIngredients } from '@/hooks/useInventory'
import { useCanViewReports } from '@/hooks/useReportPermissions'
import { useCanViewOrders } from '@/hooks/useOrderPermissions'
import { useCanViewInventory } from '@/hooks/useInventoryPermissions'
import { useCanViewTables } from '@/hooks/useTablePermissions'
import type { ReportDateRangeParams } from '@/types/reports'
import type { OrderStatus } from '@/types/orders'

const money = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
const todayIso = () => new Date().toISOString().slice(0, 10)

const PENDING_KITCHEN_STATUSES: OrderStatus[] = ['pending', 'accepted', 'preparing']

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

  const sales = useDailySalesReport(restaurantId, range, canViewReports)
  const bestSellers = useBestSellersReport(restaurantId, range, 'revenue', 5, canViewReports)
  const orders = useOrders(restaurantId)
  const tables = useTables(restaurantId)
  const todaysReservations = useReservations(restaurantId, { date: todayIso() })
  const lowStock = useLowStockIngredients(restaurantId)

  const pendingKitchenCount = useMemo(() => {
    if (!orders.data) return undefined
    return orders.data.filter((o) => PENDING_KITCHEN_STATUSES.includes(o.status)).length
  }, [orders.data])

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

  const maxDayRevenue = useMemo(
    () => Math.max(1, ...(sales.data?.breakdown.map((d) => d.revenue) ?? [0])),
    [sales.data],
  )
  const maxBestSellerRevenue = useMemo(
    () => Math.max(1, ...(bestSellers.data?.bestSellers.map((i) => i.revenue) ?? [0])),
    [bestSellers.data],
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
          <StatCard
            label="Sales"
            value={sales.isLoading ? <Skeleton className="h-8 w-20" /> : money(sales.data?.totalRevenue ?? 0)}
          />
          <StatCard
            label="Orders"
            value={sales.isLoading ? <Skeleton className="h-8 w-12" /> : (sales.data?.totalOrders ?? 0)}
          />
          <StatCard
            label="Avg order value"
            value={sales.isLoading ? <Skeleton className="h-8 w-16" /> : money(Math.round(sales.data?.averageOrderValue ?? 0))}
          />
          {canViewOrders && (
            <StatCard
              label="Pending in kitchen"
              value={orders.isLoading ? <Skeleton className="h-8 w-10" /> : (pendingKitchenCount ?? 0)}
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
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-xl font-bold text-primary">{tableCounts.available}</p>
                    <p className="text-xs text-muted-foreground">Available</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-destructive">{tableCounts.occupied}</p>
                    <p className="text-xs text-muted-foreground">Occupied</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-amber-600">{tableCounts.reserved}</p>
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
