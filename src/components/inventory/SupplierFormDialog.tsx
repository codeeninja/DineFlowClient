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
import { supplierFormSchema, type SupplierFormValues } from '@/validation/inventorySchemas'
import { useCreateSupplier, useUpdateSupplier } from '@/hooks/useInventory'
import type { Supplier } from '@/types/inventory'

export function SupplierFormDialog({
  restaurantId,
  open,
  onOpenChange,
  supplier,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  supplier?: Supplier | null
}) {
  const isEditing = !!supplier
  const createSupplier = useCreateSupplier(restaurantId)
  const updateSupplier = useUpdateSupplier(restaurantId)
  const pending = createSupplier.isPending || updateSupplier.isPending

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: { name: '', contactName: '', phone: '', email: '', address: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: supplier?.name ?? '',
        contactName: supplier?.contactName ?? '',
        phone: supplier?.phone ?? '',
        email: supplier?.email ?? '',
        address: supplier?.address ?? '',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, supplier])

  async function onSubmit(values: SupplierFormValues) {
    try {
      const payload = {
        name: values.name,
        contactName: values.contactName || null,
        phone: values.phone,
        email: values.email || null,
        address: values.address || null,
      }
      if (isEditing && supplier) {
        await updateSupplier.mutateAsync({ supplierId: supplier.id, payload })
        toast.success('Supplier updated')
      } else {
        await createSupplier.mutateAsync(payload)
        toast.success('Supplier added')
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
          <DialogTitle>{isEditing ? 'Edit supplier' : 'New supplier'}</DialogTitle>
          <DialogDescription>Suppliers can be linked to ingredients and purchase orders.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="supplier-name">Name</Label>
            <Input id="supplier-name" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplier-contact">Contact name</Label>
              <Input id="supplier-contact" {...form.register('contactName')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier-phone">Phone</Label>
              <Input id="supplier-phone" {...form.register('phone')} />
              {form.formState.errors.phone && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.phone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="supplier-email">Email</Label>
            <Input id="supplier-email" type="email" {...form.register('email')} />
            {form.formState.errors.email && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="supplier-address">Address</Label>
            <Textarea id="supplier-address" rows={2} {...form.register('address')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create supplier'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
