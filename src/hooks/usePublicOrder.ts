import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { publicOrderApi, publicMenuApi, groupOrderApi, type SuggestAddonCartItem } from '@/lib/api'
import { getPublicSocket } from '@/lib/socket'
import type {
  CreateGroupInput,
  CreatePublicOrderInput,
  GroupParticipant,
  JoinGroupInput,
  SubmitOrderFeedbackInput,
  VerifyOtpInput,
} from '@/types/orders'

// ---------------------------------------------------------------------------
// Per-device participant storage (replaces the old single per-session
// `guestToken`): keyed by qrToken, holding the CURRENT session's id alongside
// the token - so if the table's session closes and a new one opens, the
// stored entry simply stops matching (`tableSessionId` won't equal the new
// session's id) and the device naturally falls back to the create/join UI
// instead of silently reusing a stale token. See
// server/src/services/groupOrderService.ts for the backend side.
// ---------------------------------------------------------------------------

export interface StoredParticipant extends GroupParticipant {
  tableSessionId: string
  participantToken: string
  groupCode: string
}

function participantStorageKey(qrToken: string): string {
  return `dineflow:participant:${qrToken}`
}

export function readStoredParticipant(qrToken: string): StoredParticipant | null {
  try {
    const raw = localStorage.getItem(participantStorageKey(qrToken))
    if (!raw) return null
    return JSON.parse(raw) as StoredParticipant
  } catch {
    return null
  }
}

export function writeStoredParticipant(qrToken: string, value: StoredParticipant): void {
  try {
    localStorage.setItem(participantStorageKey(qrToken), JSON.stringify(value))
  } catch {
    // Best-effort only (private browsing / storage disabled) - the device
    // just won't resume automatically next visit, it'll show create/join UI.
  }
}

export function clearStoredParticipant(qrToken: string): void {
  try {
    localStorage.removeItem(participantStorageKey(qrToken))
  } catch {
    // ignore
  }
}

export function usePublicTableInfo(qrToken: string | undefined) {
  const stored = qrToken ? readStoredParticipant(qrToken) : null
  return useQuery({
    queryKey: ['public-table', qrToken, stored?.participantToken],
    queryFn: () => publicOrderApi.getTableInfo(qrToken!, stored?.participantToken).then((res) => res.data),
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

// ---------------------------------------------------------------------------
// Quick order: the DEFAULT path - scan and order instantly, no name/phone/
// OTP. "Invite & Create Group" below is an OPTIONAL upgrade, not a gate.
// ---------------------------------------------------------------------------

export function useQuickJoinOrStart(qrToken: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name?: string) => groupOrderApi.quickJoinOrStart(qrToken!, name).then((res) => res.data),
    onSuccess: (data) => {
      if (!qrToken) return
      writeStoredParticipant(qrToken, {
        tableSessionId: data.tableSessionId,
        participantToken: data.participantToken,
        groupCode: data.groupCode,
        ...data.participant,
      })
      queryClient.invalidateQueries({ queryKey: ['public-table', qrToken] })
    },
  })
}

// ---------------------------------------------------------------------------
// Group creation / joining (OTP-verified "Invite & Create Group" / "Join a
// Group Order" flow) - an OPTIONAL upgrade reachable from within the
// ordering screen (e.g. "Invite others to this table"), for a party that
// wants to formally add other phones under verified names.
// ---------------------------------------------------------------------------

export function useStartCreateGroup(qrToken: string | undefined) {
  return useMutation({
    mutationFn: (input: CreateGroupInput) => groupOrderApi.startCreateGroup(qrToken!, input).then((res) => res.data),
  })
}

export function useVerifyCreateGroup(qrToken: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: VerifyOtpInput) => groupOrderApi.verifyCreateGroup(qrToken!, input).then((res) => res.data),
    onSuccess: (data) => {
      if (!qrToken) return
      writeStoredParticipant(qrToken, {
        tableSessionId: data.tableSessionId,
        participantToken: data.participantToken,
        groupCode: data.groupCode,
        ...data.participant,
      })
      queryClient.invalidateQueries({ queryKey: ['public-table', qrToken] })
    },
  })
}

export function useStartJoinGroup(qrToken: string | undefined) {
  return useMutation({
    mutationFn: (input: JoinGroupInput) => groupOrderApi.startJoinGroup(qrToken!, input).then((res) => res.data),
  })
}

export function useVerifyJoinGroup(qrToken: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: VerifyOtpInput) => groupOrderApi.verifyJoinGroup(qrToken!, input).then((res) => res.data),
    onSuccess: (data) => {
      if (!qrToken) return
      writeStoredParticipant(qrToken, {
        tableSessionId: data.tableSessionId,
        participantToken: data.participantToken,
        groupCode: data.groupCode,
        ...data.participant,
      })
      queryClient.invalidateQueries({ queryKey: ['public-table', qrToken] })
    },
  })
}

/**
 * Live "X people at this table" roster (names only, never phone numbers) -
 * refetched on-demand and whenever `session:participantJoined` fires over
 * the socket (see `useTableSessionLive` below).
 */
export function useParticipantRoster(qrToken: string | undefined, participantToken: string | undefined) {
  return useQuery({
    queryKey: ['public-group-roster', qrToken, participantToken],
    queryFn: () => groupOrderApi.getParticipants(qrToken!, participantToken!).then((res) => res.data),
    enabled: !!qrToken && !!participantToken,
  })
}

