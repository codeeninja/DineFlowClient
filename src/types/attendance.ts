// Staff Attendance module - mirrors server/src/validation/attendanceSchemas.ts
// and the JSON shapes server/src/services/attendanceService.ts returns.

export type AttendanceStatus = 'not_clocked_in' | 'clocked_in' | 'clocked_out'
export type AttendanceMethod = 'self' | 'manager_override'

export interface AttendanceRecord {
  id: string
  restaurantId: string
  userId: string
  date: string
  clockInAt: string | null
  clockOutAt: string | null
  hoursWorked: number | null
  method: AttendanceMethod
  markedByUserId: string | null
  status: AttendanceStatus
}

export interface AttendanceRosterRow {
  restaurantUserId: string
  user: { id: string; name: string; email: string }
  role: { id: string; name: string }
  status: AttendanceStatus
  attendance: AttendanceRecord | null
}

export interface AttendanceRoster {
  date: string
  staff: AttendanceRosterRow[]
}

export interface MarkAttendancePayload {
  userId: string
  date: string
  clockInAt?: string
  clockOutAt?: string
}

export interface AttendanceExportParams {
  from: string
  to: string
}
