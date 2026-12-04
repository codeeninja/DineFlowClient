import { useMemo, useState } from 'react'
import { Printer, Receipt, ReceiptText, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/lib/toast'
import {
  useGenerateInvoice,
  useInvoice,
  usePayments,
  useRecordPayment,
  useRefundPayment,
} from '@/hooks/useBilling'
import { useCanManageBilling } from '@/hooks/useBillingPermissions'
import type { DiscountType, Payment, PaymentMethod } from '@/types/billing'
import type { Order } from '@/types/orders'

function errorMessage(err: unknown, fallback: string): string {
  return (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message ?? fallback
}

export function BillingDialog({
  restaurantId,
  order,
  open,
  onOpenChange,
}: {
  restaurantId: string
  order: Order
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const canManage = useCanManageBilling()
  const { data: invoice, isLoading: invoiceLoading } = useInvoice(restaurantId, order.id)
  const { data: payments } = usePayments(restaurantId, order.id)
  const generateInvoice = useGenerateInvoice(restaurantId)
  const recordPayment = useRecordPayment(restaurantId)
  const refundPayment = useRefundPayment(restaurantId)

  const [discountType, setDiscountType] = useState<DiscountType | ''>('')
  const [discountValue, setDiscountValue] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [refundingPaymentId, setRefundingPaymentId] = useState<string | null>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')

  const totalPaid = useMemo(
    () => (payments ?? []).filter((p) => p.status === 'completed' || p.status === 'refunded').reduce((sum, p) => sum + (p.amount - p.refundedAmount), 0),
    [payments],
  )
  const remainingBalance = Math.max(0, Math.round((order.totalAmount - totalPaid) * 100) / 100)

  function handleGenerateInvoice() {
    const payload =
      discountType && discountValue
        ? { discountType: discountType as DiscountType, discountValue: Number(discountValue) }
        : undefined
    generateInvoice.mutate(
      { orderId: order.id, payload },
      {
        onSuccess: () => toast.success('Bill generated'),
        onError: (err) => toast.error(errorMessage(err, 'Could not generate the bill.')),
      },
    )
  }

  function handleRecordPayment() {
    const amount = Number(paymentAmount || remainingBalance)
    if (!amount || amount <= 0) return
    recordPayment.mutate(
      { orderId: order.id, amount, method: paymentMethod },
      {
        onSuccess: () => {
          setPaymentAmount('')
          toast.success('Payment recorded')
        },
        onError: (err) => toast.error(errorMessage(err, 'Could not record this payment.')),
      },
    )
  }

  function handleRefund(paymentId: string) {
    const amount = Number(refundAmount)
    if (!amount || amount <= 0 || !refundReason.trim()) return
    refundPayment.mutate(
      { paymentId, payload: { amount, reason: refundReason.trim() } },
      {
        onSuccess: () => {
          setRefundingPaymentId(null)
          setRefundAmount('')
          setRefundReason('')
          toast.success('Refund processed')
        },
        onError: (err) => toast.error(errorMessage(err, 'Could not process this refund.')),
      },
    )
  }

  function handlePrint() {
    window.print()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" /> Bill for {order.orderNumber}
          </DialogTitle>
          <DialogDescription>
            {order.orderType === 'dine_in' ? `Table ${order.table?.tableNumber ?? '-'}` : 'Takeaway'} ·{' '}
            {order.customerName ?? 'Walk-in customer'}
          </DialogDescription>
        </DialogHeader>

        <div className="invoice-print-area space-y-4">
          <div className="space-y-1 rounded-md border border-border p-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium">
                    {item.quantity}x {item.itemNameSnapshot}
                  </span>
                  {item.variantNameSnapshot && (
                    <span className="text-muted-foreground"> ({item.variantNameSnapshot})</span>
                  )}
                  {item.addons.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      + {item.addons.map((a) => a.addonNameSnapshot).join(', ')}
                    </p>
                  )}
                </div>
                <span>₹{item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{(invoice?.subtotal ?? order.subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax (GST)</span>
              <span>₹{(invoice?.taxAmount ?? order.taxAmount).toFixed(2)}</span>
            </div>
            {(invoice?.discountAmount ?? order.discountAmount) > 0 && (
              <div className="flex justify-between text-accent-foreground">
                <span className="text-muted-foreground">Discount</span>
                <span>-₹{(invoice?.discountAmount ?? order.discountAmount).toFixed(2)}</span>
              </div>
            )}
            <Separator className="my-1" />
            <div className="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>₹{(invoice?.totalAmount ?? order.totalAmount).toFixed(2)}</span>
            </div>
          </div>

          {invoice && (
            <div className="space-y-1.5 rounded-md bg-secondary/40 p-3 text-xs">
              <p className="flex items-center gap-1 font-medium text-foreground">
                <ReceiptText className="h-3.5 w-3.5" /> Invoice {invoice.invoiceNumber} · GST breakdown
              </p>
              <table className="w-full text-left">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="font-normal">Rate</th>
                    <th className="font-normal">Taxable</th>
                    <th className="font-normal">CGST</th>
                    <th className="font-normal">SGST</th>
                    <th className="font-normal">IGST</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.gstBreakdown.map((line) => (
                    <tr key={line.gstRate}>
                      <td>{line.gstRate}%</td>
                      <td>₹{line.taxableAmount.toFixed(2)}</td>
                      <td>₹{line.cgstAmount.toFixed(2)}</td>
                      <td>₹{line.sgstAmount.toFixed(2)}</td>
                      <td>₹{line.igstAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-muted-foreground">
                Intra-state assumed (CGST+SGST split). Issued {new Date(invoice.issuedAt).toLocaleString()}.
              </p>
            </div>
          )}
        </div>

        {!invoice && !invoiceLoading && canManage && (
          <div className="space-y-2 rounded-md border border-dashed border-border p-3">
            <Label>Generate bill {order.status !== 'served' && order.status !== 'completed' ? '(order must be served first)' : ''}</Label>
            <div className="grid grid-cols-2 gap-2">
              <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as DiscountType | '')}>
                <option value="">No discount</option>
                <option value="amount">Flat amount off</option>
                <option value="percentage">Percentage off</option>
              </Select>
              <Input
                type="number"
                min={0}
                placeholder={discountType === 'percentage' ? '% off' : 'Amount off'}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                disabled={!discountType}
              />
            </div>
            {generateInvoice.isError && (
              <p className="text-sm text-destructive">{errorMessage(generateInvoice.error, 'Could not generate the bill.')}</p>
            )}
            <Button
              className="w-full"
              disabled={generateInvoice.isPending || (order.status !== 'served' && order.status !== 'completed')}
              onClick={handleGenerateInvoice}
            >
              Generate bill
            </Button>
          </div>
        )}

        {invoice && (
          <div className="space-y-2">
            <Label>Payments</Label>
            <div className="space-y-1.5">
              {(payments ?? []).length === 0 && <p className="text-sm text-muted-foreground">No payments recorded yet.</p>}
              {(payments ?? []).map((payment) => (
                <PaymentRow
                  key={payment.id}
                  payment={payment}
                  canManage={canManage}
                  isRefunding={refundingPaymentId === payment.id}
                  refundAmount={refundAmount}
                  refundReason={refundReason}
                  onStartRefund={() => {
                    setRefundingPaymentId(payment.id)
                    setRefundAmount(String(payment.amount - payment.refundedAmount))
                    setRefundReason('')
                  }}
                  onCancelRefund={() => setRefundingPaymentId(null)}
                  onRefundAmountChange={setRefundAmount}
                  onRefundReasonChange={setRefundReason}
                  onSubmitRefund={() => handleRefund(payment.id)}
                  refundPending={refundPayment.isPending}
                  refundError={refundPayment.isError ? errorMessage(refundPayment.error, 'Could not process this refund.') : null}
                />
              ))}
            </div>

            {canManage && order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded' && (
              <div className="space-y-2 rounded-md border border-dashed border-border p-3">
                <Label>Record a payment (remaining balance: ₹{remainingBalance.toFixed(2)})</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="upi">UPI</option>
                    <option value="online">Online (Razorpay - stub)</option>
                  </Select>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder={remainingBalance.toFixed(2)}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </div>
                {paymentMethod === 'online' && (
                  <p className="text-xs text-muted-foreground">
                    No real Razorpay keys are configured - this will be recorded "pending" until a real webhook
                    integration verifies it. Use Cash/Card/UPI to mark an order paid in this environment.
                  </p>
                )}
                {recordPayment.isError && (
                  <p className="text-sm text-destructive">{errorMessage(recordPayment.error, 'Could not record this payment.')}</p>
                )}
                <Button className="w-full" disabled={recordPayment.isPending} onClick={handleRecordPayment}>
                  Record payment
                </Button>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="print:hidden">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {invoice && (
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4" /> Print bill
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PaymentRow({
  payment,
  canManage,
  isRefunding,
  refundAmount,
  refundReason,
  onStartRefund,
  onCancelRefund,
  onRefundAmountChange,
  onRefundReasonChange,
  onSubmitRefund,
  refundPending,
  refundError,
}: {
  payment: Payment
  canManage: boolean
  isRefunding: boolean
  refundAmount: string
  refundReason: string
  onStartRefund: () => void
  onCancelRefund: () => void
  onRefundAmountChange: (value: string) => void
  onRefundReasonChange: (value: string) => void
  onSubmitRefund: () => void
  refundPending: boolean
  refundError: string | null
}) {
  const refundable = payment.status === 'completed' && payment.amount - payment.refundedAmount > 0

  return (
    <div className="rounded-md border border-border p-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline">{payment.method}</Badge>
          <span className="font-medium">₹{payment.amount.toFixed(2)}</span>
          <Badge variant={payment.status === 'completed' ? 'default' : payment.status === 'refunded' ? 'destructive' : 'secondary'}>
            {payment.status}
          </Badge>
          {payment.refundedAmount > 0 && (
            <span className="text-xs text-muted-foreground">refunded ₹{payment.refundedAmount.toFixed(2)}</span>
          )}
        </div>
        {canManage && refundable && !isRefunding && (
          <Button size="sm" variant="ghost" onClick={onStartRefund}>
            <Undo2 className="h-3.5 w-3.5" /> Refund
          </Button>
        )}
      </div>
      {isRefunding && (
        <div className="mt-2 space-y-2 rounded-md bg-secondary/40 p-2">
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min={0}
              step="0.01"
              placeholder="Refund amount"
              value={refundAmount}
              onChange={(e) => onRefundAmountChange(e.target.value)}
            />
          </div>
          <Textarea
            placeholder="Reason for refund"
            value={refundReason}
            onChange={(e) => onRefundReasonChange(e.target.value)}
            className="min-h-[60px] text-xs"
          />
          {refundError && <p className="text-xs text-destructive">{refundError}</p>}
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={onCancelRefund}>
              Cancel
            </Button>
            <Button size="sm" disabled={refundPending} onClick={onSubmitRefund}>
              Confirm refund
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
