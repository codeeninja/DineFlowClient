import { z } from 'zod'

// Mirrors server/src/validation/customerSchemas.ts so client-side validation
// gives the same feedback the backend will ultimately enforce.

export const customerFormSchema = z.object({
  phone: z.string().trim().min(5, 'A valid phone number is required').max(20),
  name: z.string().trim().min(1, 'Name is required').max(150),
  email: z.string().trim().email('Must be a valid email').max(255).optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
})
export type CustomerFormValues = z.infer<typeof customerFormSchema>

export const feedbackFormSchema = z.object({
  rating: z.number().int().min(1, 'Pick a rating').max(5, 'Pick a rating'),
  comment: z.string().trim().max(2000).optional().or(z.literal('')),
})
export type FeedbackFormValues = z.infer<typeof feedbackFormSchema>
