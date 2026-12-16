import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/store/authStore'
import type { AuthResponse, MeResponse, StaffMember } from '@/types/auth'
import type {
  AssignableRole,
  CreateCustomRoleInput,
  CustomRole,
  PermissionCatalogItem,
  UpdateCustomRoleInput,
} from '@/types/roles'
import type { LoginFormValues, RegisterFormValues } from '@/validation/authSchemas'
import type { AttendanceExportParams, AttendanceRoster, AttendanceRecord, MarkAttendancePayload } from '@/types/attendance'
import type {
  Category,
  MenuItem,
  MenuItemAddon,
  MenuItemListResponse,
  MenuItemVariant,
  PublicMenuResponse,
} from '@/types/menu'
import type {
  Floor,
  Reservation,
  RestaurantTable,
  TableQrInfo,
  TableSession,
  TableStatus,
} from '@/types/tables'
import type {
  CreateGroupInput,
  CreateOrderInput,
  CreatePublicOrderInput,
  ItemKitchenStatus,
  JoinGroupInput,
  Order,
  OrderFeedback,
  OrderStatus,
  ParticipantRosterResponse,
  PublicTableInfo,
  RemoveOrderItemResponse,
  StartGroupResponse,
  SubmitOrderFeedbackInput,
  VerifyGroupResponse,
  VerifyOtpInput,
} from '@/types/orders'
import type {
  Expense,
  Ingredient,
  PurchaseOrder,
  PurchaseOrderStatus,
  RecipeLine,
  StockMovement,
  Supplier,
} from '@/types/inventory'
import type {
  CreateCustomerInput,
  CreateFeedbackInput,
  Customer,
  CustomerFeedback,
  CustomerListResponse,
  CustomerOrdersResponse,
  CustomerProfileResponse,
  CustomerSearchParams,
  RestaurantFeedbackRow,
  UpdateCustomerInput,
} from '@/types/customers'
import type {
  GenerateInvoiceInput,
  Invoice,
  Payment,
  RecordPaymentInput,
  Refund,
  RefundPaymentInput,
} from '@/types/billing'
import type {
  BestSellersReport,
  DailySalesReport,
  InventoryConsumptionReport,
  ItemWiseSalesParams,
  ItemWiseSalesReport,
  OrderCancellationAnalysisReport,
  OrderChannelBreakdownReport,
  OrderTypeSplitReport,
  PaymentMethodBreakdownReport,
  PaymentStatusBreakdownReport,
  ReportDateRangeParams,
  ReportSortBy,
  SalesByCategoryReport,
  TableOccupancyReport,
} from '@/types/reports'
import type {
  CreateOrganizationInput,
  CreateRestaurantInput,
  CreateRestaurantResponse,
  ListOrganizationsResponse,
  ModuleLicensesResponse,
  OrganizationDetailResponse,
  OrganizationResponse,
  PlatformRestaurant,
  UpdateModuleLicenseInput,
  UpdateOrganizationInput,
  UpdateRestaurantStatusResponse,
} from '@/types/platform'
import type {
  CreateBranchInput,
  LoyaltySettings,
  RestaurantBranch,
  RestaurantPaymentMethod,
  RestaurantProfile,
  UpdateBranchInput,
  UpdateLoyaltySettingsInput,
  UpdatePaymentMethodInput,
  UpdateRestaurantProfileInput,
} from '@/types/settings'
import type { ShortLink, ShortLinkStats } from '@/types/linkManager'
import type { ErrorLogListResponse, ErrorLogStats } from '@/types/errorLogs'
import type { MyPageAccessMap, RoleMatrixResponse, UserPageAccessRow } from '@/types/pageAccess'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true, // send/receive the HttpOnly refresh-token cookie
})

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = apiClient
      .post<AuthResponse>('/auth/refresh')
      .then((res) => {
        useAuthStore.getState().setSession({ accessToken: res.data.accessToken, user: res.data.user })
        return res.data.accessToken
      })
      .catch(() => {
        useAuthStore.getState().clearSession()
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    const url = originalRequest?.url ?? ''
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh')

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true
      const newToken = await refreshAccessToken()
      if (newToken) {
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`)
        return apiClient(originalRequest)
      }
    }

    return Promise.reject(error)
  },
)

export const authApi = {
  register: (payload: RegisterFormValues) => apiClient.post<AuthResponse>('/auth/register', payload),
  login: (payload: LoginFormValues) => apiClient.post<AuthResponse>('/auth/login', payload),
  refresh: () => apiClient.post<AuthResponse>('/auth/refresh'),
  logout: () => apiClient.post<void>('/auth/logout'),
  me: () => apiClient.get<MeResponse>('/auth/me'),
  forgotPassword: (email: string) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiClient.post('/auth/reset-password', payload),
}

export interface CreateStaffPayload {
  name: string
  email: string
  password: string
  roleName: string
}

export interface UpdateStaffPayload {
  roleName?: string
  isActive?: boolean
}

export const restaurantApi = {
  getStaff: (restaurantId: string) =>
    apiClient.get<{ staff: StaffMember[] }>(`/restaurants/${restaurantId}/staff`),
  addStaff: (restaurantId: string, payload: CreateStaffPayload) =>
    apiClient.post<{ staff: StaffMember }>(`/restaurants/${restaurantId}/staff`, payload),
  updateStaff: (restaurantId: string, userId: string, payload: UpdateStaffPayload) =>
    apiClient.patch<{ staff: StaffMember }>(`/restaurants/${restaurantId}/staff/${userId}`, payload),
  listAssignableRoles: (restaurantId: string) =>
    apiClient.get<{ roles: AssignableRole[] }>(`/restaurants/${restaurantId}/assignable-roles`),
}

// ---------------------------------------------------------------------------
// Custom Roles (owner composes the platform's existing permission set into
// restaurant-scoped roles) - see server/src/services/customRoleService.ts.
// ---------------------------------------------------------------------------

export const customRoleApi = {
  getPermissionsCatalog: (restaurantId: string) =>
    apiClient.get<{ permissions: PermissionCatalogItem[] }>(`/restaurants/${restaurantId}/permissions-catalog`),
  listCustomRoles: (restaurantId: string) =>
    apiClient.get<{ roles: CustomRole[] }>(`/restaurants/${restaurantId}/custom-roles`),
  createCustomRole: (restaurantId: string, payload: CreateCustomRoleInput) =>
    apiClient.post<{ role: CustomRole }>(`/restaurants/${restaurantId}/custom-roles`, payload),
  updateCustomRole: (restaurantId: string, roleId: string, payload: UpdateCustomRoleInput) =>
    apiClient.patch<{ role: CustomRole }>(`/restaurants/${restaurantId}/custom-roles/${roleId}`, payload),
  deleteCustomRole: (restaurantId: string, roleId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/custom-roles/${roleId}`),
}

// ---------------------------------------------------------------------------
// Super Admin / Platform (restaurant provisioning, activate/deactivate)
// ---------------------------------------------------------------------------

export const platformApi = {
  listRestaurants: () => apiClient.get<{ restaurants: PlatformRestaurant[] }>('/platform/restaurants'),
  createRestaurant: (payload: CreateRestaurantInput) =>
    apiClient.post<CreateRestaurantResponse>('/platform/restaurants', payload),
  updateRestaurantStatus: (id: string, isActive: boolean) =>
    apiClient.patch<UpdateRestaurantStatusResponse>(`/platform/restaurants/${id}`, { isActive }),
  listModuleLicenses: (id: string) => apiClient.get<ModuleLicensesResponse>(`/platform/restaurants/${id}/licenses`),
  updateModuleLicenses: (id: string, updates: UpdateModuleLicenseInput[]) =>
    apiClient.patch<ModuleLicensesResponse>(`/platform/restaurants/${id}/licenses`, updates),
  listOrganizations: () => apiClient.get<ListOrganizationsResponse>('/platform/organizations'),
  createOrganization: (payload: CreateOrganizationInput) =>
    apiClient.post<OrganizationResponse>('/platform/organizations', payload),
  getOrganization: (id: string) => apiClient.get<OrganizationDetailResponse>(`/platform/organizations/${id}`),
  updateOrganization: (id: string, payload: UpdateOrganizationInput) =>
    apiClient.patch<OrganizationResponse>(`/platform/organizations/${id}`, payload),
}

// ---------------------------------------------------------------------------
// Menu management (categories, menu items, variants, addons)
// ---------------------------------------------------------------------------

export interface CategoryPayload {
  name: string
  description?: string | null
  displayOrder?: number
  isActive?: boolean
}

export interface MenuItemPayload {
  categoryId: string
  name: string
  description?: string | null
  basePrice: number
  imageUrl?: string | null
  gstRate?: number
  isVegetarian?: boolean
  isVegan?: boolean
  isAvailable?: boolean
  allergens?: string[]
  prepTimeMinutes?: number | null
  isBestseller?: boolean
  dineInAvailable?: boolean
  takeawayAvailable?: boolean
  deliveryAvailable?: boolean
  displayOrder?: number
}

export interface VariantPayload {
  name: string
  priceDelta: number
  isDefault?: boolean
}

export interface AddonPayload {
  name: string
  price: number
  isAvailable?: boolean
}

export interface GenerateMenuDescriptionPayload {
  name: string
  category?: string
  notes?: string
}

export const menuApi = {
  // Categories
  listCategories: (restaurantId: string) =>
    apiClient.get<{ categories: Category[] }>(`/restaurants/${restaurantId}/categories`),
  createCategory: (restaurantId: string, payload: CategoryPayload) =>
    apiClient.post<{ category: Category }>(`/restaurants/${restaurantId}/categories`, payload),
  updateCategory: (restaurantId: string, categoryId: string, payload: Partial<CategoryPayload>) =>
    apiClient.patch<{ category: Category }>(`/restaurants/${restaurantId}/categories/${categoryId}`, payload),
  deleteCategory: (restaurantId: string, categoryId: string, options?: { force?: boolean; reassignTo?: string }) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/categories/${categoryId}`, { params: options }),
  reorderCategories: (restaurantId: string, categories: Array<{ id: string; displayOrder: number }>) =>
    apiClient.patch<{ categories: Category[] }>(`/restaurants/${restaurantId}/categories/reorder`, { categories }),

  // Menu items
  listMenuItems: (restaurantId: string, params?: { categoryId?: string; search?: string }) =>
    apiClient.get<MenuItemListResponse>(`/restaurants/${restaurantId}/menu-items`, { params }),
  getMenuItem: (restaurantId: string, itemId: string) =>
    apiClient.get<{ item: MenuItem }>(`/restaurants/${restaurantId}/menu-items/${itemId}`),
  createMenuItem: (restaurantId: string, payload: MenuItemPayload) =>
    apiClient.post<{ item: MenuItem }>(`/restaurants/${restaurantId}/menu-items`, payload),
  updateMenuItem: (restaurantId: string, itemId: string, payload: Partial<MenuItemPayload>) =>
    apiClient.patch<{ item: MenuItem }>(`/restaurants/${restaurantId}/menu-items/${itemId}`, payload),
  setMenuItemAvailability: (restaurantId: string, itemId: string, isAvailable: boolean) =>
    apiClient.patch<{ item: MenuItem }>(`/restaurants/${restaurantId}/menu-items/${itemId}/availability`, {
      isAvailable,
    }),
  deleteMenuItem: (restaurantId: string, itemId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/menu-items/${itemId}`),

  // Variants
  addVariant: (restaurantId: string, itemId: string, payload: VariantPayload) =>
    apiClient.post<{ variant: MenuItemVariant }>(`/restaurants/${restaurantId}/menu-items/${itemId}/variants`, payload),
  updateVariant: (restaurantId: string, itemId: string, variantId: string, payload: Partial<VariantPayload>) =>
    apiClient.patch<{ variant: MenuItemVariant }>(
      `/restaurants/${restaurantId}/menu-items/${itemId}/variants/${variantId}`,
      payload,
    ),
  removeVariant: (restaurantId: string, itemId: string, variantId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/menu-items/${itemId}/variants/${variantId}`),

  // Addons
  addAddon: (restaurantId: string, itemId: string, payload: AddonPayload) =>
    apiClient.post<{ addon: MenuItemAddon }>(`/restaurants/${restaurantId}/menu-items/${itemId}/addons`, payload),
  updateAddon: (restaurantId: string, itemId: string, addonId: string, payload: Partial<AddonPayload>) =>
    apiClient.patch<{ addon: MenuItemAddon }>(
      `/restaurants/${restaurantId}/menu-items/${itemId}/addons/${addonId}`,
      payload,
    ),
  removeAddon: (restaurantId: string, itemId: string, addonId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/menu-items/${itemId}/addons/${addonId}`),

  // AI-assisted description draft (menu.manage). Standalone - no itemId - so
  // it works from the create dialog too, before the item exists. Returns the
  // drafted text only; the staff member reviews/edits it before saving.
  generateDescription: (restaurantId: string, payload: GenerateMenuDescriptionPayload) =>
    apiClient.post<{ description: string | null }>(
      `/restaurants/${restaurantId}/menu-items/generate-description`,
      payload,
    ),
}

