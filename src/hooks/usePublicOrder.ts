import { useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { publicOrderApi, publicMenuApi } from '@/lib/api'
import { getPublicSocket } from '@/lib/socket'
import type { CreatePublicOrderInput } from '@/types/orders'

export function usePublicTableInfo(qrToken: string | undefined) {
  return useQuery({
    queryKey: ['public-table', qrToken],
    queryFn: () => publicOrderApi.getTableInfo(qrToken!).then((res) => res.data),
    enabled: !!qrToken,
    retry: false,
  })
}

export function usePublicMenu(slugOrId: string | undefined) {
  return useQuery({
    queryKey: ['public-menu', slugOrId],
    queryFn: () => publicMenuApi.getMenu(slugOrId!).then((res) => res.data),
    enabled: !!slugOrId,
  })
}

function guestTokenStorageKey(qrToken: string) {
  return `dineflow:guestToken:${qrToken}`
}

/**
 * If this table already has an active order in progress, the server rejects
 * a request that doesn't present the guestToken it handed back when that
 * session was opened - this is what stops a different device (someone else
 * scanning or photographing the same table's QR code) from ordering onto a
 * table that isn't theirs. Persisted in localStorage (survives closing the
 * tab, unlike sessionStorage) so the same device/customer can keep ordering
 * more rounds through their own meal. See server/src/services/publicOrderService.ts.
 */
export function usePlacePublicOrder(qrToken: string | undefined) {
  return useMutation({
    mutationFn: (payload: CreatePublicOrderInput) => {
      const storedGuestToken = qrToken ? localStorage.getItem(guestTokenStorageKey(qrToken)) : null
      return publicOrderApi
        .createOrder(qrToken!, { ...payload, guestToken: storedGuestToken ?? undefined })
        .then((res) => {
          if (qrToken && res.data.guestToken) {
            localStorage.setItem(guestTokenStorageKey(qrToken), res.data.guestToken)
          }
          return res.data.order
        })
    },
  })
}

/**
 * Live status for a single placed order: real-time via an anonymous
 * Socket.IO subscription scoped to just this order's own (unguessable) id -
 * see server/src/realtime/socket.ts's `order:subscribe` handler - with a
 * light polling fallback. Per the module spec, polling as a fallback is
 * acceptable specifically for this customer-facing status view (unlike the
 * staff Kitchen Display, which must be real-time only, no polling).
 */
export function usePublicOrderStatus(orderId: string | undefined) {
  const query = useQuery({
    queryKey: ['public-order', orderId],
    queryFn: () => publicOrderApi.getOrder(orderId!).then((res) => res.data.order),
    enabled: !!orderId,
    refetchInterval: 8000,
  })

  useEffect(() => {
    if (!orderId) return undefined
    const socket = getPublicSocket()
    socket.emit('order:subscribe', { orderId })

    const refetch = () => query.refetch()
    socket.on('order:statusChanged', refetch)
    socket.on('order:itemStatusChanged', refetch)

    return () => {
      socket.off('order:statusChanged', refetch)
      socket.off('order:itemStatusChanged', refetch)
    }
    // Only re-subscribe when the order id itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  return query
}
