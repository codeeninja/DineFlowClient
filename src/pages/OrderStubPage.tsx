import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, ShoppingBag, Trash2, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MenuItemExpandCard } from '@/components/public-order/MenuItemExpandCard'
import { CategoryNav } from '@/components/public-order/CategoryNav'
import { CartBar } from '@/components/public-order/CartBar'
import { StatusStepper } from '@/components/public-order/StatusStepper'
import GroupRosterBar from '@/components/public-order/GroupRosterBar'
import { VoiceOrderButton } from '@/components/public-order/VoiceOrderButton'
import { UpsellSuggestionCard } from '@/components/public-order/UpsellSuggestionCard'
import {
  clearStoredParticipant,
  readStoredParticipant,
  useQuickJoinOrStart,
  usePlacePublicOrder,
  usePublicMenu,
  useSessionOrders,
  usePublicTableInfo,
  useTableSessionLive,
} from '@/hooks/usePublicOrder'
import { useCartStore, cartItemCount, cartLineTotal, cartTotal } from '@/store/cartStore'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/orders'

type Step = 'menu' | 'review' | 'status'

const STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'Order placed' },
  { status: 'accepted', label: 'Accepted' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
  { status: 'served', label: 'Served' },
]

function hasOrderedStorageKey(qrToken: string) {
  return `dineflow:hasOrdered:${qrToken}`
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
  const [hasPlacedOrder, setHasPlacedOrder] = useState<boolean>(
    qrToken ? sessionStorage.getItem(hasOrderedStorageKey(qrToken)) === '1' : false,
  )
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())
  const queryClient = useQueryClient()

  const lines = useCartStore((s) => s.lines)
  const removeLine = useCartStore((s) => s.removeLine)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const clearCart = useCartStore((s) => s.clear)

  const { data: tableInfo, isLoading: tableLoading, isError: tableError } = usePublicTableInfo(qrToken)
  const { data: menu, isLoading: menuLoading } = usePublicMenu(tableInfo?.restaurant.id)
  const placeOrder = usePlacePublicOrder(qrToken)

  const stored = qrToken ? readStoredParticipant(qrToken) : null
  const myParticipant = tableInfo?.yourParticipant ?? null
  const participantToken = myParticipant ? stored?.participantToken : undefined
  const tableSessionId = myParticipant ? tableInfo?.activeSession?.tableSessionId : undefined

  const sessionOrders = useSessionOrders(qrToken, tableSessionId, participantToken)

  useTableSessionLive(tableSessionId, participantToken)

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
      sessionStorage.removeItem(hasOrderedStorageKey(qrToken))
      setHasPlacedOrder(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrToken, tableInfo])

  useEffect(() => {
    if (hasPlacedOrder) setStep('status')
  }, [hasPlacedOrder])

  const total = useMemo(() => cartTotal(lines), [lines])

  // --- Sticky header + category scroll-spy -------------------------------
  const categories = useMemo(() => menu?.categories ?? [], [menu?.categories])
  const [activeCategoryId, setActiveCategoryId] = useState<string | undefined>(undefined)
  const sectionRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const stickyRef = useRef<HTMLDivElement>(null)
  const [stickyHeight, setStickyHeight] = useState(0)

  useEffect(() => {
    if (!activeCategoryId && categories.length > 0) setActiveCategoryId(categories[0].id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.length])

  useEffect(() => {
    const el = stickyRef.current
    if (!el) return
    const update = () => setStickyHeight(el.getBoundingClientRect().height)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [step])

  useEffect(() => {
    if (step !== 'menu' || categories.length === 0 || stickyHeight === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length === 0) return
        visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        const id = visible[0].target.getAttribute('data-category-id')
        if (id) setActiveCategoryId(id)
      },
      { rootMargin: `-${Math.ceil(stickyHeight) + 4}px 0px -65% 0px`, threshold: 0 },
    )
    categories.forEach((category) => {
      const el = sectionRefs.current.get(category.id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [step, categories, stickyHeight])

  function handleSelectCategory(id: string) {
    setActiveCategoryId(id)
    const el = sectionRefs.current.get(id)
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY - stickyHeight - 8
    window.scrollTo({ top, behavior: 'smooth' })
  }

  if (!qrToken) return null

  if (tableLoading) {
    return (
      <PublicShell stickyRef={stickyRef}>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="mt-3 h-48 w-full" />
      </PublicShell>
    )
  }

  if (tableError || !tableInfo) {
    return (
      <PublicShell stickyRef={stickyRef}>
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
      <PublicShell stickyRef={stickyRef} restaurantName={tableInfo.restaurant.name}>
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
        <PublicShell stickyRef={stickyRef} restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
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
      <PublicShell stickyRef={stickyRef} restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
        <Skeleton className="h-24 w-full" />
      </PublicShell>
    )
  }

  if (step === 'status' && hasPlacedOrder) {
    const orders = sessionOrders.data?.orders ?? []
    // Newest first - the order the customer just placed is what they care
    // about seeing confirmed; every earlier order stays listed below it
    // instead of disappearing (the bug this view fixes).
    const ordersNewestFirst = [...orders].reverse()
    const activeOrders = orders.filter((o) => o.status !== 'cancelled')
    const runningTotal = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0)

    return (
      <PublicShell stickyRef={stickyRef} restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
        <div className="space-y-4">
          {tableSessionId && participantToken && (
            <GroupRosterBar
              qrToken={qrToken}
              participantToken={participantToken}
              groupCode={stored?.groupCode ?? ''}
              myParticipantId={myParticipant.id}
            />
          )}

          {sessionOrders.isLoading && orders.length === 0 ? (
            <Skeleton className="h-64 w-full" />
          ) : orders.length > 0 ? (
            <>
              {activeOrders.length > 1 && (
                <Card className="bg-secondary/40">
                  <CardContent className="flex items-center justify-between p-4">
                    <span className="text-sm font-medium text-muted-foreground">
                      Table total · {activeOrders.length} orders
                    </span>
                    <span className="text-lg font-bold">₹{runningTotal.toFixed(2)}</span>
                  </CardContent>
                </Card>
              )}

              {ordersNewestFirst.map((order) => (
                <Card key={order.id} className="overflow-hidden">
                  <CardHeader className="space-y-2 pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="font-mono text-lg">{order.orderNumber}</CardTitle>
                      <Badge variant={order.status === 'cancelled' ? 'destructive' : 'accent'} className="capitalize">
                        {order.status}
                      </Badge>
                    </div>
                    <CardDescription>
                      Table {tableInfo.table.tableNumber}
                      {order.participantName ? ` · Ordered by ${order.participantName}` : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {order.status === 'cancelled' ? (
                      <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                        This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : '.'}
                      </p>
                    ) : (
                      <div className="rounded-xl bg-secondary/40 p-3.5 pb-2">
                        <StatusStepper steps={STATUS_STEPS} currentStatus={order.status} />
                      </div>
                    )}

                    <div className="space-y-2 divide-y divide-border/60 border-t border-border/60 pt-3 text-sm">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between gap-2 pt-2 first:pt-0">
                          <span>
                            <span className="font-medium">{item.quantity}x</span> {item.itemNameSnapshot}
                            {item.variantNameSnapshot ? ` (${item.variantNameSnapshot})` : ''}
                          </span>
                          <span className="shrink-0 font-medium">₹{item.lineTotal.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 border-t border-border/60 pt-3 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span>₹{order.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Tax</span>
                        <span>₹{order.taxAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between pt-1 text-base font-bold text-foreground">
                        <span>Total</span>
                        <span>₹{order.totalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <Button
                variant="outline"
                className="h-11 w-full font-semibold"
                onClick={() => {
                  idempotencyKeyRef.current = crypto.randomUUID()
                  setStep('menu')
                }}
              >
                Add more items to this table's order
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Could not load your orders.</p>
          )}
        </div>
      </PublicShell>
    )
  }

  if (step === 'review') {
    return (
      <PublicShell stickyRef={stickyRef} restaurantName={tableInfo.restaurant.name} tableNumber={tableInfo.table.tableNumber}>
        <div className="space-y-4 pb-32">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Review your order</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Ordering as <span className="font-medium text-foreground">{myParticipant.name}</span>
            </p>
          </div>

          {lines.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
                <ShoppingBag className="h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">Your cart is empty.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {lines.map((line) => (
                <Card key={line.key}>
                  <CardContent className="flex items-start justify-between gap-3 p-3.5">
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug">{line.name}</p>
                      {line.variantName && <p className="text-xs text-muted-foreground">{line.variantName}</p>}
                      {line.addonNames.length > 0 && (
                        <p className="text-xs text-muted-foreground">+ {line.addonNames.join(', ')}</p>
                      )}
                      {line.specialInstructions && (
                        <p className="mt-0.5 text-xs italic text-muted-foreground">"{line.specialInstructions}"</p>
                      )}
                      <p className="mt-1.5 text-sm font-semibold">₹{cartLineTotal(line).toFixed(2)}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => removeLine(line.key)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-destructive"
                        aria-label={`Remove ${line.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <div className="flex h-9 items-center gap-2 rounded-lg border border-primary bg-primary/5 px-1.5 text-primary">
                        <button
                          type="button"
                          className="flex h-6 w-6 items-center justify-center rounded active:bg-primary/15"
                          onClick={() =>
                            line.quantity <= 1 ? removeLine(line.key) : updateQuantity(line.key, line.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-4 text-center text-sm font-semibold">{line.quantity}</span>
                        <button
                          type="button"
                          className="flex h-6 w-6 items-center justify-center rounded active:bg-primary/15"
                          onClick={() => updateQuantity(line.key, line.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {lines.length > 0 && (
            <UpsellSuggestionCard
              restaurantId={tableInfo.restaurant.id}
              cartItems={lines.map((l) => ({ name: l.name }))}
            />
          )}

          {lines.length > 0 && (
            <Card className="bg-secondary/40">
              <CardContent className="space-y-1 p-4">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Item total</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
                <p className="text-xs text-muted-foreground">Taxes calculated at checkout.</p>
                <div className="flex justify-between border-t border-border/60 pt-2 text-base font-bold">
                  <span>Est. total</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {placeOrder.isError && (
            <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              Something went wrong placing your order. Please try again.
            </p>
          )}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] backdrop-blur">
          <div className="mx-auto flex max-w-md gap-2.5">
            <Button variant="outline" className="h-12 flex-1 font-semibold" onClick={() => setStep('menu')}>
              Back to menu
            </Button>
            <Button
              className="h-12 flex-[2] font-semibold"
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
                    onSuccess: () => {
                      clearCart()
                      sessionStorage.setItem(hasOrderedStorageKey(qrToken), '1')
                      setHasPlacedOrder(true)
                      setStep('status')
                      if (tableSessionId) {
                        queryClient.invalidateQueries({ queryKey: ['public-group-orders', tableSessionId] })
                      }
                    },
                  },
                )
              }}
            >
              {placeOrder.isPending ? 'Placing order...' : `Place order · ₹${total.toFixed(2)}`}
            </Button>
          </div>
        </div>
      </PublicShell>
    )
  }

  // step === 'menu'
  return (
    <PublicShell
      stickyRef={stickyRef}
      restaurantName={tableInfo.restaurant.name}
      tableNumber={tableInfo.table.tableNumber}
      subHeader={
        !menuLoading && categories.length > 0 ? (
          <CategoryNav categories={categories} activeId={activeCategoryId} onSelect={handleSelectCategory} />
        ) : undefined
      }
    >
      <div className="space-y-4 pb-28">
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
          <div className="space-y-8">
            {categories.map((category, idx) => (
              <div
                key={category.id}
                ref={(el) => {
                  if (el) sectionRefs.current.set(category.id, el)
                  else sectionRefs.current.delete(category.id)
                }}
                data-category-id={category.id}
                className={cn('scroll-mt-28 space-y-3', idx > 0 && 'border-t border-border/60 pt-6')}
              >
                <div>
                  <h2 className="text-xl font-bold capitalize tracking-tight text-foreground">{category.name}</h2>
                  {category.description && (
                    <p className="mt-0.5 text-sm text-muted-foreground">{category.description}</p>
                  )}
                </div>
                <div className="space-y-3">
                  {category.items.map((item) => (
                    <MenuItemExpandCard key={item.id} item={item} />
                  ))}
                  {category.items.length === 0 && (
                    <p className="text-sm text-muted-foreground">Nothing available in this category right now.</p>
                  )}
                </div>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-sm text-muted-foreground">This restaurant hasn't published its menu yet.</p>
            )}
          </div>
        )}
      </div>

      <CartBar itemCount={cartItemCount(lines)} total={total} onView={() => setStep('review')} />
      <VoiceOrderButton restaurantId={tableInfo.restaurant.id} />
    </PublicShell>
  )
}

function PublicShell({
  children,
  restaurantName,
  tableNumber,
  subHeader,
  stickyRef,
}: {
  children: React.ReactNode
  restaurantName?: string
  tableNumber?: string
  subHeader?: React.ReactNode
  stickyRef?: React.RefObject<HTMLDivElement>
}) {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 2)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <div
        ref={stickyRef}
        className={cn(
          'sticky top-0 z-30 border-b bg-background/95 backdrop-blur transition-shadow',
          isScrolled ? 'border-border shadow-[0_2px_10px_rgba(0,0,0,0.05)]' : 'border-transparent',
        )}
      >
        <div className="mx-auto flex max-w-md items-center gap-3 p-4 pb-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-bold leading-tight">{restaurantName ?? 'DineFlow'}</p>
            {tableNumber && (
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-primary" /> Table {tableNumber}
              </p>
            )}
          </div>
        </div>
        {subHeader}
      </div>
      <div className="mx-auto max-w-md p-4">{children}</div>
    </div>
  )
}
