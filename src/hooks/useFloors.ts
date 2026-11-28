import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { floorApi, type FloorPayload } from '@/lib/api'

export function floorsKey(restaurantId: string | undefined) {
  return ['floors', restaurantId] as const
}

export function useFloors(restaurantId: string | undefined) {
  return useQuery({
    queryKey: floorsKey(restaurantId),
    queryFn: () => floorApi.list(restaurantId!).then((res) => res.data.floors),
    enabled: !!restaurantId,
  })
}

export function useCreateFloor(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: FloorPayload) => floorApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: floorsKey(restaurantId) }),
  })
}

export function useUpdateFloor(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ floorId, payload }: { floorId: string; payload: Partial<FloorPayload> }) =>
      floorApi.update(restaurantId!, floorId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: floorsKey(restaurantId) }),
  })
}

export function useDeleteFloor(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (floorId: string) => floorApi.remove(restaurantId!, floorId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: floorsKey(restaurantId) }),
  })
}
