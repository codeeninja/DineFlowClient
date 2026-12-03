import { useState } from 'react'
import { ImageOff, Leaf, Minus, Plus, Star, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import type { PublicMenuItem } from '@/types/menu'
import { useCartStore } from '@/store/cartStore'
import { cn } from '@/lib/utils'

export function MenuItemExpandCard({ item }: { item: PublicMenuItem }) {
  const [expanded, setExpanded] = useState(false)
  const [variantId, setVariantId] = useState<string | undefined>(item.variants.find((v) => v.isDefault)?.id)
  const [addonIds, setAddonIds] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  const [instructions, setInstructions] = useState('')
  const [imgError, setImgError] = useState(false)

  const lines = useCartStore((s) => s.lines)
  const addLine = useCartStore((s) => s.addLine)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const removeLine = useCartStore((s) => s.removeLine)

  // Items with no size/variant and no add-ons can go straight into the cart
  // with one tap, matching every real food-ordering app - only customizable
  // items need the picker sheet.
  const hasOptions = item.variants.length > 0 || item.addons.length > 0
  const matchingLines = lines.filter((l) => l.menuItemId === item.id)
  const cartQuantity = matchingLines.reduce((sum, l) => sum + l.quantity, 0)

  const variant = item.variants.find((v) => v.id === variantId)
  const selectedAddons = item.addons.filter((a) => addonIds.includes(a.id))
  const previewPrice =
    (item.basePrice + (variant?.priceDelta ?? 0) + selectedAddons.reduce((sum, a) => sum + a.price, 0)) * quantity

  function resetPicker() {
    setExpanded(false)
    setQuantity(1)
    setInstructions('')
    setAddonIds([])
    setVariantId(item.variants.find((v) => v.isDefault)?.id)
  }

  function handleConfirmAdd() {
    addLine({
      menuItemId: item.id,
      name: item.name,
      basePrice: item.basePrice,
      variantId,
      variantName: variant?.name,
      variantDelta: variant?.priceDelta ?? 0,
      addonIds,
      addonNames: selectedAddons.map((a) => a.name),
      addonsTotal: selectedAddons.reduce((sum, a) => sum + a.price, 0),
      quantity,
      specialInstructions: instructions,
    })
    resetPicker()
  }

  function handleQuickAdd() {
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

  function handleStepperDecrement() {
    const last = matchingLines[matchingLines.length - 1]
    if (!last) return
    if (last.quantity <= 1) removeLine(last.key)
    else updateQuantity(last.key, last.quantity - 1)
  }

  function handleStepperIncrement() {
    if (hasOptions) {
      setExpanded(true)
      return
    }
    const last = matchingLines[matchingLines.length - 1]
    if (last) updateQuantity(last.key, last.quantity + 1)
    else handleQuickAdd()
  }

  const showImage = Boolean(item.imageUrl) && !imgError

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card">
      <div className="flex gap-3 p-3">
        {showImage ? (
          <img
            src={item.imageUrl ?? undefined}
            alt=""
            onError={() => setImgError(true)}
            className="h-20 w-20 shrink-0 rounded-xl border border-border/60 object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-secondary/70 text-muted-foreground/60">
            <ImageOff className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.isVegetarian && (
              <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border border-green-600">
                <Leaf className="h-2 w-2 fill-green-600 text-green-600" />
              </span>
            )}
            {item.isBestseller && (
              <span className="flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                Bestseller
              </span>
            )}
          </div>
          <p className="mt-1 truncate font-semibold leading-snug text-foreground">{item.name}</p>
          {item.description && (
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <p className="font-semibold">₹{item.basePrice.toFixed(2)}</p>

            {cartQuantity === 0 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-9 min-w-[4.5rem] border-primary/50 font-semibold text-primary hover:bg-primary/10"
                onClick={() => (hasOptions ? setExpanded(true) : handleQuickAdd())}
              >
                Add
              </Button>
            ) : (
              <div className="flex h-9 items-center gap-2 rounded-lg border border-primary bg-primary/5 px-1.5">
                <button
                  type="button"
                  className="flex h-6 w-6 items-center justify-center rounded text-primary active:bg-primary/15"
                  onClick={handleStepperDecrement}
                  aria-label={`Remove one ${item.name}`}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-4 text-center text-sm font-semibold text-primary">{cartQuantity}</span>
                <button
                  type="button"
                  className="flex h-6 w-6 items-center justify-center rounded text-primary active:bg-primary/15"
                  onClick={handleStepperIncrement}
                  aria-label={`Add one more ${item.name}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-border/60 p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Customize</p>
            <button
              type="button"
              onClick={resetPicker}
              className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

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
                {item.addons.map((a) => {
                  const checked = addonIds.includes(a.id)
                  return (
                    <label
                      key={a.id}
                      className={cn(
                        'flex min-h-[2.25rem] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                        checked ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground',
                      )}
                    >
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-current"
                        checked={checked}
                        onChange={(e) =>
                          setAddonIds((prev) =>
                            e.target.checked ? [...prev, a.id] : prev.filter((id) => id !== a.id),
                          )
                        }
                      />
                      {a.name} (+₹{a.price})
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Special instructions (optional)</label>
            <Input value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. less spicy" />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1 rounded-lg border border-border px-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-9 w-9"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-9 w-9"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Button type="button" className="h-10 flex-1 font-semibold" onClick={handleConfirmAdd}>
              Add · ₹{previewPrice.toFixed(2)}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default MenuItemExpandCard
