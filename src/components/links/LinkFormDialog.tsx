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
import { Select } from '@/components/ui/select'
import { buildShortLinkUrl } from '@/lib/api'
import { linkFormSchema, LINK_TYPE_OPTIONS, type LinkFormValues } from '@/validation/linkManagerSchemas'
import { useCreateLink, useUpdateLink } from '@/hooks/useLinkManager'
import type { ShortLink } from '@/types/linkManager'

export function LinkFormDialog({
  restaurantId,
  open,
  onOpenChange,
  link,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass a link to edit it (label/destination only - slug and type are
   * immutable once created); omit to create a new one. */
  link?: ShortLink | null
}) {
  const isEditing = !!link
  const createLink = useCreateLink(restaurantId)
  const updateLink = useUpdateLink(restaurantId)
  const pending = createLink.isPending || updateLink.isPending

  const form = useForm<LinkFormValues>({
    resolver: zodResolver(linkFormSchema),
    defaultValues: { label: '', type: 'custom', slug: '', destinationUrl: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        label: link?.label ?? '',
        type: link?.type ?? 'custom',
        slug: link?.slug ?? '',
        destinationUrl: link?.destinationUrl ?? '',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, link])

  const slug = form.watch('slug')

  async function onSubmit(values: LinkFormValues) {
    try {
      if (isEditing && link) {
        await updateLink.mutateAsync({
          linkId: link.id,
          payload: { label: values.label, destinationUrl: values.destinationUrl },
        })
        toast.success('Link updated')
      } else {
        await createLink.mutateAsync(values)
        toast.success('Link created')
      }
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('slug', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit link' : 'New link'}</DialogTitle>
          <DialogDescription>
            A branded short link for your menu, a payment page, a bio-link "portal", or any custom destination.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="link-label">Label</Label>
            <Input id="link-label" placeholder="Our Menu" {...form.register('label')} />
            {form.formState.errors.label && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.label.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="link-type">Type</Label>
              <Select id="link-type" disabled={isEditing} {...form.register('type')}>
                {LINK_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="link-slug">Slug</Label>
              <Input
                id="link-slug"
                placeholder="menu"
                disabled={isEditing}
                {...form.register('slug')}
              />
              {form.formState.errors.slug && (
                <p className="text-sm font-medium text-destructive">{form.formState.errors.slug.message}</p>
              )}
            </div>
          </div>

          {!isEditing && (
            <p className="truncate rounded-md border border-dashed border-input bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              {slug ? buildShortLinkUrl(slug) : 'Your short link will appear here'}
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor="link-destination">Destination URL</Label>
            <Input
              id="link-destination"
              placeholder="https://example.com/menu"
              {...form.register('destinationUrl')}
            />
            {form.formState.errors.destinationUrl && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.destinationUrl.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create link'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
