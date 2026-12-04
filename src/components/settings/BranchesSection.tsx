import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Pencil, Plus, Star } from 'lucide-react'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useBranches, useDeleteBranch } from '@/hooks/useSettings'
import { BranchFormDialog } from '@/components/settings/BranchFormDialog'
import type { RestaurantBranch } from '@/types/settings'

export function BranchesSection({ restaurantId, canManage }: { restaurantId: string; canManage: boolean }) {
  const { data: branches, isLoading } = useBranches(restaurantId)
  const deleteBranch = useDeleteBranch(restaurantId)
  const [form, setForm] = useState<{ open: boolean; branch: RestaurantBranch | null }>({
    open: false,
    branch: null,
  })
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleDelete(branch: RestaurantBranch) {
    setDeleteError(null)
    try {
      await deleteBranch.mutateAsync(branch.id)
      toast.success('Branch deleted')
    } catch (err) {
      const message = isAxiosError(err) ? (err.response?.data as { error?: { message?: string } })?.error?.message : undefined
      setDeleteError(message ?? 'Could not delete this branch.')
      toast.error(message ?? 'Could not delete this branch.')
    }
  }

  if (isLoading) {
    return <Skeleton className="h-48 w-full" />
  }

  const list = branches ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Branches</h2>
          <p className="text-sm text-muted-foreground">
            A restaurant can operate multiple branches. Exactly one is always the main branch.
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setForm({ open: true, branch: null })}>
            <Plus className="h-4 w-4" /> New branch
          </Button>
        )}
      </div>

      {deleteError && (
        <Card className="border-destructive/50">
          <CardContent className="py-3 text-sm text-destructive">{deleteError}</CardContent>
        </Card>
      )}

      {!list.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No branches yet</CardTitle>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-2">
          {list.map((branch) => (
            <Card key={branch.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <div className="flex items-center gap-2 font-medium">
                    {branch.name}
                    {branch.isMain && (
                      <Badge variant="accent" className="gap-1">
                        <Star className="h-3 w-3" /> Main
                      </Badge>
                    )}
                  </div>
                  {branch.address && <p className="text-sm text-muted-foreground">{branch.address}</p>}
                </div>
                {canManage && (
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setForm({ open: true, branch })}>
                      <Pencil className="h-4 w-4" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      disabled={list.length <= 1 || branch.isMain}
                      title={
                        list.length <= 1
                          ? 'Cannot delete the only branch'
                          : branch.isMain
                            ? 'Set another branch as main before deleting this one'
                            : undefined
                      }
                      onClick={() => handleDelete(branch)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {canManage && (
        <BranchFormDialog
          restaurantId={restaurantId}
          open={form.open}
          onOpenChange={(open) => setForm((s) => ({ ...s, open }))}
          branch={form.branch}
        />
      )}
    </div>
  )
}
