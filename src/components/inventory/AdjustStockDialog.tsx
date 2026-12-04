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
import { Textarea } from '@/components/ui/textarea'
import { adjustStockFormSchema, type AdjustStockFormValues } from '@/validation/inventorySchemas'
import { useAdjustStock } from '@/hooks/useInventory'
import type { Ingredient } from '@/types/inventory'

export function AdjustStockDialog({
  restaurantId,
  open,
  onOpenChange,
  ingredient,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  ingredient: Ingredient | null
}) {
  const adjustStock = useAdjustStock(restaurantId)

  const form = useForm<AdjustStockFormValues>({
    resolver: zodResolver(adjustStockFormSchema),
    defaultValues: { type: 'adjustment', quantityDelta: 0, notes: '' },
  })

  useEffect(() => {
    if (open) form.reset({ type: 'adjustment', quantityDelta: 0, notes: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ingredient])

  async function onSubmit(values: AdjustStockFormValues) {
    if (!ingredient) return
    try {
      // Wastage is always a reduction - the form takes a positive "amount
      // wasted" and the server applies the sign.
      await adjustStock.mutateAsync({
        ingredientId: ingredient.id,
        payload: {
          type: values.type,
          quantityDelta: values.type === 'wastage' ? Math.abs(values.quantityDelta) : values.quantityDelta,
          notes: values.notes || null,
        },
      })
      toast.success('Stock adjusted')
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('quantityDelta', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  if (!ingredient) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust stock - {ingredient.name}</DialogTitle>
          <DialogDescription>
            Current stock: {ingredient.currentStock} {ingredient.unit}. Every change is recorded in the audit trail.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adjust-type">Type</Label>
            <Select id="adjust-type" {...form.register('type')}>
              <option value="adjustment">Manual adjustment (correction)</option>
              <option value="wastage">Wastage / spoilage</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="adjust-qty">
              {form.watch('type') === 'wastage' ? `Amount wasted (${ingredient.unit})` : `Quantity delta (${ingredient.unit})`}
            </Label>
            <Input
              id="adjust-qty"
              type="number"
              step="0.001"
              {...form.register('quantityDelta', { valueAsNumber: true })}
            />
            {form.watch('type') === 'adjustment' && (
              <p className="text-xs text-muted-foreground">Positive adds stock, negative removes it.</p>
            )}
            {form.formState.errors.quantityDelta && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.quantityDelta.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="adjust-notes">Notes (optional)</Label>
            <Textarea id="adjust-notes" rows={2} {...form.register('notes')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={adjustStock.isPending}>
              {adjustStock.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
