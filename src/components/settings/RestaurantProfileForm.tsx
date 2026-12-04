import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { restaurantProfileFormSchema, type RestaurantProfileFormValues } from '@/validation/settingsSchemas'
import { useRestaurantProfile, useUpdateRestaurantProfile } from '@/hooks/useSettings'

export function RestaurantProfileForm({ restaurantId, canManage }: { restaurantId: string; canManage: boolean }) {
  const { data: profile, isLoading } = useRestaurantProfile(restaurantId)
  const updateProfile = useUpdateRestaurantProfile(restaurantId)

  const form = useForm<RestaurantProfileFormValues>({
    resolver: zodResolver(restaurantProfileFormSchema),
    defaultValues: {
      name: '',
      address: '',
      phone: '',
      email: '',
      logoUrl: '',
      gstin: '',
      defaultGstRate: undefined,
      serviceChargePct: 0,
    },
  })

  useEffect(() => {
    if (profile) {
      form.reset({
        name: profile.name,
        address: profile.address ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        logoUrl: profile.logoUrl ?? '',
        gstin: profile.gstin ?? '',
        defaultGstRate: profile.defaultGstRate ?? undefined,
        serviceChargePct: profile.serviceChargePct,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  async function onSubmit(values: RestaurantProfileFormValues) {
    try {
      await updateProfile.mutateAsync({
        name: values.name,
        address: values.address || null,
        phone: values.phone || null,
        email: values.email || null,
        logoUrl: values.logoUrl || null,
        gstin: values.gstin || null,
        defaultGstRate: values.defaultGstRate ?? null,
        serviceChargePct: values.serviceChargePct,
      })
      toast.success('Profile updated')
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('name', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Restaurant profile</CardTitle>
        <CardDescription>
          Basic details, branding and tax configuration. The restaurant URL slug ({profile?.slug}) isn't editable
          here - it's used by your public menu and QR-ordering links.
        </CardDescription>
      </CardHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Restaurant name</Label>
              <Input id="profile-name" disabled={!canManage} {...form.register('name')} />
              {form.formState.errors.name && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone">Phone</Label>
              <Input id="profile-phone" disabled={!canManage} {...form.register('phone')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-address">Address</Label>
            <Textarea id="profile-address" rows={2} disabled={!canManage} {...form.register('address')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-email">Contact email</Label>
              <Input id="profile-email" type="email" disabled={!canManage} {...form.register('email')} />
              {form.formState.errors.email && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-logo">Logo URL</Label>
              <Input
                id="profile-logo"
                placeholder="https://..."
                disabled={!canManage}
                {...form.register('logoUrl')}
              />
              {form.formState.errors.logoUrl && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.logoUrl.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="profile-gstin">GSTIN</Label>
              <Input id="profile-gstin" disabled={!canManage} {...form.register('gstin')} />
              {form.formState.errors.gstin && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.gstin.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-default-gst">Default GST rate (%)</Label>
              <Input
                id="profile-default-gst"
                type="number"
                step="0.01"
                min={0}
                max={100}
                disabled={!canManage}
                {...form.register('defaultGstRate', { valueAsNumber: true })}
              />
              <p className="text-xs text-muted-foreground">
                Used only when a menu item has no GST rate of its own.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-service-charge">Service charge (%)</Label>
              <Input
                id="profile-service-charge"
                type="number"
                step="0.01"
                min={0}
                max={100}
                disabled={!canManage}
                {...form.register('serviceChargePct', { valueAsNumber: true })}
              />
              {form.formState.errors.serviceChargePct && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.serviceChargePct.message}</p>
              )}
            </div>
          </div>
        </CardContent>
        {canManage && (
          <CardFooter className="justify-end">
            <Button type="submit" disabled={updateProfile.isPending}>
              {updateProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </CardFooter>
        )}
      </form>
    </Card>
  )
}
