import type { TableStatus } from '@/types/tables'

interface StatusMeta {
  label: string
  /** Card/tile background + border + text, light and dark mode. */
  tileClass: string
  dotClass: string
}

export const TABLE_STATUS_META: Record<TableStatus, StatusMeta> = {
  available: {
    label: 'Available',
    tileClass:
      'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100',
    dotClass: 'bg-emerald-500',
  },
  reserved: {
    label: 'Reserved',
    tileClass:
      'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100',
    dotClass: 'bg-amber-500',
  },
  occupied: {
    label: 'Occupied',
    tileClass: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100',
    dotClass: 'bg-rose-500',
  },
  awaiting_cleaning: {
    label: 'Awaiting cleaning',
    tileClass:
      'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    dotClass: 'bg-slate-400',
  },
  out_of_service: {
    label: 'Out of service',
    tileClass:
      'border-neutral-300 bg-neutral-200 text-neutral-500 opacity-75 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-500',
    dotClass: 'bg-neutral-500',
  },
}

/** The explicit table-status state machine, mirrored from
 * server/src/services/tableService.ts (`MANUAL_STATUS_TRANSITIONS`). Used
 * client-side only to decide which status buttons to show - the backend is
 * the real enforcement. */
export const MANUAL_STATUS_TRANSITIONS: Record<TableStatus, TableStatus[]> = {
  available: ['reserved', 'out_of_service'],
  reserved: ['available', 'out_of_service'],
  occupied: ['out_of_service'],
  awaiting_cleaning: ['available', 'out_of_service'],
  out_of_service: ['available'],
}
