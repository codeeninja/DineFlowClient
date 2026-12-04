import { useEffect, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
import { recipeLineFormSchema } from '@/validation/inventorySchemas'
import { useMenuItems } from '@/hooks/useMenuItems'
import { useRecipe, useSetRecipe } from '@/hooks/useInventory'
import type { Ingredient } from '@/types/inventory'

const recipeFormSchema = z.object({ lines: z.array(recipeLineFormSchema) })
type RecipeFormValues = z.infer<typeof recipeFormSchema>

export function RecipeDialog({
  restaurantId,
  open,
  onOpenChange,
  ingredients,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  ingredients: Ingredient[]
}) {
  const [menuItemId, setMenuItemId] = useState<string>('')
  const { data: menuItemsData } = useMenuItems(open ? restaurantId : undefined, {})
  const menuItems = menuItemsData?.items ?? []

  const { data: existingLines } = useRecipe(restaurantId, menuItemId || undefined)
  const setRecipe = useSetRecipe(restaurantId, menuItemId || undefined)

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: { lines: [] },
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' })

  useEffect(() => {
    if (open) {
      setMenuItemId('')
      form.reset({ lines: [] })
    }
  }, [open, form])

  useEffect(() => {
    if (menuItemId) {
      form.reset({
        lines: (existingLines ?? []).map((l) => ({
          ingredientId: l.ingredientId,
          quantityRequired: l.quantityRequired,
          unit: l.unit,
        })),
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuItemId, existingLines])

  function addLine() {
    const first = ingredients[0]
    append({ ingredientId: first?.id ?? '', quantityRequired: 0, unit: first?.unit ?? 'pcs' })
  }

  function ingredientUnit(ingredientId: string) {
    return ingredients.find((i) => i.id === ingredientId)?.unit
  }

  async function onSubmit(values: RecipeFormValues) {
    try {
      await setRecipe.mutateAsync(values.lines)
      toast.success('Recipe saved')
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : 'Something went wrong.'
      form.setError('lines', { message })
      toast.error(message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Attach a recipe to a menu item</DialogTitle>
          <DialogDescription>
            Each line's unit must match the ingredient's own tracked unit exactly (no conversion in this version).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recipe-menu-item">Menu item</Label>
            <Select id="recipe-menu-item" value={menuItemId} onChange={(e) => setMenuItemId(e.target.value)}>
              <option value="">Choose a menu item...</option>
              {menuItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>

          {menuItemId && (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs">Ingredient</Label>
                      <Select
                        {...form.register(`lines.${index}.ingredientId` as const, {
                          onChange: (e) => {
                            const unit = ingredientUnit(e.target.value)
                            if (unit) form.setValue(`lines.${index}.unit`, unit)
                          },
                        })}
                      >
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="w-28 space-y-1">
                      <Label className="text-xs">Qty required</Label>
                      <Input
                        type="number"
                        step="0.001"
                        min={0}
                        {...form.register(`lines.${index}.quantityRequired` as const, { valueAsNumber: true })}
                      />
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {form.formState.errors.lines?.message && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.lines.message}</p>
              )}

              <Button type="button" variant="outline" size="sm" onClick={addLine} disabled={ingredients.length === 0}>
                <Plus className="h-4 w-4" /> Add ingredient
              </Button>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={setRecipe.isPending}>
                  {setRecipe.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save recipe
                </Button>
              </DialogFooter>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
