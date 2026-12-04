import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { reservationFormSchema, type ReservationFormValues } from '@/validation/reservationSchemas'
import { useCreateReservation, useUpdateReservation } from '@/hooks/useReservations'
import type { Reservation, RestaurantTable } from '@/types/tables'

function toLocalInputValue(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function ReservationFormDialog({
  restaurantId,
  open,
  onOpenChange,
  tables,
  reservation,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  tables: RestaurantTable[]
  /** Pass a reservation to edit it; omit to create a new one. */
  reservation?: Reservation | null
}) {
  const isEditing = !!reservation
  const createReservation = useCreateReservation(restaurantId)
  const updateReservation = useUpdateReservation(restaurantId)
  const pending = createReservation.isPending || updateReservation.isPending
  const [conflictError, setConflictError] = useState<string | null>(null)

  const form = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationFormSchema),
    defaultValues: {
      tableId: '',
      customerName: '',
      customerPhone: '',
      partySize: 2,
      reservationTime: '',
      durationMinutes: 90,
      specialRequests: '',
    },
  })

  useEffect(() => {
    if (open) {
      setConflictError(null)
      form.reset({
        tableId: reservation?.tableId ?? '',
        customerName: reservation?.customerName ?? '',
        customerPhone: reservation?.customerPhone ?? '',
        partySize: reservation?.partySize ?? 2,
        reservationTime: reservation ? toLocalInputValue(reservation.reservationTime) : '',
        durationMinutes: reservation?.durationMinutes ?? 90,
        specialRequests: reservation?.specialRequests ?? '',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reservation])

  async function onSubmit(values: ReservationFormValues) {
    setConflictError(null)
    const payload = {
      tableId: values.tableId || undefined,
      customerName: values.customerName,
      customerPhone: values.customerPhone,
      partySize: values.partySize,
      reservationTime: new Date(values.reservationTime).toISOString(),
      durationMinutes: values.durationMinutes,
      specialRequests: values.specialRequests || null,
    }

    try {
      if (isEditing && reservation) {
        await updateReservation.mutateAsync({ reservationId: reservation.id, payload })
      } else {
        await createReservation.mutateAsync(payload)
      }
      onOpenChange(false)
      toast.success(isEditing ? 'Reservation updated' : 'Reservation created')
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      if (status === 409) {
        setConflictError(message ?? 'This table is already booked for an overlapping time.')
      } else {
        setConflictError(message ?? 'Something went wrong. Please try again.')
      }
      toast.error(
        message ?? (status === 409 ? 'This table is already booked for an overlapping time.' : 'Something went wrong. Please try again.'),
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit reservation' : 'New reservation'}</DialogTitle>
          <DialogDescription>Book a table for a guest, or leave it unassigned for now.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {conflictError && (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 p-2 text-sm font-medium text-destructive">
              {conflictError}
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor="res-customer-name">Customer name</Label>
            <Input id="res-customer-name" {...form.register('customerName')} />
            {form.formState.errors.customerName && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.customerName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="res-customer-phone">Phone</Label>
              <Input id="res-customer-phone" {...form.register('customerPhone')} />
              {form.formState.errors.customerPhone && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.customerPhone.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-party-size">Party size</Label>
              <Input
                id="res-party-size"
                type="number"
                min={1}
                {...form.register('partySize', { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="res-time">Date & time</Label>
              <Input id="res-time" type="datetime-local" {...form.register('reservationTime')} />
              {form.formState.errors.reservationTime && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.reservationTime.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-duration">Duration (minutes)</Label>
              <Input
                id="res-duration"
                type="number"
                min={15}
                step={15}
                {...form.register('durationMinutes', { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="res-table">Table (optional)</Label>
            <Select id="res-table" {...form.register('tableId')}>
              <option value="">Unassigned - assign later</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.tableNumber} - seats {table.capacity} ({table.floor?.name ?? 'Floor'})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="res-requests">Special requests (optional)</Label>
            <Textarea id="res-requests" rows={2} {...form.register('specialRequests')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create reservation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
