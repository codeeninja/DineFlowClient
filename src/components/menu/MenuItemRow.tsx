import { Clock, ImageOff, Leaf, Pencil, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import type { MenuItem } from '@/types/menu'

export function MenuItemRow({
  item,
  canManage,
  onEdit,
  onDelete,
  onToggleAvailability,
  togglingAvailability,
}: {
  item: MenuItem
  canManage: boolean
  onEdit: () => void
  onDelete: () => void
  onToggleAvailability: (isAvailable: boolean) => void
  togglingAvailability?: boolean
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border p-3">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-secondary">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <ImageOff className="h-5 w-5 text-muted-foreground" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate font-medium">{item.name}</p>
          {item.isBestseller && (
            <Badge variant="accent" className="gap-1">
              <Star className="h-3 w-3" /> Bestseller
            </Badge>
          )}
          {item.isVegetarian && (
            <Badge variant="secondary" className="gap-1 text-green-700">
              <Leaf className="h-3 w-3" /> Veg
            </Badge>
          )}
          {!item.isAvailable && <Badge variant="destructive">Unavailable</Badge>}
        </div>
        <p className="truncate text-sm text-muted-foreground">{item.description || 'No description'}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">₹{item.basePrice.toFixed(2)}</span>
          {item.gstRate > 0 && <span>GST {item.gstRate}%</span>}
          {item.prepTimeMinutes != null && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {item.prepTimeMinutes}m
            </span>
          )}
          {item.variants.length > 0 && <span>{item.variants.length} variant(s)</span>}
          {item.addons.length > 0 && <span>{item.addons.length} add-on(s)</span>}
        </div>
      </div>

      {canManage ? (
        <div className="flex shrink-0 items-center gap-2">
          <Switch checked={item.isAvailable} disabled={togglingAvailability} onCheckedChange={onToggleAvailability} />
          <Button type="button" variant="ghost" size="icon" onClick={onEdit}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <Badge variant={item.isAvailable ? 'secondary' : 'destructive'} className="shrink-0">
          {item.isAvailable ? 'Available' : 'Unavailable'}
        </Badge>
      )}
    </div>
  )
}
