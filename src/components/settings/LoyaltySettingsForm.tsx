import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast, getErrorMessage } from '@/lib/toast'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { loyaltySettingsFormSchema, type LoyaltySettingsFormValues } from '@/validation/settingsSchemas'
import { useLoyaltySettings, useUpdateLoyaltySettings } from '@/hooks/useSettings'

// Example order amount used purely to illustrate the rules being configured
// below - not a real order, never sent to the server.
const EXAMPLE_ORDER_AMOUNT = 500

const DEFAULT_VALUES: LoyaltySettingsFormValues = {
  pointsEarningEnabled: true,
  pointsPerRupee: 1,
  minOrderAmountToEarn: 0,
  pointsRedemptionEnabled: true,
  pointValueInRupees: 0.1,
  minPointsToRedeem: 100,
  maxRedemptionPercentOfBill: 20,
  pointsExpiryEnabled: false,
  pointsExpiryDays: 365,
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

export function LoyaltySettingsForm({ restaurantId, canManage }: { restaurantId: string; canManage: boolean }) {
  const { data: settings, isLoading } = useLoyaltySettings(restaurantId)
  const updateSettings = useUpdateLoyaltySettings(restaurantId)

  const form = useForm<LoyaltySettingsFormValues>({
    resolver: zodResolver(loyaltySettingsFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  useEffect(() => {
    if (settings) {
      form.reset({
        pointsEarningEnabled: settings.pointsEarningEnabled,
        pointsPerRupee: settings.pointsPerRupee,
        minOrderAmountToEarn: settings.minOrderAmountToEarn,
        pointsRedemptionEnabled: settings.pointsRedemptionEnabled,
        pointValueInRupees: settings.pointValueInRupees,
        minPointsToRedeem: settings.minPointsToRedeem,
        maxRedemptionPercentOfBill: settings.maxRedemptionPercentOfBill,
        pointsExpiryEnabled: settings.pointsExpiryEnabled,
        pointsExpiryDays: settings.pointsExpiryDays,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings])

  // Recomputed live as the user edits any of these fields, before saving -
  // `watch` subscribes to form state so this re-renders on every keystroke.
  const watched = form.watch([
    'pointsEarningEnabled',
    'pointsPerRupee',
    'minOrderAmountToEarn',
    'pointValueInRupees',
    'maxRedemptionPercentOfBill',
  ])
  const [pointsEarningEnabled, pointsPerRupee, minOrderAmountToEarn, pointValueInRupees, maxRedemptionPercentOfBill] =
    watched

  const example = useMemo(() => {
    const safePointsPerRupee = Number.isFinite(pointsPerRupee) ? pointsPerRupee : 0
    const safeMinOrder = Number.isFinite(minOrderAmountToEarn) ? minOrderAmountToEarn : 0
    const safePointValue = Number.isFinite(pointValueInRupees) ? pointValueInRupees : 0
    const safeMaxPct = Number.isFinite(maxRedemptionPercentOfBill) ? maxRedemptionPercentOfBill : 0

    const pointsEarned =
      pointsEarningEnabled && EXAMPLE_ORDER_AMOUNT >= safeMinOrder
        ? Math.floor(EXAMPLE_ORDER_AMOUNT * safePointsPerRupee)
        : 0
    const redemptionValue = pointsEarned * safePointValue
    const maxRedeemable = EXAMPLE_ORDER_AMOUNT * (safeMaxPct / 100)

    return { pointsEarned, redemptionValue, maxRedeemable }
  }, [pointsEarningEnabled, pointsPerRupee, minOrderAmountToEarn, pointValueInRupees, maxRedemptionPercentOfBill])

  async function onSubmit(values: LoyaltySettingsFormValues) {
    try {
      await updateSettings.mutateAsync(values)
      toast.success('Loyalty rules saved')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />
  }

  const earningEnabled = form.watch('pointsEarningEnabled')
  const redemptionEnabled = form.watch('pointsRedemptionEnabled')
  const expiryEnabled = form.watch('pointsExpiryEnabled')

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Point earning</CardTitle>
          <CardDescription>How many loyalty points a guest earns per order.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <p className="text-sm font-medium">Enable point earning</p>
              <p className="text-xs text-muted-foreground">
                When off, no new points are ever awarded on orders.
              </p>
            </div>
            <Switch
              checked={earningEnabled}
              disabled={!canManage}
              onCheckedChange={(checked) => form.setValue('pointsEarningEnabled', checked, { shouldDirty: true })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="loyalty-points-per-rupee">Points earned per ₹1 spent</Label>
              <Input
                id="loyalty-points-per-rupee"
                type="number"
                step="0.01"
                min={0}
                disabled={!canManage || !earningEnabled}
                {...form.register('pointsPerRupee', { valueAsNumber: true })}
              />
              {form.formState.errors.pointsPerRupee && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.pointsPerRupee.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="loyalty-min-order">Minimum order amount to earn (₹)</Label>
              <Input
                id="loyalty-min-order"
                type="number"
                step="0.01"
                min={0}
                disabled={!canManage || !earningEnabled}
                {...form.register('minOrderAmountToEarn', { valueAsNumber: true })}
              />
              {form.formState.errors.minOrderAmountToEarn && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.minOrderAmountToEarn.message}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Point redemption</CardTitle>
          <CardDescription>What a point is worth and how much of a bill it can cover.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <p className="text-sm font-medium">Enable point redemption</p>
              <p className="text-xs text-muted-foreground">When off, points cannot be redeemed against a bill.</p>
            </div>
            <Switch
              checked={redemptionEnabled}
              disabled={!canManage}
              onCheckedChange={(checked) => form.setValue('pointsRedemptionEnabled', checked, { shouldDirty: true })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="loyalty-point-value">Value per point (₹)</Label>
              <Input
                id="loyalty-point-value"
                type="number"
                step="0.01"
                min={0}
                disabled={!canManage || !redemptionEnabled}
                {...form.register('pointValueInRupees', { valueAsNumber: true })}
              />
              {form.formState.errors.pointValueInRupees && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.pointValueInRupees.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="loyalty-min-points-redeem">Minimum points to redeem</Label>
              <Input
                id="loyalty-min-points-redeem"
                type="number"
                step="1"
                min={0}
                disabled={!canManage || !redemptionEnabled}
                {...form.register('minPointsToRedeem', { valueAsNumber: true })}
              />
              {form.formState.errors.minPointsToRedeem && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.minPointsToRedeem.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="loyalty-max-redemption-pct">Max redemption of bill (%)</Label>
              <Input
                id="loyalty-max-redemption-pct"
                type="number"
                step="1"
                min={0}
                max={100}
                disabled={!canManage || !redemptionEnabled}
                {...form.register('maxRedemptionPercentOfBill', { valueAsNumber: true })}
              />
              {form.formState.errors.maxRedemptionPercentOfBill && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.maxRedemptionPercentOfBill.message}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Point expiry</CardTitle>
          <CardDescription>Whether unused points expire after a period of inactivity.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <p className="text-sm font-medium">Enable point expiry</p>
              <p className="text-xs text-muted-foreground">When off, points never expire.</p>
            </div>
            <Switch
              checked={expiryEnabled}
              disabled={!canManage}
              onCheckedChange={(checked) => form.setValue('pointsExpiryEnabled', checked, { shouldDirty: true })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="loyalty-expiry-days">Points expire after (days)</Label>
              <Input
                id="loyalty-expiry-days"
                type="number"
                step="1"
                min={1}
                disabled={!canManage || !expiryEnabled}
                {...form.register('pointsExpiryDays', { valueAsNumber: true })}
              />
              {form.formState.errors.pointsExpiryDays && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.pointsExpiryDays.message}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-muted/40">
        <CardHeader>
          <CardTitle className="text-base">Example</CardTitle>
          <CardDescription>Recalculated live as you change the rules above.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm">
            For a <span className="font-medium">₹{EXAMPLE_ORDER_AMOUNT}</span> order: guest earns{' '}
            <span className="font-medium">{example.pointsEarned} points</span> ·{' '}
            <span className="font-medium">{example.pointsEarned} points</span> = ₹
            <span className="font-medium">{formatNumber(example.redemptionValue)}</span> redemption value · Max
            redeemable on ₹{EXAMPLE_ORDER_AMOUNT} bill: ₹
            <span className="font-medium">{formatNumber(example.maxRedeemable)}</span>
          </p>
        </CardContent>
      </Card>

      {canManage && (
        <CardFooter className="justify-end px-0">
          <Button type="submit" disabled={updateSettings.isPending}>
            {updateSettings.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Loyalty Rules
          </Button>
        </CardFooter>
      )}
    </form>
  )
}
