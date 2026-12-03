import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateStaffPayload, UpdateStaffPayload } from '@/lib/api'
import { restaurantApi } from '@/lib/api'

export function staffKey(restaurantId: string | undefined) {
  return ['staff', restaurantId] as const
}

export function useStaffList(restaurantId: string | undefined) {
  return useQuery({
    queryKey: staffKey(restaurantId),
    queryFn: () => restaurantApi.getStaff(restaurantId!).then((res) => res.data.staff),
    enabled: !!restaurantId,
  })
}

export function useAddStaffMember(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateStaffPayload) => restaurantApi.addStaff(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKey(restaurantId) }),
  })
}

export function useUpdateStaffMember(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdateStaffPayload }) =>
      restaurantApi.updateStaff(restaurantId!, userId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKey(restaurantId) }),
  })
}
