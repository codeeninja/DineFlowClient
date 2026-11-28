import { z } from 'zod'

// Mirrors server/src/validation/menuSchemas.ts so client-side validation
// gives the same feedback the backend will ultimately enforce.

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  isActive: z.boolean(),
})
export type CategoryFormValues = z.infer<typeof categoryFormSchema>

// Plain z.number() (not z.coerce.number()): the number inputs below are
// registered with RHF's `{ valueAsNumber: true }`, which does the
// string->number conversion before Zod ever sees the value. z.coerce would
// otherwise give the resolver an input type of `unknown`, which doesn't
// type-check against useForm's single-generic signature as used elsewhere in
// this codebase (see authSchemas.ts).
const moneySchema = z.number().min(0, 'Must be zero or greater').max(999999.99)

export const menuItemFormSchema = z.object({
  categoryId: z.string().uuid('Choose a category'),
  name: z.string().trim().min(1, 'Name is required').max(150),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  basePrice: moneySchema,
  imageUrl: z.string().trim().url('Must be a valid URL').max(2048).optional().or(z.literal('')),
  gstRate: z.number().min(0, 'Must be zero or greater').max(100, 'Must be 100 or less'),
  isVegetarian: z.boolean(),
  isVegan: z.boolean(),
  isAvailable: z.boolean(),
  allergensInput: z.string().optional().or(z.literal('')), // comma-separated, split before submit
  prepTimeMinutes: z.number().int().min(0).max(1440).optional(),
  isBestseller: z.boolean(),
  dineInAvailable: z.boolean(),
  takeawayAvailable: z.boolean(),
  deliveryAvailable: z.boolean(),
})
export type MenuItemFormValues = z.infer<typeof menuItemFormSchema>

export const variantFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  priceDelta: z.number().min(-999999.99).max(999999.99),
  isDefault: z.boolean(),
})
export type VariantFormValues = z.infer<typeof variantFormSchema>

export const addonFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  price: moneySchema,
  isAvailable: z.boolean(),
})
export type AddonFormValues = z.infer<typeof addonFormSchema>
