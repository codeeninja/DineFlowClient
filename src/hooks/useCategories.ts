import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { menuApi, type CategoryPayload } from '@/lib/api'

export function categoriesKey(restaurantId: string | undefined) {
  return ['categories', restaurantId] as const
}

export function useCategories(restaurantId: string | undefined) {
  return useQuery({
    queryKey: categoriesKey(restaurantId),
    queryFn: () => menuApi.listCategories(restaurantId!).then((res) => res.data.categories),
    enabled: !!restaurantId,
  })
}

export function useCreateCategory(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CategoryPayload) => menuApi.createCategory(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesKey(restaurantId) }),
  })
}

export function useUpdateCategory(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ categoryId, payload }: { categoryId: string; payload: Partial<CategoryPayload> }) =>
      menuApi.updateCategory(restaurantId!, categoryId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesKey(restaurantId) }),
  })
}

export function useDeleteCategory(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ categoryId, force, reassignTo }: { categoryId: string; force?: boolean; reassignTo?: string }) =>
      menuApi.deleteCategory(restaurantId!, categoryId, { force, reassignTo }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoriesKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: ['menu-items', restaurantId] })
    },
  })
}

export function useReorderCategories(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (categories: Array<{ id: string; displayOrder: number }>) =>
      menuApi.reorderCategories(restaurantId!, categories),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesKey(restaurantId) }),
  })
}
