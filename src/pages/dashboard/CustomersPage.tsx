import { useState } from 'react'
import { Users, Plus, Search, Gift, Star, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { CustomerFormDialog } from '@/components/customers/CustomerFormDialog'
import { CustomerDetailDialog } from '@/components/customers/CustomerDetailDialog'
import { useCustomers, useRestaurantFeedback } from '@/hooks/useCustomers'
import { useCanManageCustomers, useCanViewCustomers } from '@/hooks/useCustomerPermissions'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { useCurrentRestaurant } from '@/store/authStore'
import { cn } from '@/lib/utils'

function FeedbackStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn('h-3.5 w-3.5', value <= rating ? 'fill-primary text-primary' : 'fill-none text-muted-foreground/30')}
        />
      ))}
    </div>
  )
}

/**
 * Every feedback row for the restaurant - including the anonymous ones
 * (no customerName) that the public QR-ordering flow's default no-OTP "quick
 * scan and order" path produces. `listCustomerFeedback` (shown inside
 * CustomerDetailDialog below) can only ever show feedback tied to a KNOWN
 * customer, so without this section, anonymous feedback - the common case,
 * not the exception - would have nowhere to be seen at all.
 */
function RecentFeedbackSection({ restaurantId }: { restaurantId: string }) {
  const { data: feedback, isLoading } = useRestaurantFeedback(restaurantId)
  const [expanded, setExpanded] = useState(false)
  const rows = feedback ?? []
  const visibleRows = expanded ? rows : rows.slice(0, 5)

  if (isLoading) return <Skeleton className="h-32 w-full" />
  if (rows.length === 0) return null

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquare className="h-4 w-4" /> Recent feedback
        </CardTitle>
        {rows.length > 5 && (
          <Button variant="ghost" size="sm" onClick={() => setExpanded((v) => !v)}>
            {expanded ? (
              <>
                Show less <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Show all ({rows.length}) <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {visibleRows.map((row) => (
          <div key={row.id} className="flex items-start justify-between gap-3 border-t border-border/60 pt-3 first:border-t-0 first:pt-0">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <FeedbackStars rating={row.rating} />
                <span className="text-sm font-medium">{row.customerName ?? 'Guest'}</span>
                {row.orderNumber && (
                  <span className="font-mono text-xs text-muted-foreground">{row.orderNumber}</span>
                )}
              </div>
              {row.comment && <p className="text-sm text-muted-foreground">{row.comment}</p>}
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">
              {new Date(row.createdAt).toLocaleDateString()}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

const PAGE_SIZE = 10

export default function CustomersPage() {
  const restaurant = useCurrentRestaurant()
  const canView = useCanViewCustomers()
  const canManage = useCanManageCustomers()

  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [newCustomerOpen, setNewCustomerOpen] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

  const debouncedSetQuery = useDebouncedCallback((value: string) => {
    setQuery(value)
    setPage(1)
  }, 300)

  const { data, isLoading } = useCustomers(canView ? restaurant?.id : undefined, query, page, PAGE_SIZE)

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Customers" />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Customers"
        description="Profiles, order history, feedback and loyalty."
        actions={
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value)
                  debouncedSetQuery(e.target.value)
                }}
                placeholder="Search by name or phone..."
                className="w-64 pl-8"
              />
            </div>
            {canManage && (
              <Button onClick={() => setNewCustomerOpen(true)}>
                <Plus className="h-4 w-4" /> New customer
              </Button>
            )}
          </>
        }
      />

      <RecentFeedbackSection restaurantId={restaurant.id} />

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      )}

      {!isLoading && (data?.customers ?? []).length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No customers {query ? `matching "${query}"` : 'yet'}.
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {(data?.customers ?? []).map((customer) => (
          <Card
            key={customer.id}
            className="cursor-pointer transition-colors hover:border-foreground/30"
            onClick={() => setSelectedCustomerId(customer.id)}
          >
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-semibold">{customer.name}</p>
                <p className="text-sm text-muted-foreground">
                  {customer.phone}
                  {customer.email ? ` - ${customer.email}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                {customer.loyaltyPoints > 0 && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Gift className="h-3 w-3" /> {customer.loyaltyPoints} pts
                  </Badge>
                )}
                <span>Joined {new Date(customer.createdAt).toLocaleDateString()}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Prev
          </Button>
          <span>
            Page {data.pagination.page} of {data.pagination.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {canManage && restaurant && (
        <CustomerFormDialog
          restaurantId={restaurant.id}
          open={newCustomerOpen}
          onOpenChange={setNewCustomerOpen}
          onCreated={(customerId) => setSelectedCustomerId(customerId)}
        />
      )}

      {restaurant && (
        <CustomerDetailDialog
          restaurantId={restaurant.id}
          customerId={selectedCustomerId}
          open={!!selectedCustomerId}
          onOpenChange={(open) => !open && setSelectedCustomerId(null)}
        />
      )}
    </div>
  )
}
