import { useEffect, useState } from 'react'
import { Loader2, Star, Wallet, Receipt, Gift } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { toast, getErrorMessage } from '@/lib/toast'
import {
  useCustomerProfile,
  useCustomerOrders,
  useCustomerFeedback,
  useUpdateCustomer,
  useCreateCustomerFeedback,
} from '@/hooks/useCustomers'
import { useCanManageCustomers } from '@/hooks/useCustomerPermissions'
import type { CustomerOrderSummaryStatus } from '@/types/customers'

const ORDER_STATUS_BADGE: Record<CustomerOrderSummaryStatus, 'secondary' | 'accent' | 'default' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  accepted: 'accent',
  preparing: 'accent',
  ready: 'default',
  served: 'outline',
  completed: 'outline',
  cancelled: 'destructive',
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Wallet; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-lg font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export function CustomerDetailDialog({
  restaurantId,
  customerId,
  open,
  onOpenChange,
}: {
  restaurantId: string
  customerId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const canManage = useCanManageCustomers()
  const [page, setPage] = useState(1)
  const [notes, setNotes] = useState('')
  const [feedbackRating, setFeedbackRating] = useState(5)
  const [feedbackComment, setFeedbackComment] = useState('')

  const profile = useCustomerProfile(restaurantId, customerId ?? undefined)
  const orders = useCustomerOrders(restaurantId, customerId ?? undefined, page)
  const feedback = useCustomerFeedback(restaurantId, customerId ?? undefined)
  const updateCustomer = useUpdateCustomer(restaurantId)
  const createFeedback = useCreateCustomerFeedback(restaurantId, customerId ?? undefined)

  useEffect(() => {
    if (open) {
      setPage(1)
      setFeedbackRating(5)
      setFeedbackComment('')
    }
  }, [open, customerId])

  useEffect(() => {
    if (profile.data) setNotes(profile.data.customer.notes ?? '')
  }, [profile.data])

  if (!customerId) return null

  async function saveNotes() {
    if (!customerId) return
    try {
      await updateCustomer.mutateAsync({ customerId, payload: { notes: notes || null } })
      toast.success('Notes saved')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save these notes.'))
    }
  }

  async function submitFeedback() {
    try {
      await createFeedback.mutateAsync({ rating: feedbackRating, comment: feedbackComment || null })
      setFeedbackComment('')
      toast.success('Feedback added')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add this feedback.'))
    }
  }

  const customer = profile.data?.customer

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{customer?.name ?? (profile.isLoading ? 'Loading...' : 'Customer')}</DialogTitle>
          <DialogDescription>
            {customer ? `${customer.phone}${customer.email ? ` - ${customer.email}` : ''}` : ''}
          </DialogDescription>
        </DialogHeader>

        {profile.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {profile.isError && (
          <p className="text-sm text-destructive">
            Could not load this customer (you may not have access, or they no longer exist).
          </p>
        )}

        {profile.data && customer && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-3">
              <StatCard icon={Wallet} label="Total spend" value={`₹${profile.data.totalSpend.toFixed(2)}`} />
              <StatCard icon={Receipt} label="Total orders" value={String(profile.data.totalOrders)} />
              <StatCard icon={Gift} label="Loyalty points" value={String(customer.loyaltyPoints)} />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Staff notes</h3>
              <Textarea
                rows={3}
                value={notes}
                disabled={!canManage}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Allergies, seating preference, anything staff should know..."
              />
              {canManage && (
                <Button size="sm" onClick={saveNotes} disabled={updateCustomer.isPending}>
                  {updateCustomer.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save notes
                </Button>
              )}
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Order history</h3>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <span>
                    Page {orders.data?.pagination.page ?? page} of {orders.data?.pagination.totalPages ?? 1}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!orders.data || page >= orders.data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>

              {orders.isLoading && <Skeleton className="h-24 w-full" />}
              {orders.data && orders.data.orders.length === 0 && (
                <p className="text-sm text-muted-foreground">No orders yet.</p>
              )}
              <div className="space-y-2">
                {(orders.data?.orders ?? []).map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium">{order.orderNumber}</span>
                      <Badge variant={ORDER_STATUS_BADGE[order.status]}>{order.status}</Badge>
                      <Badge variant={order.paymentStatus === 'paid' ? 'default' : 'outline'}>
                        {order.paymentStatus}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <span className="font-semibold text-foreground">₹{order.totalAmount.toFixed(2)}</span>
                      <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Feedback</h3>
              {feedback.isLoading && <Skeleton className="h-16 w-full" />}
              {feedback.data && feedback.data.length === 0 && (
                <p className="text-sm text-muted-foreground">No feedback yet.</p>
              )}
              <div className="space-y-2">
                {(feedback.data ?? []).map((item) => (
                  <div key={item.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5" fill={i < item.rating ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                    {item.comment && <p className="mt-1 text-muted-foreground">{item.comment}</p>}
                  </div>
                ))}
              </div>

              {canManage && (
                <div className="flex items-end gap-2 pt-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setFeedbackRating(i + 1)}
                        aria-label={`Rate ${i + 1} star(s)`}
                      >
                        <Star
                          className="h-5 w-5 text-amber-500"
                          fill={i < feedbackRating ? 'currentColor' : 'none'}
                        />
                      </button>
                    ))}
                  </div>
                  <Textarea
                    rows={1}
                    className="flex-1"
                    placeholder="Add feedback on their behalf..."
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                  />
                  <Button size="sm" onClick={submitFeedback} disabled={createFeedback.isPending}>
                    {createFeedback.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Add
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
