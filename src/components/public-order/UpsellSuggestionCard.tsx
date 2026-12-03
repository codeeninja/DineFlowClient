import { Plus, Sparkles } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useSuggestAddon } from '@/hooks/usePublicOrder'
import { useCartStore } from '@/store/cartStore'
import type { SuggestAddonCartItem } from '@/lib/api'

/**
 * "You might also like" upsell card for the cart/review step - AI-suggested,
 * but only ever shown once the server has validated the suggestion against
 * the restaurant's real, available menu (see publicMenuService.suggestAddon).
 * Nice-to-have: renders nothing at all while loading or if there's no
 * suggestion, no error state is ever shown to the customer.
 */
export function UpsellSuggestionCard({
  restaurantId,
  cartItems,
}: {
  restaurantId: string | undefined
  cartItems: SuggestAddonCartItem[]
}) {
  const { data } = useSuggestAddon(restaurantId, cartItems)
  const addLine = useCartStore((s) => s.addLine)

  if (!data?.item) return null
  const { item, reason } = data

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="flex items-center gap-3 p-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">
            You might also like: <span className="text-primary">{item.name}</span>
          </p>
          <p className="truncate text-xs text-muted-foreground">{reason ?? 'Pairs well with your order'}</p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-9 shrink-0 gap-1 border-primary/50 font-semibold text-primary hover:bg-primary/10"
          onClick={() =>
            addLine({
              menuItemId: item.id,
              name: item.name,
              basePrice: item.basePrice,
              variantId: undefined,
              variantName: undefined,
              variantDelta: 0,
              addonIds: [],
              addonNames: [],
              addonsTotal: 0,
              quantity: 1,
              specialInstructions: '',
            })
          }
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </CardContent>
    </Card>
  )
}

export default UpsellSuggestionCard
