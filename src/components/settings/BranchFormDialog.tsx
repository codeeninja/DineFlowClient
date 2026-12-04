import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2 } from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { branchFormSchema, type BranchFormValues } from '@/validation/settingsSchemas'
import { useCreateBranch, useUpdateBranch } from '@/hooks/useSettings'
import type { RestaurantBranch } from '@/types/settings'

export function BranchFormDialog({
  restaurantId,
  open,
  onOpenChange,
  branch,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  branch?: RestaurantBranch | null
}) {
  const isEditing = !!branch
  const createBranch = useCreateBranch(restaurantId)
  const updateBranch = useUpdateBranch(restaurantId)
  const pending = createBranch.isPending || updateBranch.isPending

  const form = useForm<BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: { name: '', address: '', isMain: false },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: branch?.name ?? '',
        address: branch?.address ?? '',
        isMain: branch?.isMain ?? false,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, branch])

  async function onSubmit(values: BranchFormValues) {
    try {
      const payload = {
        name: values.name,
        address: values.address || null,
        // Only ever sent as `true` (promote) - see settingsSchemas.ts on the
        // server; unsetting the current main branch directly is rejected
        // there, so a branch that is ALREADY main just never sends `isMain`.
        ...(values.isMain && !branch?.isMain ? { isMain: true } : {}),
      }
      if (isEditing && branch) {
        await updateBranch.mutateAsync({ branchId: branch.id, payload })
        toast.success('Branch updated')
      } else {
        await createBranch.mutateAsync(payload)
        toast.success('Branch added')
      }
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('name', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit branch' : 'New branch'}</DialogTitle>
          <DialogDescription>
            A restaurant can operate multiple branches. Exactly one branch is always the main branch.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="branch-name">Name</Label>
            <Input id="branch-name" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="branch-address">Address</Label>
            <Textarea id="branch-address" rows={2} {...form.register('address')} />
          </div>

          {!branch?.isMain && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">Set as main branch</p>
                <p className="text-xs text-muted-foreground">Demotes the current main branch.</p>
              </div>
              <Switch
                checked={form.watch('isMain')}
                onCheckedChange={(checked) => form.setValue('isMain', checked)}
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create branch'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
