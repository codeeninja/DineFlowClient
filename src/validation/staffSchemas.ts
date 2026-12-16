import { z } from 'zod'

// The 4 built-in/system roles a restaurant can assign (never 'owner' or
// 'customer' - mirrors server/src/validation/staffSchemas.ts's
// MANAGEABLE_ROLE_NAMES). Used only as display labels for the fixed system
// roles - the actual list of assignable roles (these 4 PLUS this
// restaurant's own custom roles) is fetched live from
// GET /restaurants/:id/assignable-roles - see hooks/useCustomRoles.ts's
// useAssignableRoles and components/staff/AddStaffDialog.tsx /
// pages/dashboard/StaffPage.tsx, which build their <Select> options from that
// response instead of this static list.
export const SYSTEM_ROLE_LABELS: Record<string, string> = {
  manager: 'Manager',
  cashier: 'Cashier',
  kitchen_staff: 'Kitchen staff',
  waiter: 'Waiter',
}

export function roleDisplayLabel(name: string): string {
  return SYSTEM_ROLE_LABELS[name] ?? name
}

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
  // Any non-empty string: could be a system role name or a custom role name
  // (both resolved against this restaurant's live GET /assignable-roles
  // list by the backend - see server/src/validation/staffSchemas.ts).
  roleName: z.string().trim().min(1, 'Select a role'),
})
export type CreateStaffFormValues = z.infer<typeof createStaffSchema>
