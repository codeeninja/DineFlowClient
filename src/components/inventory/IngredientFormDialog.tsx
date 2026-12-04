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
import { ingredientFormSchema, type IngredientFormValues } from '@/validation/inventorySchemas'
import { useCreateIngredient, useUpdateIngredient } from '@/hooks/useInventory'
import type { Ingredient, IngredientUnit, Supplier } from '@/types/inventory'

const UNITS: IngredientUnit[] = ['g', 'kg', 'ml', 'l', 'pcs', 'other']

export function IngredientFormDialog({
  restaurantId,
  open,
  onOpenChange,
  ingredient,
  suppliers,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  ingredient?: Ingredient | null
  suppliers: Supplier[]
}) {
  const isEditing = !!ingredient
  const createIngredient = useCreateIngredient(restaurantId)
  const updateIngredient = useUpdateIngredient(restaurantId)
  const pending = createIngredient.isPending || updateIngredient.isPending

  const form = useForm<IngredientFormValues>({
    resolver: zodResolver(ingredientFormSchema),
    defaultValues: { name: '', unit: 'pcs', currentStock: 0, minStockLevel: 0, costPerUnit: undefined, supplierId: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: ingredient?.name ?? '',
        unit: ingredient?.unit ?? 'pcs',
        currentStock: ingredient?.currentStock ?? 0,
        minStockLevel: ingredient?.minStockLevel ?? 0,
        costPerUnit: ingredient?.costPerUnit ?? undefined,
        supplierId: ingredient?.supplierId ?? '',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ingredient])

  async function onSubmit(values: IngredientFormValues) {
    try {
      if (isEditing && ingredient) {
        await updateIngredient.mutateAsync({
          ingredientId: ingredient.id,
          payload: {
            name: values.name,
            unit: values.unit,
            minStockLevel: values.minStockLevel,
            costPerUnit: values.costPerUnit ?? null,
            supplierId: values.supplierId || null,
          },
        })
        toast.success('Ingredient updated')
      } else {
        await createIngredient.mutateAsync({
          name: values.name,
          unit: values.unit,
          currentStock: values.currentStock,
          minStockLevel: values.minStockLevel,
          costPerUnit: values.costPerUnit ?? null,
          supplierId: values.supplierId || null,
        })
        toast.success('Ingredient added')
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
          <DialogTitle>{isEditing ? 'Edit ingredient' : 'New ingredient'}</DialogTitle>
          <DialogDescription>
            Stock levels drive low-stock warnings and recipe-based deduction when items sell.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ingredient-name">Name</Label>
            <Input id="ingredient-name" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ingredient-unit">Unit</Label>
              <Select id="ingredient-unit" {...form.register('unit')}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ingredient-supplier">Supplier (optional)</Label>
              <Select id="ingredient-supplier" {...form.register('supplierId')}>
                <option value="">None</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ingredient-current-stock">Current stock</Label>
              <Input
                id="ingredient-current-stock"
                type="number"
                step="0.001"
                min={0}
                disabled={isEditing}
                {...form.register('currentStock', { valueAsNumber: true })}
              />
              {isEditing && (
                <p className="text-xs text-muted-foreground">
                  Use "Adjust stock" to change this once created - keeps the audit trail accurate.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ingredient-min-stock">Low-stock threshold</Label>
              <Input
                id="ingredient-min-stock"
                type="number"
                step="0.001"
                min={0}
                {...form.register('minStockLevel', { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ingredient-cost">Cost per unit (optional)</Label>
            <Input
              id="ingredient-cost"
              type="number"
              step="0.01"
              min={0}
              {...form.register('costPerUnit', { valueAsNumber: true })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create ingredient'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