export interface SuggestAddonCartItem {
  name: string
  category?: string
}

export interface SuggestAddonResponse {
  item: { id: string; name: string; basePrice: number } | null
  reason: string | null
}

export interface ParsedVoiceOrderItem {
  menuItemId: string
  name: string
  basePrice: number
  quantity: number
}

export interface ParseVoiceOrderResponse {
  matched: ParsedVoiceOrderItem[]
  unmatched: string[]
}

export const publicMenuApi = {
  getMenu: (slugOrId: string) => apiClient.get<PublicMenuResponse>(`/public/restaurants/${slugOrId}/menu`),
  // AI upsell suggestion for the cart/review step - nice-to-have, always
  // resolves 200 with `{ item: null, reason: null }` when there's nothing to
  // suggest (see server/src/services/publicMenuService.ts).
  suggestAddon: (slugOrId: string, cartItems: SuggestAddonCartItem[]) =>
    apiClient.post<SuggestAddonResponse>(`/public/restaurants/${slugOrId}/menu/suggest-addon`, { cartItems }),
  // AI voice-order parsing (Web Speech API transcript -> structured items,
  // matched strictly against the real menu).
  parseVoiceOrder: (slugOrId: string, transcript: string) =>
    apiClient.post<ParseVoiceOrderResponse>(`/public/restaurants/${slugOrId}/menu/parse-voice-order`, { transcript }),
}

