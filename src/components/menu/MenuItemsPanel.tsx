import { useMemo, useState } from 'react'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MenuItemRow } from '@/components/menu/MenuItemRow'
import { MenuItemFormDialog } from '@/components/menu/MenuItemFormDialog'
import { useDeleteMenuItem, useMenuItems, useSetMenuItemAvailability } from '@/hooks/useMenuItems'
import { toast, getErrorMessage } from '@/lib/toast'
import type { Category } from '@/types/menu'

export function MenuItemsPanel({
  restaurantId,
  categories,
  selectedCategoryId,
  canManage,
}: {
  restaurantId: string
  categories: Category[]
  selectedCategoryId: string | null
  canManage: boolean
}) {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const debounceSearch = useDebouncedCallback((value: string) => setSearch(value), 300)

  const [formOpen, setFormOpen] = useState(false)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({ categoryId: selectedCategoryId ?? undefined, search: search || undefined }),
    [selectedCategoryId, search],
  )

  const { data, isLoading } = useMenuItems(restaurantId, filters)
  const setAvailability = useSetMenuItemAvailability(restaurantId)
  const deleteItem = useDeleteMenuItem(restaurantId)

  // Re-derive the item being edited from live query data so changes made by
  // the nested variants/addons managers are reflected without re-opening
  // the dialog.
  const editingItem = data?.items.find((i) => i.id === editingItemId) ?? null

  function openCreate() {
    setEditingItemId(null)
    setFormOpen(true)
  }

  function openEdit(itemId: string) {
    setEditingItemId(itemId)
    setFormOpen(true)
  }

  async function confirmDelete(itemId: string) {
    setPendingDeleteId(itemId)
    try {
      await deleteItem.mutateAsync(itemId)
      toast.success('Menu item deleted')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingDeleteId(null)
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">Menu items</CardTitle>
        <div className="flex flex-1 items-center gap-2 sm:flex-none">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search items..."
              className="pl-8"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                debounceSearch(e.target.value)
              }}
            />
          </div>
          {canManage && (
            <Button type="button" onClick={openCreate} disabled={categories.length === 0}>
              <Plus className="h-4 w-4" /> New item
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {canManage && categories.length === 0 && (
          <p className="text-sm text-muted-foreground">Create a category first before adding menu items.</p>
        )}

        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        )}

        {!isLoading && data?.items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {search ? 'No items match your search.' : 'No menu items yet.'}
          </p>
        )}

        {data?.items.map((item) => (
          <MenuItemRow
            key={item.id}
            item={item}
            canManage={canManage}
            onEdit={() => openEdit(item.id)}
            onDelete={() => confirmDelete(item.id)}
            onToggleAvailability={(isAvailable) =>
              setAvailability.mutate(
                { itemId: item.id, isAvailable },
                {
                  onSuccess: () => toast.success(isAvailable ? 'Item marked available' : 'Item marked unavailable'),
                  onError: (err) => toast.error(getErrorMessage(err)),
                },
              )
            }
            togglingAvailability={setAvailability.isPending && setAvailability.variables?.itemId === item.id}
          />
        ))}

        {deleteItem.isPending && pendingDeleteId && (
          <p className="text-xs text-muted-foreground">Deleting...</p>
        )}
      </CardContent>

      {canManage && (
        <MenuItemFormDialog
          restaurantId={restaurantId}
          open={formOpen}
          onOpenChange={setFormOpen}
          item={editingItem}
          categories={categories}
          defaultCategoryId={selectedCategoryId}
          canManage={canManage}
        />
      )}
    </Card>
  )
}
