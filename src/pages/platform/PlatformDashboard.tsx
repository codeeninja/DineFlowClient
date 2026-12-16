import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, Building2, CheckCircle2, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { StatCard } from '@/components/reports/ReportPrimitives'
import { CreateRestaurantDialog } from '@/components/platform/CreateRestaurantDialog'
import { ManageModulesDialog } from '@/components/platform/ManageModulesDialog'
import { usePlatformRestaurants, useUpdateRestaurantStatus } from '@/hooks/usePlatform'
import type { PlatformRestaurant } from '@/types/platform'
import { toast, getErrorMessage } from '@/lib/toast'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function PlatformDashboard() {
  const { data: restaurants, isLoading } = usePlatformRestaurants()
  const updateStatus = useUpdateRestaurantStatus()
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function handleToggle(restaurant: PlatformRestaurant) {
    const warning = restaurant.isActive
      ? `Deactivate "${restaurant.name}"? This immediately blocks its owner and staff from accessing DineFlow, even with valid logins already in hand.`
      : `Reactivate "${restaurant.name}"? This restores access for its owner and staff.`

    if (!window.confirm(warning)) return

    setPendingId(restaurant.id)
    try {
      await updateStatus.mutateAsync({ id: restaurant.id, isActive: !restaurant.isActive })
      toast.success(restaurant.isActive ? 'Restaurant deactivated' : 'Restaurant reactivated')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setPendingId(null)
    }
  }

  const active = restaurants?.filter((r) => r.isActive).length ?? 0
  const total = restaurants?.length ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Building2}
        title="Restaurants"
        description="Onboard new restaurant clients and manage account status across the platform."
        actions={<CreateRestaurantDialog />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total restaurants" value={total} />
        <StatCard label="Active" value={active} />
        <StatCard label="Deactivated" value={total - active} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All restaurants</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {!isLoading && (restaurants?.length ?? 0) === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No restaurants yet. Create the first one above.
            </p>
          )}

          {!isLoading && (restaurants?.length ?? 0) > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 font-medium">Restaurant</th>
                    <th className="py-2 pr-4 font-medium">Organization</th>
                    <th className="py-2 pr-4 font-medium">Owner</th>
                    <th className="py-2 pr-4 font-medium">Staff</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Created</th>
                    <th className="py-2 pr-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {restaurants!.map((restaurant) => {
                    const busy = pendingId === restaurant.id && updateStatus.isPending
                    return (
                      <tr key={restaurant.id} className="border-b border-border last:border-0">
                        <td className="py-3 pr-4">
                          <div className="font-medium">{restaurant.name}</div>
                          <div className="text-xs text-muted-foreground">{restaurant.slug}</div>
                        </td>
                        <td className="py-3 pr-4">
                          {restaurant.organization ? (
                            <Link
                              to={`/platform/organizations/${restaurant.organization.id}`}
                              className="text-sm font-medium text-primary hover:underline"
                            >
                              {restaurant.organization.name}
                            </Link>
                          ) : (
                            <span className="text-xs text-muted-foreground">No organization</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {restaurant.owner ? (
                            <>
                              <div>{restaurant.owner.name}</div>
                              <div className="text-xs text-muted-foreground">{restaurant.owner.email}</div>
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">No owner on record</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">{restaurant.staffCount}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={restaurant.isActive ? 'secondary' : 'destructive'}>
                            {restaurant.isActive ? 'Active' : 'Deactivated'}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">{formatDate(restaurant.createdAt)}</td>
                        <td className="py-3 pr-4">
                          <div className="flex justify-end gap-2">
                            <ManageModulesDialog restaurant={restaurant} />
                            <Button
                              size="sm"
                              variant={restaurant.isActive ? 'outline' : 'secondary'}
                              className={restaurant.isActive ? 'text-destructive hover:text-destructive' : ''}
                              disabled={busy}
                              onClick={() => handleToggle(restaurant)}
                            >
                              {busy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : restaurant.isActive ? (
                                <Ban className="h-3.5 w-3.5" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              {restaurant.isActive ? 'Deactivate' : 'Reactivate'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
