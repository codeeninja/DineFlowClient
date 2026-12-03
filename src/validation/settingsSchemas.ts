import { z } from 'zod'

// Mirrors server/src/validation/settingsSchemas.ts. `slug` is deliberately
// not part of this form at all.
export const restaurantProfileFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  address: z.string().trim().max(2000).optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  email: z.string().trim().email('Must be a valid email').max(255).optional().or(z.literal('')),
  logoUrl: z.string().trim().url('Must be a valid URL').max(500).optional().or(z.literal('')),
  gstin: z.string().trim().max(15, 'GSTIN must be at most 15 characters').optional().or(z.literal('')),
  defaultGstRate: z.number().min(0).max(100).optional().nullable(),
  serviceChargePct: z.number().min(0).max(100),
})
export type RestaurantProfileFormValues = z.infer<typeof restaurantProfileFormSchema>

export const branchFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  address: z.string().trim().max(2000).optional().or(z.literal('')),
  isMain: z.boolean().optional(),
})
export type BranchFormValues = z.infer<typeof branchFormSchema>
