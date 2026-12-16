import { z } from 'zod'

// Mirrors server/src/validation/platformSchemas.ts (which reuses the same
// password strength rule as the public registration form) so a super-admin
// gets the same instant feedback the backend will ultimately enforce.
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number')

export const createRestaurantSchema = z.object({
  restaurantName: z.string().trim().min(2, 'Restaurant name is required').max(150),
  ownerName: z.string().trim().min(2, "Owner's name is required").max(150),
  email: z.string().trim().email('Enter a valid email address').max(255),
  password: passwordSchema,
  // Optional: blank ("") means "create a new single-restaurant organization
  // automatically", mirrored as `undefined` before the request is sent (see
  // CreateRestaurantDialog.tsx) - never submitted as an empty string, since
  // the server schema validates it as a uuid when present.
  organizationId: z.string().optional(),
})
export type CreateRestaurantFormValues = z.infer<typeof createRestaurantSchema>

// Mirrors server/src/validation/platformSchemas.ts's `createOrganizationSchema`.
const organizationCodeSchema = z
  .string()
  .trim()
  .min(2, 'Organization code is required')
  .max(20, 'Organization code must be 20 characters or fewer')
  .regex(/^[A-Za-z0-9-]+$/, 'Use only letters, numbers and hyphens')

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required').max(150),
  code: organizationCodeSchema,
  contactEmail: z.union([z.literal(''), z.string().trim().email('Enter a valid email address').max(255)]).optional(),
  contactPhone: z.string().trim().max(30).optional(),
  country: z.string().trim().max(100).optional(),
})
export type CreateOrganizationFormValues = z.infer<typeof createOrganizationSchema>
