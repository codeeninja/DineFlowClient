// Reports & Analytics module - mirrors server/src/validation/reportSchemas.ts
// and the JSON shapes server/src/services/reportService.ts returns.

export const REPORT_RANGE_PRESETS = ['today', 'yesterday', 'last7days', 'last30days', 'custom'] as const
export type ReportRangePreset = (typeof REPORT_RANGE_PRESETS)[number]

export interface ReportDateRangeParams {
  range: ReportRangePreset
  start?: string
  end?: string
}

export interface ReportRange {
  startDate: string
  endDate: string
}

export interface DailySalesDay {
  date: string
  orderCount: number
  revenue: number
}

export interface DailySalesReport {
  range: ReportRange
  totalRevenue: number
  totalOrders: number
  averageOrderValue: number
  breakdown: DailySalesDay[]
}

export interface CategorySales {
  categoryId: string
  categoryName: string
  revenue: number
  quantity: number
  sharePct: number
}

export interface SalesByCategoryReport {
  range: ReportRange
  totalRevenue: number
  categories: CategorySales[]
}

export type ReportSortBy = 'quantity' | 'revenue'

export interface MenuItemSalesStat {
  menuItemId: string
  itemName: string
  quantitySold: number
  revenue: number
}

export interface BestSellersReport {
  range: ReportRange
  sortBy: ReportSortBy
  limit: number
  bestSellers: MenuItemSalesStat[]
  worstSellers: MenuItemSalesStat[]
}

export interface PaymentMethodStat {
  method: string
  paymentCount: number
  grossAmount: number
  refundedAmount: number
  netRevenue: number
  sharePct: number
}

export interface PaymentMethodBreakdownReport {
  range: ReportRange
  totalNetRevenue: number
  totalPaymentCount: number
  methods: PaymentMethodStat[]
}

export interface PaymentStatusStat {
  paymentStatus: string
  orderCount: number
  revenue: number
  sharePct: number
}

export interface PaymentStatusBreakdownReport {
  range: ReportRange
  totalOrders: number
  statuses: PaymentStatusStat[]
}

export type OrderChannel = 'qr_self_order' | 'staff_placed'

export interface OrderChannelStat {
  channel: OrderChannel
  orderCount: number
  revenue: number
  sharePct: number
}

export interface OrderChannelBreakdownReport {
  range: ReportRange
  totalOrders: number
  channels: OrderChannelStat[]
}

export interface OrderTypeStat {
  orderType: string
  orderCount: number
  revenue: number
  sharePct: number
}

export interface OrderTypeSplitReport {
  range: ReportRange
  totalOrders: number
  orderTypes: OrderTypeStat[]
}

export interface ItemWiseSalesStat {
  menuItemId: string
  itemName: string
  quantitySold: number
  orderCount: number
  revenue: number
}

export interface ReportPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface ItemWiseSalesReport {
  range: ReportRange
  search: string | null
  pagination: ReportPagination
  items: ItemWiseSalesStat[]
}

export interface ItemWiseSalesParams {
  search?: string
  page?: number
  pageSize?: number
}

export interface TableOccupancyStat {
  tableId: string
  tableNumber: string
  floorId: string
  floorName: string
  sessionCount: number
  avgSessionMinutes: number
  occupancyRatePct: number
}

export interface TableOccupancyReport {
  range: ReportRange
  totalSessions: number
  overallAvgSessionMinutes: number
  tables: TableOccupancyStat[]
  busiestTables: TableOccupancyStat[]
}

export interface CancellationReasonStat {
  reason: string
  count: number
}

export interface OrderCancellationAnalysisReport {
  range: ReportRange
  totalOrders: number
  cancelledCount: number
  cancellationRatePct: number
  reasonBreakdown: CancellationReasonStat[]
}

export interface IngredientConsumptionStat {
  ingredientId: string
  ingredientName: string
  unit: string
  quantityUsed: number
  estimatedCost: number | null
}

export interface InventoryConsumptionReport {
  range: ReportRange
  ingredients: IngredientConsumptionStat[]
}
