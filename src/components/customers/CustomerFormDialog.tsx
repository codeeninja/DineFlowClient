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
import { customerFormSchema, type CustomerFormValues } from '@/validation/customerSchemas'
import { useCreateCustomer } from '@/hooks/useCustomers'

export function CustomerFormDialog({
  restaurantId,
  open,
  onOpenChange,
  onCreated,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called with the new customer's id after a successful create. */
  onCreated?: (customerId: string) => void
}) {
  const createCustomer = useCreateCustomer(restaurantId)

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: { phone: '', name: '', email: '', notes: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset({ phone: '', name: '', email: '', notes: '' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  async function onSubmit(values: CustomerFormValues) {
    try {
      const res = await createCustomer.mutateAsync({
        phone: values.phone,
        name: values.name,
        email: values.email || null,
        notes: values.notes || null,
      })
      toast.success('Customer added')
      onOpenChange(false)
      onCreated?.(res.data.customer.id)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('phone', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New customer</DialogTitle>
          <DialogDescription>Quickly add a customer profile - phone number is used as their unique id.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="customer-phone">Phone</Label>
            <Input id="customer-phone" placeholder="+91 98765 43210" {...form.register('phone')} />
            {form.formState.errors.phone && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer-name">Name</Label>
            <Input id="customer-name" placeholder="Asha Rao" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="customer-email">Email (optional)</Label>
            <Input id="customer-email" type="email" placeholder="asha@example.com" {...form.register('email')} />
            {form.formState.errors.email && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createCustomer.isPending}>
              {createCustomer.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create customer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
