// Page-level access control (see server/src/constants/pageAccess.ts). Mirrors
// the fixed list of dashboard "pages" already defined as nav items in
// client/src/components/layout/navConfig.ts.

export interface PageDefinition {
  key: string
  label: string
  /** Roles allowed by default when no override exists - mirrors the matching
   * navConfig.ts nav item's `roles` array. `null` means every role. */
  defaultRoles: string[] | null
}

export interface RolePageCell {
  isAllowed: boolean
  /** True if this cell comes from an explicit RolePageAccess row rather than
   * the static default. */
  isOverridden: boolean
}

export interface RoleMatrixRow {
  roleId: string
  roleName: string
  pages: Record<string, RolePageCell>
}

export interface RoleMatrixResponse {
  pages: PageDefinition[]
  roles: RoleMatrixRow[]
}

export interface UserPageAccessRow {
  pageKey: string
  label: string
  isAllowed: boolean
  /** True if this user has a personal UserPageAccessOverride for this page;
   * false means the value is inherited from their role (default or override). */
  isPersonalOverride: boolean
}

/** The shape of GET /:id/page-access/me - every known page key mapped to
 * whether the current user can see it. */
export type MyPageAccessMap = Record<string, boolean>
