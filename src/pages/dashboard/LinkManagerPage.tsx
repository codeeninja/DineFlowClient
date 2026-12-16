import { useMemo, useState, type ReactNode } from 'react'
import {
  Link2,
  Copy,
  Pencil,
  Plus,
  Search,
  Trophy,
  MousePointerClick,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { LinkFormDialog } from '@/components/links/LinkFormDialog'
import { buildShortLinkUrl } from '@/lib/api'
import { toast, getErrorMessage } from '@/lib/toast'
import { useCurrentRestaurant } from '@/store/authStore'
import { useCanManageLinks } from '@/hooks/useLinkManagerPermissions'
import { useLinks, useLinkStats, useUpdateLink, useDeleteLink } from '@/hooks/useLinkManager'
import type { ShortLink, ShortLinkType } from '@/types/linkManager'

type TypeFilter = 'all' | ShortLinkType
type StatusFilter = 'all' | 'active' | 'inactive'

const TYPE_LABEL: Record<ShortLinkType, string> = {
  menu: 'Menu',
  payment: 'Payment',
  portal: 'Portal',
  custom: 'Custom',
}

const TYPE_BADGE: Record<ShortLinkType, 'default' | 'secondary' | 'accent' | 'outline'> = {
  menu: 'default',
  payment: 'accent',
  portal: 'secondary',
  custom: 'outline',
}

/** Small stat tile matching the grid used elsewhere in the dashboard (see
 * DashboardHome's HeroStat) - simplified since Link Manager stats have no
 * vs-previous-period comparison. */
function StatTile({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: typeof Link2
  label: string
  value: ReactNode
  loading?: boolean
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 py-5">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          {loading ? <Skeleton className="h-8 w-20" /> : <p className="text-2xl font-bold tracking-tight">{value}</p>}
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  )
}

function CopyLinkButton({ slug }: { slug: string }) {
  async function handleCopy() {
    const url = buildShortLinkUrl(slug)
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Short link copied to clipboard')
    } catch {
      toast.error('Could not copy to clipboard')
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleCopy} title="Copy short link">
      <Copy className="h-3.5 w-3.5" />
    </Button>
  )
}

export default function LinkManagerPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageLinks()
  const restaurantId = canManage ? restaurant?.id : undefined

  const { data: links, isLoading: linksLoading } = useLinks(restaurantId)
  const { data: stats, isLoading: statsLoading } = useLinkStats(restaurantId)
  const updateLink = useUpdateLink(restaurantId)
  const deleteLink = useDeleteLink(restaurantId)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formState, setFormState] = useState<{ open: boolean; link: ShortLink | null }>({
    open: false,
    link: null,
  })

  const filteredLinks = useMemo(() => {
    if (!links) return []
    const query = search.trim().toLowerCase()
    return links.filter((link) => {
      if (typeFilter !== 'all' && link.type !== typeFilter) return false
      if (statusFilter === 'active' && !link.isActive) return false
      if (statusFilter === 'inactive' && link.isActive) return false
      if (query && !link.label.toLowerCase().includes(query) && !link.slug.toLowerCase().includes(query)) {
        return false
      }
      return true
    })
  }, [links, search, typeFilter, statusFilter])

  if (!restaurant) return null

  if (!canManage) {
    return <NoAccessState title="Link Manager" icon={Link2} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Link2}
        title="Link Manager"
        description="Create and manage QR, payment, portal, and custom links for your restaurant's marketing."
        actions={
          <Button onClick={() => setFormState({ open: true, link: null })}>
            <Plus className="h-4 w-4" /> New Link
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={Link2} label="Total Links" value={stats?.totalLinks ?? 0} loading={statsLoading} />
        <StatTile icon={CheckCircle2} label="Active Links" value={stats?.activeLinks ?? 0} loading={statsLoading} />
        <StatTile
          icon={MousePointerClick}
          label="Total Clicks"
          value={stats?.totalClicks ?? 0}
          loading={statsLoading}
        />
        <StatTile
          icon={Trophy}
          label="Top Link"
          value={stats?.topLink ? `${stats.topLink.label} (${stats.topLink.clickCount})` : '—'}
          loading={statsLoading}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by label or slug..."
            className="w-64 pl-8"
          />
        </div>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as TypeFilter)} className="w-40">
          <option value="all">All Types</option>
          <option value="menu">Menu</option>
          <option value="payment">Payment</option>
          <option value="portal">Portal</option>
          <option value="custom">Custom</option>
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="w-36"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
      </div>

      {linksLoading && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      )}

      {!linksLoading && (links ?? []).length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No links configured yet. Create your first link to get started.
          </CardContent>
        </Card>
      )}

      {!linksLoading && (links ?? []).length > 0 && filteredLinks.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No links match your filters.
          </CardContent>
        </Card>
      )}

      {filteredLinks.length > 0 && (
        <div className="space-y-2">
          {filteredLinks.map((link) => (
            <Card key={link.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{link.label}</span>
                    <Badge variant={TYPE_BADGE[link.type]}>{TYPE_LABEL[link.type]}</Badge>
                    {!link.isActive && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  <div className="flex items-center gap-1 text-sm">
                    <span className="font-mono text-foreground/80">{buildShortLinkUrl(link.slug)}</span>
                    <CopyLinkButton slug={link.slug} />
                  </div>
                  <p className="max-w-md truncate text-sm text-muted-foreground">
                    &rarr; {link.destinationUrl}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{link.clickCount}</p>
                    <p className="text-xs text-muted-foreground">clicks</p>
                  </div>

                  <Switch
                    checked={link.isActive}
                    onCheckedChange={(checked) =>
                      updateLink.mutate(
                        { linkId: link.id, payload: { isActive: checked } },
                        {
                          onSuccess: () => toast.success(checked ? 'Link activated' : 'Link deactivated'),
                          onError: (err) => toast.error(getErrorMessage(err)),
                        },
                      )
                    }
                  />

                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setFormState({ open: true, link })}>
                      <Pencil className="h-4 w-4" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() =>
                        deleteLink.mutate(link.id, {
                          onSuccess: () => toast.success('Link deleted'),
                          onError: (err) => toast.error(getErrorMessage(err)),
                        })
                      }
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {restaurant && (
        <LinkFormDialog
          restaurantId={restaurant.id}
          open={formState.open}
          onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
          link={formState.link}
        />
      )}
    </div>
  )
}
