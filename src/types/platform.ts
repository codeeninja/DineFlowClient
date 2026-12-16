export interface PlatformRestaurantOwner {
  id: string
  name: string
  email: string
}

// Minimal organization info embedded on a restaurant row - see
// OrganizationSummary below for the full shape used on the Organizations page
// itself.
export interface PlatformRestaurantOrganization {
  id: string
  name: string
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
  organizationId: string | null
  organization: PlatformRestaurantOrganization | null
}

export interface CreateRestaurantInput {
  restaurantName: string
  ownerName: string
  email: string
  password: string
  // Optional: attaches the new restaurant to an EXISTING Organization.
  // Omitted/blank, the server auto-creates a new single-restaurant
  // Organization for it instead - today's default behavior is unchanged.
  organizationId?: string
}

export interface CreateRestaurantResponse {
  restaurant: PlatformRestaurant
}

export interface UpdateRestaurantStatusResponse {
  restaurant: Omit<PlatformRestaurant, 'owner' | 'staffCount'>
}

// ---------------------------------------------------------------------------
// Organizations (the company/brand that can own one or more restaurants)
// ---------------------------------------------------------------------------

export interface OrganizationSummary {
  id: string
  name: string
  code: string
  contactEmail: string | null
  contactPhone: string | null
  country: string | null
  isActive: boolean
  createdAt: string
  restaurantCount: number
  activeRestaurantCount: number
}

export interface OrganizationRestaurant {
  id: string
  name: string
  slug: string
  isActive: boolean
  createdAt: string
}

export interface OrganizationDetail extends OrganizationSummary {
  restaurants: OrganizationRestaurant[]
}

export interface ListOrganizationsResponse {
  organizations: OrganizationSummary[]
}

export interface OrganizationResponse {
  organization: OrganizationSummary
}

export interface OrganizationDetailResponse {
  organization: OrganizationDetail
}

export interface CreateOrganizationInput {
  name: string
  code: string
  contactEmail?: string | null
  contactPhone?: string | null
  country?: string
}

export interface UpdateOrganizationInput {
  name?: string
  contactEmail?: string | null
  contactPhone?: string | null
  country?: string
  isActive?: boolean
}

// Per-restaurant module licensing (feature toggles). The fixed set of valid
// `moduleKey` values lives server-side (server/src/constants/moduleLicensing.ts)
// - the client treats it as an opaque string and renders whatever the API
// returns, so the module list never needs to be duplicated here.
export interface ModuleLicense {
  moduleKey: string
  label: string
  description: string
  isEnabled: boolean
}

export interface ModuleLicensesResponse {
  restaurantId: string
  modules: ModuleLicense[]
}

export interface UpdateModuleLicenseInput {
  moduleKey: string
  isEnabled: boolean
}
