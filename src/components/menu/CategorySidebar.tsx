import { useState } from 'react'
import { ChevronDown, ChevronUp, FolderPlus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { CategoryFormDialog } from '@/components/menu/CategoryFormDialog'
import { DeleteCategoryDialog } from '@/components/menu/DeleteCategoryDialog'
import { useCategories, useReorderCategories } from '@/hooks/useCategories'
import { toast, getErrorMessage } from '@/lib/toast'
import type { Category } from '@/types/menu'

export function CategorySidebar({
  restaurantId,
  canManage,
  selectedCategoryId,
  onSelectCategory,
}: {
  restaurantId: string
  canManage: boolean
  selectedCategoryId: string | null
  onSelectCategory: (categoryId: string | null) => void
}) {
  const { data: categories, isLoading } = useCategories(restaurantId)
  const reorder = useReorderCategories(restaurantId)

  const [formOpen, setFormOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null)

  function openCreate() {
    setEditingCategory(null)
    setFormOpen(true)
  }

  function openEdit(category: Category) {
    setEditingCategory(category)
    setFormOpen(true)
  }

  function move(category: Category, direction: -1 | 1) {
    if (!categories) return
    const sorted = [...categories].sort((a, b) => a.displayOrder - b.displayOrder)
    const index = sorted.findIndex((c) => c.id === category.id)
    const swapWith = sorted[index + direction]
    if (!swapWith) return
    reorder.mutate(
      [
        { id: category.id, displayOrder: swapWith.displayOrder },
        { id: swapWith.id, displayOrder: category.displayOrder },
      ],
      {
        onSuccess: () => toast.success('Category order updated'),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    )
  }

  return (
    <Card className="h-fit">
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base">Categories</CardTitle>
        {canManage && (
          <Button type="button" variant="ghost" size="sm" onClick={openCreate}>
            <FolderPlus className="h-4 w-4" /> New
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-1">
        {isLoading && (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        )}

        {!isLoading && categories?.length === 0 && (
          <p className="text-sm text-muted-foreground">No categories yet. Create one to get started.</p>
        )}

        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className={`w-full rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
            selectedCategoryId === null ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
          }`}
        >
          All items
        </button>

        {categories
          ?.slice()
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((category, index, arr) => (
            <div
              key={category.id}
              className={`group flex items-center justify-between gap-1 rounded-md px-1 py-1 text-sm transition-colors ${
                selectedCategoryId === category.id ? 'bg-primary/10' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-secondary"
              >
                <span className={`truncate ${!category.isActive ? 'text-muted-foreground line-through' : ''}`}>
                  {category.name}
                </span>
                <Badge variant="secondary" className="shrink-0">
                  {category.itemCount ?? 0}
                </Badge>
              </button>

              {canManage && (
                <div className="flex shrink-0 items-center opacity-0 group-hover:opacity-100">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => move(category, -1)}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={index === arr.length - 1 || reorder.isPending}
                    onClick={() => move(category, 1)}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(category)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive"
                    onClick={() => setDeletingCategory(category)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          ))}
      </CardContent>

      {canManage && (
        <>
          <CategoryFormDialog
            restaurantId={restaurantId}
            open={formOpen}
            onOpenChange={setFormOpen}
            category={editingCategory}
          />
          <DeleteCategoryDialog
            restaurantId={restaurantId}
            open={!!deletingCategory}
            onOpenChange={(open) => !open && setDeletingCategory(null)}
            category={deletingCategory}
            otherCategories={(categories ?? []).filter((c) => c.id !== deletingCategory?.id)}
          />
        </>
      )}
    </Card>
  )
}
