import { useState } from 'react'
import { BarChart3, Search } from 'lucide-react'
import { DateRangePicker } from '@/components/reports/DateRangePicker'
import { StatCard, BarRow, ReportSection } from '@/components/reports/ReportPrimitives'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import {
  useDailySalesReport,
  useSalesByCategoryReport,
  useBestSellersReport,
  usePaymentMethodBreakdownReport,
  usePaymentStatusBreakdownReport,
  useOrderChannelBreakdownReport,
  useOrderTypeSplitReport,
  useItemWiseSalesReport,
  useTableOccupancyReport,
  useOrderCancellationAnalysisReport,
  useInventoryConsumptionReport,
} from '@/hooks/useReports'
import { useCanViewReports } from '@/hooks/useReportPermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import { reportApi } from '@/lib/api'
import type { OrderChannel, ReportDateRangeParams, ReportSortBy } from '@/types/reports'

const currency = (n: number) => `₹${n.toFixed(2)}`

const ORDER_CHANNEL_LABELS: Record<OrderChannel, string> = {
  staff_placed: 'Staff-placed',
  qr_self_order: 'QR self-order',
}

export default function ReportsPage() {
  const restaurant = useCurrentRestaurant()
  const canView = useCanViewReports()
  const [range, setRange] = useState<ReportDateRangeParams>({ range: 'last7days' })
  const [sortBy, setSortBy] = useState<ReportSortBy>('quantity')
  const [itemSearchInput, setItemSearchInput] = useState('')
  const [itemSearch, setItemSearch] = useState('')
  const [itemPage, setItemPage] = useState(1)

  const debouncedSetItemSearch = useDebouncedCallback((value: string) => {
    setItemSearch(value)
    setItemPage(1)
  }, 300)

  const restaurantId = canView ? restaurant?.id : undefined
  const dailySales = useDailySalesReport(restaurantId, range)
  const salesByCategory = useSalesByCategoryReport(restaurantId, range)
  const bestSellers = useBestSellersReport(restaurantId, range, sortBy, 5)
  const paymentMethods = usePaymentMethodBreakdownReport(restaurantId, range)
  const paymentStatuses = usePaymentStatusBreakdownReport(restaurantId, range)
  const orderChannels = useOrderChannelBreakdownReport(restaurantId, range)
  const orderTypes = useOrderTypeSplitReport(restaurantId, range)
  const itemWiseSales = useItemWiseSalesReport(restaurantId, range, { search: itemSearch, page: itemPage, pageSize: 10 })
  const tableOccupancy = useTableOccupancyReport(restaurantId, range)
  const cancellations = useOrderCancellationAnalysisReport(restaurantId, range)
  const inventoryConsumption = useInventoryConsumptionReport(restaurantId, range)

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Reports" />
  }

  const maxDailyRevenue = Math.max(1, ...(dailySales.data?.breakdown.map((d) => d.revenue) ?? [0]))
  const maxCategoryRevenue = Math.max(1, ...(salesByCategory.data?.categories.map((c) => c.revenue) ?? [0]))
  const maxSellerValue = Math.max(
    1,
    ...(bestSellers.data?.bestSellers.map((s) => (sortBy === 'revenue' ? s.revenue : s.quantitySold)) ?? [0]),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BarChart3}
        title="Reports & Analytics"
        description="Sales, operational and inventory reports, computed live from your data."
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      {/* 1. Daily sales */}
      <ReportSection
        title="Daily sales"
        description="Revenue and order volume over the selected range."
        isLoading={dailySales.isLoading}
        isError={dailySales.isError}
        onExport={() => reportApi.downloadDailySalesCsv(restaurant.id, range)}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Total revenue" value={currency(dailySales.data?.totalRevenue ?? 0)} />
          <StatCard label="Orders" value={dailySales.data?.totalOrders ?? 0} />
          <StatCard label="Average order value" value={currency(dailySales.data?.averageOrderValue ?? 0)} />
        </div>
        {dailySales.data && dailySales.data.breakdown.length > 0 && (
          <div className="space-y-3 pt-2">
            {dailySales.data.breakdown.map((day) => (
              <BarRow
                key={day.date}
                label={day.date}
                value={day.revenue}
                maxValue={maxDailyRevenue}
                valueLabel={`${currency(day.revenue)} (${day.orderCount} order${day.orderCount === 1 ? '' : 's'})`}
              />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 2. Sales by category */}
      <ReportSection
        title="Sales by category"
        description="Revenue grouped by the menu category each item currently belongs to."
        isLoading={salesByCategory.isLoading}
        isError={salesByCategory.isError}
        isEmpty={(salesByCategory.data?.categories.length ?? 0) === 0}
        onExport={() => reportApi.downloadSalesByCategoryCsv(restaurant.id, range)}
      >
        <div className="space-y-3">
          {salesByCategory.data?.categories.map((c) => (
            <BarRow
              key={c.categoryId}
              label={c.categoryName}
              value={c.revenue}
              maxValue={maxCategoryRevenue}
              valueLabel={`${currency(c.revenue)} · ${c.sharePct}% · ${c.quantity} sold`}
            />
          ))}
        </div>
      </ReportSection>

      {/* 3. Best / worst sellers */}
      <ReportSection
        title="Best & worst sellers"
        description="Top and bottom 5 menu items for the selected range."
        isLoading={bestSellers.isLoading}
        isError={bestSellers.isError}
        isEmpty={(bestSellers.data?.bestSellers.length ?? 0) === 0}
      >
        <div className="flex items-center gap-2 pb-1 text-sm">
          <span className="text-muted-foreground">Rank by:</span>
          <Button variant={sortBy === 'quantity' ? 'secondary' : 'ghost'} size="sm" onClick={() => setSortBy('quantity')}>
            Quantity sold
          </Button>
          <Button variant={sortBy === 'revenue' ? 'secondary' : 'ghost'} size="sm" onClick={() => setSortBy('revenue')}>
            Revenue
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Best sellers</h3>
            {bestSellers.data?.bestSellers.map((item) => (
              <BarRow
                key={item.menuItemId}
                label={item.itemName}
                value={sortBy === 'revenue' ? item.revenue : item.quantitySold}
                maxValue={maxSellerValue}
                valueLabel={sortBy === 'revenue' ? currency(item.revenue) : `${item.quantitySold} sold`}
              />
            ))}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Worst sellers</h3>
            {bestSellers.data?.worstSellers.map((item) => (
              <BarRow
                key={item.menuItemId}
                label={item.itemName}
                value={sortBy === 'revenue' ? item.revenue : item.quantitySold}
                maxValue={maxSellerValue}
                valueLabel={sortBy === 'revenue' ? currency(item.revenue) : `${item.quantitySold} sold`}
              />
            ))}
          </div>
        </div>
      </ReportSection>

      {/* 4. Payment method breakdown */}
      <ReportSection
        title="Payment method breakdown"
        description="Net revenue by payment method (cash, card, UPI, online)."
        isLoading={paymentMethods.isLoading}
        isError={paymentMethods.isError}
        isEmpty={(paymentMethods.data?.methods.length ?? 0) === 0}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {paymentMethods.data?.methods.map((m) => (
            <StatCard
              key={m.method}
              label={m.method.toUpperCase()}
              value={currency(m.netRevenue)}
              hint={`${m.paymentCount} payment${m.paymentCount === 1 ? '' : 's'}${m.refundedAmount > 0 ? ` · ${currency(m.refundedAmount)} refunded` : ''}`}
            />
          ))}
        </div>
        {(paymentMethods.data?.methods.length ?? 0) > 0 && (
          <div className="space-y-3 pt-2">
            {paymentMethods.data?.methods.map((m) => (
              <BarRow
                key={`${m.method}-share`}
                label={m.method.toUpperCase()}
                value={m.sharePct}
                maxValue={100}
                valueLabel={`${m.sharePct}% of paid orders`}
              />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 4b. Payment status breakdown */}
      <ReportSection
        title="Payment status breakdown"
        description="% split of orders by payment status (paid, unpaid, refunded) for the selected range."
        isLoading={paymentStatuses.isLoading}
        isError={paymentStatuses.isError}
        isEmpty={(paymentStatuses.data?.statuses.length ?? 0) === 0}
      >
        <div className="space-y-3">
          {paymentStatuses.data?.statuses.map((s) => (
            <BarRow
              key={s.paymentStatus}
              label={s.paymentStatus}
              value={s.sharePct}
              maxValue={100}
              valueLabel={`${s.sharePct}% · ${s.orderCount} order${s.orderCount === 1 ? '' : 's'}`}
            />
          ))}
        </div>
      </ReportSection>

      {/* 4c. Order channel breakdown */}
      <ReportSection
        title="Order channel breakdown"
        description="% split of orders placed by staff vs. placed by customers via the public QR flow."
        isLoading={orderChannels.isLoading}
        isError={orderChannels.isError}
        isEmpty={(orderChannels.data?.channels.length ?? 0) === 0}
      >
        <div className="space-y-3">
          {orderChannels.data?.channels.map((c) => (
            <BarRow
              key={c.channel}
              label={ORDER_CHANNEL_LABELS[c.channel] ?? c.channel}
              value={c.sharePct}
              maxValue={100}
              valueLabel={`${c.sharePct}% · ${c.orderCount} order${c.orderCount === 1 ? '' : 's'}`}
            />
          ))}
        </div>
      </ReportSection>

      {/* 4d. Order type split */}
      <ReportSection
        title="Order type split"
        description="% split of orders by order type (dine-in vs. takeaway)."
        isLoading={orderTypes.isLoading}
        isError={orderTypes.isError}
        isEmpty={(orderTypes.data?.orderTypes.length ?? 0) === 0}
      >
        <div className="space-y-3">
          {orderTypes.data?.orderTypes.map((t) => (
            <BarRow
              key={t.orderType}
              label={t.orderType === 'dine_in' ? 'Dine-in' : 'Takeaway'}
              value={t.sharePct}
              maxValue={100}
              valueLabel={`${t.sharePct}% · ${t.orderCount} order${t.orderCount === 1 ? '' : 's'}`}
            />
          ))}
        </div>
      </ReportSection>

      {/* 4e. Item-wise sales */}
      <ReportSection
        title="Item-wise sales"
        description="Quantity sold, order count and revenue per menu item, for the selected range."
        isLoading={itemWiseSales.isLoading}
        isError={itemWiseSales.isError}
        isEmpty={(itemWiseSales.data?.items.length ?? 0) === 0}
        emptyMessage={itemSearch ? `No items matching "${itemSearch}" for this range.` : 'No item sales for this range.'}
        onExport={() => reportApi.downloadItemWiseSalesCsv(restaurant.id, { ...range, search: itemSearch || undefined })}
        onExportExcel={() =>
          reportApi.downloadItemWiseSalesExcel(restaurant.id, { ...range, search: itemSearch || undefined })
        }
        headerExtra={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={itemSearchInput}
              onChange={(e) => {
                setItemSearchInput(e.target.value)
                debouncedSetItemSearch(e.target.value)
              }}
              placeholder="Search item name..."
              className="w-56 pl-8"
            />
          </div>
        }
      >
        <div className="space-y-2">
          {itemWiseSales.data?.items.map((item) => (
            <div
              key={item.menuItemId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm"
            >
              <span className="font-medium">{item.itemName}</span>
              <div className="flex items-center gap-4 text-muted-foreground">
                <span>{item.quantitySold} sold</span>
                <span>{item.orderCount} order{item.orderCount === 1 ? '' : 's'}</span>
                <span className="font-semibold text-foreground">{currency(item.revenue)}</span>
              </div>
            </div>
          ))}
        </div>
        {itemWiseSales.data && itemWiseSales.data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2 text-sm text-muted-foreground">
            <Button
              variant="outline"
              size="sm"
              disabled={itemPage <= 1}
              onClick={() => setItemPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span>
              Page {itemWiseSales.data.pagination.page} of {itemWiseSales.data.pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={itemPage >= itemWiseSales.data.pagination.totalPages}
              onClick={() => setItemPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </ReportSection>

      {/* 5. Table occupancy */}
      <ReportSection
        title="Table occupancy"
        description="Session volume and occupancy rate per table, for the selected range."
        isLoading={tableOccupancy.isLoading}
        isError={tableOccupancy.isError}
        isEmpty={(tableOccupancy.data?.tables.length ?? 0) === 0}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Total sessions" value={tableOccupancy.data?.totalSessions ?? 0} />
          <StatCard label="Avg. session length" value={`${tableOccupancy.data?.overallAvgSessionMinutes ?? 0} min`} />
          <StatCard
            label="Busiest table"
            value={tableOccupancy.data?.busiestTables[0]?.tableNumber ?? '-'}
            hint={
              tableOccupancy.data?.busiestTables[0]
                ? `${tableOccupancy.data.busiestTables[0].sessionCount} sessions`
                : undefined
            }
          />
        </div>
        <div className="space-y-2 pt-2">
          {tableOccupancy.data?.tables.map((t) => (
            <div key={t.tableId} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{t.tableNumber}</span>
                <Badge variant="outline">{t.floorName}</Badge>
              </div>
              <div className="flex items-center gap-4 text-muted-foreground">
                <span>{t.sessionCount} session(s)</span>
                <span>{t.avgSessionMinutes} min avg</span>
                <span>{t.occupancyRatePct}% occupancy</span>
              </div>
            </div>
          ))}
        </div>
      </ReportSection>

      {/* 6. Order cancellation analysis */}
      <ReportSection
        title="Order cancellations"
        description="Cancellation rate and reasons for the selected range."
        isLoading={cancellations.isLoading}
        isError={cancellations.isError}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Total orders" value={cancellations.data?.totalOrders ?? 0} />
          <StatCard label="Cancelled" value={cancellations.data?.cancelledCount ?? 0} />
          <StatCard label="Cancellation rate" value={`${cancellations.data?.cancellationRatePct ?? 0}%`} />
        </div>
        {(cancellations.data?.reasonBreakdown.length ?? 0) > 0 && (
          <div className="space-y-3 pt-2">
            {cancellations.data?.reasonBreakdown.map((r) => (
              <BarRow
                key={r.reason}
                label={r.reason}
                value={r.count}
                maxValue={Math.max(1, ...(cancellations.data?.reasonBreakdown.map((x) => x.count) ?? [0]))}
                valueLabel={`${r.count}`}
              />
            ))}
          </div>
        )}
      </ReportSection>

      {/* 7. Inventory consumption */}
      <ReportSection
        title="Inventory consumption"
        description="Ingredient usage (sale deductions) over the selected range."
        isLoading={inventoryConsumption.isLoading}
        isError={inventoryConsumption.isError}
        isEmpty={(inventoryConsumption.data?.ingredients.length ?? 0) === 0}
        emptyMessage="No ingredient usage recorded for this range yet - this fills in automatically once recipes are configured and orders are prepared."
      >
        <div className="space-y-2">
          {inventoryConsumption.data?.ingredients.map((i) => (
            <div key={i.ingredientId} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
              <span className="font-medium">{i.ingredientName}</span>
              <span className="text-muted-foreground">
                {i.quantityUsed} {i.unit} used{i.estimatedCost !== null ? ` · ${currency(i.estimatedCost)} est. cost` : ''}
              </span>
            </div>
          ))}
        </div>
      </ReportSection>
    </div>
  )
}
