import { z } from 'zod'

// Mirrors server/src/validation/customRoleSchemas.ts.
export const customRoleFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
  description: z.string().trim().max(255).optional(),
  permissionIds: z.array(z.string()).min(1, 'Select at least one permission'),
})
export type CustomRoleFormValues = z.infer<typeof customRoleFormSchema>
