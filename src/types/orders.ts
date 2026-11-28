export type OrderType = 'dine_in' | 'takeaway'

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled'

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded'

export type ItemKitchenStatus = 'new' | 'accepted' | 'preparing' | 'ready' | 'served'

export interface OrderItemAddon {
  id: string
  orderItemId: string
  addonId: string | null
  addonNameSnapshot: string
  addonPriceSnapshot: number
}

export interface OrderItem {
  id: string
  orderId: string
  menuItemId: string
  itemNameSnapshot: string
  unitPriceSnapshot: number
  gstRateSnapshot: number
  quantity: number
  variantId: string | null
  variantNameSnapshot: string | null
  variantPriceDeltaSnapshot: number | null
  specialInstructions: string | null
  lineTotal: number
  kitchenStatus: ItemKitchenStatus
  addons: OrderItemAddon[]
  createdAt: string
  updatedAt: string
}

export interface Order {
  id: string
  restaurantId: string
  branchId: string | null
  orderNumber: string
  orderType: OrderType
  tableId: string | null
  table?: { id: string; tableNumber: string }
  tableSessionId: string | null
  customerId: string | null
  customerName: string | null
  customerPhone: string | null
  status: OrderStatus
  subtotal: number
  taxAmount: number
  discountAmount: number
  totalAmount: number
  paymentStatus: PaymentStatus
  idempotencyKey: string | null
  createdByUserId: string | null
  cancelReason: string | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string
}

export interface CreateOrderAddonInput {
  addonId: string
}

export interface CreateOrderItemInput {
  menuItemId: string
  variantId?: string
  quantity: number
  specialInstructions?: string | null
  addons?: CreateOrderAddonInput[]
}

export interface CreateOrderInput {
  orderType: OrderType
  tableSessionId?: string
  customerName?: string | null
  customerPhone?: string | null
  items: CreateOrderItemInput[]
  idempotencyKey?: string
}

export interface CreatePublicOrderInput {
  customerName?: string | null
  customerPhone?: string | null
  items: CreateOrderItemInput[]
  idempotencyKey?: string
  /** Proves this device opened (or already owns) this table's active session. */
  guestToken?: string
}

export interface PublicTableInfo {
  restaurant: { id: string; name: string; slug: string }
  table: { id: string; tableNumber: string; status: string }
}
