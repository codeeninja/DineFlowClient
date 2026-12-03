import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { ShieldAlert, UserCog } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { restaurantApi } from '@/lib/api'
import { useCurrentRestaurant } from '@/store/authStore'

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

  const { data, error, isLoading } = useQuery({
    queryKey: ['staff', restaurant?.id],
    queryFn: () => restaurantApi.getStaff(restaurant!.id).then((res) => res.data.staff),
    enabled: !!restaurant?.id,
  })

  const forbidden = isAxiosError(error) && error.response?.status === 403

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UserCog}
        title="Staff"
        description={
          <>
            Members of {restaurant?.name ?? 'your restaurant'}. This list is fetched live from the backend's
            role-protected{' '}
            <code className="rounded bg-secondary px-1 py-0.5 text-xs">GET /api/restaurants/:id/staff</code> route
            (Owner / Manager only).
          </>
        }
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
            {data?.map((member) => (
              <div
                key={member.restaurantUserId}
                className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-secondary/60"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback>{initials(member.user.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{member.user.name}</p>
                    <p className="text-xs text-muted-foreground">{member.user.email}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="uppercase tracking-wide">
                  {member.role.name.replace('_', ' ')}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
