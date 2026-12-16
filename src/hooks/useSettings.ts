import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  settingsApi,
  branchApi,
  loyaltySettingsApi,
  type UpdateRestaurantProfilePayload,
  type UpdatePaymentMethodPayload,
  type CreateBranchPayload,
  type UpdateBranchPayload,
  type UpdateLoyaltySettingsPayload,
} from '@/lib/api'

// ---------------------------------------------------------------------------
// Restaurant profile
// ---------------------------------------------------------------------------

export function profileKey(restaurantId: string | undefined) {
  return ['settings-profile', restaurantId] as const
}

export function useRestaurantProfile(restaurantId: string | undefined) {
  return useQuery({
    queryKey: profileKey(restaurantId),
    queryFn: () => settingsApi.getProfile(restaurantId!).then((res) => res.data.restaurant),
    enabled: !!restaurantId,
  })
}

export function useUpdateRestaurantProfile(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateRestaurantProfilePayload) => settingsApi.updateProfile(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKey(restaurantId) }),
  })
}

// ---------------------------------------------------------------------------
// Payment methods
// ---------------------------------------------------------------------------

export function paymentMethodsKey(restaurantId: string | undefined) {
  return ['settings-payment-methods', restaurantId] as const
}

export function usePaymentMethods(restaurantId: string | undefined) {
  return useQuery({
    queryKey: paymentMethodsKey(restaurantId),
    queryFn: () => settingsApi.listPaymentMethods(restaurantId!).then((res) => res.data.paymentMethods),
    enabled: !!restaurantId,
  })
}

export function useUpdatePaymentMethod(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ paymentMethodId, payload }: { paymentMethodId: string; payload: UpdatePaymentMethodPayload }) =>
      settingsApi.updatePaymentMethod(restaurantId!, paymentMethodId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: paymentMethodsKey(restaurantId) }),
  })
}

// ---------------------------------------------------------------------------
// Branches
// ---------------------------------------------------------------------------

export function branchesKey(restaurantId: string | undefined) {
  return ['branches', restaurantId] as const
}

export function useBranches(restaurantId: string | undefined) {
  return useQuery({
    queryKey: branchesKey(restaurantId),
    queryFn: () => branchApi.list(restaurantId!).then((res) => res.data.branches),
    enabled: !!restaurantId,
  })
}

export function useCreateBranch(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateBranchPayload) => branchApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: branchesKey(restaurantId) }),
  })
}

export function useUpdateBranch(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ branchId, payload }: { branchId: string; payload: UpdateBranchPayload }) =>
      branchApi.update(restaurantId!, branchId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: branchesKey(restaurantId) }),
  })
}

export function useDeleteBranch(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (branchId: string) => branchApi.remove(restaurantId!, branchId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: branchesKey(restaurantId) }),
  })
}

// ---------------------------------------------------------------------------
// Loyalty settings
// ---------------------------------------------------------------------------

export function loyaltySettingsKey(restaurantId: string | undefined) {
  return ['loyalty-settings', restaurantId] as const
}

export function useLoyaltySettings(restaurantId: string | undefined) {
  return useQuery({
    queryKey: loyaltySettingsKey(restaurantId),
    queryFn: () => loyaltySettingsApi.get(restaurantId!).then((res) => res.data.loyaltySettings),
    enabled: !!restaurantId,
  })
}

export function useUpdateLoyaltySettings(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateLoyaltySettingsPayload) => loyaltySettingsApi.update(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: loyaltySettingsKey(restaurantId) }),
  })
}
