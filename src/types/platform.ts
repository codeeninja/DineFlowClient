export interface PlatformRestaurantOwner {
  id: string
  name: string
  email: string
}

export interface PlatformRestaurant {
  id: string
  name: string
  slug: string
  email: string | null
  phone: string | null
  isActive: boolean
  createdAt: string
  owner: PlatformRestaurantOwner | null
  staffCount: number
}

export interface CreateRestaurantInput {
  restaurantName: string
  ownerName: string
  email: string
  password: string
}

export interface CreateRestaurantResponse {
  restaurant: PlatformRestaurant
}

export interface UpdateRestaurantStatusResponse {
  restaurant: Omit<PlatformRestaurant, 'owner' | 'staffCount'>
}
