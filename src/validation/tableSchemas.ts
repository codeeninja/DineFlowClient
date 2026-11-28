import { z } from 'zod'

// Mirrors server/src/validation/tableSchemas.ts.

export const floorFormSchema = z.object({
  name: z.string().trim().min(1, 'Floor name is required').max(100),
  displayOrder: z.number().int().min(0).optional(),
})
export type FloorFormValues = z.infer<typeof floorFormSchema>

export const tableFormSchema = z.object({
  floorId: z.string().uuid('Choose a floor'),
  tableNumber: z.string().trim().min(1, 'Table number is required').max(50),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').max(100),
})
export type TableFormValues = z.infer<typeof tableFormSchema>
