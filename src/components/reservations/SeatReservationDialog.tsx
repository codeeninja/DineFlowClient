import { useState } from 'react'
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
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useSeatReservation } from '@/hooks/useReservations'
import type { Reservation, RestaurantTable } from '@/types/tables'

export function SeatReservationDialog({
  restaurantId,
  open,
  onOpenChange,
  reservation,
  tables,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  reservation: Reservation | null
  tables: RestaurantTable[]
}) {
  const seat = useSeatReservation(restaurantId)
  const seatableTables = tables.filter((t) => t.status === 'available' || t.status === 'reserved')
  const [selectedTableId, setSelectedTableId] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!reservation) return null
  const needsTable = !reservation.tableId

  async function handleConfirm() {
    setError(null)
    try {
      await seat.mutateAsync({
        reservationId: reservation!.id,
        tableId: needsTable ? selectedTableId || undefined : undefined,
      })
      onOpenChange(false)
      setSelectedTableId('')
      toast.success('Reservation seated')
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      setError(message ?? 'Could not seat this reservation.')
      toast.error(message ?? 'Could not seat this reservation.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Seat {reservation.customerName}</DialogTitle>
          <DialogDescription>
            This opens a table session and marks the table occupied. Party of {reservation.partySize}.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-sm font-medium text-destructive">{error}</p>}

        {needsTable && (
          <div className="space-y-2">
            <Label htmlFor="seat-table">Table</Label>
            <Select id="seat-table" value={selectedTableId} onChange={(e) => setSelectedTableId(e.target.value)}>
              <option value="">Choose a table...</option>
              {seatableTables.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.tableNumber} - seats {table.capacity} ({table.floor?.name ?? 'Floor'})
                </option>
              ))}
            </Select>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={seat.isPending || (needsTable && !selectedTableId)}>
            {seat.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Seat now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
