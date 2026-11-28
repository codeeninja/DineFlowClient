import { AlertTriangle, Clock, Utensils, ShoppingBag, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatElapsed, minutesSince } from '@/lib/time'
import type { ItemKitchenStatus, Order, OrderStatus } from '@/types/orders'

const DELAY_THRESHOLD_MINUTES = 10

const NEXT_ORDER_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string; permission: 'kitchen' | 'orders' }>> = {
  pending: { next: 'accepted', label: 'Accept', permission: 'kitchen' },
  accepted: { next: 'preparing', label: 'Start preparing', permission: 'kitchen' },
  preparing: { next: 'ready', label: 'Mark ready', permission: 'kitchen' },
  ready: { next: 'served', label: 'Mark served', permission: 'orders' },
}

const NEXT_ITEM_STATUS: Partial<Record<ItemKitchenStatus, ItemKitchenStatus>> = {
  new: 'accepted',
  accepted: 'preparing',
  preparing: 'ready',
  ready: 'served',
}

const ITEM_STATUS_LABEL: Record<ItemKitchenStatus, string> = {
  new: 'New',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  served: 'Served',
}

export function OrderTicketCard({
  order,
  now,
  canManageKitchen,
  canManageOrders,
  onAdvanceOrder,
  onAdvanceItem,
  onCancel,
  isMutating,
}: {
  order: Order
  now: number
  canManageKitchen: boolean
  canManageOrders: boolean
  onAdvanceOrder: (orderId: string, status: OrderStatus) => void
  onAdvanceItem: (orderId: string, itemId: string, status: ItemKitchenStatus) => void
  onCancel: (order: Order) => void
  isMutating?: boolean
}) {
  const elapsedMinutes = minutesSince(order.createdAt, now)
  const isDelayed = order.status === 'pending' && elapsedMinutes > DELAY_THRESHOLD_MINUTES

  const nextTransition = NEXT_ORDER_STATUS[order.status]
  const canAdvanceOrder =
    !!nextTransition && (nextTransition.permission === 'kitchen' ? canManageKitchen : canManageOrders)
  const canCancel = canManageOrders && order.status !== 'completed' && order.status !== 'cancelled'

  return (
    <Card
      className={cn(
        'flex flex-col transition-colors',
        isDelayed && 'border-destructive/60 bg-destructive/5 shadow-destructive/10',
      )}
    >
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-sm font-semibold tracking-tight">{order.orderNumber}</p>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              {order.orderType === 'dine_in' ? (
                <>
                  <Utensils className="h-3.5 w-3.5" />
                  Table {order.table?.tableNumber ?? '-'}
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Takeaway
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant={isDelayed ? 'destructive' : 'secondary'} className="gap-1">
              <Clock className="h-3 w-3" />
              {formatElapsed(order.createdAt, now)}
            </Badge>
            {isDelayed && (
              <Badge variant="destructive" className="gap-1">
                <AlertTriangle className="h-3 w-3" />
                Delayed
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-2.5 pb-3">
        {order.items.map((item) => (
          <div key={item.id} className="rounded-md border border-border/60 p-2 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-medium">
                  {item.quantity}x {item.itemNameSnapshot}
                </span>
                {item.variantNameSnapshot && (
                  <span className="text-muted-foreground"> ({item.variantNameSnapshot})</span>
                )}
                {item.addons.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    + {item.addons.map((a) => a.addonNameSnapshot).join(', ')}
                  </p>
                )}
                {item.specialInstructions && (
                  <p className="mt-1 text-xs italic text-accent-foreground/80">"{item.specialInstructions}"</p>
                )}
              </div>
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {ITEM_STATUS_LABEL[item.kitchenStatus]}
              </Badge>
            </div>
            {canManageKitchen && NEXT_ITEM_STATUS[item.kitchenStatus] && (
              <Button
                size="sm"
                variant="ghost"
                className="mt-1 h-7 px-2 text-xs"
                disabled={isMutating}
                onClick={() => onAdvanceItem(order.id, item.id, NEXT_ITEM_STATUS[item.kitchenStatus]!)}
              >
                Mark {ITEM_STATUS_LABEL[NEXT_ITEM_STATUS[item.kitchenStatus]!]}
              </Button>
            )}
          </div>
        ))}

        {(order.customerName || order.customerPhone) && (
          <p className="text-xs text-muted-foreground">
            {order.customerName} {order.customerPhone ? `· ${order.customerPhone}` : ''}
          </p>
        )}
      </CardContent>

      <CardFooter className="flex gap-2 pt-0">
        {nextTransition && (
          <Button
            size="sm"
            className="flex-1"
            disabled={!canAdvanceOrder || isMutating}
            onClick={() => onAdvanceOrder(order.id, nextTransition.next)}
          >
            {nextTransition.label}
          </Button>
        )}
        {canCancel && (
          <Button size="sm" variant="ghost" className="text-destructive" disabled={isMutating} onClick={() => onCancel(order)}>
            <XCircle className="h-4 w-4" />
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
