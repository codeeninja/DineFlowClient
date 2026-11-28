import { Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { TABLE_STATUS_META } from '@/lib/tableStatus'
import type { RestaurantTable } from '@/types/tables'

export function TableCard({ table, onClick }: { table: RestaurantTable; onClick: () => void }) {
  const meta = TABLE_STATUS_META[table.status]

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-start gap-2 rounded-xl border p-4 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        meta.tileClass,
      )}
    >
      <div className="flex w-full items-center justify-between">
        <span className="text-lg font-bold">{table.tableNumber}</span>
        <span className={cn('h-2.5 w-2.5 rounded-full', meta.dotClass)} />
      </div>
      <div className="flex items-center gap-1 text-sm opacity-80">
        <Users className="h-3.5 w-3.5" />
        {table.capacity}
      </div>
      <span className="text-xs font-medium opacity-90">{meta.label}</span>
    </button>
  )
}
