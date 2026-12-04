import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2, Sparkles } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { VariantsManager } from '@/components/menu/VariantsManager'
import { AddonsManager } from '@/components/menu/AddonsManager'
import { menuItemFormSchema, type MenuItemFormValues } from '@/validation/menuSchemas'
import { useCreateMenuItem, useGenerateMenuDescription, useUpdateMenuItem } from '@/hooks/useMenuItems'
import { toast } from '@/lib/toast'
import type { Category, MenuItem } from '@/types/menu'

export function MenuItemFormDialog({
  restaurantId,
  open,
  onOpenChange,
  item,
  categories,
  defaultCategoryId,
  canManage,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass an item to edit it; omit to create a new one. */
  item?: MenuItem | null
  categories: Category[]
  defaultCategoryId?: string | null
  canManage: boolean
}) {
  const isEditing = !!item
  const createItem = useCreateMenuItem(restaurantId)
  const updateItem = useUpdateMenuItem(restaurantId)
  const generateDescription = useGenerateMenuDescription(restaurantId)
  const pending = createItem.isPending || updateItem.isPending
  const [aiDescriptionError, setAiDescriptionError] = useState<string | null>(null)

  const form = useForm<MenuItemFormValues>({
    resolver: zodResolver(menuItemFormSchema),
    defaultValues: {
      categoryId: '',
      name: '',
      description: '',
      basePrice: 0,
      imageUrl: '',
      gstRate: 0,
      isVegetarian: false,
      isVegan: false,
      isAvailable: true,
      allergensInput: '',
      prepTimeMinutes: undefined,
      isBestseller: false,
      dineInAvailable: true,
      takeawayAvailable: true,
      deliveryAvailable: true,
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      categoryId: item?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? '',
      name: item?.name ?? '',
      description: item?.description ?? '',
      basePrice: item?.basePrice ?? 0,
      imageUrl: item?.imageUrl ?? '',
      gstRate: item?.gstRate ?? 0,
      isVegetarian: item?.isVegetarian ?? false,
      isVegan: item?.isVegan ?? false,
      isAvailable: item?.isAvailable ?? true,
      allergensInput: item?.allergens?.join(', ') ?? '',
      prepTimeMinutes: item?.prepTimeMinutes ?? undefined,
      isBestseller: item?.isBestseller ?? false,
      dineInAvailable: item?.dineInAvailable ?? true,
      takeawayAvailable: item?.takeawayAvailable ?? true,
      deliveryAvailable: item?.deliveryAvailable ?? true,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item])

  async function onSubmit(values: MenuItemFormValues) {
    const allergens = values.allergensInput
      ? values.allergensInput
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
      : []

    const payload = {
      categoryId: values.categoryId,
      name: values.name,
      description: values.description || null,
      basePrice: values.basePrice,
      imageUrl: values.imageUrl || null,
      gstRate: values.gstRate,
      isVegetarian: values.isVegetarian,
      isVegan: values.isVegan,
      isAvailable: values.isAvailable,
      allergens,
      // `valueAsNumber` turns a blank input into NaN rather than undefined.
      prepTimeMinutes:
        values.prepTimeMinutes === undefined || Number.isNaN(values.prepTimeMinutes) ? null : values.prepTimeMinutes,
      isBestseller: values.isBestseller,
      dineInAvailable: values.dineInAvailable,
      takeawayAvailable: values.takeawayAvailable,
      deliveryAvailable: values.deliveryAvailable,
    }

    try {
      if (isEditing && item) {
        await updateItem.mutateAsync({ itemId: item.id, payload })
        toast.success('Menu item updated')
      } else {
        await createItem.mutateAsync(payload)
        toast.success('Menu item created')
        onOpenChange(false)
      }
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('name', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  // "AI drafts, human approves": this only fills the (still-editable)
  // description textarea - nothing is saved until the staff member reviews
  // it and submits the form as normal. Reuses whatever's already typed in
  // the description box as raw notes/ingredients input if present, so it's
  // useful both for a blank new item and for tidying up a rough draft.
  async function handleGenerateDescription() {
    setAiDescriptionError(null)
    const name = form.getValues('name')?.trim()
    if (!name) {
      form.setError('name', { message: 'Enter a name first so AI has something to describe' })
      return
    }
    const category = categories.find((c) => c.id === form.getValues('categoryId'))?.name
    const notes = form.getValues('description')?.trim() || undefined

    try {
      const description = await generateDescription.mutateAsync({ name, category, notes })
      if (description) {
        form.setValue('description', description, { shouldDirty: true })
      } else {
        setAiDescriptionError("Couldn't generate a description right now - please write your own.")
      }
    } catch {
      setAiDescriptionError("Couldn't generate a description right now - please write your own.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit "${item?.name}"` : 'New menu item'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Changes save immediately per field group below.'
              : 'Create the item first, then add variants and add-ons.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="item-category">Category</Label>
              <Select id="item-category" {...form.register('categoryId')}>
                {categories.length === 0 && <option value="">Create a category first</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {form.formState.errors.categoryId && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.categoryId.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-name">Name</Label>
              <Input id="item-name" placeholder="Margherita Pizza" {...form.register('name')} />
              {form.formState.errors.name && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="item-description">Description</Label>
              {canManage && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-xs font-medium text-primary hover:bg-primary/10"
                  disabled={generateDescription.isPending}
                  onClick={handleGenerateDescription}
                >
                  {generateDescription.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate with AI
                </Button>
              )}
            </div>
            <Textarea id="item-description" rows={2} {...form.register('description')} />
            {aiDescriptionError && <p className="text-xs text-muted-foreground">{aiDescriptionError}</p>}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="item-price">Base price</Label>
              <Input id="item-price" type="number" step="0.01" {...form.register('basePrice', { valueAsNumber: true })} />
              {form.formState.errors.basePrice && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.basePrice.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-gst">GST rate (%)</Label>
              <Input id="item-gst" type="number" step="0.01" {...form.register('gstRate', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-prep">Prep time (min)</Label>
              <Input id="item-prep" type="number" {...form.register('prepTimeMinutes', { valueAsNumber: true })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-image">Image URL (optional)</Label>
            <Input id="item-image" placeholder="https://..." {...form.register('imageUrl')} />
            {form.formState.errors.imageUrl && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.imageUrl.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-allergens">Allergens (comma-separated)</Label>
            <Input id="item-allergens" placeholder="gluten, dairy, peanuts" {...form.register('allergensInput')} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(
              [
                ['isVegetarian', 'Vegetarian'],
                ['isVegan', 'Vegan'],
                ['isBestseller', 'Bestseller'],
                ['isAvailable', 'Available'],
                ['dineInAvailable', 'Dine-in'],
                ['takeawayAvailable', 'Takeaway'],
                ['deliveryAvailable', 'Delivery'],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="flex items-center gap-2 text-sm">
                <Switch checked={form.watch(field)} onCheckedChange={(v) => form.setValue(field, v)} />
                {label}
              </label>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {isEditing ? 'Close' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={pending || categories.length === 0}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create item'}
            </Button>
          </DialogFooter>
        </form>

        {isEditing && item && (
          <>
            <Separator />
            <VariantsManager restaurantId={restaurantId} itemId={item.id} variants={item.variants} canManage={canManage} />
            <Separator />
            <AddonsManager restaurantId={restaurantId} itemId={item.id} addons={item.addons} canManage={canManage} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
