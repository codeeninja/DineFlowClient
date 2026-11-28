import { useState } from 'react'
import { ChefHat, ShieldAlert } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { OrderTicketCard } from '@/components/kitchen/OrderTicketCard'
import { CancelOrderDialog } from '@/components/kitchen/CancelOrderDialog'
import { useOrders, useOrdersRealtime, useUpdateOrderStatus, useUpdateItemKitchenStatus } from '@/hooks/useOrders'
import { useCanManageKitchen, useCanManageOrders, useCanViewOrders } from '@/hooks/useOrderPermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import { useNow } from '@/hooks/useNow'
import type { ItemKitchenStatus, Order, OrderStatus } from '@/types/orders'

const BOARD_COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'New' },
  { status: 'accepted', label: 'Accepted' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
]

export default function KitchenPage() {
  const restaurant = useCurrentRestaurant()
  const canView = useCanViewOrders()
  const canManageKitchen = useCanManageKitchen()
  const canManageOrders = useCanManageOrders()
  const now = useNow(1000)

  const [cancelTarget, setCancelTarget] = useState<Order | null>(null)

  // Real-time, not polling: this subscribes to the restaurant's Socket.IO
  // room and re-fetches on order:created / order:statusChanged /
  // order:itemStatusChanged - see useOrders.ts.
  useOrdersRealtime(canView ? restaurant?.id : undefined)
  const { data: orders, isLoading } = useOrders(canView ? restaurant?.id : undefined)

  const updateStatus = useUpdateOrderStatus(restaurant?.id)
  const updateItemStatus = useUpdateItemKitchenStatus(restaurant?.id)

  if (!restaurant) return null

  if (!canView) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Kitchen display</h1>
          <p className="text-muted-foreground">Your role does not have access to this module.</p>
        </div>
      </div>
    )
  }

  const board = BOARD_COLUMNS.map((column) => ({
    ...column,
    orders: (orders ?? [])
      .filter((o) => o.status === column.status)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  }))

  function handleAdvanceOrder(orderId: string, status: OrderStatus) {
    updateStatus.mutate({ orderId, status })
  }

  function handleAdvanceItem(orderId: string, itemId: string, kitchenStatus: ItemKitchenStatus) {
    updateItemStatus.mutate({ orderId, itemId, kitchenStatus })
  }

  function handleConfirmCancel(reason: string) {
    if (!cancelTarget) return
    updateStatus.mutate(
      { orderId: cancelTarget.id, status: 'cancelled', cancelReason: reason },
      { onSuccess: () => setCancelTarget(null) },
    )
  }

  return (
    <div className="flex h-full flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ChefHat className="h-6 w-6" /> Kitchen display
          </h1>
          <p className="text-muted-foreground">Live order queue, updated in real time.</p>
        </div>
        {!canManageKitchen && <Badge variant="outline">View only - your role can't advance kitchen status</Badge>}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {board.map((column) => (
            <div key={column.status} className="flex flex-col gap-3">
              <div className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2">
                <span className="text-sm font-semibold">{column.label}</span>
                <Badge variant="outline">{column.orders.length}</Badge>
              </div>
              <div className="flex flex-col gap-3">
                {column.orders.length === 0 && <p className="px-1 text-xs text-muted-foreground">No orders here.</p>}
                {column.orders.map((order) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    now={now}
                    canManageKitchen={canManageKitchen}
                    canManageOrders={canManageOrders}
                    onAdvanceOrder={handleAdvanceOrder}
                    onAdvanceItem={handleAdvanceItem}
                    onCancel={setCancelTarget}
                    isMutating={updateStatus.isPending || updateItemStatus.isPending}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <CancelOrderDialog
        order={cancelTarget}
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        isPending={updateStatus.isPending}
      />
    </div>
  )
}
