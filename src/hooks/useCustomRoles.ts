import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customRoleApi, restaurantApi } from '@/lib/api'
import type { CreateCustomRoleInput, UpdateCustomRoleInput } from '@/types/roles'
import { staffKey } from '@/hooks/useStaff'

export function permissionsCatalogKey(restaurantId: string | undefined) {
  return ['permissions-catalog', restaurantId] as const
}

export function customRolesKey(restaurantId: string | undefined) {
  return ['custom-roles', restaurantId] as const
}

export function assignableRolesKey(restaurantId: string | undefined) {
  return ['assignable-roles', restaurantId] as const
}

export function usePermissionsCatalog(restaurantId: string | undefined) {
  return useQuery({
    queryKey: permissionsCatalogKey(restaurantId),
    queryFn: () => customRoleApi.getPermissionsCatalog(restaurantId!).then((res) => res.data.permissions),
    enabled: !!restaurantId,
  })
}

export function useCustomRoles(restaurantId: string | undefined) {
  return useQuery({
    queryKey: customRolesKey(restaurantId),
    queryFn: () => customRoleApi.listCustomRoles(restaurantId!).then((res) => res.data.roles),
    enabled: !!restaurantId,
  })
}

/** Used by the staff add/edit role dropdowns - the platform's manageable
 * system roles plus this restaurant's own custom roles. Invalidated whenever
 * a custom role is created/updated/deleted so a newly-created role shows up
 * in the staff form immediately. */
export function useAssignableRoles(restaurantId: string | undefined) {
  return useQuery({
    queryKey: assignableRolesKey(restaurantId),
    queryFn: () => restaurantApi.listAssignableRoles(restaurantId!).then((res) => res.data.roles),
    enabled: !!restaurantId,
  })
}

function invalidateRoleQueries(queryClient: ReturnType<typeof useQueryClient>, restaurantId: string | undefined) {
  queryClient.invalidateQueries({ queryKey: customRolesKey(restaurantId) })
  queryClient.invalidateQueries({ queryKey: assignableRolesKey(restaurantId) })
  queryClient.invalidateQueries({ queryKey: staffKey(restaurantId) })
}

export function useCreateCustomRole(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCustomRoleInput) => customRoleApi.createCustomRole(restaurantId!, payload),
    onSuccess: () => invalidateRoleQueries(queryClient, restaurantId),
  })
}

export function useUpdateCustomRole(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ roleId, payload }: { roleId: string; payload: UpdateCustomRoleInput }) =>
      customRoleApi.updateCustomRole(restaurantId!, roleId, payload),
    onSuccess: () => invalidateRoleQueries(queryClient, restaurantId),
  })
}

export function useDeleteCustomRole(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (roleId: string) => customRoleApi.deleteCustomRole(restaurantId!, roleId),
    onSuccess: () => invalidateRoleQueries(queryClient, restaurantId),
  })
}
