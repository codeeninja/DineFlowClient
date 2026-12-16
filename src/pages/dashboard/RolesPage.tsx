import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Pencil, Plus, ShieldAlert, ShieldCheck, Trash2, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { CustomRoleDialog } from '@/components/roles/CustomRoleDialog'
import { useCustomRoles, useDeleteCustomRole } from '@/hooks/useCustomRoles'
import { useCanManageStaff } from '@/hooks/useStaffPermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import { toast, getErrorMessage } from '@/lib/toast'
import type { CustomRole } from '@/types/roles'

export default function RolesPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageStaff()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<CustomRole | undefined>(undefined)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const { data, error, isLoading } = useCustomRoles(restaurant?.id)
  const deleteRole = useDeleteCustomRole(restaurant?.id)

  const forbidden = isAxiosError(error) && error.response?.status === 403

  function openCreate() {
    setEditingRole(undefined)
    setDialogOpen(true)
  }

  function openEdit(role: CustomRole) {
    setEditingRole(role)
    setDialogOpen(true)
  }

  async function handleDelete(role: CustomRole) {
    const warning =
      role.staffCount > 0
        ? `"${role.name}" cannot be deleted while ${role.staffCount} staff member(s) hold it - reassign them first.`
        : `Delete the "${role.name}" role? This cannot be undone.`

    if (role.staffCount > 0) {
      toast.error(warning)
      return
    }
    if (!window.confirm(warning)) return

    setPendingDeleteId(role.id)
    try {
      await deleteRole.mutateAsync(role.id)
      toast.success('Role deleted')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingDeleteId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        title="Custom Roles"
        description={
          <>
            Compose your own restaurant-scoped roles from DineFlow's existing permissions. Built-in roles (Owner,
            Manager, Cashier, Kitchen Staff, Waiter) are managed by the platform and aren't shown here - this page is
            only for roles your restaurant creates.
          </>
        }
        actions={canManage && restaurant ? (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Create custom role
          </Button>
        ) : undefined}
      />

      {forbidden && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <ShieldAlert className="h-5 w-5 text-destructive" />
            <div>
              <CardTitle className="text-base text-destructive">Access denied</CardTitle>
              <CardDescription>
                Your role does not have permission to manage custom roles for this restaurant.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {!forbidden && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4" /> Your custom roles
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {isLoading && (
              <div className="space-y-2 py-1">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            )}
            {!isLoading && data?.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No custom roles yet. Create one to assign staff a hand-picked set of permissions.
              </p>
            )}
            {data?.map((role) => {
              const busy = pendingDeleteId === role.id && deleteRole.isPending
              return (
                <div
                  key={role.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-secondary/60"
                >
                  <div>
                    <p className="text-sm font-medium">{role.name}</p>
                    {role.description && <p className="text-xs text-muted-foreground">{role.description}</p>}
                    <div className="mt-1 flex gap-2">
                      <Badge variant="secondary" className="text-[10px]">
                        {role.permissionCount} permission{role.permissionCount === 1 ? '' : 's'}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {role.staffCount} staff member{role.staffCount === 1 ? '' : 's'}
                      </Badge>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(role)}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => handleDelete(role)}
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {restaurant && (
        <CustomRoleDialog
          restaurantId={restaurant.id}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          role={editingRole}
        />
      )}
    </div>
  )
}
