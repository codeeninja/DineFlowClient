import { z } from 'zod'

// Mirrors server/src/validation/inventorySchemas.ts.

const INGREDIENT_UNITS = ['g', 'kg', 'ml', 'l', 'pcs', 'other'] as const
const EXPENSE_CATEGORIES = ['rent', 'electricity', 'water', 'maintenance', 'salary', 'marketing', 'other'] as const

export const supplierFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  contactName: z.string().trim().max(150).optional().or(z.literal('')),
  phone: z.string().trim().min(1, 'Phone is required').max(20),
  email: z.string().trim().email('Must be a valid email').max(150).optional().or(z.literal('')),
  address: z.string().trim().max(2000).optional().or(z.literal('')),
})
export type SupplierFormValues = z.infer<typeof supplierFormSchema>

export const ingredientFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  unit: z.enum(INGREDIENT_UNITS),
  currentStock: z.number().min(0, 'Must be zero or greater'),
  minStockLevel: z.number().min(0, 'Must be zero or greater'),
  costPerUnit: z.number().min(0).optional().nullable(),
  supplierId: z.string().uuid().optional().nullable().or(z.literal('')),
})
export type IngredientFormValues = z.infer<typeof ingredientFormSchema>

export const adjustStockFormSchema = z.object({
  type: z.enum(['adjustment', 'wastage']),
  quantityDelta: z.number().refine((n) => n !== 0, 'Must not be zero'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
})
export type AdjustStockFormValues = z.infer<typeof adjustStockFormSchema>

export const recipeLineFormSchema = z.object({
  ingredientId: z.string().uuid('Choose an ingredient'),
  quantityRequired: z.number().min(0.001, 'Must be greater than zero'),
  unit: z.enum(INGREDIENT_UNITS),
})
export type RecipeLineFormValues = z.infer<typeof recipeLineFormSchema>

export const purchaseOrderFormSchema = z.object({
  supplierId: z.string().uuid('Choose a supplier'),
  expectedDate: z.string().optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        ingredientId: z.string().uuid('Choose an ingredient'),
        quantity: z.number().min(0.001, 'Must be greater than zero'),
        costPerUnit: z.number().min(0, 'Must be zero or greater'),
      }),
    )
    .min(1, 'Add at least one line item'),
})
export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>

export const expenseFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: z.number().min(0, 'Must be zero or greater'),
  paidTo: z.string().trim().max(150).optional().or(z.literal('')),
  expenseDate: z.string().min(1, 'Date is required'),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
})
export type ExpenseFormValues = z.infer<typeof expenseFormSchema>
