import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2, Plus, Shuffle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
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
import { createStaffSchema, roleDisplayLabel, type CreateStaffFormValues } from '@/validation/staffSchemas'
import { useAddStaffMember } from '@/hooks/useStaff'
import { useAssignableRoles } from '@/hooks/useCustomRoles'
import { toast } from '@/lib/toast'

/** Generates a strong random password client-side purely as a convenience -
 * the owner still reviews/can edit it before submitting. Mirrors the exact
 * pattern established by the Super Admin's CreateRestaurantDialog.tsx: no
 * server-generated "show once" secret here, the owner sets the initial
 * password directly (see server/src/validation/staffSchemas.ts). */
function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const digits = '23456789'
  const all = upper + lower + digits
  const pick = (set: string) => set[Math.floor(Math.random() * set.length)]
  const required = [pick(upper), pick(lower), pick(digits), pick(digits)]
  const rest = Array.from({ length: 8 }, () => pick(all))
  const chars = [...required, ...rest]
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

export function AddStaffDialog({ restaurantId }: { restaurantId: string }) {
  const [open, setOpen] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const addStaff = useAddStaffMember(restaurantId)
  // Includes this restaurant's own custom roles alongside the built-in
  // system roles (manager/cashier/kitchen_staff/waiter) - see
  // server/src/services/customRoleService.ts's listAssignableRoles.
  const { data: assignableRoles } = useAssignableRoles(restaurantId)

  const form = useForm<CreateStaffFormValues>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: { name: '', email: '', password: '', roleName: 'waiter' },
  })

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      form.reset({ name: '', email: '', password: '', roleName: 'waiter' })
      setServerError(null)
    }
  }

  async function onSubmit(values: CreateStaffFormValues) {
    setServerError(null)
    try {
      await addStaff.mutateAsync(values)
      toast.success('Staff member added')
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
        <Button>
          <Plus className="h-4 w-4" /> Add staff
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a staff member</DialogTitle>
          <DialogDescription>
            Creates a real login for this person on your restaurant. They can sign in immediately with the email and
            password you set here.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Jordan Lee" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="jordan@restaurant.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roleName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <FormControl>
                    <Select {...field}>
                      {assignableRoles?.map((role) => (
                        <option key={role.id} value={role.name}>
                          {roleDisplayLabel(role.name)}
                          {!role.isSystemRole ? ' (custom)' : ''}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Initial password</FormLabel>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => form.setValue('password', generateStrongPassword(), { shouldValidate: true })}
                    >
                      <Shuffle className="h-3.5 w-3.5" /> Generate
                    </Button>
                  </div>
                  <FormControl>
                    <Input type="text" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormDescription>
                    At least 8 characters, with upper, lower case and a number. Share this with them yourself - it is
                    not emailed automatically.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {serverError && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={addStaff.isPending}>
                {addStaff.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Add staff member
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
