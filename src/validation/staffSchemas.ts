import { z } from 'zod'

// Mirrors server/src/validation/staffSchemas.ts: 'owner' and 'customer' are
// deliberately excluded - a restaurant should never be able to mint a second
// owner, and this form is never used to add an end-customer account.
export const STAFF_ROLE_OPTIONS = [
  { value: 'manager', label: 'Manager' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'kitchen_staff', label: 'Kitchen staff' },
  { value: 'waiter', label: 'Waiter' },
] as const

// Mirrors the server's password strength rule (and the client's own
// platformSchemas.ts, which established this exact duplication pattern) so
// the owner gets the same instant feedback the backend will ultimately
// enforce.
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number')

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(150),
  email: z.string().trim().email('Enter a valid email address').max(255),
  password: passwordSchema,
  roleName: z.enum(['manager', 'cashier', 'kitchen_staff', 'waiter'], {
    errorMap: () => ({ message: 'Select a role' }),
  }),
})
export type CreateStaffFormValues = z.infer<typeof createStaffSchema>
