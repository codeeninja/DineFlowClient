import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { pageAccessApi } from '@/lib/api'
import type { PageAccessPatchPayload } from '@/lib/api'

export function myPageAccessKey(restaurantId: string | undefined) {
  return ['pageAccess', 'me', restaurantId] as const
}

export function roleMatrixKey(restaurantId: string | undefined) {
  return ['pageAccess', 'roles', restaurantId] as const
}

export function userPageAccessKey(restaurantId: string | undefined, userId: string | undefined) {
  return ['pageAccess', 'user', restaurantId, userId] as const
}

/** The current user's own resolved page-access map - consumed by
 * Sidebar.tsx to ADDITIONALLY filter nav items on top of navConfig.ts's
 * existing static `roles` check. */
export function useMyPageAccess(restaurantId: string | undefined) {
  return useQuery({
    queryKey: myPageAccessKey(restaurantId),
    queryFn: () => pageAccessApi.getMine(restaurantId!).then((res) => res.data.pageAccess),
    enabled: !!restaurantId,
  })
}

export function useRolePageAccessMatrix(restaurantId: string | undefined) {
  return useQuery({
    queryKey: roleMatrixKey(restaurantId),
    queryFn: () => pageAccessApi.getRoleMatrix(restaurantId!).then((res) => res.data),
    enabled: !!restaurantId,
  })
}

export function useUpdateRolePageAccess(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ roleId, ...payload }: PageAccessPatchPayload & { roleId: string }) =>
      pageAccessApi.updateRolePageAccess(restaurantId!, roleId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roleMatrixKey(restaurantId) })
      // A role-level change can affect any member of that role, including
      // the current user - refresh the sidebar's resolved map too.
      queryClient.invalidateQueries({ queryKey: myPageAccessKey(restaurantId) })
    },
  })
}

export function useUserPageAccess(restaurantId: string | undefined, userId: string | undefined) {
  return useQuery({
    queryKey: userPageAccessKey(restaurantId, userId),
    queryFn: () => pageAccessApi.getUserPageAccess(restaurantId!, userId!).then((res) => res.data.pageAccess),
    enabled: !!restaurantId && !!userId,
  })
}

export function useUpdateUserPageAccess(restaurantId: string | undefined, userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: PageAccessPatchPayload) => pageAccessApi.updateUserPageAccess(restaurantId!, userId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userPageAccessKey(restaurantId, userId) })
      queryClient.invalidateQueries({ queryKey: myPageAccessKey(restaurantId) })
    },
  })
}
