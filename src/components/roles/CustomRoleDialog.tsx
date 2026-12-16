import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { customRoleFormSchema, type CustomRoleFormValues } from '@/validation/customRoleSchemas'
import { usePermissionsCatalog, useCreateCustomRole, useUpdateCustomRole } from '@/hooks/useCustomRoles'
import { toast, getErrorMessage } from '@/lib/toast'
import type { CustomRole } from '@/types/roles'

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ')
}

interface CustomRoleDialogProps {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When set, the dialog edits this role instead of creating a new one. */
  role?: CustomRole
}

const EMPTY_VALUES: CustomRoleFormValues = { name: '', description: '', permissionIds: [] }

export function CustomRoleDialog({ restaurantId, open, onOpenChange, role }: CustomRoleDialogProps) {
  const isEdit = !!role
  const [serverError, setServerError] = useState<string | null>(null)
  const { data: catalog, isLoading: catalogLoading } = usePermissionsCatalog(restaurantId)
  const createRole = useCreateCustomRole(restaurantId)
  const updateRole = useUpdateCustomRole(restaurantId)
  const isPending = createRole.isPending || updateRole.isPending

  const form = useForm<CustomRoleFormValues>({
    resolver: zodResolver(customRoleFormSchema),
    defaultValues: EMPTY_VALUES,
  })

  useEffect(() => {
    if (!open) return
    if (role) {
      form.reset({
        name: role.name,
        description: role.description ?? '',
        permissionIds: role.permissions.map((p) => p.id),
      })
    } else {
      form.reset(EMPTY_VALUES)
    }
    setServerError(null)
  }, [open, role, form])

  const grouped = (catalog ?? []).reduce<Record<string, typeof catalog>>((acc, permission) => {
    const key = permission.category
    acc[key] = [...(acc[key] ?? []), permission]
    return acc
  }, {})
  const categories = Object.keys(grouped).sort()

  async function onSubmit(values: CustomRoleFormValues) {
    setServerError(null)
    const payload = { name: values.name, description: values.description || null, permissionIds: values.permissionIds }
    try {
      if (isEdit) {
        await updateRole.mutateAsync({ roleId: role!.id, payload })
        toast.success('Role updated')
      } else {
        await createRole.mutateAsync(payload)
        toast.success('Role created')
      }
      onOpenChange(false)
    } catch (err) {
      const message = getErrorMessage(err)
      setServerError(message)
      toast.error(message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit custom role' : 'Create a custom role'}</DialogTitle>
          <DialogDescription>
            Compose a named role from your restaurant's existing permissions. It's only available to this
            restaurant - staff can be assigned to it just like any built-in role.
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
                    <Input placeholder="Shift Lead" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="What does this role do?" rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Controller
              control={form.control}
              name="permissionIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Permissions</FormLabel>
                  <div className="max-h-72 space-y-4 overflow-y-auto rounded-md border border-border p-3">
                    {catalogLoading && <p className="text-sm text-muted-foreground">Loading permissions...</p>}
                    {!catalogLoading && categories.length === 0 && (
                      <p className="text-sm text-muted-foreground">No permissions available.</p>
                    )}
                    {categories.map((category) => (
                      <div key={category}>
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {titleCase(category)}
                        </p>
                        <div className="space-y-1.5">
                          {grouped[category]!.map((permission) => {
                            const checked = field.value.includes(permission.id)
                            return (
                              <label
                                key={permission.id}
                                className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 hover:bg-secondary/60"
                              >
                                <Checkbox
                                  className="mt-0.5"
                                  checked={checked}
                                  onCheckedChange={(next) => {
                                    field.onChange(
                                      next
                                        ? [...field.value, permission.id]
                                        : field.value.filter((id) => id !== permission.id),
                                    )
                                  }}
                                />
                                <span className="text-sm">
                                  <span className="font-medium">{permission.key}</span>
                                  {permission.description && (
                                    <span className="block text-xs text-muted-foreground">
                                      {permission.description}
                                    </span>
                                  )}
                                </span>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {serverError && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? 'Save changes' : 'Create role'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
