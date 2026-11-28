import { useState } from 'react'
import { LayoutGrid, Plus, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { FloorFormDialog } from '@/components/tables/FloorFormDialog'
import { TableFormDialog } from '@/components/tables/TableFormDialog'
import { TableDetailDialog } from '@/components/tables/TableDetailDialog'
import { QrCodeDialog } from '@/components/tables/QrCodeDialog'
import { TableCard } from '@/components/tables/TableCard'
import { useFloors } from '@/hooks/useFloors'
import { useTables } from '@/hooks/useTables'
import { useCanManageTables, useCanViewTables } from '@/hooks/useTablePermissions'
import { useCurrentRestaurant } from '@/store/authStore'
import type { RestaurantTable } from '@/types/tables'

export default function TablesPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageTables()
  const canView = useCanViewTables()

  const [floorFormOpen, setFloorFormOpen] = useState(false)
  const [tableFormOpen, setTableFormOpen] = useState(false)
  const [tableFormFloorId, setTableFormFloorId] = useState<string | undefined>(undefined)
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null)
  const [detailTable, setDetailTable] = useState<RestaurantTable | null>(null)
  const [qrTable, setQrTable] = useState<RestaurantTable | null>(null)

  const { data: floors, isLoading: floorsLoading } = useFloors(canView ? restaurant?.id : undefined)
  const { data: tables, isLoading: tablesLoading } = useTables(canView ? restaurant?.id : undefined)

  if (!restaurant) return null

  if (!canView) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 pt-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Tables & QR ordering</h1>
          <p className="text-muted-foreground">Your role does not have access to this module.</p>
        </div>
      </div>
    )
  }

  function openCreateTable(floorId?: string) {
    setEditingTable(null)
    setTableFormFloorId(floorId)
    setTableFormOpen(true)
  }

  function openEditTable(table: RestaurantTable) {
    setEditingTable(table)
    setTableFormFloorId(table.floorId)
    setTableFormOpen(true)
    setDetailTable(null)
  }

  const sortedFloors = (floors ?? []).slice().sort((a, b) => a.displayOrder - b.displayOrder)
  const tablesByFloor = new Map<string, RestaurantTable[]>()
  for (const table of tables ?? []) {
    const list = tablesByFloor.get(table.floorId) ?? []
    list.push(table)
    tablesByFloor.set(table.floorId, list)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tables & QR ordering</h1>
          <p className="text-muted-foreground">Floors, tables, live status and table sessions.</p>
        </div>
        {canManage && (
          <Button variant="outline" onClick={() => setFloorFormOpen(true)}>
            <Plus className="h-4 w-4" /> Add floor
          </Button>
        )}
      </div>

      {(floorsLoading || tablesLoading) && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      )}

      {!floorsLoading && sortedFloors.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <LayoutGrid className="h-4 w-4" /> No floors yet
            </CardTitle>
            <CardDescription>
              {canManage
                ? 'Create your first floor (e.g. "Ground Floor") to start adding tables.'
                : 'Ask an owner or manager to set up floors and tables.'}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {sortedFloors.map((floor) => {
        const floorTables = (tablesByFloor.get(floor.id) ?? [])
          .slice()
          .sort((a, b) => a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true }))
        return (
          <Card key={floor.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">{floor.name}</CardTitle>
              {canManage && (
                <Button variant="ghost" size="sm" onClick={() => openCreateTable(floor.id)}>
                  <Plus className="h-4 w-4" /> Add table
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {floorTables.length === 0 ? (
                <p className="text-sm text-muted-foreground">No tables on this floor yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {floorTables.map((table) => (
                    <TableCard key={table.id} table={table} onClick={() => setDetailTable(table)} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}

      {canManage && (
        <FloorFormDialog restaurantId={restaurant.id} open={floorFormOpen} onOpenChange={setFloorFormOpen} />
      )}

      <TableFormDialog
        restaurantId={restaurant.id}
        open={tableFormOpen}
        onOpenChange={(open) => {
          setTableFormOpen(open)
          if (!open) setEditingTable(null)
        }}
        floors={sortedFloors}
        table={editingTable}
        defaultFloorId={tableFormFloorId}
      />

      <TableDetailDialog
        open={!!detailTable}
        onOpenChange={(open) => !open && setDetailTable(null)}
        table={detailTable}
        restaurantId={restaurant.id}
        onShowQr={setQrTable}
        onEdit={openEditTable}
      />

      <QrCodeDialog open={!!qrTable} onOpenChange={(open) => !open && setQrTable(null)} table={qrTable} />
    </div>
  )
}
