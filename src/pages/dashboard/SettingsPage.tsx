import { useState } from 'react'
import { Building2, CreditCard, Gift, Settings as SettingsIcon, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { cn } from '@/lib/utils'
import { useCurrentRestaurant } from '@/store/authStore'
import { useCanManageSettings } from '@/hooks/useSettingsPermissions'
import { RestaurantProfileForm } from '@/components/settings/RestaurantProfileForm'
import { PaymentMethodsList } from '@/components/settings/PaymentMethodsList'
import { BranchesSection } from '@/components/settings/BranchesSection'
import { LoyaltySettingsForm } from '@/components/settings/LoyaltySettingsForm'

type Tab = 'profile' | 'payment-methods' | 'branches' | 'loyalty'

const TABS: Array<{ id: Tab; label: string; icon: typeof Store }> = [
  { id: 'profile', label: 'Restaurant profile', icon: Store },
  { id: 'payment-methods', label: 'Payment methods', icon: CreditCard },
  { id: 'branches', label: 'Branches', icon: Building2 },
  { id: 'loyalty', label: 'Loyalty', icon: Gift },
]

export default function SettingsPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageSettings()
  const [tab, setTab] = useState<Tab>('profile')

  if (!restaurant) return null

  if (!canManage) {
    return <NoAccessState title="Settings" icon={SettingsIcon} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={SettingsIcon}
        title="Settings"
        description="Restaurant profile, branches, taxes, service charges and payment methods."
      />

      <div className="flex flex-wrap gap-2 border-b pb-2">
        {TABS.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setTab(t.id)}
            className={cn(tab !== t.id && 'text-muted-foreground')}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </Button>
        ))}
      </div>

      {tab === 'profile' && <RestaurantProfileForm restaurantId={restaurant.id} canManage={canManage} />}
      {tab === 'payment-methods' && <PaymentMethodsList restaurantId={restaurant.id} canManage={canManage} />}
      {tab === 'branches' && <BranchesSection restaurantId={restaurant.id} canManage={canManage} />}
      {tab === 'loyalty' && <LoyaltySettingsForm restaurantId={restaurant.id} canManage={canManage} />}
    </div>
  )
}
