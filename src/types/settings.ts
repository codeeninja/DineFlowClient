export type SettingsPaymentMethodKey = 'cash' | 'card' | 'upi' | 'online'

export interface RestaurantProfile {
  id: string
  name: string
  slug: string
  email: string | null
  phone: string | null
  address: string | null
  logoUrl: string | null
  gstin: string | null
  defaultGstRate: number | null
  serviceChargePct: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

// `slug` is deliberately never accepted here - see
// server/src/validation/settingsSchemas.ts.
export interface UpdateRestaurantProfileInput {
  name?: string
  address?: string | null
  phone?: string | null
  email?: string | null
  logoUrl?: string | null
  gstin?: string | null
  defaultGstRate?: number | null
  serviceChargePct?: number | null
}

export interface RestaurantPaymentMethod {
  id: string
  restaurantId: string
  method: SettingsPaymentMethodKey
  isEnabled: boolean
  displayOrder: number
}

export interface UpdatePaymentMethodInput {
  isEnabled?: boolean
  displayOrder?: number
}

export interface RestaurantBranch {
  id: string
  restaurantId: string
  name: string
  address: string | null
  isMain: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateBranchInput {
  name: string
  address?: string | null
  isMain?: boolean
}

export interface UpdateBranchInput {
  name?: string
  address?: string | null
  isMain?: boolean
}
