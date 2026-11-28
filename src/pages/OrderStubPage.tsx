import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Clock, QrCode, ShoppingCart, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MenuItemExpandCard } from '@/components/public-order/MenuItemExpandCard'
import GroupRosterBar from '@/components/public-order/GroupRosterBar'
import {
  clearStoredParticipant,
  readStoredParticipant,
  useQuickJoinOrStart,
  usePlacePublicOrder,
  usePublicMenu,
  usePublicOrderStatus,
  usePublicTableInfo,
  useTableSessionLive,
} from '@/hooks/usePublicOrder'
import { useCartStore, cartItemCount, cartLineTotal, cartTotal } from '@/store/cartStore'
import type { OrderStatus } from '@/types/orders'

type Step = 'menu' | 'review' | 'status'

const STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'Order placed' },
  { status: 'accepted', label: 'Accepted by kitchen' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
  { status: 'served', label: 'Served' },
]

function orderIdStorageKey(qrToken: string) {
  return `dineflow:order:${qrToken}`
}

/**
 * The full customer-facing QR-ordering flow (`/order/:qrToken`), fully
 * public/unauthenticated: resolve the table -> verify this device as a
 * group-order participant (OTP "Invite & Create Group" / "Join a Group
 * Order" flow, see GroupEntryFlow) -> browse the public menu -> build a cart
 * -> review + place the order (attributed to this participant) -> watch its
 * status live, alongside every other participant at the table. See
 * server/src/services/{publicOrderService,groupOrderService}.ts for the
 * backend side of this.
 */
