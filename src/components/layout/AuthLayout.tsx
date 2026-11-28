import type { ReactNode } from 'react'
import { UtensilsCrossed } from 'lucide-react'

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">DineFlow</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-primary lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_hsl(var(--accent)/0.35),_transparent_55%)]" />
        <div className="relative flex h-full flex-col justify-end p-16 text-primary-foreground">
          <blockquote className="space-y-4">
            <p className="text-2xl font-semibold leading-snug">
              "Run every table, order, and ticket from one calm, premium dashboard."
            </p>
            <p className="text-sm text-primary-foreground/70">
              DineFlow &middot; restaurant management & QR ordering platform
            </p>
          </blockquote>
        </div>
      </div>
    </div>
  )
}
