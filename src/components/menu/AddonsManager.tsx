import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { addonFormSchema, type AddonFormValues } from '@/validation/menuSchemas'
import { useAddAddon, useRemoveAddon, useUpdateAddon } from '@/hooks/useMenuItems'
import { toast, getErrorMessage } from '@/lib/toast'
import type { MenuItemAddon } from '@/types/menu'

export function AddonsManager({
  restaurantId,
  itemId,
  addons,
  canManage,
}: {
  restaurantId: string
  itemId: string
  addons: MenuItemAddon[]
  canManage: boolean
}) {
  const [adding, setAdding] = useState(false)
  const addAddon = useAddAddon(restaurantId)
  const updateAddon = useUpdateAddon(restaurantId)
  const removeAddon = useRemoveAddon(restaurantId)

  const form = useForm<AddonFormValues>({
    resolver: zodResolver(addonFormSchema),
    defaultValues: { name: '', price: 0, isAvailable: true },
  })

  async function onSubmit(values: AddonFormValues) {
    try {
      await addAddon.mutateAsync({ itemId, payload: values })
      toast.success('Add-on added')
      form.reset({ name: '', price: 0, isAvailable: true })
      setAdding(false)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Add-ons</p>
        {canManage && !adding && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Add add-on
          </Button>
        )}
      </div>

      {addons.length === 0 && !adding && (
        <p className="text-xs text-muted-foreground">No add-ons yet (e.g. "Extra cheese").</p>
      )}

      <ul className="space-y-1.5">
        {addons.map((addon) => (
          <li
            key={addon.id}
            className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5 text-sm"
          >
            <span className="flex items-center gap-2">
              {addon.name}
              <span className="text-muted-foreground">+{addon.price.toFixed(2)}</span>
              {!addon.isAvailable && (
                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                  Unavailable
                </span>
              )}
            </span>
            {canManage && (
              <div className="flex items-center gap-2">
                <Switch
                  checked={addon.isAvailable}
                  onCheckedChange={(v) =>
                    updateAddon.mutate(
                      { itemId, addonId: addon.id, payload: { isAvailable: v } },
                      {
                        onSuccess: () => toast.success(v ? 'Add-on marked available' : 'Add-on marked unavailable'),
                        onError: (err) => toast.error(getErrorMessage(err)),
                      },
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive"
                  disabled={removeAddon.isPending}
                  onClick={() =>
                    removeAddon.mutate(
                      { itemId, addonId: addon.id },
                      {
                        onSuccess: () => toast.success('Add-on removed'),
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
            <Input placeholder="Name (e.g. Extra cheese)" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div className="w-28">
            <Input type="number" step="0.01" placeholder="Price" {...form.register('price', { valueAsNumber: true })} />
          </div>
          <Button type="submit" size="sm" disabled={addAddon.isPending}>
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
