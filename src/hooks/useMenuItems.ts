import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  menuApi,
  type AddonPayload,
  type GenerateMenuDescriptionPayload,
  type MenuItemPayload,
  type VariantPayload,
} from '@/lib/api'

export interface MenuItemFilters {
  categoryId?: string
  search?: string
}

export function menuItemsKey(restaurantId: string | undefined, filters?: MenuItemFilters) {
  return ['menu-items', restaurantId, filters ?? {}] as const
}

function invalidateMenuItems(queryClient: ReturnType<typeof useQueryClient>, restaurantId: string | undefined) {
  queryClient.invalidateQueries({ queryKey: ['menu-items', restaurantId] })
  // Item counts shown next to each category can change too.
  queryClient.invalidateQueries({ queryKey: ['categories', restaurantId] })
}

export function useMenuItems(restaurantId: string | undefined, filters: MenuItemFilters) {
  return useQuery({
    queryKey: menuItemsKey(restaurantId, filters),
    queryFn: () => menuApi.listMenuItems(restaurantId!, filters).then((res) => res.data),
    enabled: !!restaurantId,
  })
}

export function useCreateMenuItem(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: MenuItemPayload) => menuApi.createMenuItem(restaurantId!, payload),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useUpdateMenuItem(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: Partial<MenuItemPayload> }) =>
      menuApi.updateMenuItem(restaurantId!, itemId, payload),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useSetMenuItemAvailability(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, isAvailable }: { itemId: string; isAvailable: boolean }) =>
      menuApi.setMenuItemAvailability(restaurantId!, itemId, isAvailable),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useDeleteMenuItem(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => menuApi.deleteMenuItem(restaurantId!, itemId),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useAddVariant(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: VariantPayload }) =>
      menuApi.addVariant(restaurantId!, itemId, payload),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useUpdateVariant(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      itemId,
      variantId,
      payload,
    }: {
      itemId: string
      variantId: string
      payload: Partial<VariantPayload>
    }) => menuApi.updateVariant(restaurantId!, itemId, variantId, payload),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useRemoveVariant(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, variantId }: { itemId: string; variantId: string }) =>
      menuApi.removeVariant(restaurantId!, itemId, variantId),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useAddAddon(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: AddonPayload }) =>
      menuApi.addAddon(restaurantId!, itemId, payload),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useUpdateAddon(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, addonId, payload }: { itemId: string; addonId: string; payload: Partial<AddonPayload> }) =>
      menuApi.updateAddon(restaurantId!, itemId, addonId, payload),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

export function useRemoveAddon(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, addonId }: { itemId: string; addonId: string }) =>
      menuApi.removeAddon(restaurantId!, itemId, addonId),
    onSuccess: () => invalidateMenuItems(queryClient, restaurantId),
  })
}

// AI-assisted description draft - no cache to invalidate, it never saves
// anything itself (the staff member reviews/edits the text, then the normal
// create/update mutation above saves it like any other field).
export function useGenerateMenuDescription(restaurantId: string | undefined) {
  return useMutation({
    mutationFn: (payload: GenerateMenuDescriptionPayload) =>
      menuApi.generateDescription(restaurantId!, payload).then((res) => res.data.description),
  })
}
