import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/store/authStore'
import type { AuthResponse, MeResponse, StaffMember } from '@/types/auth'
import type { LoginFormValues, RegisterFormValues } from '@/validation/authSchemas'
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
  CreateOrderInput,
  CreatePublicOrderInput,
  ItemKitchenStatus,
  Order,
  OrderStatus,
  PublicTableInfo,
} from '@/types/orders'
import type {
  CreateCustomerInput,
  CreateFeedbackInput,
  Customer,
  CustomerFeedback,
  CustomerListResponse,
  CustomerOrdersResponse,
  CustomerProfileResponse,
  UpdateCustomerInput,
} from '@/types/customers'

export const apiClient = axios.create({
  baseURL: '/api',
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

export const restaurantApi = {
  getStaff: (restaurantId: string) =>
    apiClient.get<{ staff: StaffMember[] }>(`/restaurants/${restaurantId}/staff`),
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
}

export const publicMenuApi = {
  getMenu: (slugOrId: string) => apiClient.get<PublicMenuResponse>(`/public/restaurants/${slugOrId}/menu`),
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
  getTableInfo: (qrToken: string) => apiClient.get<PublicTableInfo>(`/public/tables/${qrToken}`),
  createOrder: (qrToken: string, payload: CreatePublicOrderInput) =>
    apiClient.post<{ order: Order }>(`/public/tables/${qrToken}/orders`, payload),
  getOrder: (orderId: string) => apiClient.get<{ order: Order }>(`/public/orders/${orderId}`),
}

// ---------------------------------------------------------------------------
// Customer CRM
// ---------------------------------------------------------------------------

export const customerApi = {
  search: (restaurantId: string, params: { q?: string; page?: number; pageSize?: number } = {}) =>
    apiClient.get<CustomerListResponse>(`/restaurants/${restaurantId}/customers`, { params }),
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
}
