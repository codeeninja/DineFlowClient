import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form'
import { createOrganizationSchema, type CreateOrganizationFormValues } from '@/validation/platformSchemas'
import { useCreateOrganization } from '@/hooks/usePlatform'
import { toast } from '@/lib/toast'

const DEFAULT_VALUES: CreateOrganizationFormValues = {
  name: '',
  code: '',
  contactEmail: '',
  contactPhone: '',
  country: 'India',
}

export function CreateOrganizationDialog() {
  const [open, setOpen] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const createOrganization = useCreateOrganization()

  const form = useForm<CreateOrganizationFormValues>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: DEFAULT_VALUES,
  })

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      form.reset(DEFAULT_VALUES)
      setServerError(null)
    }
  }

  async function onSubmit(values: CreateOrganizationFormValues) {
    setServerError(null)
    try {
      await createOrganization.mutateAsync({
        ...values,
        contactEmail: values.contactEmail ? values.contactEmail : null,
        contactPhone: values.contactPhone ? values.contactPhone : null,
      })
      toast.success('Organization created')
      handleOpenChange(false)
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.error?.message
          ? err.response.data.error.message
          : 'Something went wrong. Please try again.'
      setServerError(message)
      toast.error(message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4" /> New organization
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a new organization</DialogTitle>
          <DialogDescription>
            A company/brand that can own one or more restaurants. Restaurants can be attached to it later from the
            "Create restaurant" dialog.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization name</FormLabel>
                  <FormControl>
                    <Input placeholder="Prime Foods Hospitality" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization code</FormLabel>
                  <FormControl>
                    <Input placeholder="PFH001" {...field} />
                  </FormControl>
                  <FormDescription>A short, unique identifier. Letters, numbers and hyphens only.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact email (optional)</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="ops@company.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact phone (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="+91-98765-43210" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <Input placeholder="India" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {serverError && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={createOrganization.isPending}>
                {createOrganization.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Create organization
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
