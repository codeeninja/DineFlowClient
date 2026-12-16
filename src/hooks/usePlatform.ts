import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { platformApi } from '@/lib/api'
import type {
  CreateOrganizationInput,
  CreateRestaurantInput,
  UpdateModuleLicenseInput,
  UpdateOrganizationInput,
} from '@/types/platform'

export const platformRestaurantsKey = ['platform', 'restaurants'] as const

export function usePlatformRestaurants() {
  return useQuery({
    queryKey: platformRestaurantsKey,
    queryFn: () => platformApi.listRestaurants().then((res) => res.data.restaurants),
  })
}

export function useCreateRestaurant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateRestaurantInput) => platformApi.createRestaurant(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformRestaurantsKey }),
  })
}

export function useUpdateRestaurantStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      platformApi.updateRestaurantStatus(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformRestaurantsKey }),
  })
}

// ---------------------------------------------------------------------------
// Per-restaurant module licensing (feature toggles)
// ---------------------------------------------------------------------------

export function moduleLicensesKey(restaurantId: string | undefined) {
  return ['platform', 'module-licenses', restaurantId] as const
}

export function useModuleLicenses(restaurantId: string | undefined) {
  return useQuery({
    queryKey: moduleLicensesKey(restaurantId),
    queryFn: () => platformApi.listModuleLicenses(restaurantId!).then((res) => res.data.modules),
    enabled: !!restaurantId,
  })
}

export function useUpdateModuleLicenses(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (updates: UpdateModuleLicenseInput[]) => platformApi.updateModuleLicenses(restaurantId!, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: moduleLicensesKey(restaurantId) }),
  })
}

// ---------------------------------------------------------------------------
// Organizations (the company/brand that can own one or more restaurants)
// ---------------------------------------------------------------------------

export const platformOrganizationsKey = ['platform', 'organizations'] as const

export function organizationKey(id: string | undefined) {
  return ['platform', 'organizations', id] as const
}

export function usePlatformOrganizations() {
  return useQuery({
    queryKey: platformOrganizationsKey,
    queryFn: () => platformApi.listOrganizations().then((res) => res.data.organizations),
  })
}

export function usePlatformOrganization(id: string | undefined) {
  return useQuery({
    queryKey: organizationKey(id),
    queryFn: () => platformApi.getOrganization(id!).then((res) => res.data.organization),
    enabled: !!id,
  })
}

export function useCreateOrganization() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateOrganizationInput) => platformApi.createOrganization(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformOrganizationsKey }),
  })
}

export function useUpdateOrganization(id: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateOrganizationInput) => platformApi.updateOrganization(id!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformOrganizationsKey })
      queryClient.invalidateQueries({ queryKey: organizationKey(id) })
    },
  })
}
