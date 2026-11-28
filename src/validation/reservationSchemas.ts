import { z } from 'zod'

// Mirrors server/src/validation/reservationSchemas.ts. `reservationTime` is
// bound to a native <input type="datetime-local">, so it is kept as a plain
// local-time string here and converted to an ISO `Date` right before it is
// sent to the API (see ReservationFormDialog).
export const reservationFormSchema = z.object({
  tableId: z.string().uuid().optional().or(z.literal('')),
  customerName: z.string().trim().min(1, 'Customer name is required').max(150),
  customerPhone: z.string().trim().min(3, 'Customer phone is required').max(30),
  partySize: z.number().int().min(1, 'Party size must be at least 1').max(100),
  reservationTime: z.string().min(1, 'Reservation date/time is required'),
  durationMinutes: z.number().int().min(15).max(600),
  specialRequests: z.string().trim().max(2000).optional().or(z.literal('')),
})
export type ReservationFormValues = z.infer<typeof reservationFormSchema>
