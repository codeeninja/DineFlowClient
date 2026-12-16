import { useState } from 'react'
import { KeyRound, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  useRolePageAccessMatrix,
  useUpdateRolePageAccess,
  useUserPageAccess,
  useUpdateUserPageAccess,
} from '@/hooks/usePageAccess'
import { useStaffList } from '@/hooks/useStaff'
import { toast, getErrorMessage } from '@/lib/toast'

type View = 'roles' | 'users'

function segmentButtonClass(active: boolean) {
  return cn(
    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
    active ? 'bg-primary text-primary-foreground' : 'text-foreground/70 hover:bg-secondary',
  )
}

/**
 * Page-level access control admin UI (see server/src/constants/pageAccess.ts
 * and server/src/services/pageAccessService.ts): a role x page matrix for
 * setting defaults for everyone in a role, plus a per-user view for granting
 * or denying one specific staff member an exception. Lives here (inside Staff
 * management) rather than as its own top-level nav item - it's one more lever
 * on "who can do what" for this restaurant's team, the same bar as the
 * role/active-status controls above it on this page.
 */
export function PageAccessManager({ restaurantId }: { restaurantId: string }) {
  const [view, setView] = useState<View>('roles')

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4" /> Page Access
          </CardTitle>
          <div className="inline-flex rounded-lg border border-border p-0.5">
            <button type="button" onClick={() => setView('roles')} className={segmentButtonClass(view === 'roles')}>
              Role defaults
            </button>
            <button type="button" onClick={() => setView('users')} className={segmentButtonClass(view === 'users')}>
              Per-user overrides
            </button>
          </div>
        </div>
        <CardDescription>
          Control which dashboard pages each role can see by default, and grant or deny an individual staff
          member an exception without changing their role for everyone else. This only controls page
          visibility - each page's own actions still obey DineFlow's existing permissions (e.g.{' '}
          <code className="rounded bg-secondary px-1 py-0.5 text-xs">staff.manage</code>,{' '}
          <code className="rounded bg-secondary px-1 py-0.5 text-xs">reports.view</code>).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {view === 'roles' ? <RoleMatrixView restaurantId={restaurantId} /> : <UserOverridesView restaurantId={restaurantId} />}
      </CardContent>
    </Card>
  )
}

function RoleMatrixView({ restaurantId }: { restaurantId: string }) {
  const { data, isLoading, error } = useRolePageAccessMatrix(restaurantId)
  const updateRole = useUpdateRolePageAccess(restaurantId)
  const [pendingKey, setPendingKey] = useState<string | null>(null)

  async function handleToggle(roleId: string, pageKey: string, next: boolean) {
    const key = `${roleId}:${pageKey}`
    setPendingKey(key)
    try {
      await updateRole.mutateAsync({ roleId, pageKey, isAllowed: next })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingKey(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-2 py-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  if (!data) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {error ? getErrorMessage(error) : 'Could not load the role matrix.'}
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 bg-card px-2 py-2 text-left text-xs font-medium text-muted-foreground">
              Page
            </th>
            {data.roles.map((role) => (
              <th key={role.roleId} className="px-2 py-2 text-center text-xs font-medium capitalize text-muted-foreground">
                {role.roleName.replace(/_/g, ' ')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.pages.map((page) => (
            <tr key={page.key} className="border-t border-border">
              <td className="sticky left-0 bg-card px-2 py-2 font-medium">{page.label}</td>
              {data.roles.map((role) => {
                const cell = role.pages[page.key]
                const cellKey = `${role.roleId}:${page.key}`
                const busy = pendingKey === cellKey && updateRole.isPending
                return (
                  <td key={role.roleId} className="px-2 py-2 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <Switch
                        checked={cell?.isAllowed ?? false}
                        disabled={busy}
                        onCheckedChange={(next) => handleToggle(role.roleId, page.key, next)}
                        className={cell?.isOverridden ? 'ring-2 ring-primary/60 ring-offset-1 ring-offset-card' : undefined}
                      />
                      {busy && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">
        A switch outlined in the primary color has been explicitly overridden for that role in this restaurant;
        a plain switch is still using DineFlow's built-in default.
      </p>
    </div>
  )
}

function UserOverridesView({ restaurantId }: { restaurantId: string }) {
  const { data: staff, isLoading: staffLoading } = useStaffList(restaurantId)
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const effectiveUserId = selectedUserId || staff?.[0]?.user.id

  const { data: rows, isLoading } = useUserPageAccess(restaurantId, effectiveUserId)
  const updateUser = useUpdateUserPageAccess(restaurantId, effectiveUserId)
  const [pendingKey, setPendingKey] = useState<string | null>(null)

  async function handleToggle(pageKey: string, next: boolean) {
    setPendingKey(pageKey)
    try {
      await updateUser.mutateAsync({ pageKey, isAllowed: next })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingKey(null)
    }
  }

  if (staffLoading) {
    return <Skeleton className="h-10 w-64" />
  }

  if (!staff || staff.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No staff members yet.</p>
  }

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Select value={effectiveUserId ?? ''} onChange={(e) => setSelectedUserId(e.target.value)}>
          {staff.map((member) => (
            <option key={member.user.id} value={member.user.id}>
              {member.user.name} ({member.role.name.replace(/_/g, ' ')})
            </option>
          ))}
        </Select>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      )}

      {!isLoading && rows && (
        <div className="space-y-1">
          {rows.map((row) => {
            const busy = pendingKey === row.pageKey && updateUser.isPending
            return (
              <div
                key={row.pageKey}
                className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-secondary/60"
              >
                <div>
                  <p className="text-sm font-medium">{row.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.isPersonalOverride ? 'Personal override' : 'Inherited from role'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {row.isPersonalOverride && (
                    <Badge variant="secondary" className="text-[10px]">
                      override
                    </Badge>
                  )}
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : (
                    <Switch checked={row.isAllowed} onCheckedChange={(next) => handleToggle(row.pageKey, next)} />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