// ---------------------------------------------------------------------------
// Floors, tables & table sessions
// ---------------------------------------------------------------------------

export interface FloorPayload {
  name: string
  displayOrder?: number
}

export interface TablePayload {
  floorId: string
  tableNumber: string
  capacity: number
}

export const floorApi = {
  list: (restaurantId: string) => apiClient.get<{ floors: Floor[] }>(`/restaurants/${restaurantId}/floors`),
  create: (restaurantId: string, payload: FloorPayload) =>
    apiClient.post<{ floor: Floor }>(`/restaurants/${restaurantId}/floors`, payload),
  update: (restaurantId: string, floorId: string, payload: Partial<FloorPayload>) =>
    apiClient.patch<{ floor: Floor }>(`/restaurants/${restaurantId}/floors/${floorId}`, payload),
  remove: (restaurantId: string, floorId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/floors/${floorId}`),
}

export const tableApi = {
  list: (restaurantId: string) => apiClient.get<{ tables: RestaurantTable[] }>(`/restaurants/${restaurantId}/tables`),
  get: (restaurantId: string, tableId: string) =>
    apiClient.get<{ table: RestaurantTable }>(`/restaurants/${restaurantId}/tables/${tableId}`),
  create: (restaurantId: string, payload: TablePayload) =>
    apiClient.post<{ table: RestaurantTable }>(`/restaurants/${restaurantId}/tables`, payload),
  update: (restaurantId: string, tableId: string, payload: Partial<TablePayload>) =>
    apiClient.patch<{ table: RestaurantTable }>(`/restaurants/${restaurantId}/tables/${tableId}`, payload),
  remove: (restaurantId: string, tableId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/tables/${tableId}`),
  updateStatus: (restaurantId: string, tableId: string, status: TableStatus) =>
    apiClient.patch<{ table: RestaurantTable }>(`/restaurants/${restaurantId}/tables/${tableId}/status`, { status }),
  getQr: (restaurantId: string, tableId: string) =>
    apiClient.get<{ qr: TableQrInfo }>(`/restaurants/${restaurantId}/tables/${tableId}/qr`),
  listSessions: (restaurantId: string, tableId: string) =>
    apiClient.get<{ sessions: TableSession[] }>(`/restaurants/${restaurantId}/tables/${tableId}/sessions`),
  openSession: (restaurantId: string, tableId: string) =>
    apiClient.post<{ session: TableSession }>(`/restaurants/${restaurantId}/tables/${tableId}/sessions`),
  closeSession: (restaurantId: string, tableId: string, sessionId: string) =>
    apiClient.patch<{ session: TableSession }>(
      `/restaurants/${restaurantId}/tables/${tableId}/sessions/${sessionId}/close`,
    ),
}

