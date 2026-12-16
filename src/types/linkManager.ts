export type ShortLinkType = 'menu' | 'payment' | 'portal' | 'custom'

export interface ShortLink {
  id: string
  restaurantId: string
  slug: string
  type: ShortLinkType
  destinationUrl: string
  label: string
  isActive: boolean
  clickCount: number
  createdByUserId: string | null
  createdAt: string
  updatedAt: string
}

export interface ShortLinkStats {
  totalLinks: number
  activeLinks: number
  totalClicks: number
  topLink: { label: string; clickCount: number } | null
}
