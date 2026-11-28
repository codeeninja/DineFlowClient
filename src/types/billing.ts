import type { Order } from './orders'

export type DiscountType = 'amount' | 'percentage'

export type PaymentMethod = 'cash' | 'card' | 'upi' | 'online'

export type PaymentRecordStatus = 'pending' | 'completed' | 'failed' | 'refunded'

export type RefundStatus = 'pending' | 'completed' | 'rejected'

export interface GstBreakdownLine {
  gstRate: number
  taxableAmount: number
  cgstAmount: number
  sgstAmount: number
  igstAmount: number
}

/** A trimmed-down order view embedded in an invoice response - just enough
 * to render a printable bill (not the full Order shape from types/orders.ts). */
export interface BillingOrderSummary {
  id: string
  orderNumber: string
  orderType: Order['orderType']
  status: Order['status']
  paymentStatus: Order['paymentStatus']
  customerName: string | null
  customerPhone: string | null
  table?: { id: string; tableNumber: string }
  subtotal: number
  taxAmount: number
  discountAmount: number
  totalAmount: number
  items: Array<{
    id: string
    itemNameSnapshot: string
    unitPriceSnapshot: number
    gstRateSnapshot: number
    quantity: number
    variantNameSnapshot: string | null
    variantPriceDeltaSnapshot: number | null
    lineTotal: number
    addons: Array<{ addonNameSnapshot: string; addonPriceSnapshot: number }>
  }>
}

export interface Invoice {
  id: string
  orderId: string
  restaurantId: string
  invoiceNumber: string
  subtotal: number
  taxAmount: number
  discountAmount: number
  discountType: DiscountType | null
  discountValue: number | null
  totalAmount: number
  gstBreakdown: GstBreakdownLine[]
  issuedAt: string
  createdAt: string
  updatedAt: string
  order?: BillingOrderSummary
}

export interface Refund {
  id: string
  paymentId: string
  amount: number
  reason: string
  authorizedByUserId: string | null
  status: RefundStatus
  createdAt: string
  updatedAt: string
}

export interface Payment {
  id: string
  orderId: string
  restaurantId: string
  amount: number
  method: PaymentMethod
  status: PaymentRecordStatus
  razorpayOrderId: string | null
  razorpayPaymentId: string | null
  paidAt: string | null
  refundedAmount: number
  recordedByUserId: string | null
  refunds: Refund[]
  createdAt: string
  updatedAt: string
}

export interface GenerateInvoiceInput {
  discountType?: DiscountType
  discountValue?: number
}

export interface RecordPaymentInput {
  orderId: string
  amount: number
  method: PaymentMethod
}

export interface RefundPaymentInput {
  amount: number
  reason: string
}
