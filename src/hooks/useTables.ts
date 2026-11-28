import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tableApi, type TablePayload } from '@/lib/api'
import type { TableStatus } from '@/types/tables'

export function tablesKey(restaurantId: string | undefined) {
  return ['tables', restaurantId] as const
}

export function tableSessionsKey(restaurantId: string | undefined, tableId: string | undefined) {
  return ['table-sessions', restaurantId, tableId] as const
}

export function useTables(restaurantId: string | undefined) {
  return useQuery({
    queryKey: tablesKey(restaurantId),
    queryFn: () => tableApi.list(restaurantId!).then((res) => res.data.tables),
    enabled: !!restaurantId,
    // Table status changes frequently (sessions opening/closing) - keep this
    // reasonably fresh without the user having to manually refresh.
    refetchInterval: 15_000,
  })
}

export function useCreateTable(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: TablePayload) => tableApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesKey(restaurantId) }),
  })
}

export function useUpdateTable(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tableId, payload }: { tableId: string; payload: Partial<TablePayload> }) =>
      tableApi.update(restaurantId!, tableId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesKey(restaurantId) }),
  })
}

export function useDeleteTable(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tableId: string) => tableApi.remove(restaurantId!, tableId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesKey(restaurantId) }),
  })
}

export function useUpdateTableStatus(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tableId, status }: { tableId: string; status: TableStatus }) =>
      tableApi.updateStatus(restaurantId!, tableId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tablesKey(restaurantId) }),
  })
}

export function useTableSessions(restaurantId: string | undefined, tableId: string | undefined) {
  return useQuery({
    queryKey: tableSessionsKey(restaurantId, tableId),
    queryFn: () => tableApi.listSessions(restaurantId!, tableId!).then((res) => res.data.sessions),
    enabled: !!restaurantId && !!tableId,
  })
}

export function useOpenSession(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tableId: string) => tableApi.openSession(restaurantId!, tableId),
    onSuccess: (_res, tableId) => {
      queryClient.invalidateQueries({ queryKey: tablesKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: tableSessionsKey(restaurantId, tableId) })
    },
  })
}

export function useCloseSession(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tableId, sessionId }: { tableId: string; sessionId: string }) =>
      tableApi.closeSession(restaurantId!, tableId, sessionId),
    onSuccess: (_res, { tableId }) => {
      queryClient.invalidateQueries({ queryKey: tablesKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: tableSessionsKey(restaurantId, tableId) })
    },
  })
}
