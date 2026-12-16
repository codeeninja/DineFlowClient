import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customerApi } from '@/lib/api'
import type {
  CreateCustomerInput,
  CreateFeedbackInput,
  CustomerTier,
  UpdateCustomerInput,
} from '@/types/customers'

/** Guest CRM filters layered on top of search/pagination - see
 * CustomersPage.tsx's filter pills ("VIP (Gold+)" -> tier: 'gold',
 * "Repeat (2+ Visits)" -> minVisits: 2). */
export interface CustomerFilters {
  tier?: CustomerTier
  minVisits?: number
}

export function customersKey(
  restaurantId: string | undefined,
  q: string,
  page: number,
  pageSize: number,
  filters: CustomerFilters = {},
) {
  return ['customers', restaurantId, q, page, pageSize, filters.tier ?? null, filters.minVisits ?? null] as const
}

export function customerProfileKey(restaurantId: string | undefined, customerId: string | undefined) {
  return ['customer-profile', restaurantId, customerId] as const
}

export function customerOrdersKey(restaurantId: string | undefined, customerId: string | undefined, page: number) {
  return ['customer-orders', restaurantId, customerId, page] as const
}

export function customerFeedbackKey(restaurantId: string | undefined, customerId: string | undefined) {
  return ['customer-feedback', restaurantId, customerId] as const
}

export function useCustomers(
  restaurantId: string | undefined,
  q: string,
  page = 1,
  pageSize = 10,
  filters: CustomerFilters = {},
) {
  return useQuery({
    queryKey: customersKey(restaurantId, q, page, pageSize, filters),
    queryFn: () =>
      customerApi
        .search(restaurantId!, { q: q || undefined, page, pageSize, ...filters })
        .then((res) => res.data),
    enabled: !!restaurantId,
  })
}

export function useCustomerProfile(restaurantId: string | undefined, customerId: string | undefined) {
  return useQuery({
    queryKey: customerProfileKey(restaurantId, customerId),
    queryFn: () => customerApi.getProfile(restaurantId!, customerId!).then((res) => res.data),
    enabled: !!restaurantId && !!customerId,
  })
}

export function useCustomerOrders(restaurantId: string | undefined, customerId: string | undefined, page = 1) {
  return useQuery({
    queryKey: customerOrdersKey(restaurantId, customerId, page),
    queryFn: () =>
      customerApi.listOrders(restaurantId!, customerId!, { page, pageSize: 10 }).then((res) => res.data),
    enabled: !!restaurantId && !!customerId,
  })
}

export function useCustomerFeedback(restaurantId: string | undefined, customerId: string | undefined) {
  return useQuery({
    queryKey: customerFeedbackKey(restaurantId, customerId),
    queryFn: () => customerApi.listFeedback(restaurantId!, customerId!).then((res) => res.data.feedback),
    enabled: !!restaurantId && !!customerId,
  })
}

export function useCreateCustomer(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCustomerInput) => customerApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customers', restaurantId] }),
  })
}

export function useUpdateCustomer(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ customerId, payload }: { customerId: string; payload: UpdateCustomerInput }) =>
      customerApi.update(restaurantId!, customerId, payload),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customers', restaurantId] })
      queryClient.invalidateQueries({ queryKey: customerProfileKey(restaurantId, variables.customerId) })
    },
  })
}

export function useCreateCustomerFeedback(restaurantId: string | undefined, customerId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateFeedbackInput) => customerApi.createFeedback(restaurantId!, customerId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerFeedbackKey(restaurantId, customerId) }),
  })
}

/**
 * Every feedback row for the restaurant, including the anonymous rows the
 * public QR-ordering flow's default no-OTP path produces (no customerId) -
 * see customerService.listAllRestaurantFeedback on the server.
 */
export function useRestaurantFeedback(restaurantId: string | undefined) {
  return useQuery({
    queryKey: ['restaurant-feedback', restaurantId],
    queryFn: () => customerApi.listAllFeedback(restaurantId!).then((res) => res.data.feedback),
    enabled: !!restaurantId,
  })
}