/**
 * Every order placed so far at this table's session, oldest first - fixes a
 * real bug where placing a second order made the app forget about the first
 * one (it only ever tracked a single "most recently placed" order id). The
 * query key is `['public-group-orders', tableSessionId, ...]` so
 * `useTableSessionLive`'s existing `session:orderAdded` invalidation (which
 * only ever targeted the `tableSessionId` prefix) now actually has a query to
 * invalidate. `refetchInterval` is the same polling-fallback pattern already
 * used by `usePublicOrderStatus` for this customer-facing status view.
 */
export function useSessionOrders(
  qrToken: string | undefined,
  tableSessionId: string | undefined,
  participantToken: string | undefined,
) {
  return useQuery({
    queryKey: ['public-group-orders', tableSessionId, participantToken],
    queryFn: () => groupOrderApi.getSessionOrders(qrToken!, participantToken!).then((res) => res.data),
    enabled: !!qrToken && !!tableSessionId && !!participantToken,
    refetchInterval: 8000,
  })
}

/**
 * Joins this table session's shared real-time room (see
 * server/src/realtime/socket.ts's `session:subscribe`) and invalidates the
 * roster + table-info queries whenever another participant joins or any
 * participant adds an order - every device at the table sees the shared
 * cart/bill update live.
 */
export function useTableSessionLive(tableSessionId: string | undefined, participantToken: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!tableSessionId || !participantToken) return undefined
    const socket = getPublicSocket()
    socket.emit('session:subscribe', { tableSessionId, participantToken })

    const onParticipantJoined = () => {
      queryClient.invalidateQueries({ queryKey: ['public-group-roster'] })
      queryClient.invalidateQueries({ queryKey: ['public-table'] })
    }
    const onOrderAdded = () => {
      queryClient.invalidateQueries({ queryKey: ['public-group-orders', tableSessionId] })
    }

    socket.on('session:participantJoined', onParticipantJoined)
    socket.on('session:orderAdded', onOrderAdded)

    return () => {
      socket.off('session:participantJoined', onParticipantJoined)
      socket.off('session:orderAdded', onOrderAdded)
    }
  }, [tableSessionId, participantToken, queryClient])
}

/**
 * AI upsell suggestion for the cart/review step - refetches whenever the
 * cart's composition changes (key is just the sorted item names, not the
 * whole cart object, to avoid refetching on every quantity/addon tweak).
 * Nice-to-have: any failure already degrades server-side to
 * `{ item: null, reason: null }`, and `retry: false` keeps a slow/failed call
 * from blocking or retrying against something the customer doesn't need.
 */
export function useSuggestAddon(restaurantId: string | undefined, cartItems: SuggestAddonCartItem[]) {
  const key = cartItems
    .map((c) => c.name)
    .sort()
    .join('|')
  return useQuery({
    queryKey: ['public-addon-suggestion', restaurantId, key],
    queryFn: () => publicMenuApi.suggestAddon(restaurantId!, cartItems).then((res) => res.data),
    enabled: !!restaurantId && cartItems.length > 0,
    retry: false,
    staleTime: 60_000,
  })
}

/**
 * Places an order on behalf of the verified participant identified by
 * `participantToken` - required (not optional) since the server now
 * attributes every dine-in order to a real, OTP-verified person instead of a
 * single per-session device token. See publicOrderService.ts.
 */
export function usePlacePublicOrder(qrToken: string | undefined) {
  return useMutation({
    mutationFn: (payload: CreatePublicOrderInput) =>
      publicOrderApi.createOrder(qrToken!, payload).then((res) => res.data.order),
  })
}

/**
 * Post-serve rating + optional comment for a single order. No participantToken
 * needed - same bare-orderId-as-bearer-token precedent as the rest of this
 * file's single-order calls. Idempotent server-side, so a double-submit from
 * a slow network just returns the same feedback row.
 */
export function useSubmitOrderFeedback() {
  return useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: SubmitOrderFeedbackInput }) =>
      publicOrderApi.submitFeedback(orderId, payload).then((res) => res.data.feedback),
  })
}

/**
 * Grace-window removal of one line item from a still-`pending` order (see
 * orderService.ts's `removeOrderItemPublic`) - if the server cancelled the
 * whole order instead (this was the last remaining item), the resolved value
 * says so via `cancelled: true`. Invalidates the session-orders list so the
 * UI updates immediately instead of waiting for the 8s poll.
 */
export function useRemoveOrderItem(tableSessionId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, itemId }: { orderId: string; itemId: string }) =>
      publicOrderApi.removeOrderItem(orderId, itemId).then((res) => res.data),
    onSuccess: () => {
      if (tableSessionId) {
        queryClient.invalidateQueries({ queryKey: ['public-group-orders', tableSessionId] })
      }
    },
  })
}

/**
 * Grace-window cancel of a whole still-`pending` order (see
 * orderService.ts's `cancelOrderPublic`). Same invalidation discipline as
 * `useRemoveOrderItem` above.
 */
export function useCancelOrder(tableSessionId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (orderId: string) => publicOrderApi.cancelOrder(orderId).then((res) => res.data.order),
    onSuccess: () => {
      if (tableSessionId) {
        queryClient.invalidateQueries({ queryKey: ['public-group-orders', tableSessionId] })
      }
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
