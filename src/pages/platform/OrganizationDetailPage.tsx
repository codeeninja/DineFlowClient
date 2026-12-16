import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Ban, Building, CheckCircle2, Loader2, Mail, MapPin, Phone, ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { StatCard } from '@/components/reports/ReportPrimitives'
import { usePlatformOrganization, useUpdateOrganization } from '@/hooks/usePlatform'
import { toast, getErrorMessage } from '@/lib/toast'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: organization, isLoading } = usePlatformOrganization(id)
  const updateOrganization = useUpdateOrganization(id)
  const [togglePending, setTogglePending] = useState(false)

  async function handleToggle() {
    if (!organization) return
    const warning = organization.isActive
      ? `Deactivate "${organization.name}"? This is a record-keeping flag only - it does NOT deactivate the restaurants under it.`
      : `Reactivate "${organization.name}"?`
    if (!window.confirm(warning)) return

    setTogglePending(true)
    try {
      await updateOrganization.mutateAsync({ isActive: !organization.isActive })
      toast.success(organization.isActive ? 'Organization deactivated' : 'Organization reactivated')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setTogglePending(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!organization) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/platform/organizations')}>
          <ArrowLeft className="h-4 w-4" /> Back to organizations
        </Button>
        <p className="text-sm text-muted-foreground">Organization not found.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/platform/organizations')}>
        <ArrowLeft className="h-4 w-4" /> Back to organizations
      </Button>

      <PageHeader
        icon={Building}
        title={organization.name}
        description={`Code: ${organization.code}`}
        actions={
          <Button
            size="sm"
            variant={organization.isActive ? 'outline' : 'secondary'}
            className={organization.isActive ? 'text-destructive hover:text-destructive' : ''}
            disabled={togglePending}
            onClick={handleToggle}
          >
            {togglePending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : organization.isActive ? (
              <Ban className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {organization.isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total restaurants" value={organization.restaurantCount} />
        <StatCard label="Active restaurants" value={organization.activeRestaurantCount} />
        <StatCard label="Status" value={<Badge variant={organization.isActive ? 'secondary' : 'destructive'}>{organization.isActive ? 'Active' : 'Deactivated'}</Badge>} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contact details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-muted-foreground" />
            {organization.contactEmail || <span className="text-muted-foreground">No contact email</span>}
          </div>
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-muted-foreground" />
            {organization.contactPhone || <span className="text-muted-foreground">No contact phone</span>}
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            {organization.country || <span className="text-muted-foreground">No country on record</span>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Restaurants under this organization</CardTitle>
        </CardHeader>
        <CardContent>
          {organization.restaurants.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No restaurants under this organization yet.
            </p>
          )}

          {organization.restaurants.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 font-medium">Restaurant</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {organization.restaurants.map((restaurant) => (
                    <tr key={restaurant.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium">{restaurant.name}</div>
                        <div className="text-xs text-muted-foreground">{restaurant.slug}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={restaurant.isActive ? 'secondary' : 'destructive'}>
                          {restaurant.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">{formatDate(restaurant.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Manage restaurant-level status and modules from{' '}
        <Link to="/platform" className="font-medium text-primary hover:underline">
          Restaurants
        </Link>
        .
      </p>
    </div>
  )
}
