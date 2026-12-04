import { useState } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { toast, getErrorMessage } from '@/lib/toast'
import { useMenuItems } from '@/hooks/useMenuItems'
import { useTables } from '@/hooks/useTables'
import { useCreateOrder } from '@/hooks/useOrders'
import type { MenuItem } from '@/types/menu'
import type { CreateOrderItemInput, OrderType } from '@/types/orders'

interface CartLine {
  key: string
  menuItemId: string
  name: string
  quantity: number
  variantId?: string
  variantName?: string
  variantDelta: number
  addonIds: string[]
  addonNames: string[]
  addonsTotal: number
  basePrice: number
  specialInstructions: string
}

export function NewOrderDialog({
  restaurantId,
  open,
  onOpenChange,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [orderType, setOrderType] = useState<OrderType>('dine_in')
  const [tableSessionId, setTableSessionId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [pickerItemId, setPickerItemId] = useState<string | null>(null)

  const { data: menuData } = useMenuItems(open ? restaurantId : undefined, {})
  const { data: tables } = useTables(open ? restaurantId : undefined)
  const createOrder = useCreateOrder(restaurantId)

  const items = menuData?.items ?? []
  const tablesWithSessions = (tables ?? []).filter((t) => (t.sessions ?? []).some((s) => s.status === 'active'))

  function resetAndClose() {
    setCart([])
    setCustomerName('')
    setCustomerPhone('')
    setTableSessionId('')
    setPickerItemId(null)
    createOrder.reset()
    onOpenChange(false)
  }

  function addToCart(
    item: MenuItem,
    variantId: string | undefined,
    addonIds: string[],
    quantity: number,
    specialInstructions: string,
  ) {
    const variant = item.variants.find((v) => v.id === variantId)
    const addons = item.addons.filter((a) => addonIds.includes(a.id))
    setCart((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        menuItemId: item.id,
        name: item.name,
        quantity,
        variantId,
        variantName: variant?.name,
        variantDelta: variant?.priceDelta ?? 0,
        addonIds,
        addonNames: addons.map((a) => a.name),
        addonsTotal: addons.reduce((sum, a) => sum + a.price, 0),
        basePrice: item.basePrice,
        specialInstructions,
      },
    ])
    setPickerItemId(null)
  }

  function removeLine(key: string) {
    setCart((prev) => prev.filter((l) => l.key !== key))
  }

  const previewSubtotal = cart.reduce(
    (sum, l) => sum + (l.basePrice + l.variantDelta + l.addonsTotal) * l.quantity,
    0,
  )

  function handleSubmit() {
    const orderItems: CreateOrderItemInput[] = cart.map((l) => ({
      menuItemId: l.menuItemId,
      variantId: l.variantId,
      quantity: l.quantity,
      specialInstructions: l.specialInstructions || undefined,
      addons: l.addonIds.map((addonId) => ({ addonId })),
    }))

    createOrder.mutate(
      {
        orderType,
        tableSessionId: orderType === 'dine_in' ? tableSessionId : undefined,
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        items: orderItems,
        // Client-side first line of defense against a double-submit click;
        // the server also honors this key as the source of truth (see
        // orderService.ts).
        idempotencyKey: crypto.randomUUID(),
      },
      {
        onSuccess: () => {
          toast.success('Order created')
          resetAndClose()
        },
        onError: (err) => toast.error(getErrorMessage(err, 'Could not place this order.')),
      },
    )
  }

  const canSubmit = cart.length > 0 && (orderType === 'takeaway' || !!tableSessionId) && !createOrder.isPending

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? resetAndClose() : onOpenChange(next))}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New order</DialogTitle>
          <DialogDescription>Build an order for a walk-in or phone-in customer.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Order type</Label>
            <Select value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)}>
              <option value="dine_in">Dine-in</option>
              <option value="takeaway">Takeaway</option>
            </Select>
          </div>
          {orderType === 'dine_in' && (
            <div className="space-y-1.5">
              <Label>Table (active session)</Label>
              <Select value={tableSessionId} onChange={(e) => setTableSessionId(e.target.value)}>
                <option value="">Select a table...</option>
                {tablesWithSessions.map((t) => {
                  const session = t.sessions!.find((s) => s.status === 'active')!
                  return (
                    <option key={t.id} value={session.id}>
                      Table {t.tableNumber}
                    </option>
                  )
                })}
              </Select>
              {tablesWithSessions.length === 0 && (
                <p className="text-xs text-muted-foreground">No tables have an open session right now.</p>
              )}
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Customer name (optional)</Label>
            <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Customer phone (optional)</Label>
            <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Menu</Label>
          <div className="max-h-48 overflow-y-auto rounded-md border border-border">
            {items.map((item) => (
              <div key={item.id} className="border-b border-border/60 p-2 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">₹{item.basePrice.toFixed(2)}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPickerItemId(pickerItemId === item.id ? null : item.id)}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
                {pickerItemId === item.id && (
                  <ItemPicker
                    item={item}
                    onAdd={(variantId, addonIds, quantity, instructions) =>
                      addToCart(item, variantId, addonIds, quantity, instructions)
                    }
                  />
                )}
              </div>
            ))}
            {items.length === 0 && <p className="p-3 text-sm text-muted-foreground">No menu items yet.</p>}
          </div>
        </div>

        {cart.length > 0 && (
          <div className="space-y-2">
            <Label>Order items</Label>
            <div className="space-y-1.5 rounded-md border border-border p-2">
              {cart.map((line) => (
                <div key={line.key} className="flex items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-medium">
                      {line.quantity}x {line.name}
                    </span>
                    {line.variantName && <span className="text-muted-foreground"> ({line.variantName})</span>}
                    {line.addonNames.length > 0 && (
                      <p className="text-xs text-muted-foreground">+ {line.addonNames.join(', ')}</p>
                    )}
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => removeLine(line.key)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex justify-end pt-1 text-sm font-semibold">
                Est. subtotal: ₹{previewSubtotal.toFixed(2)} (tax calculated by the server)
              </div>
            </div>
          </div>
        )}

        {createOrder.isError && (
          <p className="text-sm text-destructive">
            {(createOrder.error as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
              ?.message ?? 'Could not place this order.'}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={resetAndClose}>
            Cancel
          </Button>
          <Button disabled={!canSubmit} onClick={handleSubmit}>
            Place order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ItemPicker({
  item,
  onAdd,
}: {
  item: MenuItem
  onAdd: (variantId: string | undefined, addonIds: string[], quantity: number, instructions: string) => void
}) {
  const [variantId, setVariantId] = useState<string | undefined>(item.variants.find((v) => v.isDefault)?.id)
  const [addonIds, setAddonIds] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  const [instructions, setInstructions] = useState('')

  return (
    <div className="mt-2 space-y-2 rounded-md bg-secondary/40 p-2">
      {item.variants.length > 0 && (
        <Select value={variantId ?? ''} onChange={(e) => setVariantId(e.target.value || undefined)}>
          <option value="">No variant</option>
          {item.variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.priceDelta >= 0 ? '+' : ''}
              {v.priceDelta})
            </option>
          ))}
        </Select>
      )}
      {item.addons.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {item.addons.map((a) => (
            <label key={a.id} className="flex items-center gap-1 text-xs">
              <input
                type="checkbox"
                checked={addonIds.includes(a.id)}
                onChange={(e) =>
                  setAddonIds((prev) => (e.target.checked ? [...prev, a.id] : prev.filter((id) => id !== a.id)))
                }
              />
              {a.name} (+{a.price})
            </label>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="h-7 w-7"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        >
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-6 text-center text-sm">{quantity}</span>
        <Button type="button" size="icon" variant="outline" className="h-7 w-7" onClick={() => setQuantity((q) => q + 1)}>
          <Plus className="h-3 w-3" />
        </Button>
        <Input
          placeholder="Special instructions"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          className="h-8 flex-1 text-xs"
        />
        <Button type="button" size="sm" onClick={() => onAdd(variantId, addonIds, quantity, instructions)}>
          Add
        </Button>
      </div>
    </div>
  )
}
