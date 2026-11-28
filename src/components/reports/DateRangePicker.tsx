import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import type { ReportDateRangeParams, ReportRangePreset } from '@/types/reports'

const RANGE_LABELS: Record<ReportRangePreset, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  last7days: 'Last 7 days',
  last30days: 'Last 30 days',
  custom: 'Custom range',
}

export function DateRangePicker({
  value,
  onChange,
}: {
  value: ReportDateRangeParams
  onChange: (next: ReportDateRangeParams) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={value.range}
        onChange={(e) => {
          const range = e.target.value as ReportRangePreset
          onChange(range === 'custom' ? { range, start: value.start, end: value.end } : { range })
        }}
        className="w-40"
      >
        {(Object.keys(RANGE_LABELS) as ReportRangePreset[]).map((r) => (
          <option key={r} value={r}>
            {RANGE_LABELS[r]}
          </option>
        ))}
      </Select>
      {value.range === 'custom' && (
        <>
          <Input
            type="date"
            value={value.start ?? ''}
            max={value.end}
            onChange={(e) => onChange({ ...value, start: e.target.value })}
            className="w-40"
            aria-label="Start date"
          />
          <span className="text-sm text-muted-foreground">to</span>
          <Input
            type="date"
            value={value.end ?? ''}
            min={value.start}
            onChange={(e) => onChange({ ...value, end: e.target.value })}
            className="w-40"
            aria-label="End date"
          />
        </>
      )}
    </div>
  )
}