export default function OrderStubPage() {
  const { qrToken } = useParams<{ qrToken: string }>()
  const [step, setStep] = useState<Step>('menu')
  const [placedOrderId, setPlacedOrderId] = useState<string | undefined>(
    qrToken ? sessionStorage.getItem(orderIdStorageKey(qrToken)) ?? undefined : undefined,
  )
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())

  const lines = useCartStore((s) => s.lines)
  const removeLine = useCartStore((s) => s.removeLine)
  const clearCart = useCartStore((s) => s.clear)

  const { data: tableInfo, isLoading: tableLoading, isError: tableError } = usePublicTableInfo(qrToken)
  const { data: menu, isLoading: menuLoading } = usePublicMenu(tableInfo?.restaurant.id)
  const placeOrder = usePlacePublicOrder(qrToken)
  const orderStatus = usePublicOrderStatus(placedOrderId)

  const stored = qrToken ? readStoredParticipant(qrToken) : null
  const myParticipant = tableInfo?.yourParticipant ?? null
  const participantToken = myParticipant ? stored?.participantToken : undefined

  useTableSessionLive(myParticipant ? tableInfo?.activeSession?.tableSessionId : undefined, participantToken)

  // Default, frictionless path: as soon as the table resolves and this
  // device isn't already a verified participant, join/open the session
  // instantly - no name/phone/OTP needed. A friend at the same table orders
  // the same way, just by scanning the same QR code on their own phone.
  const quickJoin = useQuickJoinOrStart(qrToken)
  useEffect(() => {
    if (tableInfo && !myParticipant && tableInfo.table.status !== 'out_of_service') {
      quickJoin.mutate(undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableInfo, myParticipant])

  useEffect(() => {
    // The device's stored token no longer matches anything on the table's
    // CURRENT session (it closed and a new one opened, or it was never
    // valid) - drop it so the next render falls through to the create/join
    // UI instead of silently retrying a dead token forever.
    if (qrToken && stored && tableInfo && !tableInfo.yourParticipant) {
      clearStoredParticipant(qrToken)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrToken, tableInfo])

  useEffect(() => {
    if (placedOrderId) setStep('status')
  }, [placedOrderId])

  const total = useMemo(() => cartTotal(lines), [lines])

  if (!qrToken) return null

  if (tableLoading) {
    return (
      <PublicShell>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="mt-3 h-48 w-full" />
      </PublicShell>
    )
  }

  if (tableError || !tableInfo) {
    return (
      <PublicShell>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Table not found</CardTitle>
            <CardDescription>This QR code doesn't match any table. Please ask staff for help.</CardDescription>
          </CardHeader>
        </Card>
      </PublicShell>
    )
  }

  if (tableInfo.table.status === 'out_of_service') {
    return (
      <PublicShell restaurantName={tableInfo.restaurant.name}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Table unavailable</CardTitle>
            <CardDescription>
              Table {tableInfo.table.tableNumber} is currently out of service. Please ask staff for help.
            </CardDescription>
          </CardHeader>
        </Card>
      </PublicShell>
    )
  }

  // This device isn't seated at the table yet. By default this resolves
  // itself instantly via quickJoin above with no UI at all - the only time
  // we actually show a screen here is if that failed for some reason (rare -
  // e.g. a race the backend rejected) and needs a manual retry.
  if (!myParticipant) {
    if (quickJoin.isError) {
      return (
        <PublicShell restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Couldn't start your order</CardTitle>
              <CardDescription>Something went wrong. Please try again.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => quickJoin.mutate(undefined)}>Try again</Button>
            </CardContent>
          </Card>
        </PublicShell>
      )
    }

    return (
      <PublicShell restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
        <Skeleton className="h-24 w-full" />
      </PublicShell>
    )
  }

  const tableSessionId = tableInfo.activeSession?.tableSessionId

  if (step === 'status' && placedOrderId) {
    const order = orderStatus.data
    return (
      <PublicShell restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
        <div className="space-y-4">
          {tableSessionId && participantToken && (
            <GroupRosterBar
              qrToken={qrToken}
              participantToken={participantToken}
              groupCode={stored?.groupCode ?? ''}
              myParticipantId={myParticipant.id}
            />
          )}

          {orderStatus.isLoading && !order ? (
            <Skeleton className="h-64 w-full" />
          ) : order ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-mono text-lg">{order.orderNumber}</CardTitle>
                    <Badge variant={order.status === 'cancelled' ? 'destructive' : 'accent'}>{order.status}</Badge>
                  </div>
                  <CardDescription>
                    Table {tableInfo.table.tableNumber}
                    {order.participantName ? ` · Ordered by ${order.participantName}` : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {order.status === 'cancelled' ? (
                    <p className="text-sm text-destructive">
                      This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : '.'}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {STATUS_STEPS.map((s, i) => {
                        const currentIndex = STATUS_STEPS.findIndex((x) => x.status === order.status)
                        const reached = currentIndex >= 0 && i <= currentIndex
                        return (
                          <Badge key={s.status} variant={reached ? 'default' : 'outline'} className="gap-1">
                            {reached && <CheckCircle2 className="h-3 w-3" />}
                            {s.label}
                          </Badge>
                        )
                      })}
                    </div>
                  )}

                  <div className="space-y-1.5 border-t border-border/60 pt-3 text-sm">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>
                          {item.quantity}x {item.itemNameSnapshot}
                          {item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ''}
                        </span>
                        <span>₹{item.lineTotal.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between border-t border-border/60 pt-2 text-sm">
                    <span>Subtotal</span>
                    <span>₹{order.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax</span>
                    <span>₹{order.taxAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold">
                    <span>Total</span>
                    <span>₹{order.totalAmount.toFixed(2)}</span>
                  </div>
                </CardContent>
              </Card>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  idempotencyKeyRef.current = crypto.randomUUID()
                  setStep('menu')
                }}
              >
                Add more items to this table's order
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Could not load this order.</p>
          )}
        </div>
      </PublicShell>
    )
  }

  if (step === 'review') {
    return (
      <PublicShell restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Review your order</h2>
          <p className="text-sm text-muted-foreground">
            Ordering as <span className="font-medium text-foreground">{myParticipant.name}</span>
          </p>
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">Your cart is empty.</p>
          ) : (
            <div className="space-y-2">
              {lines.map((line) => (
                <Card key={line.key}>
                  <CardContent className="flex items-start justify-between gap-2 p-3">
                    <div>
                      <p className="font-medium">
                        {line.quantity}x {line.name}
                      </p>
                      {line.variantName && <p className="text-xs text-muted-foreground">{line.variantName}</p>}
                      {line.addonNames.length > 0 && (
                        <p className="text-xs text-muted-foreground">+ {line.addonNames.join(', ')}</p>
                      )}
                      {line.specialInstructions && (
                        <p className="text-xs italic text-muted-foreground">"{line.specialInstructions}"</p>
                      )}
                      <p className="mt-1 text-sm font-semibold">₹{cartLineTotal(line).toFixed(2)}</p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => removeLine(line.key)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="flex justify-between text-base font-semibold">
            <span>Est. total</span>
            <span>₹{total.toFixed(2)} (tax calculated at checkout)</span>
          </div>

          {placeOrder.isError && (
            <p className="text-sm text-destructive">Something went wrong placing your order. Please try again.</p>
          )}

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setStep('menu')}>
              Back to menu
            </Button>
            <Button
              className="flex-1"
              disabled={lines.length === 0 || placeOrder.isPending || !participantToken}
              onClick={() => {
                if (!participantToken) return
                placeOrder.mutate(
                  {
                    participantToken,
                    items: lines.map((l) => ({
                      menuItemId: l.menuItemId,
                      variantId: l.variantId,
                      quantity: l.quantity,
                      specialInstructions: l.specialInstructions || undefined,
                      addons: l.addonIds.map((addonId) => ({ addonId })),
                    })),
                    idempotencyKey: idempotencyKeyRef.current,
                  },
                  {
                    onSuccess: (order) => {
                      clearCart()
                      sessionStorage.setItem(orderIdStorageKey(qrToken), order.id)
                      setPlacedOrderId(order.id)
                    },
                  },
                )
              }}
            >
              {placeOrder.isPending ? 'Placing order...' : 'Place order'}
            </Button>
          </div>
        </div>
      </PublicShell>
    )
  }

  // step === 'menu'
  return (
    <PublicShell restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
      <div className="space-y-4 pb-24">
        {tableSessionId && participantToken && (
          <GroupRosterBar
            qrToken={qrToken}
            participantToken={participantToken}
            groupCode={stored?.groupCode ?? ''}
            myParticipantId={myParticipant.id}
          />
        )}

        {menuLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <div className="space-y-6">
            {(menu?.categories ?? []).map((category) => (
              <div key={category.id} className="space-y-2">
                <h2 className="text-lg font-semibold">{category.name}</h2>
                {category.description && <p className="text-sm text-muted-foreground">{category.description}</p>}
                <div className="space-y-2">
                  {category.items.map((item) => (
                    <MenuItemExpandCard key={item.id} item={item} />
                  ))}
                  {category.items.length === 0 && (
                    <p className="text-sm text-muted-foreground">Nothing available in this category right now.</p>
                  )}
                </div>
              </div>
            ))}
            {(menu?.categories ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">This restaurant hasn't published its menu yet.</p>
            )}
          </div>
        )}
      </div>

      {lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background p-4 shadow-lg">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-semibold">{cartItemCount(lines)} item(s)</p>
              <p className="text-muted-foreground">₹{total.toFixed(2)}</p>
            </div>
            <Button onClick={() => setStep('review')}>
              <ShoppingCart className="h-4 w-4" /> View cart
            </Button>
          </div>
        </div>
      )}
    </PublicShell>
  )
}

function PublicShell({
  children,
  restaurantName,
  tableNumber,
}: {
  children: React.ReactNode
  restaurantName?: string
  tableNumber?: string
}) {
  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-30 border-b border-border bg-background/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold leading-tight">{restaurantName ?? 'DineFlow'}</p>
            {tableNumber && (
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" /> Table {tableNumber}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-md p-4">{children}</div>
    </div>
  )
}
