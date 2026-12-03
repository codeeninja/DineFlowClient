import { useState } from 'react'
import { ClipboardList, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Select } from '@/components/ui/select'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { NewOrderDialog } from '@/components/orders/NewOrderDialog'
import { useOrders, useOrdersRealtime } from '@/hooks/useOrders'
import { useCanCreateOrders, useCanViewOrders } from '@/hooks/useOrderPermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import type { OrderStatus } from '@/types/orders'

const STATUS_BADGE: Record<OrderStatus, 'secondary' | 'accent' | 'default' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  accepted: 'accent',
  preparing: 'accent',
  ready: 'default',
  served: 'outline',
  completed: 'outline',
  cancelled: 'destructive',
}

export default function OrdersPage() {
  const restaurant = useCurrentRestaurant()
  const canView = useCanViewOrders()
  const canCreate = useCanCreateOrders()
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('')
  const [newOrderOpen, setNewOrderOpen] = useState(false)

  useOrdersRealtime(canView ? restaurant?.id : undefined)
  const { data: orders, isLoading } = useOrders(canView ? restaurant?.id : undefined, statusFilter || undefined)

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Orders" />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ClipboardList}
        title="Orders"
        description="Dine-in, takeaway and QR orders, updated in real time."
        actions={
          <>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
              className="w-40"
            >
              <option value="">All statuses</option>
              <option value="pending">New</option>
              <option value="accepted">Accepted</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="served">Served</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
            {canCreate && (
              <Button onClick={() => setNewOrderOpen(true)}>
                <Plus className="h-4 w-4" /> New order
              </Button>
            )}
          </>
        }
      />

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      )}

      {!isLoading && (orders ?? []).length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No orders {statusFilter ? `with status "${statusFilter}"` : 'yet'}.
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {(orders ?? []).map((order) => (
          <Card key={order.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold">{order.orderNumber}</span>
                <Badge variant="outline">{order.orderType === 'dine_in' ? `Table ${order.table?.tableNumber ?? '-'}` : 'Takeaway'}</Badge>
                <Badge variant={STATUS_BADGE[order.status]}>{order.status}</Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>{order.items.length} item(s)</span>
                <span className="font-semibold text-foreground">₹{order.totalAmount.toFixed(2)}</span>
                <span>{new Date(order.createdAt).toLocaleTimeString()}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {canCreate && restaurant && (
        <NewOrderDialog restaurantId={restaurant.id} open={newOrderOpen} onOpenChange={setNewOrderOpen} />
      )}
    </div>
  )
}
