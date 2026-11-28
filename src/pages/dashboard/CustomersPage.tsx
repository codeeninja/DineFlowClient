import { useState } from 'react'
import { Users, Plus, Search, ShieldAlert, Gift } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { CustomerFormDialog } from '@/components/customers/CustomerFormDialog'
import { CustomerDetailDialog } from '@/components/customers/CustomerDetailDialog'
import { useCustomers } from '@/hooks/useCustomers'
import { useCanManageCustomers, useCanViewCustomers } from '@/hooks/useCustomerPermissions'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { useCurrentRestaurant } from '@/store/authStore'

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
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="text-muted-foreground">Your role does not have access to this module.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Users className="h-6 w-6" /> Customers
          </h1>
          <p className="text-muted-foreground">Profiles, order history, feedback and loyalty.</p>
        </div>
        <div className="flex items-center gap-2">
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
        </div>
      </div>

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
