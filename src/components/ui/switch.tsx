import * as React from 'react'

import { cn } from '@/lib/utils'

// A simple, dependency-free toggle switch (no @radix-ui/react-switch
// installed in this slice). Behaves like a checkbox for forms/accessibility
// but renders as a pill + thumb to match the rest of the design system.
export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
}

const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, checked, onCheckedChange, disabled, ...props }, ref) => (
    <label
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors',
        checked ? 'bg-primary' : 'bg-input',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        role="switch"
        aria-checked={checked}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
        className="peer sr-only"
        {...props}
      />
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 translate-x-0.5 rounded-full bg-background shadow transition-transform',
          checked && 'translate-x-5',
        )}
      />
    </label>
  ),
)
Switch.displayName = 'Switch'

export { Switch }
