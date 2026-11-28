export type IngredientUnit = 'g' | 'kg' | 'ml' | 'l' | 'pcs' | 'other'

export type StockMovementType = 'purchase' | 'sale_deduction' | 'adjustment' | 'wastage'

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'received' | 'cancelled'

export type ExpenseCategory = 'rent' | 'electricity' | 'water' | 'maintenance' | 'salary' | 'marketing' | 'other'

export interface Supplier {
  id: string
  restaurantId: string
  name: string
  contactName: string | null
  phone: string
  email: string | null
  address: string | null
  createdAt: string
  updatedAt: string
}

export interface Ingredient {
  id: string
  restaurantId: string
  name: string
  unit: IngredientUnit
  currentStock: number
  minStockLevel: number
  costPerUnit: number | null
  supplierId: string | null
  supplier?: Supplier | null
  createdAt: string
  updatedAt: string
}

export interface StockMovement {
  id: string
  restaurantId: string
  ingredientId: string
  type: StockMovementType
  quantity: number
  stockAfter: number
  relatedOrderId: string | null
  relatedOrderItemId: string | null
  relatedPurchaseOrderId: string | null
  performedByUserId: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface RecipeLine {
  id: string
  menuItemId: string
  ingredientId: string
  ingredient?: Ingredient
  quantityRequired: number
  unit: IngredientUnit
  createdAt: string
  updatedAt: string
}

export interface PurchaseOrderItem {
  id: string
  purchaseOrderId: string
  ingredientId: string
  ingredient?: Ingredient
  quantity: number
  costPerUnit: number
  createdAt: string
  updatedAt: string
}

export interface PurchaseOrder {
  id: string
  restaurantId: string
  supplierId: string
  supplier?: Supplier
  poNumber: string
  status: PurchaseOrderStatus
  expectedDate: string | null
  receivedDate: string | null
  totalCost: number | null
  items: PurchaseOrderItem[]
  createdAt: string
  updatedAt: string
}

export interface Expense {
  id: string
  restaurantId: string
  title: string
  category: ExpenseCategory
  amount: number
  paidTo: string | null
  expenseDate: string
  description: string | null
  createdAt: string
  updatedAt: string
}
