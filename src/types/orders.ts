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
  participantId: string | null
  participantName: string | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string
  /**
   * Rough, honest kitchen-queue-depth ETA in minutes - only present (non-null)
   * while `status` is `pending`/`accepted`/`preparing`; `null` once the order
   * is past that point. Only populated by the PUBLIC order endpoints (see
   * orderService.ts's `computeEtaMinutes`) - absent entirely on staff-facing
   * responses.
   */
  etaMinutes?: number | null
}

export interface OrderFeedback {
  id: string
  restaurantId: string
  customerId: string | null
  orderId: string | null
  rating: number
  comment: string | null
  createdAt: string
  updatedAt: string
}

export interface SubmitOrderFeedbackInput {
  rating: number
  comment?: string | null
}

export interface RemoveOrderItemResponse {
  order: Order
  /** True when removing this item was the last one left, so the whole order was cancelled instead. */
  cancelled: boolean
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
  items: CreateOrderItemInput[]
  idempotencyKey?: string
  /** Proves this device completed OTP verification for this table's current group order. */
  participantToken: string
}

export interface GroupParticipant {
  id: string
  name: string
  isGroupOwner: boolean
}

export interface ActiveSessionSummary {
  tableSessionId: string
  /** Non-PII count only - never other participants' names/phones here. */
  participantCount: number
}

export interface PublicTableInfo {
  restaurant: { id: string; name: string; slug: string }
  table: { id: string; tableNumber: string; status: string }
  activeSession: ActiveSessionSummary | null
  /** This device's own participant info, if its stored participantToken matches a verified participant of the CURRENT session. */
  yourParticipant: GroupParticipant | null
}

export interface StartGroupResponse {
  otpRequestId: string
  expiresInSeconds: number
  resendCooldownSeconds: number
}

export interface VerifyGroupResponse {
  tableSessionId: string
  groupCode: string
  participantToken: string
  participant: GroupParticipant
}

export interface CreateGroupInput {
  name: string
  phone: string
}

export interface JoinGroupInput {
  name: string
  phone: string
  groupCode?: string
}

export interface VerifyOtpInput {
  otpRequestId: string
  code: string
}

export interface ParticipantRosterResponse {
  tableSessionId: string
  groupCode: string
  participants: GroupParticipant[]
}
