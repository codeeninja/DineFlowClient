import { useEffect } from 'react'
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
import { tableFormSchema, type TableFormValues } from '@/validation/tableSchemas'
import { useCreateTable, useUpdateTable } from '@/hooks/useTables'
import type { Floor, RestaurantTable } from '@/types/tables'

export function TableFormDialog({
  restaurantId,
  open,
  onOpenChange,
  floors,
  table,
  defaultFloorId,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  floors: Floor[]
  /** Pass a table to edit it; omit to create a new one. */
  table?: RestaurantTable | null
  defaultFloorId?: string
}) {
  const isEditing = !!table
  const createTable = useCreateTable(restaurantId)
  const updateTable = useUpdateTable(restaurantId)
  const pending = createTable.isPending || updateTable.isPending

  const form = useForm<TableFormValues>({
    resolver: zodResolver(tableFormSchema),
    defaultValues: { floorId: defaultFloorId ?? floors[0]?.id ?? '', tableNumber: '', capacity: 4 },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        floorId: table?.floorId ?? defaultFloorId ?? floors[0]?.id ?? '',
        tableNumber: table?.tableNumber ?? '',
        capacity: table?.capacity ?? 4,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, table, defaultFloorId])

  async function onSubmit(values: TableFormValues) {
    try {
      if (isEditing && table) {
        await updateTable.mutateAsync({ tableId: table.id, payload: values })
        toast.success('Table updated')
      } else {
        await createTable.mutateAsync(values)
        toast.success('Table added')
      }
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('tableNumber', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit table' : 'New table'}</DialogTitle>
          <DialogDescription>
            A unique table number plus its seating capacity. A QR code is generated automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="table-floor">Floor</Label>
            <Select id="table-floor" {...form.register('floorId')}>
              {floors.map((floor) => (
                <option key={floor.id} value={floor.id}>
                  {floor.name}
                </option>
              ))}
            </Select>
            {form.formState.errors.floorId && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.floorId.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="table-number">Table number</Label>
            <Input id="table-number" placeholder="A1" {...form.register('tableNumber')} />
            {form.formState.errors.tableNumber && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.tableNumber.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="table-capacity">Capacity</Label>
            <Input
              id="table-capacity"
              type="number"
              min={1}
              max={100}
              {...form.register('capacity', { valueAsNumber: true })}
            />
            {form.formState.errors.capacity && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.capacity.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create table'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
