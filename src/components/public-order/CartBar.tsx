import { ChevronRight, ShoppingBag } from 'lucide-react'

interface CartBarProps {
  itemCount: number
  total: number
  label?: string
  onView: () => void
}

/**
 * Persistent floating bottom bar shown whenever the cart has at least one
 * item, visible while browsing the menu - the standard Zomato/Swiggy/
 * Petpooja dine-in pattern so the customer never has to go hunting for
 * their cart to see what's in it.
 */
export function CartBar({ itemCount, total, label = 'View cart', onView }: CartBarProps) {
  if (itemCount === 0) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3">
      <div className="mx-auto max-w-md">
        <button
          type="button"
          onClick={onView}
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground shadow-lg shadow-primary/30 transition-transform active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-foreground/15">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span className="text-left text-sm leading-tight">
              <span className="block font-semibold">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
              <span className="block text-xs text-primary-foreground/80">₹{total.toFixed(2)}</span>
            </span>
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold">
            {label}
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>
      </div>
    </div>
  )
}

export default CartBar
