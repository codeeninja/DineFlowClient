import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { billingApi } from '@/lib/api'
import { getStaffSocket } from '@/lib/socket'
import { useAuthStore } from '@/store/authStore'
import type { GenerateInvoiceInput, RecordPaymentInput, RefundPaymentInput } from '@/types/billing'

export function invoiceKey(restaurantId: string | undefined, orderId: string | undefined) {
  return ['billing', 'invoice', restaurantId, orderId] as const
}

export function paymentsKey(restaurantId: string | undefined, orderId?: string) {
  return ['billing', 'payments', restaurantId, orderId ?? null] as const
}

/** Fetches the invoice for an order, if one has been generated - 404s (no
 * invoice yet) are treated as "no data" rather than a query error, so the UI
 * can show a "Generate bill" action instead of an error state. */
export function useInvoice(restaurantId: string | undefined, orderId: string | undefined) {
  return useQuery({
    queryKey: invoiceKey(restaurantId, orderId),
    queryFn: async () => {
      try {
        const res = await billingApi.getInvoice(restaurantId!, orderId!)
        return res.data.invoice
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response?.status
        if (status === 404) return null
        throw err
      }
    },
    enabled: !!restaurantId && !!orderId,
  })
}

export function useGenerateInvoice(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload?: GenerateInvoiceInput }) =>
      billingApi.generateInvoice(restaurantId!, orderId, payload),
    onSuccess: (_res, { orderId }) => {
      queryClient.invalidateQueries({ queryKey: invoiceKey(restaurantId, orderId) })
      queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] })
    },
  })
}

export function usePayments(restaurantId: string | undefined, orderId?: string) {
  return useQuery({
    queryKey: paymentsKey(restaurantId, orderId),
    queryFn: () => billingApi.listPayments(restaurantId!, orderId).then((res) => res.data.payments),
    enabled: !!restaurantId,
  })
}

export function useRecordPayment(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: RecordPaymentInput) => billingApi.recordPayment(restaurantId!, payload),
    onSuccess: (_res, payload) => {
      queryClient.invalidateQueries({ queryKey: paymentsKey(restaurantId, payload.orderId) })
      queryClient.invalidateQueries({ queryKey: paymentsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] })
    },
  })
}

export function useRefundPayment(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ paymentId, payload }: { paymentId: string; payload: RefundPaymentInput }) =>
      billingApi.refundPayment(restaurantId!, paymentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] })
    },
  })
}

/** Keeps billing views live via Socket.IO (same reuse-the-existing-pattern
 * discipline as useOrders.ts's `useOrdersRealtime`) - re-fetches orders and
 * payments on `billing:invoiceGenerated` / `billing:paymentRecorded` /
 * `billing:refundProcessed`. */
export function useBillingRealtime(restaurantId: string | undefined): void {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((state) => state.accessToken)

  useEffect(() => {
    if (!restaurantId || !accessToken) return undefined

    const socket = getStaffSocket(restaurantId, accessToken)
    const refetch = () => {
      queryClient.invalidateQueries({ queryKey: ['orders', restaurantId] })
      queryClient.invalidateQueries({ queryKey: ['billing', 'payments', restaurantId] })
      queryClient.invalidateQueries({ queryKey: ['billing', 'invoice', restaurantId] })
    }

    socket.on('billing:invoiceGenerated', refetch)
    socket.on('billing:paymentRecorded', refetch)
    socket.on('billing:refundProcessed', refetch)

    return () => {
      socket.off('billing:invoiceGenerated', refetch)
      socket.off('billing:paymentRecorded', refetch)
      socket.off('billing:refundProcessed', refetch)
    }
  }, [restaurantId, accessToken, queryClient])
}