// ---------------------------------------------------------------------------
// Reservations
// ---------------------------------------------------------------------------

export interface ReservationPayload {
  tableId?: string
  customerName: string
  customerPhone: string
  partySize: number
  reservationTime: string
  durationMinutes?: number
  specialRequests?: string | null
}

export const reservationApi = {
  list: (restaurantId: string, params?: { date?: string; status?: string }) =>
    apiClient.get<{ reservations: Reservation[] }>(`/restaurants/${restaurantId}/reservations`, { params }),
  create: (restaurantId: string, payload: ReservationPayload) =>
    apiClient.post<{ reservation: Reservation }>(`/restaurants/${restaurantId}/reservations`, payload),
  update: (restaurantId: string, reservationId: string, payload: Partial<ReservationPayload & { status: string }>) =>
    apiClient.patch<{ reservation: Reservation }>(
      `/restaurants/${restaurantId}/reservations/${reservationId}`,
      payload,
    ),
  cancel: (restaurantId: string, reservationId: string) =>
    apiClient.post<{ reservation: Reservation }>(`/restaurants/${restaurantId}/reservations/${reservationId}/cancel`),
  seat: (restaurantId: string, reservationId: string, tableId?: string) =>
    apiClient.post<{ reservation: Reservation; session: TableSession }>(
      `/restaurants/${restaurantId}/reservations/${reservationId}/seat`,
      { tableId },
    ),
}

// ---------------------------------------------------------------------------
// Orders & Kitchen Display System
// ---------------------------------------------------------------------------

export const orderApi = {
  list: (restaurantId: string, status?: OrderStatus) =>
    apiClient.get<{ orders: Order[] }>(`/restaurants/${restaurantId}/orders`, { params: status ? { status } : {} }),
  get: (restaurantId: string, orderId: string) =>
    apiClient.get<{ order: Order }>(`/restaurants/${restaurantId}/orders/${orderId}`),
  create: (restaurantId: string, payload: CreateOrderInput) =>
    apiClient.post<{ order: Order }>(`/restaurants/${restaurantId}/orders`, payload),
  updateStatus: (restaurantId: string, orderId: string, status: OrderStatus, cancelReason?: string) =>
    apiClient.patch<{ order: Order }>(`/restaurants/${restaurantId}/orders/${orderId}/status`, {
      status,
      cancelReason,
    }),
  updateItemKitchenStatus: (restaurantId: string, orderId: string, itemId: string, kitchenStatus: ItemKitchenStatus) =>
    apiClient.patch<{ item: Order['items'][number] }>(
      `/restaurants/${restaurantId}/orders/${orderId}/items/${itemId}/kitchen-status`,
      { kitchenStatus },
    ),
}

export const publicOrderApi = {
  getTableInfo: (qrToken: string, participantToken?: string) =>
    apiClient.get<PublicTableInfo>(`/public/tables/${qrToken}`, { params: { participantToken } }),
  createOrder: (qrToken: string, payload: CreatePublicOrderInput) =>
    apiClient.post<{ order: Order }>(`/public/tables/${qrToken}/orders`, payload),
  getOrder: (orderId: string) => apiClient.get<{ order: Order }>(`/public/orders/${orderId}`),
  submitFeedback: (orderId: string, payload: SubmitOrderFeedbackInput) =>
    apiClient.post<{ feedback: OrderFeedback }>(`/public/orders/${orderId}/feedback`, payload),
  removeOrderItem: (orderId: string, itemId: string) =>
    apiClient.delete<RemoveOrderItemResponse>(`/public/orders/${orderId}/items/${itemId}`),
  cancelOrder: (orderId: string) => apiClient.post<{ order: Order }>(`/public/orders/${orderId}/cancel`),
}

// OTP-verified "Invite & Create Group" / "Join a Group Order" flow - see
// server/src/services/groupOrderService.ts.
export const groupOrderApi = {
  // Default, frictionless path - scan and order instantly, no name/phone/OTP.
  quickJoinOrStart: (qrToken: string, name?: string) =>
    apiClient.post<VerifyGroupResponse & { isNewSession: boolean }>(`/public/tables/${qrToken}/group/quick`, {
      name,
    }),
  startCreateGroup: (qrToken: string, payload: CreateGroupInput) =>
    apiClient.post<StartGroupResponse>(`/public/tables/${qrToken}/group/create`, payload),
  verifyCreateGroup: (qrToken: string, payload: VerifyOtpInput) =>
    apiClient.post<VerifyGroupResponse>(`/public/tables/${qrToken}/group/verify`, payload),
  startJoinGroup: (qrToken: string, payload: JoinGroupInput) =>
    apiClient.post<StartGroupResponse>(`/public/tables/${qrToken}/group/join`, payload),
  verifyJoinGroup: (qrToken: string, payload: VerifyOtpInput) =>
    apiClient.post<VerifyGroupResponse>(`/public/tables/${qrToken}/group/verify-join`, payload),
  getParticipants: (qrToken: string, participantToken: string) =>
    apiClient.get<ParticipantRosterResponse>(`/public/tables/${qrToken}/group/participants`, {
      params: { participantToken },
    }),
  getSessionOrders: (qrToken: string, participantToken: string) =>
    apiClient.get<{ tableSessionId: string; orders: Order[] }>(`/public/tables/${qrToken}/group/orders`, {
      params: { participantToken },
    }),
}

