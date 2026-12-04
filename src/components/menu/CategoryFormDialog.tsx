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
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { categoryFormSchema, type CategoryFormValues } from '@/validation/menuSchemas'
import { useCreateCategory, useUpdateCategory } from '@/hooks/useCategories'
import type { Category } from '@/types/menu'

export function CategoryFormDialog({
  restaurantId,
  open,
  onOpenChange,
  category,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a category to edit it; omit to create a new one. */
  category?: Category | null
}) {
  const isEditing = !!category
  const createCategory = useCreateCategory(restaurantId)
  const updateCategory = useUpdateCategory(restaurantId)
  const pending = createCategory.isPending || updateCategory.isPending

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: '', description: '', isActive: true },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: category?.name ?? '',
        description: category?.description ?? '',
        isActive: category?.isActive ?? true,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category])

  async function onSubmit(values: CategoryFormValues) {
    const payload = { ...values, description: values.description || null }
    try {
      if (isEditing && category) {
        await updateCategory.mutateAsync({ categoryId: category.id, payload })
        toast.success('Category updated')
      } else {
        await createCategory.mutateAsync(payload)
        toast.success('Category created')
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
          <DialogTitle>{isEditing ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogDescription>
            Categories group your menu items (e.g. Starters, Mains, Desserts).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="category-name">Name</Label>
            <Input id="category-name" placeholder="Starters" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-description">Description (optional)</Label>
            <Textarea id="category-description" rows={2} {...form.register('description')} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.watch('isActive')} onCheckedChange={(v) => form.setValue('isActive', v)} />
            Active (visible to customers and staff)
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
