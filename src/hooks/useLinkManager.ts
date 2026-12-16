import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { linkManagerApi, type ShortLinkPayload, type UpdateShortLinkPayload } from '@/lib/api'

export function linksKey(restaurantId: string | undefined) {
  return ['links', restaurantId] as const
}

export function linkStatsKey(restaurantId: string | undefined) {
  return ['links-stats', restaurantId] as const
}

export function useLinks(restaurantId: string | undefined) {
  return useQuery({
    queryKey: linksKey(restaurantId),
    queryFn: () => linkManagerApi.list(restaurantId!).then((res) => res.data.links),
    enabled: !!restaurantId,
  })
}

export function useLinkStats(restaurantId: string | undefined) {
  return useQuery({
    queryKey: linkStatsKey(restaurantId),
    queryFn: () => linkManagerApi.stats(restaurantId!).then((res) => res.data),
    enabled: !!restaurantId,
  })
}

export function useCreateLink(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ShortLinkPayload) => linkManagerApi.create(restaurantId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: linksKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: linkStatsKey(restaurantId) })
    },
  })
}

export function useUpdateLink(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ linkId, payload }: { linkId: string; payload: UpdateShortLinkPayload }) =>
      linkManagerApi.update(restaurantId!, linkId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: linksKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: linkStatsKey(restaurantId) })
    },
  })
}

export function useDeleteLink(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (linkId: string) => linkManagerApi.remove(restaurantId!, linkId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: linksKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: linkStatsKey(restaurantId) })
    },
  })
}
