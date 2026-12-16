import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Check, Copy, Loader2, Plus, Shuffle } from 'lucide-react'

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
import { createRestaurantSchema, type CreateRestaurantFormValues } from '@/validation/platformSchemas'
import { useCreateRestaurant, usePlatformOrganizations } from '@/hooks/usePlatform'
import { toast } from '@/lib/toast'

/** Generates a strong random password client-side purely as a convenience -
 * the super admin still reviews/can edit it before submitting. There is no
 * server-generated "show once" secret here: the super admin sets the initial
 * password directly (see server/src/validation/platformSchemas.ts). */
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

export function CreateRestaurantDialog() {
  const [open, setOpen] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ restaurantName: string; email: string; password: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const createRestaurant = useCreateRestaurant()
  const { data: organizations } = usePlatformOrganizations()

  const form = useForm<CreateRestaurantFormValues>({
    resolver: zodResolver(createRestaurantSchema),
    defaultValues: { restaurantName: '', ownerName: '', email: '', password: '', organizationId: '' },
  })

  function resetAll() {
    form.reset({ restaurantName: '', ownerName: '', email: '', password: '', organizationId: '' })
    setServerError(null)
    setCreated(null)
    setCopied(false)
  }

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) resetAll()
  }

  async function onSubmit(values: CreateRestaurantFormValues) {
    setServerError(null)
    try {
      await createRestaurant.mutateAsync({
        ...values,
        // Blank means "create a new single-restaurant organization
        // automatically" - never send an empty string, the server schema
        // validates `organizationId` as a uuid when present at all.
        organizationId: values.organizationId ? values.organizationId : undefined,
      })
      setCreated({ restaurantName: values.restaurantName, email: values.email, password: values.password })
      toast.success('Restaurant created')
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.error?.message
          ? err.response.data.error.message
          : 'Something went wrong. Please try again.'
      setServerError(message)
      toast.error(message)
    }
  }

  async function handleCopy() {
    if (!created) return
    const text = `Email: ${created.email}\nPassword: ${created.password}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API can be unavailable (e.g. insecure context) - the
      // credentials are still shown on screen for manual copy.
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" /> Create restaurant
        </Button>
      </DialogTrigger>
      <DialogContent>
        {!created && (
          <>
            <DialogHeader>
              <DialogTitle>Create a new restaurant account</DialogTitle>
              <DialogDescription>
                Provisions a restaurant and its first Owner login in one step. The owner can sign in immediately
                with the email and password you set here.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="restaurantName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Restaurant name</FormLabel>
                      <FormControl>
                        <Input placeholder="The Golden Spoon" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ownerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Owner's name</FormLabel>
                      <FormControl>
                        <Input placeholder="Jane Doe" {...field} />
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
                      <FormLabel>Owner's email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="owner@restaurant.com" {...field} />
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
                        At least 8 characters, with upper, lower case and a number. Share this with the owner
                        yourself - it is not emailed automatically.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="organizationId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Organization</FormLabel>
                      <FormControl>
                        <Select {...field}>
                          <option value="">Create a new organization automatically</option>
                          {organizations?.map((org) => (
                            <option key={org.id} value={org.id}>
                              {org.name} ({org.code})
                            </option>
                          ))}
                        </Select>
                      </FormControl>
                      <FormDescription>
                        Leave this blank to give the restaurant its own brand-new organization - the same behavior as
                        before organizations existed. Pick an existing one to add this restaurant as another location
                        under the same company/brand.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {serverError && (
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>
                )}

                <DialogFooter>
                  <Button type="submit" disabled={createRestaurant.isPending}>
                    {createRestaurant.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Create restaurant
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </>
        )}

        {created && (
          <>
            <DialogHeader>
              <DialogTitle>{created.restaurantName} is ready</DialogTitle>
              <DialogDescription>
                Share these credentials with the owner. For security, this password is only shown here - it is not
                stored anywhere retrievable.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2 rounded-lg border border-border bg-secondary/40 p-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Email</span>
                <span className="font-mono">{created.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Password</span>
                <span className="font-mono">{created.password}</span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy credentials'}
              </Button>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
