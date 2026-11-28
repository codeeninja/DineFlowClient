import { useState } from 'react'
import { Armchair, Pencil, Plus, ShieldAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ReservationFormDialog } from '@/components/reservations/ReservationFormDialog'
import { SeatReservationDialog } from '@/components/reservations/SeatReservationDialog'
import { useCancelReservation, useReservations } from '@/hooks/useReservations'
import { useTables } from '@/hooks/useTables'
import { useCanManageReservations, useCanViewReservations } from '@/hooks/useTablePermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import type { Reservation, ReservationStatus } from '@/types/tables'

const STATUS_BADGE: Record<ReservationStatus, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' | 'accent' }> = {
  pending: { label: 'Pending', variant: 'outline' },
  confirmed: { label: 'Confirmed', variant: 'secondary' },
  seated: { label: 'Seated', variant: 'default' },
  completed: { label: 'Completed', variant: 'secondary' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
  no_show: { label: 'No-show', variant: 'destructive' },
}

function todayLocalDate(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default function ReservationsPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageReservations()
  const canView = useCanViewReservations()

  const [date, setDate] = useState(todayLocalDate())
  const [status, setStatus] = useState<string>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null)
  const [seatingReservation, setSeatingReservation] = useState<Reservation | null>(null)

  const filters = { date: date || undefined, status: status || undefined }
  const { data: reservations, isLoading } = useReservations(canView ? restaurant?.id : undefined, filters)
  const { data: tables } = useTables(canView ? restaurant?.id : undefined)
  const cancelReservation = useCancelReservation(restaurant?.id)

  if (!restaurant) return null

  if (!canView) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Reservations</h1>
          <p className="text-muted-foreground">Your role does not have access to this module.</p>
        </div>
      </div>
    )
  }

  function openCreate() {
    setEditingReservation(null)
    setFormOpen(true)
  }

  function openEdit(reservation: Reservation) {
    setEditingReservation(reservation)
    setFormOpen(true)
  }

  async function handleCancel(reservation: Reservation) {
    if (!window.confirm(`Cancel the reservation for ${reservation.customerName}?`)) return
    await cancelReservation.mutateAsync(reservation.id)
  }

  const sorted = (reservations ?? [])
    .slice()
    .sort((a, b) => new Date(a.reservationTime).getTime() - new Date(b.reservationTime).getTime())

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reservations</h1>
          <p className="text-muted-foreground">Book, seat and manage table reservations.</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New reservation
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="filter-date">Date</Label>
            <Input id="filter-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-status">Status</Label>
            <Select id="filter-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_BADGE).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </Select>
          </div>
          {date && (
            <Button variant="ghost" size="sm" onClick={() => setDate('')}>
              Clear date
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {sorted.length} reservation{sorted.length === 1 ? '' : 's'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {!isLoading && sorted.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No reservations match these filters.</p>
          )}

          {!isLoading && sorted.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 font-medium">Time</th>
                    <th className="py-2 pr-4 font-medium">Customer</th>
                    <th className="py-2 pr-4 font-medium">Party</th>
                    <th className="py-2 pr-4 font-medium">Table</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((reservation) => {
                    const badge = STATUS_BADGE[reservation.status]
                    const canSeat =
                      canView && ['pending', 'confirmed'].includes(reservation.status)
                    const canEditOrCancel = canManage && !['completed', 'cancelled', 'no_show'].includes(reservation.status)
                    return (
                      <tr key={reservation.id} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {new Date(reservation.reservationTime).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className="py-2 pr-4">
                          <div className="font-medium">{reservation.customerName}</div>
                          <div className="text-xs text-muted-foreground">{reservation.customerPhone}</div>
                        </td>
                        <td className="py-2 pr-4">{reservation.partySize}</td>
                        <td className="py-2 pr-4">{reservation.table?.tableNumber ?? '-'}</td>
                        <td className="py-2 pr-4">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className="py-2 pr-4">
                          <div className="flex justify-end gap-2">
                            {canSeat && (
                              <Button size="sm" variant="secondary" onClick={() => setSeatingReservation(reservation)}>
                                <Armchair className="h-3.5 w-3.5" /> Seat
                              </Button>
                            )}
                            {canEditOrCancel && (
                              <>
                                <Button size="sm" variant="ghost" onClick={() => openEdit(reservation)}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  onClick={() => handleCancel(reservation)}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {canManage && (
        <ReservationFormDialog
          restaurantId={restaurant.id}
          open={formOpen}
          onOpenChange={setFormOpen}
          tables={tables ?? []}
          reservation={editingReservation}
        />
      )}

      <SeatReservationDialog
        restaurantId={restaurant.id}
        open={!!seatingReservation}
        onOpenChange={(open) => !open && setSeatingReservation(null)}
        reservation={seatingReservation}
        tables={tables ?? []}
      />
    </div>
  )
}
