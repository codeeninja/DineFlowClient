import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/orders'

export interface StatusStepDefinition {
  status: OrderStatus
  label: string
}

interface StatusStepperProps {
  steps: StatusStepDefinition[]
  currentStatus: OrderStatus
}

/**
 * Visual progress stepper for the live order-status screen: filled/active/
 * pending states with a connecting progress line, instead of a flat list of
 * badges. `currentStatus` drives how far the line fills in.
 */
export function StatusStepper({ steps, currentStatus }: StatusStepperProps) {
  const currentIndex = steps.findIndex((s) => s.status === currentStatus)

  return (
    <div className="flex items-start">
      {steps.map((step, i) => {
        const done = currentIndex >= 0 && i < currentIndex
        const active = i === currentIndex
        const upcoming = currentIndex >= 0 && i > currentIndex

        return (
          <div key={step.status} className="flex flex-1 flex-col items-center last:flex-none">
            <div className="flex w-full items-center">
              <div
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                  done && 'border-primary bg-primary text-primary-foreground',
                  active && 'border-primary bg-background text-primary ring-4 ring-primary/15',
                  upcoming && 'border-border bg-background text-muted-foreground',
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              {i < steps.length - 1 && (
                <div
                  className={cn(
                    'mx-1 h-0.5 flex-1 rounded-full transition-colors',
                    i < currentIndex ? 'bg-primary' : 'bg-border',
                  )}
                />
              )}
            </div>
            <p
              className={cn(
                'mt-1.5 max-w-[4.5rem] text-center text-[11px] leading-tight',
                active ? 'font-semibold text-foreground' : 'text-muted-foreground',
                done && 'text-foreground',
              )}
            >
              {step.label}
            </p>
          </div>
        )
      })}
    </div>
  )
}

export default StatusStepper
