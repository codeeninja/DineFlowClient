import { useState } from 'react'
import { ShieldAlert, UtensilsCrossed } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { CategorySidebar } from '@/components/menu/CategorySidebar'
import { MenuItemsPanel } from '@/components/menu/MenuItemsPanel'
import { useCategories } from '@/hooks/useCategories'
import { useCanManageMenu } from '@/hooks/useMenuPermissions'
import { useCurrentRestaurant } from '@/store/authStore'

export default function MenuPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageMenu()
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)

  const { data: categories } = useCategories(restaurant?.id)

  if (!restaurant) return null

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UtensilsCrossed}
        title="Menu management"
        description={
          <>
            Categories, items, variants and add-ons for {restaurant.name}.{' '}
            {!canManage && 'You have read-only access to this menu.'}
          </>
        }
      />

      {!canManage && (
        <Card className="border-accent/40 bg-accent/5">
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <ShieldAlert className="h-5 w-5 text-accent-foreground" />
            <div>
              <CardTitle className="text-base">Read-only view</CardTitle>
              <CardDescription>
                Your role grants <code className="rounded bg-secondary px-1 py-0.5 text-xs">menu.view</code> but not{' '}
                <code className="rounded bg-secondary px-1 py-0.5 text-xs">menu.manage</code>. Create / edit / delete
                actions are hidden here and are also rejected by the backend if attempted directly.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <CategorySidebar
          restaurantId={restaurant.id}
          canManage={canManage}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
        />
        <MenuItemsPanel
          restaurantId={restaurant.id}
          categories={categories ?? []}
          selectedCategoryId={selectedCategoryId}
          canManage={canManage}
        />
      </div>
    </div>
  )
}
