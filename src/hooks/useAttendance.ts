import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { attendanceApi } from '@/lib/api'
import type { MarkAttendancePayload } from '@/types/attendance'

export function attendanceKey(restaurantId: string | undefined, date: string) {
  return ['attendance', restaurantId, date] as const
}

export function useAttendanceRoster(restaurantId: string | undefined, date: string) {
  return useQuery({
    queryKey: attendanceKey(restaurantId, date),
    queryFn: () => attendanceApi.getRoster(restaurantId!, date).then((res) => res.data.roster),
    enabled: !!restaurantId && !!date,
  })
}

export function useClockIn(restaurantId: string | undefined, date: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => attendanceApi.clockIn(restaurantId!, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attendanceKey(restaurantId, date) }),
  })
}

export function useClockOut(restaurantId: string | undefined, date: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => attendanceApi.clockOut(restaurantId!, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attendanceKey(restaurantId, date) }),
  })
}

export function useMarkAttendance(restaurantId: string | undefined, date: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: MarkAttendancePayload) => attendanceApi.mark(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attendanceKey(restaurantId, date) }),
  })
}
