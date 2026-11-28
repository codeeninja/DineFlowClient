export interface Customer {
  id: string
  restaurantId: string | null
  phone: string
  name: string
  email: string | null
  loyaltyPoints: number
  preferences: Record<string, unknown> | null
  notes: string | null
  createdAt: string
  updatedAt: string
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
