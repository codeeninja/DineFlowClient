import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { useDeleteCategory } from '@/hooks/useCategories'
import { toast, getErrorMessage } from '@/lib/toast'
import type { Category } from '@/types/menu'

/**
 * The backend refuses to delete a category that still has menu items unless
 * the caller passes force=true (delete the items too) or reassignTo=<id>
 * (move the items to another category first). This dialog surfaces that
 * choice instead of just showing a raw 409 error.
 */
export function DeleteCategoryDialog({
  restaurantId,
  open,
  onOpenChange,
  category,
  otherCategories,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  category: Category | null
  otherCategories: Category[]
}) {
  const [mode, setMode] = useState<'reassign' | 'force'>('reassign')
  const [reassignTo, setReassignTo] = useState('')
  const deleteCategory = useDeleteCategory(restaurantId)

  if (!category) return null

  const hasItems = (category.itemCount ?? 0) > 0

  async function handleConfirm() {
    if (!category) return
    try {
      if (hasItems && mode === 'reassign') {
        await deleteCategory.mutateAsync({ categoryId: category.id, reassignTo: reassignTo || undefined })
      } else if (hasItems && mode === 'force') {
        await deleteCategory.mutateAsync({ categoryId: category.id, force: true })
      } else {
        await deleteCategory.mutateAsync({ categoryId: category.id })
      }
      toast.success('Category deleted')
      onOpenChange(false)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" /> Delete "{category.name}"?
          </DialogTitle>
          <DialogDescription>
            {hasItems
              ? `This category still has ${category.itemCount} menu item(s). Choose what to do with them.`
              : 'This cannot be undone.'}
          </DialogDescription>
        </DialogHeader>

        {hasItems && (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={mode === 'reassign'}
                onChange={() => setMode('reassign')}
                disabled={otherCategories.length === 0}
              />
              Move its items to another category
            </label>
            {mode === 'reassign' && (
              <div className="space-y-2 pl-6">
                <Label htmlFor="reassign-to">Move to</Label>
                <Select id="reassign-to" value={reassignTo} onChange={(e) => setReassignTo(e.target.value)}>
                  <option value="">Choose a category...</option>
                  {otherCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <label className="flex items-center gap-2 text-sm">
              <input type="radio" checked={mode === 'force'} onChange={() => setMode('force')} />
              Delete the category and all its items
            </label>
          </div>
        )}

        {deleteCategory.isError && (
          <p className="text-sm font-medium text-destructive">
            Something went wrong. Please try again.
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteCategory.isPending || (hasItems && mode === 'reassign' && !reassignTo)}
            onClick={handleConfirm}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
