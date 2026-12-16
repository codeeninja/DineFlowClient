/** Guest CRM loyalty tier - computed server-side from `loyaltyPoints`
 * (bronze below 500pts, silver 500-1999, gold/VIP 2000+ - see
 * server/src/services/customerService.ts's `computeLoyaltyTier`). Never
 * stored; always derived fresh on every list/search response. */
export type CustomerTier = 'bronze' | 'silver' | 'gold'

export interface Customer {
  id: string
  restaurantId: string | null
  phone: string
  name: string
  email: string | null
  loyaltyPoints: number
  tier: CustomerTier
  preferences: Record<string, unknown> | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

/** Query params for `GET /restaurants/:id/customers` (and the matching
 * `/customers/export` CSV endpoint, which accepts the same shape so the
 * export always respects whatever filters are active on screen). */
export interface CustomerSearchParams {
  q?: string
  page?: number
  pageSize?: number
  tier?: CustomerTier
  minVisits?: number
}

export interface Pagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface CustomerListResponse {
  customers: Customer[]
  pagination: Pagination
}

export interface CustomerProfileResponse {
  customer: Customer
  totalSpend: number
  totalOrders: number
}

export type CustomerOrderSummaryStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed'
  | 'cancelled'

export type CustomerOrderPaymentStatus = 'unpaid' | 'paid' | 'refunded'

export interface CustomerOrderSummary {
  id: string
  orderNumber: string
  orderType: 'dine_in' | 'takeaway'
  status: CustomerOrderSummaryStatus
  paymentStatus: CustomerOrderPaymentStatus
  totalAmount: number
  createdAt: string
}

export interface CustomerOrdersResponse {
  orders: CustomerOrderSummary[]
  pagination: Pagination
}

export interface CustomerFeedback {
  id: string
  restaurantId: string
  customerId: string | null
  orderId: string | null
  rating: number
  comment: string | null
  createdAt: string
  updatedAt: string
}

/** Row shape from `GET /restaurants/:id/feedback` (restaurant-wide, includes
 * anonymous rows with no customerId - see customerService.listAllRestaurantFeedback). */
export interface RestaurantFeedbackRow extends CustomerFeedback {
  customerName: string | null
  orderNumber: string | null
}

export interface CreateCustomerInput {
  phone: string
  name: string
  email?: string | null
  notes?: string | null
  preferences?: Record<string, unknown> | null
}

export type UpdateCustomerInput = Partial<CreateCustomerInput>

export interface CreateFeedbackInput {
  orderId?: string | null
  rating: number
  comment?: string | null
}
