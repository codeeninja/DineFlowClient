export interface PermissionCatalogItem {
  id: string
  key: string
  description: string | null
  category: string
}

export interface CustomRolePermission {
  id: string
  key: string
  description: string | null
}

export interface CustomRole {
  id: string
  name: string
  description: string | null
  isSystemRole: boolean
  permissionCount: number
  staffCount: number
  permissions: CustomRolePermission[]
  createdAt: string
  updatedAt: string
}

export interface CreateCustomRoleInput {
  name: string
  description?: string | null
  permissionIds: string[]
}

export interface UpdateCustomRoleInput {
  name?: string
  description?: string | null
  permissionIds?: string[]
}

export interface AssignableRole {
  id: string
  name: string
  description: string | null
  isSystemRole: boolean
}
