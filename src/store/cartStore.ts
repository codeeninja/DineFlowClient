import { create } from 'zustand'

export interface CartLine {
  key: string
  menuItemId: string
  name: string
  basePrice: number
  variantId?: string
  variantName?: string
  variantDelta: number
  addonIds: string[]
  addonNames: string[]
  addonsTotal: number
  quantity: number
  specialInstructions: string
}

interface CartState {
  lines: CartLine[]
  addLine: (line: Omit<CartLine, 'key'>) => void
  removeLine: (key: string) => void
  updateQuantity: (key: string, quantity: number) => void
  clear: () => void
}

// Plain client-side cart state for the customer QR-ordering flow - no
// persistence by design (a fresh scan/reload starts a clean cart, which is
// fine for a walk-up ordering flow; the actual order of record lives
// server-side once placed).
export const useCartStore = create<CartState>((set) => ({
  lines: [],
  addLine: (line) => set((state) => ({ lines: [...state.lines, { ...line, key: crypto.randomUUID() }] })),
  removeLine: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
  updateQuantity: (key, quantity) =>
    set((state) => ({
      lines: state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, quantity) } : l)),
    })),
  clear: () => set({ lines: [] }),
}))

export function cartLineTotal(line: CartLine): number {
  return (line.basePrice + line.variantDelta + line.addonsTotal) * line.quantity
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + cartLineTotal(l), 0)
}

export function cartItemCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0)
}
