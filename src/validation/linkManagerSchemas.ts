import { z } from 'zod'

// Mirrors server/src/validation/shortLinkSchemas.ts. One shared shape for
// both create and edit - on edit, `slug` and `type` are rendered read-only
// (slugs are immutable once created; see LinkFormDialog) and simply excluded
// from the update payload, same spirit as SupplierFormDialog etc.

const LINK_TYPES = ['menu', 'payment', 'portal', 'custom'] as const
export const LINK_TYPE_OPTIONS: { value: (typeof LINK_TYPES)[number]; label: string }[] = [
  { value: 'menu', label: 'Menu' },
  { value: 'payment', label: 'Payment' },
  { value: 'portal', label: 'Portal' },
  { value: 'custom', label: 'Custom' },
]

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Slug is required')
  .max(50)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lowercase letters, numbers and hyphens only')

export const linkFormSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(150),
  type: z.enum(LINK_TYPES),
  slug: slugSchema,
  destinationUrl: z.string().trim().url('Must be a valid URL').max(2000),
})
export type LinkFormValues = z.infer<typeof linkFormSchema>
