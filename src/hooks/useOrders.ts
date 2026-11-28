import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { orderApi } from '@/lib/api'
import { getStaffSocket } from '@/lib/socket'
import { useAuthStore } from '@/store/authStore'
import type { CreateOrderInput, ItemKitchenStatus, OrderStatus } from '@/types/orders'

export function ordersKey(restaurantId: string | undefined, status?: OrderStatus) {
  return ['orders', restaurantId, status ?? null] as const
}

export function useOrders(restaurantId: string | undefined, status?: OrderStatus) {
  return useQuery({
    queryKey: ordersKey(restaurantId, status),
    queryFn: () => orderApi.list(restaurantId!, status).then((res) => res.data.orders),
    enabled: !!restaurantId,
    // No refetchInterval here on purpose: the Kitchen Display System must be
    // real-time via Socket.IO (see useOrdersRealtime below), not polling.
    // Pages that don't mount useOrdersRealtime (e.g. a quick orders list)
    // still get a correct snapshot on mount/focus, just not live-ticking.
  })
}

export function useCreateOrder(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateOrderInput) => orderApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] }),
  })
}

export function useUpdateOrderStatus(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, status, cancelReason }: { orderId: string; status: OrderStatus; cancelReason?: string }) =>
      orderApi.updateStatus(restaurantId!, orderId, status, cancelReason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] }),
  })
}

export function useUpdateItemKitchenStatus(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderId,
      itemId,
      kitchenStatus,
    }: {
      orderId: string
      itemId: string
      kitchenStatus: ItemKitchenStatus
    }) => orderApi.updateItemKitchenStatus(restaurantId!, orderId, itemId, kitchenStatus),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] }),
  })
}

/**
 * Keeps the orders list(s) for this restaurant live via Socket.IO, instead
 * of polling: joins the restaurant's room (server-side auth/room logic in
 * server/src/realtime/socket.ts) and re-fetches on every
 * `order:created` / `order:statusChanged` / `order:itemStatusChanged` event.
 * This is what makes the Kitchen Display System real-time - mount this once
 * near the top of a page that needs live order data (KitchenPage, OrdersPage).
 */
export function useOrdersRealtime(restaurantId: string | undefined): void {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((state) => state.accessToken)

  useEffect(() => {
    if (!restaurantId || !accessToken) return undefined

    const socket = getStaffSocket(restaurantId, accessToken)
    const refetch = () => queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] })

    socket.on('order:created', refetch)
    socket.on('order:statusChanged', refetch)
    socket.on('order:itemStatusChanged', refetch)

    return () => {
      socket.off('order:created', refetch)
      socket.off('order:statusChanged', refetch)
      socket.off('order:itemStatusChanged', refetch)
    }
  }, [restaurantId, accessToken, queryClient])
}
