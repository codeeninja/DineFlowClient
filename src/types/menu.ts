export interface Category {
  id: string
  restaurantId: string
  name: string
  description: string | null
  displayOrder: number
  isActive: boolean
  itemCount?: number
  createdAt: string
  updatedAt: string
}

export interface MenuItemVariant {
  id: string
  menuItemId: string
  name: string
  priceDelta: number
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface MenuItemAddon {
  id: string
  menuItemId: string
  name: string
  price: number
  isAvailable: boolean
  createdAt: string
  updatedAt: string
}

export interface MenuItem {
  id: string
  restaurantId: string
  categoryId: string
  category?: { id: string; name: string }
  name: string
  description: string | null
  basePrice: number
  imageUrl: string | null
  gstRate: number
  isVegetarian: boolean
  isVegan: boolean
  isAvailable: boolean
  allergens: string[]
  prepTimeMinutes: number | null
  isBestseller: boolean
  dineInAvailable: boolean
  takeawayAvailable: boolean
  deliveryAvailable: boolean
  displayOrder: number
  variants: MenuItemVariant[]
  addons: MenuItemAddon[]
  createdAt: string
  updatedAt: string
}

export interface MenuItemListResponse {
  items: MenuItem[]
  page: number
  pageSize: number
  total: number
}

// Shape of the public, unauthenticated menu endpoint
// (GET /api/public/restaurants/:slugOrId/menu) - kept here too since it's the
// same domain, for the future QR-ordering module to reuse.
export interface PublicMenuItem {
  id: string
  name: string
  description: string | null
  basePrice: number
  imageUrl: string | null
  gstRate: number
  isVegetarian: boolean
  isVegan: boolean
  allergens: string[]
  prepTimeMinutes: number | null
  isBestseller: boolean
  dineInAvailable: boolean
  takeawayAvailable: boolean
  deliveryAvailable: boolean
  displayOrder: number
  variants: Array<{ id: string; name: string; priceDelta: number; isDefault: boolean }>
  addons: Array<{ id: string; name: string; price: number }>
}

export interface PublicMenuCategory {
  id: string
  name: string
  description: string | null
  displayOrder: number
  items: PublicMenuItem[]
}

export interface PublicMenuResponse {
  restaurant: { id: string; name: string; slug: string }
  categories: PublicMenuCategory[]
}
