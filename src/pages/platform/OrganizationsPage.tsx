import { Link } from 'react-router-dom'
import { Building, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { StatCard } from '@/components/reports/ReportPrimitives'
import { CreateOrganizationDialog } from '@/components/platform/CreateOrganizationDialog'
import { usePlatformOrganizations } from '@/hooks/usePlatform'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function OrganizationsPage() {
  const { data: organizations, isLoading } = usePlatformOrganizations()

  const total = organizations?.length ?? 0
  const totalRestaurants = organizations?.reduce((sum, o) => sum + o.restaurantCount, 0) ?? 0
  const multiRestaurant = organizations?.filter((o) => o.restaurantCount > 1).length ?? 0

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Building}
        title="Organizations"
        description="The companies/brands that own one or more restaurants on the platform. Every restaurant belongs to exactly one organization, auto-created by default when a restaurant is provisioned alone."
        actions={<CreateOrganizationDialog />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total organizations" value={total} />
        <StatCard label="Restaurants across all orgs" value={totalRestaurants} />
        <StatCard label="Multi-restaurant organizations" value={multiRestaurant} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All organizations</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {!isLoading && (organizations?.length ?? 0) === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No organizations yet. Create the first one above.
            </p>
          )}

          {!isLoading && (organizations?.length ?? 0) > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 font-medium">Organization</th>
                    <th className="py-2 pr-4 font-medium">Contact</th>
                    <th className="py-2 pr-4 font-medium">Restaurants</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Created</th>
                    <th className="py-2 pr-4 font-medium text-right">&nbsp;</th>
                  </tr>
                </thead>
                <tbody>
                  {organizations!.map((org) => (
                    <tr key={org.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium">{org.name}</div>
                        <div className="text-xs text-muted-foreground">{org.code}</div>
                      </td>
                      <td className="py-3 pr-4">
                        {org.contactEmail || org.contactPhone ? (
                          <>
                            {org.contactEmail && <div>{org.contactEmail}</div>}
                            {org.contactPhone && <div className="text-xs text-muted-foreground">{org.contactPhone}</div>}
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground">No contact on record</span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {org.activeRestaurantCount} active / {org.restaurantCount} total
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={org.isActive ? 'secondary' : 'destructive'}>
                          {org.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">{formatDate(org.createdAt)}</td>
                      <td className="py-3 pr-4">
                        <div className="flex justify-end">
                          <Link
                            to={`/platform/organizations/${org.id}`}
                            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                          >
                            View <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
