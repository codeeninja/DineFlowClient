import { useMemo, useState } from 'react'
import { Receipt, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BillingDialog } from '@/components/billing/BillingDialog'
import { useBillingRealtime } from '@/hooks/useBilling'
import { useCanViewBilling } from '@/hooks/useBillingPermissions'
import { useOrders } from '@/hooks/useOrders'
import { useCurrentRestaurant } from '@/store/authStore'
import type { Order, OrderStatus } from '@/types/orders'

const STATUS_BADGE: Record<OrderStatus, 'secondary' | 'accent' | 'default' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  accepted: 'accent',
  preparing: 'accent',
  ready: 'default',
  served: 'outline',
  completed: 'outline',
  cancelled: 'destructive',
}

const PAYMENT_BADGE: Record<Order['paymentStatus'], 'secondary' | 'default' | 'destructive'> = {
  unpaid: 'secondary',
  paid: 'default',
  refunded: 'destructive',
}

function OrderRow({ order, onClick }: { order: Order; onClick: () => void }) {
  return (
    <Card className="cursor-pointer transition-colors hover:border-primary/40" onClick={onClick}>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold">{order.orderNumber}</span>
          <Badge variant="outline">
            {order.orderType === 'dine_in' ? `Table ${order.table?.tableNumber ?? '-'}` : 'Takeaway'}
          </Badge>
          <Badge variant={STATUS_BADGE[order.status]}>{order.status}</Badge>
          <Badge variant={PAYMENT_BADGE[order.paymentStatus]}>{order.paymentStatus}</Badge>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{order.items.length} item(s)</span>
          <span className="font-semibold text-foreground">₹{order.totalAmount.toFixed(2)}</span>
        </div>
      </CardContent>
    </Card>
  )
}

export default function BillingPage() {
  const restaurant = useCurrentRestaurant()
  const canView = useCanViewBilling()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  useBillingRealtime(canView ? restaurant?.id : undefined)
  const { data: orders, isLoading } = useOrders(canView ? restaurant?.id : undefined)

  const billable = useMemo(() => (orders ?? []).filter((o) => o.status === 'served' || o.status === 'completed'), [orders])
  const awaitingPayment = useMemo(() => billable.filter((o) => o.paymentStatus === 'unpaid'), [billable])
  const settled = useMemo(() => billable.filter((o) => o.paymentStatus !== 'unpaid'), [billable])

  if (!restaurant) return null

  if (!canView) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Billing &amp; payments</h1>
          <p className="text-muted-foreground">Your role does not have access to this module.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Receipt className="h-6 w-6" /> Billing &amp; payments
        </h1>
        <p className="text-muted-foreground">Generate bills, record payments and process refunds.</p>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      )}

      {!isLoading && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Awaiting payment</h2>
          {awaitingPayment.length === 0 && (
            <Card>
              <CardContent className="py-6 text-center text-sm text-muted-foreground">
                No served or completed orders are awaiting payment.
              </CardContent>
            </Card>
          )}
          <div className="space-y-2">
            {awaitingPayment.map((order) => (
              <OrderRow key={order.id} order={order} onClick={() => setSelectedOrder(order)} />
            ))}
          </div>
        </div>
      )}

      {!isLoading && settled.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent bills</h2>
          <div className="space-y-2">
            {settled.slice(0, 20).map((order) => (
              <OrderRow key={order.id} order={order} onClick={() => setSelectedOrder(order)} />
            ))}
          </div>
        </div>
      )}

      {selectedOrder && restaurant && (
        <BillingDialog
          restaurantId={restaurant.id}
          order={selectedOrder}
          open={!!selectedOrder}
          onOpenChange={(open) => !open && setSelectedOrder(null)}
        />
      )}
    </div>
  )
}
