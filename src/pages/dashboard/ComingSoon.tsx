import type { LucideIcon } from 'lucide-react'
import { Construction } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export function ComingSoon({
  title,
  description,
  Icon = Construction,
}: {
  title: string
  description: string
  Icon?: LucideIcon
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-primary">
        <Icon className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-base">Coming soon</CardTitle>
          <CardDescription>
            This module is planned for a follow-up build pass on top of the DineFlow foundation (auth,
            multi-tenant restaurants, and role-based access control), which is already live.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The routing, layout and role-gating around this page are fully wired up - only the feature itself is
          still to be built.
        </CardContent>
      </Card>
    </div>
  )
}
