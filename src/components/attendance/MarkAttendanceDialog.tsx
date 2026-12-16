import { useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { Loader2 } from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { toast } from '@/lib/toast'
import { useMarkAttendance } from '@/hooks/useAttendance'
import type { AttendanceRosterRow } from '@/types/attendance'

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** ISO timestamp -> the local `yyyy-MM-ddTHH:mm` value a `datetime-local`
 * input expects (and vice versa on submit). All conversion stays local to
 * this component so the mutation always sends a real ISO instant. */
function toLocalInputValue(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalInputValue(value: string): string | undefined {
  if (!value) return undefined
  return new Date(value).toISOString()
}

export function MarkAttendanceDialog({
  restaurantId,
  date,
  open,
  onOpenChange,
  row,
}: {
  restaurantId: string
  date: string
  open: boolean
  onOpenChange: (open: boolean) => void
  row: AttendanceRosterRow | null
}) {
  const mark = useMarkAttendance(restaurantId, date)
  const [clockIn, setClockIn] = useState('')
  const [clockOut, setClockOut] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (row) {
      setClockIn(toLocalInputValue(row.attendance?.clockInAt ?? null))
      setClockOut(toLocalInputValue(row.attendance?.clockOutAt ?? null))
      setError(null)
    }
  }, [row])

  if (!row) return null

  async function handleSubmit() {
    setError(null)
    const clockInAt = fromLocalInputValue(clockIn)
    const clockOutAt = fromLocalInputValue(clockOut)
    if (!clockInAt && !clockOutAt) {
      setError('Set a clock-in and/or clock-out time.')
      return
    }
    try {
      await mark.mutateAsync({ userId: row!.user.id, date, clockInAt, clockOutAt })
      toast.success(`Attendance updated for ${row!.user.name}`)
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      setError(message ?? 'Could not update attendance.')
      toast.error(message ?? 'Could not update attendance.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark attendance - {row.user.name}</DialogTitle>
          <DialogDescription>
            Manager override for {date}. This records who made the change and is kept separate from the staff
            member's own clock-in/out.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-sm font-medium text-destructive">{error}</p>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="mark-clock-in">Clock in</Label>
            <Input
              id="mark-clock-in"
              type="datetime-local"
              value={clockIn}
              onChange={(e) => setClockIn(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mark-clock-out">Clock out</Label>
            <Input
              id="mark-clock-out"
              type="datetime-local"
              value={clockOut}
              onChange={(e) => setClockOut(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={mark.isPending}>
            {mark.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
