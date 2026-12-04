import { ArrowDown, ArrowUp, Banknote, CreditCard, Globe, Smartphone } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { toast, getErrorMessage } from '@/lib/toast'
import { usePaymentMethods, useUpdatePaymentMethod } from '@/hooks/useSettings'
import type { SettingsPaymentMethodKey } from '@/types/settings'

const METHOD_LABELS: Record<SettingsPaymentMethodKey, string> = {
  cash: 'Cash',
  card: 'Card',
  upi: 'UPI',
  online: 'Online (Razorpay)',
}

const METHOD_ICONS: Record<SettingsPaymentMethodKey, typeof Banknote> = {
  cash: Banknote,
  card: CreditCard,
  upi: Smartphone,
  online: Globe,
}

export function PaymentMethodsList({ restaurantId, canManage }: { restaurantId: string; canManage: boolean }) {
  const { data: methods, isLoading } = usePaymentMethods(restaurantId)
  const updateMethod = useUpdatePaymentMethod(restaurantId)

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    )
  }

  const sorted = [...(methods ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)

  function swap(indexA: number, indexB: number) {
    if (indexB < 0 || indexB >= sorted.length) return
    const a = sorted[indexA]
    const b = sorted[indexB]
    updateMethod.mutate(
      { paymentMethodId: a.id, payload: { displayOrder: b.displayOrder } },
      { onError: (err) => toast.error(getErrorMessage(err)) },
    )
    updateMethod.mutate(
      { paymentMethodId: b.id, payload: { displayOrder: a.displayOrder } },
      {
        onSuccess: () => toast.success('Payment method order updated'),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Payment methods</CardTitle>
        <CardDescription>Which payment methods this restaurant accepts at billing.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {sorted.map((method, index) => {
          const Icon = METHOD_ICONS[method.method]
          return (
            <div key={method.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
              <div className="flex items-center gap-3">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{METHOD_LABELS[method.method]}</span>
              </div>
              <div className="flex items-center gap-2">
                {canManage && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={index === 0 || updateMethod.isPending}
                      onClick={() => swap(index, index - 1)}
                      aria-label={`Move ${METHOD_LABELS[method.method]} up`}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={index === sorted.length - 1 || updateMethod.isPending}
                      onClick={() => swap(index, index + 1)}
                      aria-label={`Move ${METHOD_LABELS[method.method]} down`}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                  </>
                )}
                <Switch
                  checked={method.isEnabled}
                  disabled={!canManage || updateMethod.isPending}
                  onCheckedChange={(checked) =>
                    updateMethod.mutate(
                      { paymentMethodId: method.id, payload: { isEnabled: checked } },
                      {
                        onSuccess: () =>
                          toast.success(`${METHOD_LABELS[method.method]} ${checked ? 'enabled' : 'disabled'}`),
                        onError: (err) => toast.error(getErrorMessage(err)),
                      },
                    )
                  }
                />
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
