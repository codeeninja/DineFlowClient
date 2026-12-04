import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Loader2, QrCode, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useCloseSession, useDeleteTable, useOpenSession, useTableSessions, useUpdateTableStatus } from '@/hooks/useTables'
import { useCanManageTables } from '@/hooks/useTablePermissions'
import { MANUAL_STATUS_TRANSITIONS, TABLE_STATUS_META } from '@/lib/tableStatus'
import type { RestaurantTable, TableStatus } from '@/types/tables'

export function TableDetailDialog({
  open,
  onOpenChange,
  table,
  restaurantId,
  onShowQr,
  onEdit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  table: RestaurantTable | null
  restaurantId: string
  onShowQr: (table: RestaurantTable) => void
  onEdit: (table: RestaurantTable) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const canManage = useCanManageTables()

  const openSession = useOpenSession(restaurantId)
  const closeSession = useCloseSession(restaurantId)
  const updateStatus = useUpdateTableStatus(restaurantId)
  const deleteTable = useDeleteTable(restaurantId)
  const { data: sessions } = useTableSessions(restaurantId, table?.id)

  if (!table) return null

  const activeSession = table.sessions?.find((s) => s.status === 'active') ?? sessions?.find((s) => s.status === 'active')
  const statusMeta = TABLE_STATUS_META[table.status]
  const manualTargets = MANUAL_STATUS_TRANSITIONS[table.status] ?? []

  function reportError(err: unknown, fallback: string) {
    const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
    setError(message ?? fallback)
    toast.error(message ?? fallback)
  }

  async function handleOpenSession() {
    if (!table) return
    setError(null)
    try {
      await openSession.mutateAsync(table.id)
      toast.success('Session opened')
    } catch (err) {
      reportError(err, 'Could not open a session on this table.')
    }
  }

  async function handleCloseSession() {
    if (!table || !activeSession) return
    setError(null)
    try {
      await closeSession.mutateAsync({ tableId: table.id, sessionId: activeSession.id })
      toast.success('Session closed')
    } catch (err) {
      reportError(err, 'Could not close this session.')
    }
  }

  async function handleStatusChange(status: TableStatus) {
    if (!table) return
    setError(null)
    try {
      await updateStatus.mutateAsync({ tableId: table.id, status })
      toast.success('Table status updated')
    } catch (err) {
      reportError(err, 'Could not update the table status.')
    }
  }

  async function handleDelete() {
    if (!table) return
    if (!window.confirm(`Delete table ${table.tableNumber}? This cannot be undone.`)) return
    setError(null)
    try {
      await deleteTable.mutateAsync(table.id)
      toast.success('Table deleted')
      onOpenChange(false)
    } catch (err) {
      reportError(err, 'Could not delete this table.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Table {table.tableNumber}
            <Badge className={statusMeta.tileClass} variant="outline">
              {statusMeta.label}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            {table.floor?.name ?? 'Floor'} - seats {table.capacity}
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-sm font-medium text-destructive">{error}</p>}

        <div className="space-y-4">
          {activeSession ? (
            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-sm">
              <p className="font-medium">Active session</p>
              <p className="text-muted-foreground">Opened {new Date(activeSession.openedAt).toLocaleString()}</p>
              {activeSession.openedByUser && (
                <p className="text-muted-foreground">By {activeSession.openedByUser.name}</p>
              )}
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={handleCloseSession}
                disabled={closeSession.isPending}
              >
                {closeSession.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Close session (bill paid / guests left)
              </Button>
            </div>
          ) : (
            <Button
              onClick={handleOpenSession}
              disabled={openSession.isPending || !(table.status === 'available' || table.status === 'reserved')}
            >
              {openSession.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Open session (seat guests)
            </Button>
          )}

          {manualTargets.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">Change status</p>
              <div className="flex flex-wrap gap-2">
                {manualTargets.map((target) => (
                  <Button
                    key={target}
                    size="sm"
                    variant="secondary"
                    onClick={() => handleStatusChange(target)}
                    disabled={updateStatus.isPending}
                  >
                    {TABLE_STATUS_META[target].label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <Button variant="outline" size="sm" onClick={() => onShowQr(table)}>
            <QrCode className="h-4 w-4" />
            View / download QR code
          </Button>
        </div>

        <DialogFooter className="flex items-center justify-between sm:justify-between">
          {canManage ? (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => onEdit(table)}>
                Edit
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleteTable.isPending}>
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
          ) : (
            <span />
          )}
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