// ---------------------------------------------------------------------------
// Customer CRM
// ---------------------------------------------------------------------------

export const customerApi = {
  search: (restaurantId: string, params: CustomerSearchParams = {}) =>
    apiClient.get<CustomerListResponse>(`/restaurants/${restaurantId}/customers`, { params }),
  downloadCsv: async (restaurantId: string, params: CustomerSearchParams = {}) => {
    const res = await apiClient.get(`/restaurants/${restaurantId}/customers/export`, {
      params,
      responseType: 'blob',
    })
    downloadBlob(res.data as Blob, 'customers.csv', res.headers['content-disposition'])
  },
  getProfile: (restaurantId: string, customerId: string) =>
    apiClient.get<CustomerProfileResponse>(`/restaurants/${restaurantId}/customers/${customerId}`),
  create: (restaurantId: string, payload: CreateCustomerInput) =>
    apiClient.post<{ customer: Customer }>(`/restaurants/${restaurantId}/customers`, payload),
  update: (restaurantId: string, customerId: string, payload: UpdateCustomerInput) =>
    apiClient.patch<{ customer: Customer }>(`/restaurants/${restaurantId}/customers/${customerId}`, payload),
  listOrders: (restaurantId: string, customerId: string, params: { page?: number; pageSize?: number } = {}) =>
    apiClient.get<CustomerOrdersResponse>(`/restaurants/${restaurantId}/customers/${customerId}/orders`, { params }),
  listFeedback: (restaurantId: string, customerId: string) =>
    apiClient.get<{ feedback: CustomerFeedback[] }>(`/restaurants/${restaurantId}/customers/${customerId}/feedback`),
  createFeedback: (restaurantId: string, customerId: string, payload: CreateFeedbackInput) =>
    apiClient.post<{ feedback: CustomerFeedback }>(
      `/restaurants/${restaurantId}/customers/${customerId}/feedback`,
      payload,
    ),
  listAllFeedback: (restaurantId: string) =>
    apiClient.get<{ feedback: RestaurantFeedbackRow[] }>(`/restaurants/${restaurantId}/feedback`),
}

// ---------------------------------------------------------------------------
// Billing: invoices, payments & refunds
// ---------------------------------------------------------------------------

export const billingApi = {
  getInvoice: (restaurantId: string, orderId: string) =>
    apiClient.get<{ invoice: Invoice }>(`/restaurants/${restaurantId}/orders/${orderId}/invoice`),
  generateInvoice: (restaurantId: string, orderId: string, payload: GenerateInvoiceInput = {}) =>
    apiClient.post<{ invoice: Invoice }>(`/restaurants/${restaurantId}/orders/${orderId}/invoice`, payload),
  listPayments: (restaurantId: string, orderId?: string) =>
    apiClient.get<{ payments: Payment[] }>(`/restaurants/${restaurantId}/payments`, {
      params: orderId ? { orderId } : {},
    }),
  getPayment: (restaurantId: string, paymentId: string) =>
    apiClient.get<{ payment: Payment }>(`/restaurants/${restaurantId}/payments/${paymentId}`),
  recordPayment: (restaurantId: string, payload: RecordPaymentInput) =>
    apiClient.post<{ payment: Payment }>(`/restaurants/${restaurantId}/payments`, payload),
  refundPayment: (restaurantId: string, paymentId: string, payload: RefundPaymentInput) =>
    apiClient.post<{ refund: Refund; payment: Payment }>(
      `/restaurants/${restaurantId}/payments/${paymentId}/refund`,
      payload,
    ),
}

// ---------------------------------------------------------------------------
// Inventory: suppliers, ingredients, recipes, purchase orders & expenses
// ---------------------------------------------------------------------------

export interface SupplierPayload {
  name: string
  contactName?: string | null
  phone: string
  email?: string | null
  address?: string | null
}

export interface IngredientPayload {
  name: string
  unit: Ingredient['unit']
  currentStock?: number
  minStockLevel?: number
  costPerUnit?: number | null
  supplierId?: string | null
}

export interface RecipeLineInput {
  ingredientId: string
  quantityRequired: number
  unit: Ingredient['unit']
}

export interface PurchaseOrderItemInput {
  ingredientId: string
  quantity: number
  costPerUnit: number
}

export interface ExpensePayload {
  title: string
  category: Expense['category']
  amount: number
  paidTo?: string | null
  expenseDate: string
  description?: string | null
}

