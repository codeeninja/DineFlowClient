export type TableStatus = 'available' | 'reserved' | 'occupied' | 'awaiting_cleaning' | 'out_of_service'

export type TableSessionStatus = 'active' | 'closed'

export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show'

export interface Floor {
  id: string
  restaurantId: string
  name: string
  displayOrder: number
  createdAt: string
  updatedAt: string
}

export interface TableSession {
  id: string
  tableId: string
  status: TableSessionStatus
  openedAt: string
  closedAt: string | null
  openedBy: string | null
  openedByUser?: { id: string; name: string; email: string } | null
  createdAt: string
  updatedAt: string
}

export interface RestaurantTable {
  id: string
  restaurantId: string
  floorId: string
  floor?: Floor
  tableNumber: string
  capacity: number
  status: TableStatus
  qrToken: string
  sessions?: TableSession[]
  createdAt: string
  updatedAt: string
}

export interface TableQrInfo {
  tableId: string
  tableNumber: string
  qrToken: string
  orderPath: string
}

export interface Reservation {
  id: string
  restaurantId: string
  tableId: string | null
  table?: RestaurantTable | null
  customerName: string
  customerPhone: string
  partySize: number
  reservationTime: string
  durationMinutes: number
  status: ReservationStatus
  specialRequests: string | null
  createdAt: string
  updatedAt: string
}
