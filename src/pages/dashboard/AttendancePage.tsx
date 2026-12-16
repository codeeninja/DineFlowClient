import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Clock, Download, LogIn, LogOut, Pencil, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { MarkAttendanceDialog } from '@/components/attendance/MarkAttendanceDialog'
import { useAttendanceRoster, useClockIn, useClockOut } from '@/hooks/useAttendance'
import { attendanceApi } from '@/lib/api'
import { useCanManageStaff, useCanViewStaff } from '@/hooks/useStaffPermissions'
import { useAuthStore, useCurrentRestaurant } from '@/store/authStore'
import { toast, getErrorMessage } from '@/lib/toast'
import type { AttendanceRosterRow, AttendanceStatus } from '@/types/attendance'

const STATUS_BADGE: Record<AttendanceStatus, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  not_clocked_in: { label: 'Not clocked in', variant: 'outline' },
  clocked_in: { label: 'Clocked in', variant: 'default' },
  clocked_out: { label: 'Clocked out', variant: 'secondary' },
}

function todayLocalDate(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function formatTime(iso: string | null): string {
  if (!iso) return '-'
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export default function AttendancePage() {
  const restaurant = useCurrentRestaurant()
  const currentUser = useAuthStore((state) => state.user)
  const canView = useCanViewStaff()
  const canManage = useCanManageStaff()

  const [date, setDate] = useState(todayLocalDate())
  const [markingRow, setMarkingRow] = useState<AttendanceRosterRow | null>(null)
  const [selfBusy, setSelfBusy] = useState(false)
  const [exporting, setExporting] = useState(false)

  const restaurantId = canView ? restaurant?.id : undefined
  const { data: roster, isLoading, isFetching, refetch } = useAttendanceRoster(restaurantId, date)
  const clockIn = useClockIn(restaurantId, date)
  const clockOut = useClockOut(restaurantId, date)

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Attendance" />
  }

  const isToday = date === todayLocalDate()
  const myRow = roster?.staff.find((s) => s.user.id === currentUser?.id) ?? null

  async function handleSelfClockIn() {
    if (!currentUser) return
    setSelfBusy(true)
    try {
      await clockIn.mutateAsync(currentUser.id)
      toast.success('Clocked in')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSelfBusy(false)
    }
  }

  async function handleSelfClockOut() {
    if (!currentUser) return
    setSelfBusy(true)
    try {
      await clockOut.mutateAsync(currentUser.id)
      toast.success('Clocked out')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSelfBusy(false)
    }
  }

  async function handleExport() {
    if (!restaurant) return
    setExporting(true)
    try {
      await attendanceApi.downloadCsv(restaurant.id, { from: date, to: date })
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      toast.error(message ?? 'Could not export attendance.')
    } finally {
      setExporting(false)
    }
  }

  const staff = roster?.staff ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Clock}
        title="Attendance"
        description="Daily clock-in/clock-out roster for your team. Staff clock themselves in and out; managers can override or backfill a record by hand."
        actions={
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      {currentUser && isToday && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <div>
              <p className="text-sm font-medium">Your shift</p>
              <p className="text-xs text-muted-foreground">
                {myRow?.status === 'clocked_in' && myRow.attendance?.clockInAt
                  ? `Clocked in at ${formatTime(myRow.attendance.clockInAt)} today`
                  : myRow?.status === 'clocked_out'
                    ? `Clocked out at ${formatTime(myRow.attendance?.clockOutAt ?? null)} today`
                    : "You haven't clocked in today"}
              </p>
            </div>
            {myRow?.status === 'clocked_in' ? (
              <Button onClick={handleSelfClockOut} disabled={selfBusy}>
                <LogOut className="h-4 w-4" /> Clock out
              </Button>
            ) : (
              <Button onClick={handleSelfClockIn} disabled={selfBusy || myRow?.status === 'clocked_out'}>
                <LogIn className="h-4 w-4" /> Clock in
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="attendance-date">Date</Label>
            <Input id="attendance-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          {!isToday && (
            <Button variant="ghost" size="sm" onClick={() => setDate(todayLocalDate())}>
              Back to today
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {staff.length} staff member{staff.length === 1 ? '' : 's'} - {date}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {!isLoading && staff.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No active staff members found.</p>
          )}

          {!isLoading && staff.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 font-medium">Staff</th>
                    <th className="py-2 pr-4 font-medium">Role</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Clock in</th>
                    <th className="py-2 pr-4 font-medium">Clock out</th>
                    <th className="py-2 pr-4 font-medium">Hours</th>
                    <th className="py-2 pr-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((row) => {
                    const badge = STATUS_BADGE[row.status]
                    return (
                      <tr key={row.restaurantUserId} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4">
                          <div className="font-medium">{row.user.name}</div>
                          <div className="text-xs text-muted-foreground">{row.user.email}</div>
                        </td>
                        <td className="py-2 pr-4 capitalize">{row.role.name.replace('_', ' ')}</td>
                        <td className="py-2 pr-4">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">{formatTime(row.attendance?.clockInAt ?? null)}</td>
                        <td className="py-2 pr-4 whitespace-nowrap">{formatTime(row.attendance?.clockOutAt ?? null)}</td>
                        <td className="py-2 pr-4">{row.attendance?.hoursWorked ?? '-'}</td>
                        <td className="py-2 pr-4">
                          <div className="flex justify-end gap-2">
                            {canManage && (
                              <Button size="sm" variant="ghost" onClick={() => setMarkingRow(row)}>
                                <Pencil className="h-3.5 w-3.5" /> Mark
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {restaurant && (
        <MarkAttendanceDialog
          restaurantId={restaurant.id}
          date={date}
          open={!!markingRow}
          onOpenChange={(open) => !open && setMarkingRow(null)}
          row={markingRow}
        />
      )}
    </div>
  )
}
