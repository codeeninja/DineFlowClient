import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reservationApi, type ReservationPayload } from '@/lib/api'

export function reservationsKey(restaurantId: string | undefined, filters?: { date?: string; status?: string }) {
  return ['reservations', restaurantId, filters ?? {}] as const
}

export function useReservations(restaurantId: string | undefined, filters?: { date?: string; status?: string }) {
  return useQuery({
    queryKey: reservationsKey(restaurantId, filters),
    queryFn: () => reservationApi.list(restaurantId!, filters).then((res) => res.data.reservations),
    enabled: !!restaurantId,
  })
}

function invalidateReservations(queryClient: ReturnType<typeof useQueryClient>, restaurantId: string | undefined) {
  queryClient.invalidateQueries({ queryKey: ['reservations', restaurantId] })
  queryClient.invalidateQueries({ queryKey: ['tables', restaurantId] })
}

export function useCreateReservation(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ReservationPayload) => reservationApi.create(restaurantId!, payload),
    onSuccess: () => invalidateReservations(queryClient, restaurantId),
  })
}

export function useUpdateReservation(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      reservationId,
      payload,
    }: {
      reservationId: string
      payload: Partial<ReservationPayload & { status: string }>
    }) => reservationApi.update(restaurantId!, reservationId, payload),
    onSuccess: () => invalidateReservations(queryClient, restaurantId),
  })
}

export function useCancelReservation(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (reservationId: string) => reservationApi.cancel(restaurantId!, reservationId),
    onSuccess: () => invalidateReservations(queryClient, restaurantId),
  })
}

export function useSeatReservation(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ reservationId, tableId }: { reservationId: string; tableId?: string }) =>
      reservationApi.seat(restaurantId!, reservationId, tableId),
    onSuccess: () => invalidateReservations(queryClient, restaurantId),
  })
}
