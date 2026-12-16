import { useQuery } from '@tanstack/react-query'
import { reportApi } from '@/lib/api'
import type { ItemWiseSalesParams, ReportDateRangeParams, ReportSortBy } from '@/types/reports'

function rangeKeyParts(params: ReportDateRangeParams) {
  return [params.range, params.start ?? null, params.end ?? null] as const
}

/** range=custom with no start/end yet (the user is mid-pick) - every hook
 * below disables its query in that case, same discipline as the rest of the
 * app disabling a query until its restaurantId is known. */
function isRangeReady(params: ReportDateRangeParams): boolean {
  return params.range !== 'custom' || (!!params.start && !!params.end)
}

export function useDailySalesReport(restaurantId: string | undefined, params: ReportDateRangeParams, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'daily-sales', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.dailySales(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useSalesByCategoryReport(restaurantId: string | undefined, params: ReportDateRangeParams, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'sales-by-category', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.salesByCategory(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useBestSellersReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  sortBy: ReportSortBy,
  limit: number,
  enabled = true,
) {
  return useQuery({
    queryKey: ['reports', 'best-sellers', restaurantId, ...rangeKeyParts(params), sortBy, limit],
    queryFn: () => reportApi.bestSellers(restaurantId!, { ...params, sortBy, limit }).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function usePaymentMethodBreakdownReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ['reports', 'payment-method-breakdown', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.paymentMethodBreakdown(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function usePaymentStatusBreakdownReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ['reports', 'payment-status-breakdown', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.paymentStatusBreakdown(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useOrderChannelBreakdownReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ['reports', 'order-channel-breakdown', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.orderChannelBreakdown(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useOrderTypeSplitReport(restaurantId: string | undefined, params: ReportDateRangeParams, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'order-type-split', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.orderTypeSplit(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useItemWiseSalesReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  itemParams: ItemWiseSalesParams,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      'reports',
      'item-wise-sales',
      restaurantId,
      ...rangeKeyParts(params),
      itemParams.search ?? '',
      itemParams.page ?? 1,
      itemParams.pageSize ?? 20,
    ],
    queryFn: () =>
      reportApi.itemWiseSales(restaurantId!, { ...params, ...itemParams }).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useTableOccupancyReport(restaurantId: string | undefined, params: ReportDateRangeParams, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'table-occupancy', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.tableOccupancy(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useOrderCancellationAnalysisReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ['reports', 'order-cancellation-analysis', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.orderCancellationAnalysis(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}

export function useInventoryConsumptionReport(
  restaurantId: string | undefined,
  params: ReportDateRangeParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ['reports', 'inventory-consumption', restaurantId, ...rangeKeyParts(params)],
    queryFn: () => reportApi.inventoryConsumption(restaurantId!, params).then((res) => res.data.report),
    enabled: !!restaurantId && enabled && isRangeReady(params),
  })
}
