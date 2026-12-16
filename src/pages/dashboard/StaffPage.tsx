import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Ban, CheckCircle2, Loader2, ShieldAlert, UserCog } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { AddStaffDialog } from '@/components/staff/AddStaffDialog'
import { PageAccessManager } from '@/components/staff/PageAccessManager'
import { useStaffList, useUpdateStaffMember } from '@/hooks/useStaff'
import { useAssignableRoles } from '@/hooks/useCustomRoles'
import { useCanManageStaff } from '@/hooks/useStaffPermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import { roleDisplayLabel } from '@/validation/staffSchemas'
import { toast, getErrorMessage } from '@/lib/toast'
import type { StaffMember } from '@/types/auth'

function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function StaffPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageStaff()
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)

  const { data, error, isLoading } = useStaffList(restaurant?.id)
  const updateStaff = useUpdateStaffMember(restaurant?.id)
  const { data: assignableRoles } = useAssignableRoles(restaurant?.id)

  const forbidden = isAxiosError(error) && error.response?.status === 403

  async function handleRoleChange(member: StaffMember, roleName: string) {
    if (roleName === member.role.name) return
    setPendingUserId(member.user.id)
    try {
      await updateStaff.mutateAsync({ userId: member.user.id, payload: { roleName } })
      toast.success('Staff role updated')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingUserId(null)
    }
  }

  async function handleToggleActive(member: StaffMember) {
    const warning = member.isActive
      ? `Deactivate ${member.user.name}? They will immediately lose access to the dashboard, even with a valid login already in hand.`
      : `Reactivate ${member.user.name}? This restores their access.`

    if (!window.confirm(warning)) return

    setPendingUserId(member.user.id)
    try {
      await updateStaff.mutateAsync({ userId: member.user.id, payload: { isActive: !member.isActive } })
      toast.success(member.isActive ? 'Staff member deactivated' : 'Staff member reactivated')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingUserId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UserCog}
        title="Staff"
        description={
          <>
            Members of {restaurant?.name ?? 'your restaurant'}. This list is fetched live from the backend's
            role-protected <code className="rounded bg-secondary px-1 py-0.5 text-xs">/api/restaurants/:id/staff</code>{' '}
            routes (view: Owner / Manager; add, role change and deactivate: Owner only) - add your real team members
            below rather than relying on the seeded demo accounts.
          </>
        }
        actions={canManage && restaurant ? <AddStaffDialog restaurantId={restaurant.id} /> : undefined}
      />

      {forbidden && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <ShieldAlert className="h-5 w-5 text-destructive" />
            <div>
              <CardTitle className="text-base text-destructive">Access denied</CardTitle>
              <CardDescription>
                Your role does not have the <code>staff.view</code> permission for this restaurant. This is
                enforced by the backend, not just hidden in the UI.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {!forbidden && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCog className="h-4 w-4" /> Team members
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {isLoading && (
              <div className="space-y-2 py-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            )}
            {!isLoading && data?.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">No staff members yet.</p>
            )}
            {data?.map((member) => {
              const isOwner = member.role.name === 'owner'
              const busy = updateStaff.isPending && pendingUserId === member.user.id
              return (
                <div
                  key={member.restaurantUserId}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-secondary/60 ${
                    member.isActive ? '' : 'opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback>{initials(member.user.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">
                        {member.user.name}
                        {!member.isActive && (
                          <Badge variant="destructive" className="ml-2 align-middle text-[10px]">
                            Deactivated
                          </Badge>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{member.user.email}</p>
                    </div>
                  </div>

                  {canManage && !isOwner ? (
                    <div className="flex items-center gap-2">
                      <Select
                        className="h-9 w-40"
                        value={member.role.name}
                        disabled={busy}
                        onChange={(e) => handleRoleChange(member, e.target.value)}
                      >
                        {/* The member's CURRENT role is always included, even
                            if it's since been deleted/renamed as a custom
                            role, so the <select> never silently jumps to a
                            different value. */}
                        {!assignableRoles?.some((r) => r.name === member.role.name) && (
                          <option value={member.role.name}>{roleDisplayLabel(member.role.name)}</option>
                        )}
                        {assignableRoles?.map((role) => (
                          <option key={role.id} value={role.name}>
                            {roleDisplayLabel(role.name)}
                            {!role.isSystemRole ? ' (custom)' : ''}
                          </option>
                        ))}
                      </Select>
                      <Button
                        size="sm"
                        variant={member.isActive ? 'outline' : 'secondary'}
                        className={member.isActive ? 'text-destructive hover:text-destructive' : ''}
                        disabled={busy}
                        onClick={() => handleToggleActive(member)}
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : member.isActive ? (
                          <Ban className="h-3.5 w-3.5" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {member.isActive ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    </div>
                  ) : (
                    <Badge variant="secondary" className="uppercase tracking-wide">
                      {member.role.name.replace('_', ' ')}
                    </Badge>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {!forbidden && canManage && restaurant && <PageAccessManager restaurantId={restaurant.id} />}
    </div>
  )
}
