import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { errorLogApi, type ErrorLogListParams } from '@/lib/api'

export function errorLogsKey(restaurantId: string | undefined, params: ErrorLogListParams) {
  return ['error-logs', restaurantId, params] as const
}

export function errorLogStatsKey(restaurantId: string | undefined) {
  return ['error-logs-stats', restaurantId] as const
}

export function useErrorLogs(
  restaurantId: string | undefined,
  params: ErrorLogListParams,
  options: { enabled?: boolean; refetchInterval?: number | false } = {},
) {
  return useQuery({
    queryKey: errorLogsKey(restaurantId, params),
    queryFn: () => errorLogApi.list(restaurantId!, params).then((res) => res.data),
    enabled: !!restaurantId && (options.enabled ?? true),
    refetchInterval: options.refetchInterval ?? false,
  })
}

export function useErrorLogStats(
  restaurantId: string | undefined,
  options: { enabled?: boolean; refetchInterval?: number | false } = {},
) {
  return useQuery({
    queryKey: errorLogStatsKey(restaurantId),
    queryFn: () => errorLogApi.stats(restaurantId!).then((res) => res.data),
    enabled: !!restaurantId && (options.enabled ?? true),
    refetchInterval: options.refetchInterval ?? false,
  })
}

export function useClearOldErrorLogs(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (olderThanDays: number) => errorLogApi.clearOld(restaurantId!, olderThanDays),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['error-logs', restaurantId] })
      queryClient.invalidateQueries({ queryKey: errorLogStatsKey(restaurantId) })
    },
  })
}
