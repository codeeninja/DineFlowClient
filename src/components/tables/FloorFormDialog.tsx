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
import { floorFormSchema, type FloorFormValues } from '@/validation/tableSchemas'
import { useCreateFloor, useUpdateFloor } from '@/hooks/useFloors'
import type { Floor } from '@/types/tables'

export function FloorFormDialog({
  restaurantId,
  open,
  onOpenChange,
  floor,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a floor to edit it; omit to create a new one. */
  floor?: Floor | null
}) {
  const isEditing = !!floor
  const createFloor = useCreateFloor(restaurantId)
  const updateFloor = useUpdateFloor(restaurantId)
  const pending = createFloor.isPending || updateFloor.isPending

  const form = useForm<FloorFormValues>({
    resolver: zodResolver(floorFormSchema),
    defaultValues: { name: '', displayOrder: 0 },
  })

  useEffect(() => {
    if (open) {
      form.reset({ name: floor?.name ?? '', displayOrder: floor?.displayOrder ?? 0 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, floor])

  async function onSubmit(values: FloorFormValues) {
    try {
      if (isEditing && floor) {
        await updateFloor.mutateAsync({ floorId: floor.id, payload: values })
        toast.success('Floor updated')
      } else {
        await createFloor.mutateAsync(values)
        toast.success('Floor added')
      }
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('name', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit floor' : 'New floor'}</DialogTitle>
          <DialogDescription>Floors group your tables (e.g. Ground Floor, Terrace, Rooftop).</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="floor-name">Name</Label>
            <Input id="floor-name" placeholder="Ground Floor" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="floor-display-order">Display order</Label>
            <Input
              id="floor-display-order"
              type="number"
              min={0}
              {...form.register('displayOrder', { valueAsNumber: true })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create floor'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
