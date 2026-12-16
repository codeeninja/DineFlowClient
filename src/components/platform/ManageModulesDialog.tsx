import { useState } from 'react'
import { Blocks, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useModuleLicenses, useUpdateModuleLicenses } from '@/hooks/usePlatform'
import { toast, getErrorMessage } from '@/lib/toast'
import type { PlatformRestaurant } from '@/types/platform'

/**
 * Platform superadmin control for per-restaurant module licensing (feature
 * toggles) - see server/src/constants/moduleLicensing.ts. Auto-saves each
 * toggle individually (same convention as PaymentMethodsList.tsx in the
 * restaurant-facing Settings page) rather than a batch "Save" button, even
 * though the underlying endpoint accepts a bulk array.
 */
export function ManageModulesDialog({ restaurant }: { restaurant: PlatformRestaurant }) {
  const [open, setOpen] = useState(false)
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const { data: modules, isLoading } = useModuleLicenses(open ? restaurant.id : undefined)
  const updateLicenses = useUpdateModuleLicenses(restaurant.id)

  function handleToggle(moduleKey: string, label: string, isEnabled: boolean) {
    setPendingKey(moduleKey)
    updateLicenses.mutate([{ moduleKey, isEnabled }], {
      onSuccess: () => toast.success(`${label} ${isEnabled ? 'enabled' : 'disabled'} for ${restaurant.name}`),
      onError: (err) => toast.error(getErrorMessage(err)),
      onSettled: () => setPendingKey(null),
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Blocks className="h-3.5 w-3.5" /> Modules
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Modules & licensing - {restaurant.name}</DialogTitle>
          <DialogDescription>
            Turn feature modules on or off for this restaurant. Changes apply immediately.
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )}

        {!isLoading && (
          <div className="space-y-2">
            {modules?.map((module) => {
              const busy = pendingKey === module.moduleKey && updateLicenses.isPending
              return (
                <div
                  key={module.moduleKey}
                  className="flex items-center justify-between gap-3 rounded-md border p-3"
                >
                  <div>
                    <div className="font-medium">{module.label}</div>
                    <div className="text-xs text-muted-foreground">{module.description}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                    <Switch
                      checked={module.isEnabled}
                      disabled={updateLicenses.isPending}
                      onCheckedChange={(checked) => handleToggle(module.moduleKey, module.label, checked)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