export const supplierApi = {
  list: (restaurantId: string) => apiClient.get<{ suppliers: Supplier[] }>(`/restaurants/${restaurantId}/suppliers`),
  create: (restaurantId: string, payload: SupplierPayload) =>
    apiClient.post<{ supplier: Supplier }>(`/restaurants/${restaurantId}/suppliers`, payload),
  update: (restaurantId: string, supplierId: string, payload: Partial<SupplierPayload>) =>
    apiClient.patch<{ supplier: Supplier }>(`/restaurants/${restaurantId}/suppliers/${supplierId}`, payload),
  remove: (restaurantId: string, supplierId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/suppliers/${supplierId}`),
}

export const ingredientApi = {
  list: (restaurantId: string) =>
    apiClient.get<{ ingredients: Ingredient[] }>(`/restaurants/${restaurantId}/ingredients`),
  lowStock: (restaurantId: string) =>
    apiClient.get<{ ingredients: Ingredient[] }>(`/restaurants/${restaurantId}/ingredients/low-stock`),
  create: (restaurantId: string, payload: IngredientPayload) =>
    apiClient.post<{ ingredient: Ingredient }>(`/restaurants/${restaurantId}/ingredients`, payload),
  update: (restaurantId: string, ingredientId: string, payload: Partial<IngredientPayload>) =>
    apiClient.patch<{ ingredient: Ingredient }>(`/restaurants/${restaurantId}/ingredients/${ingredientId}`, payload),
  remove: (restaurantId: string, ingredientId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/ingredients/${ingredientId}`),
  adjustStock: (
    restaurantId: string,
    ingredientId: string,
    payload: { type: 'adjustment' | 'wastage'; quantityDelta: number; notes?: string | null },
  ) =>
    apiClient.post<{ ingredient: Ingredient; movement: StockMovement }>(
      `/restaurants/${restaurantId}/ingredients/${ingredientId}/adjust`,
      payload,
    ),
  listMovements: (restaurantId: string, ingredientId: string) =>
    apiClient.get<{ movements: StockMovement[] }>(`/restaurants/${restaurantId}/ingredients/${ingredientId}/movements`),
}

export const recipeApi = {
  get: (restaurantId: string, menuItemId: string) =>
    apiClient.get<{ lines: RecipeLine[] }>(`/restaurants/${restaurantId}/menu-items/${menuItemId}/recipe`),
  set: (restaurantId: string, menuItemId: string, lines: RecipeLineInput[]) =>
    apiClient.put<{ lines: RecipeLine[] }>(`/restaurants/${restaurantId}/menu-items/${menuItemId}/recipe`, { lines }),
}

export const purchaseOrderApi = {
  list: (restaurantId: string, status?: PurchaseOrderStatus) =>
    apiClient.get<{ purchaseOrders: PurchaseOrder[] }>(`/restaurants/${restaurantId}/purchase-orders`, {
      params: status ? { status } : {},
    }),
  get: (restaurantId: string, poId: string) =>
    apiClient.get<{ purchaseOrder: PurchaseOrder }>(`/restaurants/${restaurantId}/purchase-orders/${poId}`),
  create: (restaurantId: string, payload: { supplierId: string; expectedDate?: string | null; items: PurchaseOrderItemInput[] }) =>
    apiClient.post<{ purchaseOrder: PurchaseOrder }>(`/restaurants/${restaurantId}/purchase-orders`, payload),
  updateStatus: (restaurantId: string, poId: string, status: 'ordered' | 'cancelled') =>
    apiClient.patch<{ purchaseOrder: PurchaseOrder }>(
      `/restaurants/${restaurantId}/purchase-orders/${poId}/status`,
      { status },
    ),
  receive: (restaurantId: string, poId: string) =>
    apiClient.post<{ purchaseOrder: PurchaseOrder }>(`/restaurants/${restaurantId}/purchase-orders/${poId}/receive`, {}),
}

