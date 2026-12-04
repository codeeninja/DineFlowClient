import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { variantFormSchema, type VariantFormValues } from '@/validation/menuSchemas'
import { useAddVariant, useRemoveVariant, useUpdateVariant } from '@/hooks/useMenuItems'
import { toast, getErrorMessage } from '@/lib/toast'
import type { MenuItemVariant } from '@/types/menu'

export function VariantsManager({
  restaurantId,
  itemId,
  variants,
  canManage,
}: {
  restaurantId: string
  itemId: string
  variants: MenuItemVariant[]
  canManage: boolean
}) {
  const [adding, setAdding] = useState(false)
  const addVariant = useAddVariant(restaurantId)
  const updateVariant = useUpdateVariant(restaurantId)
  const removeVariant = useRemoveVariant(restaurantId)

  const form = useForm<VariantFormValues>({
    resolver: zodResolver(variantFormSchema),
    defaultValues: { name: '', priceDelta: 0, isDefault: false },
  })

  async function onSubmit(values: VariantFormValues) {
    try {
      await addVariant.mutateAsync({ itemId, payload: values })
      toast.success('Variant added')
      form.reset({ name: '', priceDelta: 0, isDefault: false })
      setAdding(false)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Variants</p>
        {canManage && !adding && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Add variant
          </Button>
        )}
      </div>

      {variants.length === 0 && !adding && (
        <p className="text-xs text-muted-foreground">
          No variants yet (e.g. "Half" / "Full", "Regular" / "Large").
        </p>
      )}

      <ul className="space-y-1.5">
        {variants.map((variant) => (
          <li
            key={variant.id}
            className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5 text-sm"
          >
            <span className="flex items-center gap-2">
              {variant.name}
              <span className="text-muted-foreground">
                {variant.priceDelta >= 0 ? '+' : ''}
                {variant.priceDelta.toFixed(2)}
              </span>
              {variant.isDefault && (
                <Badge variant="secondary" className="gap-1">
                  <Star className="h-3 w-3" /> Default
                </Badge>
              )}
            </span>
            {canManage && (
              <div className="flex items-center gap-2">
                {!variant.isDefault && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={updateVariant.isPending}
                    onClick={() =>
                      updateVariant.mutate(
                        { itemId, variantId: variant.id, payload: { isDefault: true } },
                        {
                          onSuccess: () => toast.success('Default variant updated'),
                          onError: (err) => toast.error(getErrorMessage(err)),
                        },
                      )
                    }
                  >
                    Make default
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive"
                  disabled={removeVariant.isPending}
                  onClick={() =>
                    removeVariant.mutate(
                      { itemId, variantId: variant.id },
                      {
                        onSuccess: () => toast.success('Variant removed'),
                        onError: (err) => toast.error(getErrorMessage(err)),
                      },
                    )
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {adding && (
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-wrap items-end gap-2 rounded-md border border-dashed border-border p-2.5">
          <div className="flex-1 min-w-[120px]">
            <Input placeholder="Name (e.g. Large)" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div className="w-28">
            <Input type="number" step="0.01" placeholder="+ Price" {...form.register('priceDelta', { valueAsNumber: true })} />
          </div>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Switch
              checked={form.watch('isDefault')}
              onCheckedChange={(v) => form.setValue('isDefault', v)}
            />
            Default
          </label>
          <Button type="submit" size="sm" disabled={addVariant.isPending}>
            Save
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>
            Cancel
          </Button>
        </form>
      )}
    </div>
  )
}
