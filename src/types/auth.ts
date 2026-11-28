export interface SafeUser {
  id: string
  name: string
  email: string
  isActive: boolean
  isSuperAdmin: boolean
  createdAt: string
}

export interface Membership {
  restaurant: { id: string; name: string; slug: string }
  role: { id: string; name: string }
  isActive: boolean
}

export interface AuthResponse {
  accessToken: string
  user: SafeUser
}

export interface MeResponse {
  user: SafeUser
  memberships: Membership[]
}

export interface StaffMember {
  restaurantUserId: string
  isActive: boolean
  user: { id: string; name: string; email: string }
  role: { id: string; name: string }
  createdAt: string
}