export const expenseApi = {
  list: (restaurantId: string) => apiClient.get<{ expenses: Expense[] }>(`/restaurants/${restaurantId}/expenses`),
  create: (restaurantId: string, payload: ExpensePayload) =>
    apiClient.post<{ expense: Expense }>(`/restaurants/${restaurantId}/expenses`, payload),
  update: (restaurantId: string, expenseId: string, payload: Partial<ExpensePayload>) =>
    apiClient.patch<{ expense: Expense }>(`/restaurants/${restaurantId}/expenses/${expenseId}`, payload),
  remove: (restaurantId: string, expenseId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/expenses/${expenseId}`),
}

// ---------------------------------------------------------------------------
// Reports & Analytics
// ---------------------------------------------------------------------------

/** Triggers a real browser download of a Blob response (used for the CSV
 * exports below) - no server-side state, just the standard
 * create-object-URL-and-click-a-link dance. */
function downloadBlob(blob: Blob, fallbackFilename: string, contentDisposition?: string) {
  const match = contentDisposition?.match(/filename="?([^"]+)"?/)
  const filename = match?.[1] ?? fallbackFilename
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export const reportApi = {
  dailySales: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: DailySalesReport }>(`/restaurants/${restaurantId}/reports/daily-sales`, { params }),
  salesByCategory: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: SalesByCategoryReport }>(`/restaurants/${restaurantId}/reports/sales-by-category`, {
      params,
    }),
  bestSellers: (restaurantId: string, params: ReportDateRangeParams & { limit?: number; sortBy?: ReportSortBy }) =>
    apiClient.get<{ report: BestSellersReport }>(`/restaurants/${restaurantId}/reports/best-sellers`, { params }),
  paymentMethodBreakdown: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: PaymentMethodBreakdownReport }>(
      `/restaurants/${restaurantId}/reports/payment-method-breakdown`,
      { params },
    ),
  paymentStatusBreakdown: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: PaymentStatusBreakdownReport }>(
      `/restaurants/${restaurantId}/reports/payment-status-breakdown`,
      { params },
    ),
  orderChannelBreakdown: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: OrderChannelBreakdownReport }>(
      `/restaurants/${restaurantId}/reports/order-channel-breakdown`,
      { params },
    ),
  orderTypeSplit: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: OrderTypeSplitReport }>(`/restaurants/${restaurantId}/reports/order-type-split`, {
      params,
    }),
  itemWiseSales: (restaurantId: string, params: ReportDateRangeParams & ItemWiseSalesParams) =>
    apiClient.get<{ report: ItemWiseSalesReport }>(`/restaurants/${restaurantId}/reports/item-wise-sales`, {
      params,
    }),
  tableOccupancy: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: TableOccupancyReport }>(`/restaurants/${restaurantId}/reports/table-occupancy`, {
      params,
    }),
  orderCancellationAnalysis: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: OrderCancellationAnalysisReport }>(
      `/restaurants/${restaurantId}/reports/order-cancellation-analysis`,
      { params },
    ),
  inventoryConsumption: (restaurantId: string, params: ReportDateRangeParams) =>
    apiClient.get<{ report: InventoryConsumptionReport }>(
      `/restaurants/${restaurantId}/reports/inventory-consumption`,
      { params },
    ),
  downloadDailySalesCsv: async (restaurantId: string, params: ReportDateRangeParams) => {
    const res = await apiClient.get(`/restaurants/${restaurantId}/reports/daily-sales/export`, {
      params,
      responseType: 'blob',
    })
    downloadBlob(res.data as Blob, 'daily-sales.csv', res.headers['content-disposition'])
  },
  downloadSalesByCategoryCsv: async (restaurantId: string, params: ReportDateRangeParams) => {
    const res = await apiClient.get(`/restaurants/${restaurantId}/reports/sales-by-category/export`, {
      params,
      responseType: 'blob',
    })
    downloadBlob(res.data as Blob, 'sales-by-category.csv', res.headers['content-disposition'])
  },
  downloadItemWiseSalesCsv: async (restaurantId: string, params: ReportDateRangeParams & ItemWiseSalesParams) => {
    const res = await apiClient.get(`/restaurants/${restaurantId}/reports/item-wise-sales/export`, {
      params,
      responseType: 'blob',
    })
    downloadBlob(res.data as Blob, 'item-wise-sales.csv', res.headers['content-disposition'])
  },
  downloadItemWiseSalesExcel: async (restaurantId: string, params: ReportDateRangeParams & ItemWiseSalesParams) => {
    const res = await apiClient.get(`/restaurants/${restaurantId}/reports/item-wise-sales/export-excel`, {
      params,
      responseType: 'blob',
    })
    downloadBlob(res.data as Blob, 'item-wise-sales.xls', res.headers['content-disposition'])
  },
}

// ---------------------------------------------------------------------------
// Settings: restaurant profile, payment methods, branches
// ---------------------------------------------------------------------------

export type UpdateRestaurantProfilePayload = UpdateRestaurantProfileInput
export type UpdatePaymentMethodPayload = UpdatePaymentMethodInput
export type CreateBranchPayload = CreateBranchInput
export type UpdateBranchPayload = UpdateBranchInput

export const settingsApi = {
  getProfile: (restaurantId: string) =>
    apiClient.get<{ restaurant: RestaurantProfile }>(`/restaurants/${restaurantId}/settings/profile`),
  updateProfile: (restaurantId: string, payload: UpdateRestaurantProfilePayload) =>
    apiClient.patch<{ restaurant: RestaurantProfile }>(`/restaurants/${restaurantId}/settings/profile`, payload),
  listPaymentMethods: (restaurantId: string) =>
    apiClient.get<{ paymentMethods: RestaurantPaymentMethod[] }>(
      `/restaurants/${restaurantId}/settings/payment-methods`,
    ),
  updatePaymentMethod: (restaurantId: string, paymentMethodId: string, payload: UpdatePaymentMethodPayload) =>
    apiClient.patch<{ paymentMethod: RestaurantPaymentMethod }>(
      `/restaurants/${restaurantId}/settings/payment-methods/${paymentMethodId}`,
      payload,
    ),
}

export type UpdateLoyaltySettingsPayload = UpdateLoyaltySettingsInput

export const loyaltySettingsApi = {
  get: (restaurantId: string) =>
    apiClient.get<{ loyaltySettings: LoyaltySettings }>(`/restaurants/${restaurantId}/loyalty-settings`),
  update: (restaurantId: string, payload: UpdateLoyaltySettingsPayload) =>
    apiClient.patch<{ loyaltySettings: LoyaltySettings }>(
      `/restaurants/${restaurantId}/loyalty-settings`,
      payload,
    ),
}

export const branchApi = {
  list: (restaurantId: string) =>
    apiClient.get<{ branches: RestaurantBranch[] }>(`/restaurants/${restaurantId}/branches`),
  create: (restaurantId: string, payload: CreateBranchPayload) =>
    apiClient.post<{ branch: RestaurantBranch }>(`/restaurants/${restaurantId}/branches`, payload),
  update: (restaurantId: string, branchId: string, payload: UpdateBranchPayload) =>
    apiClient.patch<{ branch: RestaurantBranch }>(`/restaurants/${restaurantId}/branches/${branchId}`, payload),
  remove: (restaurantId: string, branchId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/branches/${branchId}`),
}

// ---------------------------------------------------------------------------
// Staff Attendance: daily roster, self clock-in/out, manager override, CSV export
// ---------------------------------------------------------------------------

