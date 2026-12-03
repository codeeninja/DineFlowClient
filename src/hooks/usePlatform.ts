import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { platformApi } from '@/lib/api'
import type { CreateRestaurantInput } from '@/types/platform'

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
