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
})
export type CreateRestaurantFormValues = z.infer<typeof createRestaurantSchema>
