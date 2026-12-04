import { useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2, Plus, Trash2 } from 'lucide-react'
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
import { purchaseOrderFormSchema, type PurchaseOrderFormValues } from '@/validation/inventorySchemas'
import { useCreatePurchaseOrder } from '@/hooks/useInventory'
import type { Ingredient, Supplier } from '@/types/inventory'

export function PurchaseOrderFormDialog({
  restaurantId,
  open,
  onOpenChange,
  suppliers,
  ingredients,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  suppliers: Supplier[]
  ingredients: Ingredient[]
}) {
  const createPo = useCreatePurchaseOrder(restaurantId)

  const form = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(purchaseOrderFormSchema),
    defaultValues: { supplierId: '', expectedDate: '', items: [] },
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'items' })

  useEffect(() => {
    if (open) {
      form.reset({ supplierId: suppliers[0]?.id ?? '', expectedDate: '', items: [] })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function addLine() {
    const first = ingredients[0]
    append({ ingredientId: first?.id ?? '', quantity: 1, costPerUnit: first?.costPerUnit ?? 0 })
  }

  async function onSubmit(values: PurchaseOrderFormValues) {
    try {
      await createPo.mutateAsync({
        supplierId: values.supplierId,
        expectedDate: values.expectedDate || null,
        items: values.items,
      })
      toast.success('Purchase order created')
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : 'Something went wrong.'
      form.setError('supplierId', { message })
      toast.error(message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New purchase order</DialogTitle>
          <DialogDescription>Created as a draft - mark it "ordered" and then "received" when stock arrives.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="po-supplier">Supplier</Label>
              <Select id="po-supplier" {...form.register('supplierId')}>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              {form.formState.errors.supplierId && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.supplierId.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-expected">Expected date (optional)</Label>
              <Input id="po-expected" type="date" {...form.register('expectedDate')} />
            </div>
          </div>

          <div className="space-y-3">
            <Label>Line items</Label>
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-end gap-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Ingredient</Label>
                  <Select {...form.register(`items.${index}.ingredientId` as const)}>
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} ({ing.unit})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-24 space-y-1">
                  <Label className="text-xs">Quantity</Label>
                  <Input type="number" step="0.001" min={0} {...form.register(`items.${index}.quantity` as const, { valueAsNumber: true })} />
                </div>
                <div className="w-28 space-y-1">
                  <Label className="text-xs">Cost/unit</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min={0}
                    {...form.register(`items.${index}.costPerUnit` as const, { valueAsNumber: true })}
                  />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {form.formState.errors.items?.message && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.items.message}</p>
            )}
            <Button type="button" variant="outline" size="sm" onClick={addLine} disabled={ingredients.length === 0}>
              <Plus className="h-4 w-4" /> Add line item
            </Button>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createPo.isPending}>
              {createPo.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create draft
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
