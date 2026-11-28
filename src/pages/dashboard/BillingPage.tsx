import { Receipt } from 'lucide-react'
import { ComingSoon } from '@/pages/dashboard/ComingSoon'

export default function BillingPage() {
  return (
    <ComingSoon
      Icon={Receipt}
      title="Billing & payments"
      description="Generate bills, split payments and print receipts."
    />
  )
}
