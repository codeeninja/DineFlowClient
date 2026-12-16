import { useState } from 'react'
import {
  Users,
  Plus,
  Search,
  Gift,
  Star,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Download,
  MessageCircle,
  Phone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { CustomerFormDialog } from '@/components/customers/CustomerFormDialog'
import { CustomerDetailDialog } from '@/components/customers/CustomerDetailDialog'
import { useCustomers, useRestaurantFeedback, type CustomerFilters } from '@/hooks/useCustomers'
import { useCanManageCustomers, useCanViewCustomers } from '@/hooks/useCustomerPermissions'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { useCurrentRestaurant } from '@/store/authStore'
import { customerApi } from '@/lib/api'
import type { CustomerTier } from '@/types/customers'
import { cn } from '@/lib/utils'

const TIER_LABEL: Record<CustomerTier, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
}

/** Distinct per-tier colors, following this codebase's convention of a
 * color-coded `className` layered on top of the base `Badge` (see e.g.
 * MenuItemRow's green "veg" badge) rather than adding new badge variants. */
const TIER_BADGE_CLASS: Record<CustomerTier, string> = {
  bronze: 'border-transparent bg-orange-100 text-orange-800',
  silver: 'border-transparent bg-slate-200 text-slate-700',
  gold: 'border-transparent bg-amber-100 text-amber-800',
}

function TierBadge({ tier }: { tier: CustomerTier }) {
  return <Badge className={TIER_BADGE_CLASS[tier]}>{TIER_LABEL[tier]}</Badge>
}

/** `https://wa.me/<digits>` deep link - no WhatsApp API integration, just
 * the standard click-to-chat convention. Strips everything but digits
 * (`+`, spaces, dashes) since wa.me rejects anything else. */
function whatsAppLink(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}`
}

/** `sms:` URI scheme - opens the device/desktop's default SMS composer. */
function smsLink(phone: string): string {
  return `sms:${phone.replace(/[\s-]/g, '')}`
}

type GuestFilter = 'all' | 'vip' | 'repeat'

const GUEST_FILTERS: Array<{ key: GuestFilter; label: string; filters: CustomerFilters }> = [
  { key: 'all', label: 'All Guests', filters: {} },
  { key: 'vip', label: 'VIP (Gold+)', filters: { tier: 'gold' } },
  { key: 'repeat', label: 'Repeat (2+ Visits)', filters: { minVisits: 2 } },
]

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
  const [guestFilter, setGuestFilter] = useState<GuestFilter>('all')
  const [newCustomerOpen, setNewCustomerOpen] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const debouncedSetQuery = useDebouncedCallback((value: string) => {
    setQuery(value)
    setPage(1)
  }, 300)

  const activeFilters = GUEST_FILTERS.find((f) => f.key === guestFilter)?.filters ?? {}
  const { data, isLoading } = useCustomers(canView ? restaurant?.id : undefined, query, page, PAGE_SIZE, activeFilters)

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Customers" />
  }

  async function handleExport() {
    if (!restaurant) return
    setExporting(true)
    try {
      await customerApi.downloadCsv(restaurant.id, { q: query || undefined, ...activeFilters })
    } finally {
      setExporting(false)
    }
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
            <Button variant="outline" onClick={handleExport} disabled={exporting}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            {canManage && (
              <Button onClick={() => setNewCustomerOpen(true)}>
                <Plus className="h-4 w-4" /> New customer
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {GUEST_FILTERS.map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={guestFilter === f.key ? 'default' : 'outline'}
            onClick={() => {
              setGuestFilter(f.key)
              setPage(1)
            }}
          >
            {f.label}
          </Button>
        ))}
      </div>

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
            No customers {query ? `matching "${query}"` : 'match these filters'}.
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
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{customer.name}</p>
                  <TierBadge tier={customer.tier} />
                </div>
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
                {customer.phone && (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                      <a
                        href={whatsAppLink(customer.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Message on WhatsApp"
                        aria-label="Message on WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                      <a href={smsLink(customer.phone)} title="Send SMS" aria-label="Send SMS">
                        <Phone className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                )}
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
