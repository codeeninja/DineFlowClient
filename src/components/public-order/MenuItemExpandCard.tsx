import { useState } from 'react'
import { Leaf, Minus, Plus, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import type { PublicMenuItem } from '@/types/menu'
import { useCartStore } from '@/store/cartStore'

export function MenuItemExpandCard({ item }: { item: PublicMenuItem }) {
  const [expanded, setExpanded] = useState(false)
  const [variantId, setVariantId] = useState<string | undefined>(item.variants.find((v) => v.isDefault)?.id)
  const [addonIds, setAddonIds] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  const [instructions, setInstructions] = useState('')
  const [justAdded, setJustAdded] = useState(false)
  const addLine = useCartStore((s) => s.addLine)

  const variant = item.variants.find((v) => v.id === variantId)
  const addons = item.addons.filter((a) => addonIds.includes(a.id))
  const previewPrice =
    (item.basePrice + (variant?.priceDelta ?? 0) + addons.reduce((sum, a) => sum + a.price, 0)) * quantity

  function handleAdd() {
    addLine({
      menuItemId: item.id,
      name: item.name,
      basePrice: item.basePrice,
      variantId,
      variantName: variant?.name,
      variantDelta: variant?.priceDelta ?? 0,
      addonIds,
      addonNames: addons.map((a) => a.name),
      addonsTotal: addons.reduce((sum, a) => sum + a.price, 0),
      quantity,
      specialInstructions: instructions,
    })
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1200)
    setExpanded(false)
    setQuantity(1)
    setInstructions('')
    setAddonIds([])
  }

  return (
    <Card>
      <CardContent className="p-3">
        <button
          type="button"
          className="flex w-full items-start justify-between gap-3 text-left"
          onClick={() => setExpanded((e) => !e)}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-medium">{item.name}</p>
              {item.isVegetarian && <Leaf className="h-3.5 w-3.5 text-green-600" />}
              {item.isBestseller && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
            </div>
            {item.description && <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>}
            <p className="mt-1 text-sm font-semibold">₹{item.basePrice.toFixed(2)}</p>
          </div>
          <Button type="button" size="sm" variant={justAdded ? 'secondary' : 'outline'} className="shrink-0">
            {justAdded ? 'Added!' : expanded ? 'Close' : 'Add'}
          </Button>
        </button>

        {expanded && (
          <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
            {item.variants.length > 0 && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Size / variant</label>
                <Select value={variantId ?? ''} onChange={(e) => setVariantId(e.target.value || undefined)}>
                  <option value="">Regular</option>
                  {item.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.priceDelta >= 0 ? '+' : ''}
                      {v.priceDelta})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {item.addons.length > 0 && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Add-ons</label>
                <div className="flex flex-wrap gap-2">
                  {item.addons.map((a) => (
                    <label
                      key={a.id}
                      className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={addonIds.includes(a.id)}
                        onChange={(e) =>
                          setAddonIds((prev) =>
                            e.target.checked ? [...prev, a.id] : prev.filter((id) => id !== a.id),
                          )
                        }
                      />
                      {a.name} (+₹{a.price})
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Special instructions (optional)</label>
              <Input value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. less spicy" />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <span className="w-6 text-center">{quantity}</span>
                <Button type="button" size="icon" variant="outline" className="h-8 w-8" onClick={() => setQuantity((q) => q + 1)}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
              <Button type="button" onClick={handleAdd}>
                Add · ₹{previewPrice.toFixed(2)}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
