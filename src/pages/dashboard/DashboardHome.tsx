import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { navItems } from '@/components/layout/navConfig'
import { useAuthStore, useCurrentRestaurant, useCurrentRole } from '@/store/authStore'

export default function DashboardHome() {
  const user = useAuthStore((s) => s.user)
  const restaurant = useCurrentRestaurant()
  const role = useCurrentRole()

  const modules = navItems.filter((item) => item.to !== '/dashboard')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0]}</h1>
        <p className="text-muted-foreground">
          You're signed in to <span className="font-medium text-foreground">{restaurant?.name}</span> as{' '}
          {role && (
            <Badge variant="secondary" className="ml-1 align-middle uppercase tracking-wide">
              {role.name.replace('_', ' ')}
            </Badge>
          )}
        </p>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="flex-row items-start gap-3 space-y-0">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
          <div>
            <CardTitle className="text-base">Foundation is live</CardTitle>
            <CardDescription>
              Multi-tenant auth, JWT access + refresh tokens, and database-backed role permissions are fully
              working end-to-end. Every module below is a routed, role-gated placeholder ready for its own build
              pass.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Modules</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => (
            <Link key={item.to} to={item.to}>
              <Card className="group h-full transition-shadow hover:shadow-md">
                <CardContent className="flex items-center justify-between gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