export const attendanceApi = {
  getRoster: (restaurantId: string, date: string) =>
    apiClient.get<{ roster: AttendanceRoster }>(`/restaurants/${restaurantId}/attendance`, { params: { date } }),
  clockIn: (restaurantId: string, userId: string) =>
    apiClient.post<{ attendance: AttendanceRecord }>(`/restaurants/${restaurantId}/attendance/clock-in`, { userId }),
  clockOut: (restaurantId: string, userId: string) =>
    apiClient.post<{ attendance: AttendanceRecord }>(`/restaurants/${restaurantId}/attendance/clock-out`, { userId }),
  mark: (restaurantId: string, payload: MarkAttendancePayload) =>
    apiClient.post<{ attendance: AttendanceRecord }>(`/restaurants/${restaurantId}/attendance/mark`, payload),
  downloadCsv: async (restaurantId: string, params: AttendanceExportParams) => {
    const res = await apiClient.get(`/restaurants/${restaurantId}/attendance/export`, {
      params,
      responseType: 'blob',
    })
    downloadBlob(res.data as Blob, 'attendance.csv', res.headers['content-disposition'])
  },
}

// ---------------------------------------------------------------------------
// Link Manager: branded short links (/l/:slug) for a restaurant's marketing
// use, with click tracking. The public redirect itself is a plain server
// route, NOT an API call (`GET /l/:slug`, outside `/api` - see
// server/src/routes/publicShortLinkRoutes.ts) - `buildShortLinkUrl` below is
// just for displaying/copying the full URL in the dashboard.
// ---------------------------------------------------------------------------

export interface ShortLinkPayload {
  label: string
  type: ShortLink['type']
  slug: string
  destinationUrl: string
}

export type UpdateShortLinkPayload = Partial<Pick<ShortLinkPayload, 'label' | 'destinationUrl'>> & {
  isActive?: boolean
}

export const linkManagerApi = {
  list: (restaurantId: string) => apiClient.get<{ links: ShortLink[] }>(`/restaurants/${restaurantId}/links`),
  stats: (restaurantId: string) => apiClient.get<ShortLinkStats>(`/restaurants/${restaurantId}/links/stats`),
  create: (restaurantId: string, payload: ShortLinkPayload) =>
    apiClient.post<{ link: ShortLink }>(`/restaurants/${restaurantId}/links`, payload),
  update: (restaurantId: string, linkId: string, payload: UpdateShortLinkPayload) =>
    apiClient.patch<{ link: ShortLink }>(`/restaurants/${restaurantId}/links/${linkId}`, payload),
  remove: (restaurantId: string, linkId: string) =>
    apiClient.delete<void>(`/restaurants/${restaurantId}/links/${linkId}`),
}

/**
 * The origin the `/l/:slug` redirect is actually served from. It's mounted
 * directly on the API server (outside `/api`), so in a cross-origin deploy
 * (see VITE_API_BASE_URL, e.g. "https://api.example.com/api") it is NOT the
 * same as the dashboard's own origin - strip the trailing `/api` to get it.
 * Falls back to the current origin for local dev, where VITE_API_BASE_URL is
 * unset and requests go through Vite's `/api`+`/l` proxy (see vite.config.ts)
 * to the same effective origin.
 */
function getShortLinkOrigin(): string {
  const base = import.meta.env.VITE_API_BASE_URL
  if (base && /^https?:\/\//.test(base)) {
    return base.replace(/\/api\/?$/, '')
  }
  return window.location.origin
}

export function buildShortLinkUrl(slug: string): string {
  return `${getShortLinkOrigin()}/l/${slug}`
}

// ---------------------------------------------------------------------------
// System Error Monitor: persisted log of server-side errors (see
// server/src/middleware/errorHandler.ts and services/errorLogService.ts) -
// gated by the same `restaurant.manage` permission as Settings.
// ---------------------------------------------------------------------------

export interface ErrorLogListParams {
  search?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export const errorLogApi = {
  list: (restaurantId: string, params: ErrorLogListParams = {}) =>
    apiClient.get<ErrorLogListResponse>(`/restaurants/${restaurantId}/error-logs`, { params }),
  stats: (restaurantId: string) =>
    apiClient.get<ErrorLogStats>(`/restaurants/${restaurantId}/error-logs/stats`),
  clearOld: (restaurantId: string, olderThanDays: number) =>
    apiClient.delete<{ deleted: number }>(`/restaurants/${restaurantId}/error-logs`, { params: { olderThanDays } }),
}

// ---------------------------------------------------------------------------
// Page-level access control: resolution map, role x page matrix, per-user
// overrides. See server/src/constants/pageAccess.ts and
// server/src/services/pageAccessService.ts - `getMine` is readable by any
// restaurant member, the rest are gated by `staff.manage`.
// ---------------------------------------------------------------------------

export interface PageAccessPatchPayload {
  pageKey: string
  isAllowed: boolean
}

export const pageAccessApi = {
  getMine: (restaurantId: string) =>
    apiClient.get<{ pageAccess: MyPageAccessMap }>(`/restaurants/${restaurantId}/page-access/me`),
  getRoleMatrix: (restaurantId: string) =>
    apiClient.get<RoleMatrixResponse>(`/restaurants/${restaurantId}/page-access/roles`),
  updateRolePageAccess: (restaurantId: string, roleId: string, payload: PageAccessPatchPayload) =>
    apiClient.patch(`/restaurants/${restaurantId}/page-access/roles/${roleId}`, payload),
  getUserPageAccess: (restaurantId: string, userId: string) =>
    apiClient.get<{ pageAccess: UserPageAccessRow[] }>(`/restaurants/${restaurantId}/page-access/users/${userId}`),
  updateUserPageAccess: (restaurantId: string, userId: string, payload: PageAccessPatchPayload) =>
    apiClient.patch(`/restaurants/${restaurantId}/page-access/users/${userId}`, payload),
}
